# CPU time and peak RAM of the Delta Encoding note's encoder and decoder.
#
#   python3 tools/figures/delta-encoding-cost.py
#
# prints the Markdown table that the note's Cost section quotes. Each measurement
# runs in a fresh Python process, so its peak resident set size (ru_maxrss, bytes
# on macOS) belongs to that one operation; "inputs" is the peak right after the
# process has its inputs in memory, before the timed operation. CPU time is
# time.process_time() around the operation alone; a fast operation is
# repeated until the repeats take at least 0.2 s of CPU, and the mean per run is
# reported. The encoder and decoder are the ones in delta-encoding-stats.py (pure Python), so the numbers show relative cost,
# not the speed of a production delta tool.
#
# Inputs, all deterministic:
#   22 KB   find-peace-in-math/archive/ai-study-note/math.md at commit a282b44
#   1 MB    seeded random text (26 letters and spaces), 1,048,576 bytes
#   16 MB   the same generator, 16,777,216 bytes
# and two targets for each: the base with 16 bytes overwritten in the middle
# ("small change"), and an unrelated text of the same length ("unrelated").
import importlib.util, json, os, pickle, platform, random, resource, subprocess, sys, tempfile, time
from pathlib import Path

HERE = Path(__file__).resolve()
spec = importlib.util.spec_from_file_location('stats', HERE.with_name('delta-encoding-stats.py'))
stats = importlib.util.module_from_spec(spec); spec.loader.exec_module(stats)

ALPHABET = bytes(b'abcdefghijklmnopqrstuvwxyz      '[i % 32] for i in range(256))

def text(n, seed):
    return random.Random(seed).randbytes(n).translate(ALPHABET)

def inputs(size, edit):
    base = stats.show(stats.A, 'find-peace-in-math/archive/ai-study-note/math.md') if size == '22 KB' else text({'1 MB': 1 << 20, '16 MB': 1 << 24}[size], 1)
    if edit == 'small change':
        mid = len(base) // 2
        return base, base[:mid] + text(16, 2) + base[mid + 16:]
    return base, text(len(base), 3)

def peak(): return resource.getrusage(resource.RUSAGE_SELF).ru_maxrss  # bytes on macOS

def timed(work):
    runs, total, result = 0, 0.0, None
    while total < 0.2:
        result = None  # free the last result before the next run
        t = time.process_time(); result = work(); total += time.process_time() - t; runs += 1
    return result, total / runs

def child(op, size, edit, scratch):
    base, target = inputs(size, edit)
    if op == 'encode':
        before = peak()
        program, cpu = timed(lambda: stats.encode(base, target))
        with open(scratch, 'wb') as f: pickle.dump(program, f)
        return dict(cpu=cpu, peak=peak(), inputs=before, bytes=len(target), delta=stats.size(program))
    with open(scratch, 'rb') as f: program = pickle.load(f)
    del target
    before = peak()
    out, cpu = timed(lambda: stats.apply(base, program))
    return dict(cpu=cpu, peak=peak(), inputs=before, bytes=len(out))

def mb(x): return f'{x / 1e6:,.1f}'

if __name__ == '__main__':
    if len(sys.argv) > 1:
        print(json.dumps(child(*sys.argv[1:5]))); sys.exit()
    print(f'Machine: {platform.machine()}, macOS {platform.mac_ver()[0]}, Python {platform.python_version()}\n')
    rows = []
    with tempfile.TemporaryDirectory() as tmp:
        for size in ('22 KB', '1 MB', '16 MB'):
            for edit in ('small change', 'unrelated'):
                scratch = os.path.join(tmp, 'program.pickle')
                run = lambda op: json.loads(subprocess.run([sys.executable, str(HERE), op, size, edit, scratch], check=True, capture_output=True, text=True).stdout)
                e = run('encode'); a = run('apply')
                rows.append((size, edit, e, a))
    print('| Input | Target | Delta size | Encode CPU | Encode MB/s | Peak RAM | RAM with inputs only |')
    print('| --- | --- | ---: | ---: | ---: | ---: | ---: |')
    for size, edit, e, a in rows:
        print(f'| {size} | {edit} | {e["delta"]:,} | {e["cpu"]:.4f} s | {mb(e["bytes"] / e["cpu"])} | {mb(e["peak"])} MB | {mb(e["inputs"])} MB |')
    print()
    print('| Input | Target | Apply CPU | Apply MB/s | Peak RAM | RAM with inputs only |')
    print('| --- | --- | ---: | ---: | ---: | ---: |')
    for size, edit, e, a in rows:
        print(f'| {size} | {edit} | {1000 * a["cpu"]:.3f} ms | {mb(a["bytes"] / a["cpu"]).split(".")[0]} | {mb(a["peak"])} MB | {mb(a["inputs"])} MB |')
