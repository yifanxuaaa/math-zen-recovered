"""Times minisql against sqlite3 on the same files and appends the results to results.csv.

Each workload runs the same command through both programs. A run is one process, so the
times include starting it; the first workload only starts each program and exits (minisql
with no arguments prints its usage, sqlite3 -version its version), so it can be subtracted.
For each workload and program: the median of RUNS runs (wall time), the peak memory of one
run (maximum resident set size from /usr/bin/time -l, in KiB), and, for minisql, the file
reads and bytes counted by MINISQL_TRACE. Each row also names the machine, the OS, the
compiler and the sqlite3 version, so a page can say where its numbers come from. Last, a
lookup benchmark inside one process (Lesson 4, below) times finding a table by name, and a scan
benchmark (Lesson 5) times the same scan of big.db pushed by the walk and pulled by the cursor.
"""
import csv, datetime, json, os, platform, statistics, subprocess, sys, time

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
WORK = os.path.join(os.environ.get('TMPDIR', '/tmp'), 'minisql', 'fixtures')
RUNS = 51
HEADER = ['date', 'tag', 'machine', 'os', 'compiler', 'sqlite3_version', 'lesson', 'workload',
          'file_bytes', 'program', 'median_ms', 'peak_kib', 'reads', 'read_bytes']

# (lesson, workload name, fixture or None, minisql arguments, sqlite3 arguments)
WORKLOADS = [
    (1, 'process start only', None, [], ['-version']),
    (1, '.dbinfo, 8 KB file', 'basic.db', ['.dbinfo'], ['.dbinfo']),
    (1, '.dbinfo, 45 MB file', 'big.db', ['.dbinfo'], ['.dbinfo']),
    (2, '.rows 2, 3 rows', 'values.db', ['.rows', '2'], ['-cmd', '.mode quote', 'SELECT rowid, * FROM t']),
    (2, '.rows 2, a full page of 149 rows', 'full.db', ['.rows', '2'], ['-cmd', '.mode quote', 'SELECT rowid, * FROM t']),
    (3, '.count 2, pets.db: 1,600 rows', 'pets.db', ['.count', '2'], ['SELECT count(*) FROM pets']),
    (3, '.rows 2, pets.db: 1,600 rows', 'pets.db', ['.rows', '2'], ['-cmd', '.mode quote', 'SELECT rowid, * FROM pets']),
    (3, '.count 2, big.db: 400,000 rows', 'big.db', ['.count', '2'], ['SELECT count(*) FROM t']),
    (3, '.rows 2, big.db: 400,000 rows', 'big.db', ['.rows', '2'], ['-cmd', '.mode quote', 'SELECT rowid, * FROM t']),
    (4, '.tables, vet.db: 7 schema rows', 'vet.db', ['.tables'], ['.tables']),
    (4, '.count pets, vet.db', 'vet.db', ['.count', 'pets'], ['SELECT count(*) FROM pets']),
    (4, '.tables, many.db: 502 schema rows', 'many.db', ['.tables'], ['.tables']),
    (4, '.count ledger, many.db: its last row', 'many.db', ['.count', 'ledger'], ['SELECT count(*) FROM ledger']),
    (4, '.tables, big.db', 'big.db', ['.tables'], ['.tables']),
    (4, '.count t, big.db', 'big.db', ['.count', 't'], ['SELECT count(*) FROM t']),
    (5, 'SELECT * FROM pets, vet.db: 1,600 rows', 'vet.db', ['SELECT * FROM pets'], ['SELECT * FROM pets']),
    (5, 'SELECT * FROM owners, vet.db: 12 rows', 'vet.db', ['SELECT * FROM owners'], ['SELECT * FROM owners']),
    (5, 'SELECT * FROM t, big.db: 400,000 rows', 'big.db', ['SELECT * FROM t'], ['SELECT * FROM t']),
    (5, '.rows t, big.db (the walk of Lesson 3)', 'big.db', ['.rows', 't'], ['-cmd', '.mode quote', 'SELECT rowid, * FROM t']),
]

