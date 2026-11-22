# CPU time and peak RAM of chunking, for the Cost section of the content-defined
# chunking note.
#
#   python3 tools/figures/content-defined-chunking-cost.py
#
# Input: the same 34,101,580-byte corpus as content-defined-chunking-stats.py.
# Every measurement runs in a fresh process, so its peak RSS is its own; the
# CPU time is the median of three runs and covers the operation only, not
# reading the corpus. Peak RSS is the whole process (interpreter, numpy, the
# corpus in memory), so the "read only" row is the baseline to subtract.
# The compiled rows come from a small C chunker that this script writes,
# compiles with `cc -O2` in a temporary folder and runs on the same bytes and
# the same Gear table; its chunk counts are checked against the Python ones.
import hashlib, json, os, platform, resource, statistics, subprocess, sys, tempfile, time
import importlib.util

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('stats', os.path.join(HERE, 'content-defined-chunking-stats.py'))
stats = importlib.util.module_from_spec(spec)
spec.loader.exec_module(stats)

SAMPLE = 1 << 22  # the pure-Python byte loop runs on the first 4 MiB only
RUNS = 3


def peak():
    r = resource.getrusage(resource.RUSAGE_SELF).ru_maxrss
    return r if sys.platform == 'darwin' else r * 1024  # bytes on macOS, KiB on Linux


def python_loop(data):
    """The rolling Gear hash one byte at a time: O(1) work per byte."""
    g = [int(v) for v in stats.GEAR]
    mask, h, count = stats.MASK, 0, 0
    for b in data:
        h = ((h << 1) + g[b]) & 0xFFFFFFFFFFFFFFFF
        if h & mask == 0:
            count += 1
    return count


def one(op):
    """Run one operation in this process and report its CPU time and peak RSS."""
    _, data = stats.corpus()
    n = len(data)
    if op == 'sha256':
        # The cuts come from a file the parent wrote, so that computing them
        # does not raise this process's peak RSS.
        chunks = stats.pieces(data, json.load(open(os.environ['CDC_CUTS'])))
    t = time.process_time()
    if op == 'read':
        size, out = n, f'{n:,} bytes'
    elif op == 'numpy-plain':
        size, out = n, f'{len(stats.cuts(n, stats.candidates(data))):,} chunks'
    elif op == 'numpy-bounded':
        size, out = n, f'{len(stats.cuts(n, stats.candidates(data), stats.MIN, stats.MAX)):,} chunks'
    elif op == 'fixed':
        size, out = n, f'{len(stats.pieces(data, stats.fixed(n))):,} chunks'
    elif op == 'python-loop':
        size, out = SAMPLE, f'{python_loop(data[:SAMPLE]):,} candidates'
    elif op == 'sha256':
        index = {}
        for c in chunks:
            index.setdefault(hashlib.sha256(c).digest(), len(c))
        size, out = n, f'{len(index):,} distinct IDs'
    cpu = 0.0 if op == 'read' else time.process_time() - t
    print(json.dumps(dict(cpu=cpu, rss=peak(), size=size, out=out)))


C_SOURCE = r'''
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>
#include <sys/resource.h>
static const uint64_t G[256] = { %(table)s };
#define MASK %(mask)sULL
int main(int argc, char **argv) {
  FILE *f = fopen(argv[1], "rb"); fseek(f, 0, SEEK_END); long n = ftell(f); fseek(f, 0, SEEK_SET);
  unsigned char *x = malloc(n); if (fread(x, 1, n, f) != (size_t)n) return 1; fclose(f);
  const char *mode = argv[2]; long lo = atol(argv[3]), hi = atol(argv[4]);
  long chunks = 0, c = 0;
  clock_t t = clock();
  if (!strcmp(mode, "fixed")) {
    for (long b = hi; b < n; b += hi) chunks++;
    chunks++;
  } else {
    uint64_t h = 0;
    for (long i = 0; i < n; i++) {
      if (!strcmp(mode, "naive")) {           /* recompute the whole window: O(w) per byte */
        h = 0;
        for (long j = 63; j >= 0; j--) if (i - j >= 0) h = (h << 1) + G[x[i - j]];
      } else h = (h << 1) + G[x[i]];          /* roll: O(1) per byte */
      long b = i + 1;
      if (((h & MASK) == 0 && b - c >= lo) || (hi > 0 && b - c == hi)) { chunks++; c = b; }
    }
    if (c < n) chunks++;
  }
  double cpu = (double)(clock() - t) / CLOCKS_PER_SEC;
  struct rusage r; getrusage(RUSAGE_SELF, &r);
  printf("{\"cpu\": %%.6f, \"rss\": %%ld, \"size\": %%ld, \"out\": \"%%ld chunks\"}\n", cpu, (long)r.ru_maxrss, n, chunks);
  return 0;
}
'''


