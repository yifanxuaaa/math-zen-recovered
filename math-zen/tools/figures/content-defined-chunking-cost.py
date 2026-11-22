# CPU time and peak RAM of chunking, for the Cost section of the content-defined
# chunking note.
#
#   python3 tools/figures/content-defined-chunking-cost.py
#
# Input: the same 34,101,580-byte corpus as content-defined-chunking-stats.py.
# The script writes a small C chunker (the Gear hash and table of the stats
# script, top 12 bits as the mask, 2 KiB minimum, 16 KiB maximum), compiles it
# with `cc -O2` in a temporary folder and runs it three ways:
#   roll   the hash rolled one byte at a time, O(1) per byte;
#   naive  every window's hash recomputed from its 64 bytes, O(w) per byte;
#   sha    roll, plus SHA-256 of every chunk (CommonCrypto on macOS).
# Each run is a fresh process. CPU time is clock() around the work only (not
# reading the file), the median of three runs; peak RSS is ru_maxrss of the
# whole process, which holds the corpus in memory. Chunk counts are checked
# against the Python chunker.
import json, os, platform, statistics, subprocess, sys, tempfile
import importlib.util

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('stats', os.path.join(HERE, 'content-defined-chunking-stats.py'))
stats = importlib.util.module_from_spec(spec)
spec.loader.exec_module(stats)
RUNS = 3

C_SOURCE = r'''
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>
#include <sys/resource.h>
#include <CommonCrypto/CommonDigest.h>
static const uint64_t G[256] = { %(table)s };
#define MASK %(mask)sULL
#define LO %(lo)d
#define HI %(hi)d
int main(int argc, char **argv) {
  FILE *f = fopen(argv[1], "rb"); fseek(f, 0, SEEK_END); long n = ftell(f); fseek(f, 0, SEEK_SET);
  unsigned char *x = malloc(n); if (fread(x, 1, n, f) != (size_t)n) return 1; fclose(f);
  int naive = !strcmp(argv[2], "naive"), sha = !strcmp(argv[2], "sha");
  long chunks = 0, c = 0; unsigned char digest[CC_SHA256_DIGEST_LENGTH]; unsigned check = 0;
  clock_t t = clock();
  uint64_t h = 0;
  for (long i = 0; i < n; i++) {
    if (naive) {                              /* recompute the whole window: O(w) per byte */
      h = 0;
      for (long j = 63; j >= 0; j--) if (i - j >= 0) h = (h << 1) + G[x[i - j]];
    } else h = (h << 1) + G[x[i]];            /* roll: O(1) per byte */
    long b = i + 1;
    if (((h & MASK) == 0 && b - c >= LO) || b - c == HI) {
      if (sha) { CC_SHA256(x + c, (CC_LONG)(b - c), digest); check ^= digest[0]; }
      chunks++; c = b;
    }
  }
  if (c < n) { if (sha) { CC_SHA256(x + c, (CC_LONG)(n - c), digest); check ^= digest[0]; } chunks++; }
  double cpu = (double)(clock() - t) / CLOCKS_PER_SEC;
  struct rusage r; getrusage(RUSAGE_SELF, &r);
  printf("{\"cpu\": %%.6f, \"rss\": %%ld, \"chunks\": %%ld, \"check\": %%u}\n", cpu, (long)r.ru_maxrss, chunks, check);
  return 0;
}
'''


def main():
    _, data = stats.corpus()
    n = len(data)
    expect = len(stats.cuts(n, stats.candidates(data), stats.MIN, stats.MAX))
    rows = []
    with tempfile.TemporaryDirectory() as folder:
        src, exe, corpus = (os.path.join(folder, name) for name in ('gear.c', 'gear', 'corpus.bin'))
        table = ', '.join(f'{int(v)}ULL' for v in stats.GEAR)
        open(src, 'w').write(C_SOURCE % dict(table=table, mask=stats.MASK, lo=stats.MIN, hi=stats.MAX))
        subprocess.run(['cc', '-O2', '-o', exe, src], check=True)
        open(corpus, 'wb').write(data)
        for mode, name in [('roll', 'Gear chunking, hash rolled (O(1) per byte)'),
                           ('naive', 'Gear chunking, each window recomputed (O(w) per byte)'),
                           ('sha', 'Gear chunking, rolled, + SHA-256 of every chunk')]:
            runs = [json.loads(subprocess.run([exe, corpus, mode], check=True, capture_output=True, text=True).stdout) for _ in range(RUNS)]
            assert all(r['chunks'] == expect for r in runs), (mode, runs[0]['chunks'], expect)
            rows.append((name, statistics.median(r['cpu'] for r in runs), max(r['rss'] for r in runs), runs[0]['chunks']))
    cc = subprocess.run(['cc', '--version'], capture_output=True, text=True).stdout.splitlines()[0]
    print(f'Machine: {platform.machine()}, macOS {platform.mac_ver()[0]}; {cc}, -O2. Input: {n:,} bytes '
          f'({n / 2**20:.1f} MiB), 2–16 KiB rule, {expect:,} chunks. CPU time: median of {RUNS} runs. MB/s counts 10^6 bytes.')
    print()
    print('| Operation (C) | CPU time | Throughput | Peak RSS |')
    print('| --- | ---: | ---: | ---: |')
    for name, cpu, rss, _ in rows:
        print(f'| {name} | {cpu:.3f} s | {n / 1e6 / cpu:,.1f} MB/s | {rss / 2**20:.1f} MiB |')


if __name__ == '__main__':
    sys.exit(main())