# Lesson 4: finding a table by name inside one process, with no file and no process start.
# A small C driver builds a schema of k tables named t1 ... tk with src/schema.c, then times
# 10,000 lookups of those names, in upper case and in a fixed shuffled order: by the hash
# table (schema_find), and by a linear search over the rows, comparing names as schema_find
# does. Each time is the median of 11 rounds. The comparisons per lookup are counted too:
# for the hash table from schema_find's trace, for the linear search by the driver.
LOOKUP_KS = [10, 100, 1000, 10000]
LOOKUPS = 10000
DRIVER = r'''
#include "schema.h"
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>

static const struct entry *linear(const struct schema *s, const char *name, unsigned long *compared) {
    for (unsigned i = 0; i < s->count; i++) {
        ++*compared;
        if (same_name(s->rows[i].name, name)) return &s->rows[i];
    }
    return NULL;
}

static double now_ms(void) {
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    return t.tv_sec * 1e3 + t.tv_nsec / 1e6;
}

static int by_value(const void *a, const void *b) {
    double x = *(const double *)a, y = *(const double *)b;
    return (x > y) - (x < y);
}

int main(int argc, char **argv) {
    unsigned k = (unsigned)atoi(argv[1]), n = (unsigned)atoi(argv[2]);
    const char *mode = argv[3];
    struct schema s = {0};
    char name[32], sql[64];
    for (unsigned i = 1; i <= k; i++) {
        snprintf(name, sizeof name, "t%u", i);
        snprintf(sql, sizeof sql, "CREATE TABLE t%u(a)", i);
        if (schema_add(&s, "table", name, name, i + 1, sql)) return 1;
    }
    char (*ask)[32] = malloc(n * sizeof *ask);
    unsigned long x = 12345, compared = 0, found = 0;
    for (unsigned j = 0; j < n; j++) {
        x = x * 6364136223846793005UL + 1442695040888963407UL;  /* a fixed pseudo-random order */
        snprintf(ask[j], sizeof ask[j], "T%lu", (x >> 33) % k + 1);
    }
    int rounds = strcmp(mode, "count") == 0 ? 1 : 11;
    double times[11];
    for (int round = 0; round < rounds; round++) {
        double start = now_ms();
        for (unsigned j = 0; j < n; j++)
            found += (mode[0] == 'l' ? linear(&s, ask[j], &compared) : schema_find(&s, ask[j])) != NULL;
        times[round] = now_ms() - start;
    }
    qsort(times, rounds, sizeof times[0], by_value);
    if (found != (unsigned long)n * rounds) return 1;              /* every name is there */
    printf("%.4f %.2f\n", times[rounds / 2], (double)compared / n / rounds);
    schema_free(&s);
    free(ask);
    return 0;
}
'''


# Lesson 5: the same scan pushed and pulled, inside one process, with no printing. The walk of
# Lesson 3 (btree_walk) calls a function on every page, which reads each cell of a leaf; the
# cursor (cursor_first, cursor_next, cursor_row) is moved by a loop in the caller. Both read
# the same pages and decode the same cells (btree_row); only who drives the loop differs. Each
# time is the median of 11 rounds over big.db's table t; the page reads come from the trace.
SCAN_DRIVER = r'''
#include "btree.h"
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>

static const char *visit(struct cursor *c, struct frame *f, void *arg) {
    if (f->type != LEAF_TABLE) return NULL;
    for (unsigned i = 0; i < f->cells; i++) {
        struct row r;
        const char *err = btree_row(c, f, i, &r);
        if (err) return err;
        *(unsigned long long *)arg += (unsigned long long)r.rowid + r.len;
    }
    return NULL;
}

static double now_ms(void) {
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    return t.tv_sec * 1e3 + t.tv_nsec / 1e6;
}

static int by_value(const void *a, const void *b) {
    double x = *(const double *)a, y = *(const double *)b;
    return (x > y) - (x < y);
}

int main(int argc, char **argv) {
    struct db db;
    if (argc != 5 || db_open(&db, argv[1])) return 1;
    uint32_t root = (uint32_t)atoi(argv[3]);
    int rounds = atoi(argv[4]);
    double times[11];
    unsigned long long sum = 0;
    for (int round = 0; round < rounds; round++) {
        double start = now_ms();
        if (strcmp(argv[2], "walk") == 0) {
            if (btree_walk(&db, root, visit, &sum)) return 1;
        } else {
            struct cursor c;
            struct row r;
            const char *err = cursor_first(&c, &db, root);
            for (; err == NULL && !cursor_eof(&c); err = cursor_next(&c)) {
                if ((err = cursor_row(&c, &r)) != NULL) break;
                sum += (unsigned long long)r.rowid + r.len;
            }
            cursor_close(&c);
            if (err) return 1;
        }
        times[round] = now_ms() - start;
    }
    qsort(times, rounds, sizeof times[0], by_value);
    printf("%.4f %llu\n", times[rounds / 2], sum / rounds);
    db_close(&db);
    return 0;
}
'''