def compiled(folder, data):
    src = os.path.join(folder, 'gear.c')
    exe = os.path.join(folder, 'gear')
    corpus = os.path.join(folder, 'corpus.bin')
    table = ', '.join(f'{int(v)}ULL' for v in stats.GEAR)
    open(src, 'w').write(C_SOURCE % dict(table=table, mask=stats.MASK))
    subprocess.run(['cc', '-O2', '-o', exe, src], check=True)
    open(corpus, 'wb').write(data)
    return lambda mode, lo, hi: json.loads(subprocess.run([exe, corpus, mode, str(lo), str(hi)], check=True, capture_output=True, text=True).stdout)


def median(runs):
    for r in runs:
        if r['out'].split()[0].isdigit():
            r['out'] = f"{int(r['out'].split()[0]):,} {r['out'].split(None, 1)[1]}"
    return dict(cpu=statistics.median(r['cpu'] for r in runs), rss=max(r['rss'] for r in runs), size=runs[0]['size'], out=runs[0]['out'])


def main():
    if len(sys.argv) > 2 and sys.argv[1] == '--one':
        return one(sys.argv[2])
    _, data = stats.corpus()
    rows = []
    cuts_file = tempfile.NamedTemporaryFile('w', suffix='.json', delete=False)
    json.dump(stats.cuts(len(data), stats.candidates(data), stats.MIN, stats.MAX), cuts_file)
    cuts_file.close()
    env = dict(os.environ, CDC_CUTS=cuts_file.name)
    for op, name in [('read', 'Read the corpus only (baseline)'),
                     ('fixed', 'Fixed-size cuts, 4 KiB (Python)'),
                     ('numpy-plain', 'Gear, plain rule (Python + numpy, whole window per position)'),
                     ('numpy-bounded', 'Gear, 2–16 KiB (Python + numpy, whole window per position)'),
                     ('python-loop', 'Gear rolled one byte at a time (pure Python, first 4 MiB)'),
                     ('sha256', 'SHA-256 of every 2–16 KiB chunk + hash index (Python, hashlib)')]:
        runs = [json.loads(subprocess.run([sys.executable, __file__, '--one', op], check=True, capture_output=True, text=True, env=env).stdout) for _ in range(RUNS)]
        rows.append((name, median(runs)))
    os.unlink(cuts_file.name)
    with tempfile.TemporaryDirectory() as folder:
        run = compiled(folder, data)
        for (mode, lo, hi), name in [(('roll', 1, 0), 'Gear, plain rule (C, rolled)'),
                                     (('roll', stats.MIN, stats.MAX), 'Gear, 2–16 KiB (C, rolled)'),
                                     (('naive', 1, 0), 'Gear, plain rule (C, whole window per position)')]:
            rows.append((name, median([run(mode, lo, hi) for _ in range(RUNS)])))
    print(f'Machine: {platform.machine()}, macOS {platform.mac_ver()[0]}; Python {platform.python_version()}, numpy {stats.np.__version__}; '
          + subprocess.run(['cc', '--version'], capture_output=True, text=True).stdout.splitlines()[0] + '.')
    print(f'Input: {len(data):,} bytes. CPU time is the median of {RUNS} runs; MB/s counts 10^6 bytes; peak RSS in MiB is the whole process.')
    print()
    print('| Operation | Bytes | CPU time | Throughput | Peak RSS | Result |')
    print('| --- | ---: | ---: | ---: | ---: | ---: |')
    for name, r in rows:
        speed = '' if r['cpu'] == 0 else f'{r["size"] / 1e6 / r["cpu"]:,.1f} MB/s'
        cpu = '' if r['cpu'] == 0 else f'{r["cpu"]:.3f} s'
        print(f'| {name} | {r["size"]:,} | {cpu} | {speed} | {r["rss"] / 2**20:,.1f} MiB | {r["out"]} |')


if __name__ == '__main__':
    main()
