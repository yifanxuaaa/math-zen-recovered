"""Times minisql against sqlite3 on the same files and appends the results to results.csv.

Each workload runs the same command through both programs. A run is one process, so the
times include starting it. For each workload and program: the median of RUNS runs, the
peak memory of one run (from /usr/bin/time -l), and, for minisql, the bytes and file reads
counted by MINISQL_TRACE.
"""
import csv, datetime, json, os, statistics, subprocess, sys, time

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
WORK = os.path.join(os.environ.get('TMPDIR', '/tmp'), 'minisql', 'fixtures')
RUNS = 51

# (lesson, workload name, fixture, minisql arguments, sqlite3 arguments)
WORKLOADS = [
    (1, '.dbinfo, 8 KB file', 'basic.db', ['.dbinfo'], ['.dbinfo']),
    (1, '.dbinfo, 45 MB file', 'big.db', ['.dbinfo'], ['.dbinfo']),
]


def tag():
    """The minisql tag the code was built from, and "-dirty" if src/ or the Makefile changed since."""
    out = subprocess.run(['git', 'describe', '--tags', '--match', 'minisql-*'], cwd=ROOT, capture_output=True, text=True)
    changed = subprocess.run(['git', 'status', '--porcelain', '--', 'src', 'Makefile'], cwd=ROOT, capture_output=True, text=True)
    return (out.stdout.strip() or 'untagged') + ('-dirty' if changed.stdout.strip() else '')


def median_ms(cmd):
    times = []
    for _ in range(RUNS):
        start = time.perf_counter()
        subprocess.run(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True)
        times.append((time.perf_counter() - start) * 1000)
    return statistics.median(times)


def peak_kb(cmd):
    out = subprocess.run(['/usr/bin/time', '-l', *cmd], stdout=subprocess.DEVNULL, stderr=subprocess.PIPE, text=True)
    for line in out.stderr.splitlines():
        if 'maximum resident set size' in line:
            return int(line.split()[0]) // 1024
    return ''


def traced(cmd):
    out = subprocess.run(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE, text=True, env={**os.environ, 'MINISQL_TRACE': '1'})
    events = [json.loads(line) for line in out.stderr.splitlines() if line.startswith('{')]
    reads = [e for e in events if e.get('op') == 'read']
    return len(reads), sum(e['bytes'] for e in reads)


def main():
    path = os.path.join(HERE, 'results.csv')
    new = not os.path.exists(path) or os.path.getsize(path) == 0
    at = datetime.datetime.now().strftime('%Y-%m-%d %H:%M')
    version = tag()
    rows = []
    for lesson, name, fixture, mine, theirs in WORKLOADS:
        db = os.path.join(WORK, fixture)
        size = os.path.getsize(db)
        for program, cmd in (('minisql', [os.path.join(ROOT, 'minisql'), db, *mine]), ('sqlite3', ['sqlite3', db, *theirs])):
            reads, read_bytes = traced(cmd) if program == 'minisql' else ('', '')
            row = [at, version, lesson, name, size, program, f'{median_ms(cmd):.2f}', peak_kb(cmd), reads, read_bytes]
            rows.append(row)
            print(f'{name:<28} {program:<8} {row[6]:>8} ms  {row[7]:>7} KB  reads {reads} ({read_bytes} bytes)' if reads != '' else f'{name:<28} {program:<8} {row[6]:>8} ms  {row[7]:>7} KB')
    with open(path, 'a', newline='') as f:
        out = csv.writer(f, lineterminator='\n')
        if new:
            out.writerow(['date', 'tag', 'lesson', 'workload', 'file_bytes', 'program', 'median_ms', 'peak_kb', 'reads', 'read_bytes'])
        out.writerows(rows)
    if not rows:
        print('no workloads yet')


if __name__ == '__main__':
    sys.exit(main())