def scan_rows(at, where):
    import tempfile
    rows, sums = [], set()
    db = os.path.join(WORK, 'big.db')
    with tempfile.TemporaryDirectory() as tmp:
        exe = os.path.join(tmp, 'scan')
        src = os.path.join(tmp, 'scan.c')
        open(src, 'w').write(SCAN_DRIVER)
        files = [os.path.join(ROOT, 'src', f) for f in ('btree.c', 'record.c', 'file.c', 'trace.c')]
        subprocess.run([os.environ.get('CC', 'cc'), '-std=c11', '-D_POSIX_C_SOURCE=200809L', '-O2', '-I', os.path.join(ROOT, 'src'),
                        '-o', exe, src, *files], check=True)
        for how, label in (('walk', 'the walk calls a function per page (push)'), ('cursor', 'the cursor is moved by the caller (pull)')):
            reads, read_bytes = traced([exe, db, how, '2', '1'])
            ms, total = run([exe, db, how, '2', '11']).split()
            sums.add(total)
            name = f'scan of big.db in one process, no printing: {label}'
            rows.append([at, *where, 5, name, os.path.getsize(db), 'minisql', ms, '', reads, read_bytes])
            print(f'{name:<34} {ms:>8} ms  reads {reads}')
    assert len(sums) == 1, 'the walk and the cursor saw different rows'
    return rows


def lookup_rows(at, where):
    import tempfile
    rows = []
    with tempfile.TemporaryDirectory() as tmp:
        exe = os.path.join(tmp, 'lookup')
        src = os.path.join(tmp, 'lookup.c')
        open(src, 'w').write(DRIVER)
        files = [os.path.join(ROOT, 'src', f) for f in ('schema.c', 'btree.c', 'record.c', 'file.c', 'trace.c')]
        subprocess.run([os.environ.get('CC', 'cc'), '-std=c11', '-D_POSIX_C_SOURCE=200809L', '-O2', '-I', os.path.join(ROOT, 'src'),
                        '-o', exe, src, *files], check=True)
        for k in LOOKUP_KS:
            # The hash table's comparisons, from the trace of one round of lookups.
            out = subprocess.run([exe, str(k), str(LOOKUPS), 'count'], capture_output=True, text=True,
                                 env={**os.environ, 'MINISQL_TRACE': '1'})
            finds = [json.loads(line) for line in out.stderr.splitlines() if '"find"' in line]
            hashed = sum(e['compared'] for e in finds) / len(finds)
            for how in ('linear', 'hash'):
                ms, compared = run([exe, str(k), str(LOOKUPS), how]).split()
                per = float(compared) if how == 'linear' else hashed
                label = 'linear search' if how == 'linear' else 'hash table'
                name = f'{LOOKUPS:,} lookups by name in one process, k = {k:,}: {label}, {per:.2f} names compared each'
                row = [at, *where, 4, name, '', 'minisql', ms, '', '', '']
                rows.append(row)
                print(f'{name:<34} {ms:>8} ms')
    return rows


def run(cmd, **kw):
    return subprocess.run(cmd, capture_output=True, text=True, **kw).stdout.strip()


