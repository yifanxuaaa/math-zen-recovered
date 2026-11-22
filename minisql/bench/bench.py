"""Times minisql against sqlite3 on the same files and appends the results to results.csv.

Each workload runs the same command through both programs. A run is one process, so the
times include starting it; the first workload only starts each program and exits (minisql
with no arguments prints its usage, sqlite3 -version its version), so it can be subtracted.
For each workload and program: the median of RUNS runs (wall time), the peak memory of one
run (maximum resident set size from /usr/bin/time -l, in KiB), and, for minisql, the file
reads and bytes counted by MINISQL_TRACE. Each row also names the machine, the OS, the
compiler and the sqlite3 version, so a page can say where its numbers come from.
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
]


def run(cmd, **kw):
    return subprocess.run(cmd, capture_output=True, text=True, **kw).stdout.strip()


def tag():
    """The newest minisql tag, if src/ and the Makefile are exactly as tagged; else that tag and "-dirty"."""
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
    with open(path, 'w', newline='') as f:
        out = csv.writer(f, lineterminator='\n')
        out.writerow(HEADER)
        out.writerows(keep + rows)
    if not rows:
        print('no workloads yet')


if __name__ == '__main__':
    sys.exit(main())
