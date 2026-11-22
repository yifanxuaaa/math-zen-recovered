# Measured CPU time and memory for the Cost section of the content addressing note.
#
#   python3 tools/figures/content-addressing-cost.py
#
# Each measurement runs in its own Python child process, three times. A child
# builds its input deterministically, records its peak resident memory so far
# (getrusage ru_maxrss: bytes on macOS, KiB on Linux), runs the operation once,
# and records the peak again; "extra RSS" is the growth of the peak during the
# operation, so it leaves out the inputs. Reported: the fastest CPU time
# (time.process_time) of the three runs and the largest extra RSS.
#
#   hash      SHA-256 (hashlib) of 100,000 objects of 1 KiB
#   put       put the same 100,000 objects (90,000 distinct) into a dict: ID -> bytes
#   get       get all 100,000 back and check each against its ID
#   update    in a Merkle tree of fanout 16 and depth 3 (4,096 files of 1 KiB),
#             edit one file and rewrite its path to the root, 1,000 times
#   fsync     write 4 KiB to a file in the temp folder and flush it, 200 times:
#             os.fsync, and F_FULLFSYNC where the system has it (macOS); median wall time
import hashlib, json, os, platform, random, resource, statistics, subprocess, sys, tempfile, time

N_OBJ, N_DISTINCT, SIZE = 100_000, 90_000, 1024
K, H = 16, 3
UPDATES = 1000
H256 = lambda b: hashlib.sha256(b).digest()


def peak():
    r = resource.getrusage(resource.RUSAGE_SELF).ru_maxrss
    return r if sys.platform == 'darwin' else r * 1024


def objects():
    """N_OBJ objects of SIZE bytes, N_DISTINCT of them distinct, in a fixed shuffled order"""
    rng = random.Random(1)
    distinct = [rng.randbytes(SIZE) for _ in range(N_DISTINCT)]
    out = distinct + [distinct[rng.randrange(N_DISTINCT)] for _ in range(N_OBJ - N_DISTINCT)]
    rng.shuffle(out)
    return out


def put_all(objs):
    store, ids = {}, []
    for o in objs:
        k = H256(o)
        if k not in store: store[k] = o  # the dict keeps a reference to the input bytes
        ids.append(k)
    return store, ids


def encode_dir(children):  # a directory of K children named 0 .. K-1
    return b'dir\0' + b''.join(b'%x\0' % i + c for i, c in enumerate(children))


def child(name):
    out = {}
    if name == 'hash':
        objs = objects()
        work, ops = (lambda: [H256(o) for o in objs]), N_OBJ
    elif name == 'put':
        objs = objects()
        work, ops = (lambda: put_all(objs)), N_OBJ
    elif name == 'get':
        store, ids = put_all(objects())
        def work():
            for k in ids:
                if H256(store[k]) != k: raise ValueError('corrupt')
        ops = N_OBJ
    elif name == 'update':
        rng = random.Random(3)
        leaves = [rng.randbytes(SIZE) for _ in range(K ** H)]
        store = {}
        levels = [[H256(b'file\0' + leaf) for leaf in leaves]]
        while len(levels[-1]) > 1:
            levels.append([H256(encode_dir(levels[-1][i:i + K])) for i in range(0, len(levels[-1]), K)])
        def work():
            for t in range(UPDATES):
                i = (t * 2654435761) % (K ** H)
                body = b'file\0' + leaves[i][:-8] + t.to_bytes(8, 'big')
                k = H256(body); store[k] = body; levels[0][i] = k
                for h in range(1, H + 1):
                    i //= K
                    d = encode_dir(levels[h - 1][i * K:(i + 1) * K]); k = H256(d); store[k] = d; levels[h][i] = k
        ops = UPDATES
    elif name == 'fsync':
        import fcntl
        fd, path = tempfile.mkstemp()
        try:
            block = os.urandom(4096)
            flushes = [('fsync', os.fsync)]
            if hasattr(fcntl, 'F_FULLFSYNC'): flushes.append(('F_FULLFSYNC', lambda f: fcntl.fcntl(f, fcntl.F_FULLFSYNC)))
            for label, flush in flushes:
                times = []
                for _ in range(200):
                    os.write(fd, block)
                    w0 = time.perf_counter(); flush(fd); times.append(time.perf_counter() - w0)
                out[label] = statistics.median(times)
        finally:
            os.close(fd); os.unlink(path)
        print(json.dumps(out)); return
    base = peak()
    c0 = time.process_time(); work(); cpu = time.process_time() - c0
    print(json.dumps(dict(cpu=cpu, ops=ops, extra=peak() - base)))


def run(name, times=3):
    return [json.loads(subprocess.run([sys.executable, os.path.abspath(__file__), '--child', name],
                                      check=True, capture_output=True, text=True).stdout) for _ in range(times)]


if __name__ == '__main__':
    if '--child' in sys.argv:
        child(sys.argv[sys.argv.index('--child') + 1]); sys.exit()
    cpu = subprocess.run(['sysctl', '-n', 'machdep.cpu.brand_string'], capture_output=True, text=True).stdout.strip() or platform.processor()
    print(f'{cpu}, {platform.system()} {platform.mac_ver()[0] or platform.release()}, Python {platform.python_version()}, '
          f'hashlib SHA-256 ({__import__("ssl").OPENSSL_VERSION}).')
    print(f'{N_OBJ:,} objects of {SIZE} bytes, {N_DISTINCT:,} distinct; tree of fanout {K}, depth {H}, {K ** H:,} files of {SIZE} bytes.')
    print('Fastest CPU time of 3 child processes; extra RSS = largest growth of peak RSS during the operation.\n')
    print('| Operation | Operations | CPU per operation | Extra RSS |')
    print('| --- | --- | --- | --- |')
    for name, label in [('hash', 'SHA-256 of 1 KiB'), ('put', 'put 1 KiB, dict index'), ('get', 'get and verify 1 KiB, dict index'),
                        ('update', 'Merkle update: one file and its path')]:
        rs = run(name)
        best = min(rs, key=lambda r: r['cpu'])
        print(f'| {label} | {best["ops"]:,} | {best["cpu"] / best["ops"] * 1e6:.2f} µs | {max(r["extra"] for r in rs) / 1e6:.1f} MB |')
    print()
    for label, med in run('fsync', 1)[0].items():
        print(f'{label} after a 4 KiB write, median of 200: {med * 1e6:.0f} µs')