def tag():
    """The newest minisql tag, if src/ and the Makefile are exactly as tagged; else that tag and "-dirty".
    MINISQL_TAG names the tag the code is about to get, when the timings are committed with it."""
    if os.environ.get('MINISQL_TAG'):
        return os.environ['MINISQL_TAG']
    tags = run(['git', 'tag', '--list', 'minisql-*', '--sort=-version:refname'], cwd=ROOT).split()
    if not tags:
        return 'untagged'
    same = subprocess.run(['git', 'diff', '--quiet', tags[0], '--', 'src', 'Makefile'], cwd=ROOT).returncode == 0
    return tags[0] + ('' if same else '-dirty')


def machine():
    if sys.platform == 'darwin':
        cpu = run(['sysctl', '-n', 'machdep.cpu.brand_string'])
        mem = int(run(['sysctl', '-n', 'hw.memsize']) or 0)
        return f'{cpu}, {mem / 2**30:.0f} GiB'
    return platform.machine()


def os_name():
    if sys.platform == 'darwin':
        return 'macOS ' + run(['sw_vers', '-productVersion'])
    return f'{platform.system()} {platform.release()}'


def compiler():
    return (run([os.environ.get('CC', 'cc'), '--version']).splitlines() or ['unknown'])[0]


def sqlite3_version():
    # "3.51.0 2025-06-12 ... aapl (64-bit)": Apple's builds end their source id in "apl".
    parts = run(['sqlite3', '-version']).split()
    if not parts:
        return 'unknown'
    apple = any(p.endswith('apl') for p in parts[1:])
    return parts[0] + (' (Apple build)' if apple else '')


def median_ms(cmd):
    times = []
    for _ in range(RUNS):
        start = time.perf_counter()
        subprocess.run(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        times.append((time.perf_counter() - start) * 1000)
    return statistics.median(times)


def peak_kib(cmd):
    out = subprocess.run(['/usr/bin/time', '-l', *cmd], stdout=subprocess.DEVNULL, stderr=subprocess.PIPE, text=True)
    for line in out.stderr.splitlines():
        if 'maximum resident set size' in line:
            return int(line.split()[0]) // 1024  # bytes on macOS
    return ''


def traced(cmd):
    out = subprocess.run(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE, text=True, env={**os.environ, 'MINISQL_TRACE': '1'})
    events = [json.loads(line) for line in out.stderr.splitlines() if line.startswith('{')]
    reads = [e for e in events if e.get('op') == 'read']
    return len(reads), sum(e['bytes'] for e in reads)


def main():
    path = os.path.join(HERE, 'results.csv')
    old = []
    if os.path.exists(path):
        with open(path, newline='') as f:
            old = list(csv.reader(f))
    keep = old[1:] if old and old[0] == HEADER else []  # rows in an older layout are dropped
    at = datetime.datetime.now().strftime('%Y-%m-%d %H:%M')
    where = [tag(), machine(), os_name(), compiler(), sqlite3_version()]
    print(' · '.join(where))
    rows = []
    for lesson, name, fixture, mine, theirs in WORKLOADS:
        db = [os.path.join(WORK, fixture)] if fixture else []
        size = os.path.getsize(db[0]) if fixture else ''
        for program, cmd in (('minisql', [os.path.join(ROOT, 'minisql'), *db, *mine]), ('sqlite3', ['sqlite3', *db, *theirs])):
            reads, read_bytes = traced(cmd) if program == 'minisql' else ('', '')
            row = [at, *where, lesson, name, size, program, f'{median_ms(cmd):.2f}', peak_kib(cmd), reads, read_bytes]
            rows.append(row)
            print(f'{name:<34} {program:<8} {row[10]:>8} ms  {row[11]:>7} KiB' + (f'  reads {reads} ({read_bytes} bytes)' if reads != '' else ''))
    rows += lookup_rows(at, where)
    rows += scan_rows(at, where)
    with open(path, 'w', newline='') as f:
        out = csv.writer(f, lineterminator='\n')
        out.writerow(HEADER)
        out.writerows(keep + rows)
    if not rows:
        print('no workloads yet')


if __name__ == '__main__':
    sys.exit(main())
