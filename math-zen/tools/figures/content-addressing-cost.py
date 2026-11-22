# Measured CPU time and peak memory for the Cost section of the content addressing note.
#
#   python3 tools/figures/content-addressing-cost.py
#
# Each measurement runs in its own Python child process, so its peak resident
# memory (getrusage ru_maxrss: bytes on macOS, KiB on Linux) is its own. A child
# first builds its input deterministically and records the peak so far, then runs
# the operation and records the peak again; "extra" is the difference. Times are
# CPU seconds (time.process_time) and wall seconds (time.perf_counter). Each
# child runs its operation once; the child is run three times and the fastest
# run is reported, with the largest peak of the three.
#
#   hash      SHA-256 (hashlib) of 100,000 objects of 1 KiB, and of 1,000 of 64 KiB
#   put-dict  put 100,000 objects of 1 KiB (90,000 distinct) into a dict: ID -> bytes
#   get-dict  get all 100,000 back and check each against its ID
#   put-sql   the same puts into an in-memory SQLite table, with a B-tree index on the ID
#   get-sql   the same gets from it
#   merkle    a tree of fanout 16 and depth 3 (4,096 files of 1 KiB, 273 directories):
#             build it, update one file 1,000 times, verify the whole snapshot
#   fsync     write 4 KiB to a file in the temp folder and flush it, 200 times:
#             os.fsync, and F_FULLFSYNC where the system has it (macOS)
import hashlib, json, os, platform, random, resource, sqlite3, statistics, subprocess, sys, tempfile, time

N_OBJ, N_DISTINCT, SIZE = 100_000, 90_000, 1024
K, H = 16, 3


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


def timed(fn, runs=1):
    best = None
    for _ in range(runs):
        state = fn.__dict__.get('setup', lambda: None)()
        c0, w0 = time.process_time(), time.perf_counter()
        result = fn(state)
        c1, w1 = time.process_time(), time.perf_counter()
        if best is None or c1 - c0 < best[0]:
            best = (c1 - c0, w1 - w0, result)
    return best


H256 = lambda b: hashlib.sha256(b).digest()


def child(name):
    out = {}
    if name == 'hash':
        objs = objects()
        big = [random.Random(2).randbytes(65536) for _ in range(1000)]
        base = peak()
        cpu, wall, _ = timed(lambda s: [H256(o) for o in objs])
        out['1 KiB'] = dict(cpu=cpu, wall=wall, ops=N_OBJ)
        cpu, wall, _ = timed(lambda s: [H256(o) for o in big])
        out['64 KiB'] = dict(cpu=cpu, wall=wall, ops=1000)
    elif name in ('put-dict', 'get-dict'):
        objs = objects()
        base = peak()
        def put(s):
            store = {}
            ids = []
            for o in objs:
                k = H256(o)
                if k not in store: store[k] = o
                ids.append(k)
            return store, ids
        if name == 'put-dict':
            cpu, wall, (store, ids) = timed(put)
            out['put'] = dict(cpu=cpu, wall=wall, ops=N_OBJ, stored=len(store))
        else:
            store, ids = put(None)
            base = peak()
            def get(s):
                for k in ids:
                    y = store[k]
                    if H256(y) != k: raise ValueError('corrupt')
            cpu, wall, _ = timed(get)
            out['get'] = dict(cpu=cpu, wall=wall, ops=N_OBJ)
    elif name in ('put-sql', 'get-sql'):
        objs = objects()
        base = peak()
        def put(s):
            db = sqlite3.connect(':memory:')
            db.execute('CREATE TABLE objects (id BLOB PRIMARY KEY, bytes BLOB NOT NULL)')
            ids = []
            with db:
                for o in objs:
                    k = H256(o)
                    db.execute('INSERT OR IGNORE INTO objects VALUES (?, ?)', (k, o))
                    ids.append(k)
            return db, ids
        if name == 'put-sql':
            cpu, wall, (db, ids) = timed(put)
            out['put'] = dict(cpu=cpu, wall=wall, ops=N_OBJ, stored=db.execute('SELECT count(*) FROM objects').fetchone()[0])
        else:
            db, ids = put(None)
            base = peak()
            def get(s):
                cur = db.cursor()
                for k in ids:
                    (y,) = cur.execute('SELECT bytes FROM objects WHERE id = ?', (k,)).fetchone()
                    if H256(y) != k: raise ValueError('corrupt')
            cpu, wall, _ = timed(get)
            out['get'] = dict(cpu=cpu, wall=wall, ops=N_OBJ)
    elif name == 'merkle':
        rng = random.Random(3)
        leaves = [rng.randbytes(SIZE) for _ in range(K ** H)]
        base = peak()
        def encode_dir(children):  # children: list of 32-byte IDs, named 0..K-1
            return b'dir\0' + b''.join(b'%x\0' % i + c for i, c in enumerate(children))
        def build(s):
            store = {}
            level = []
            for leaf in leaves:
                k = H256(b'file\0' + leaf); store[k] = b'file\0' + leaf; level.append(k)
            while len(level) > 1:
                nxt = []
                for i in range(0, len(level), K):
                    d = encode_dir(level[i:i + K]); k = H256(d); store[k] = d; nxt.append(k)
                level = nxt
            return store, level[0]
        cpu, wall, (store, root) = timed(build)
        out['build'] = dict(cpu=cpu, wall=wall, ops=1, objects=len(store))
        # one tree kept as lists of child IDs per level, to update paths in place
        def levels():
            lv = [[H256(b'file\0' + leaf) for leaf in leaves]]
            while len(lv[-1]) > 1:
                lv.append([H256(encode_dir(lv[-1][i:i + K])) for i in range(0, len(lv[-1]), K)])
            return lv
        def update(lv):
            for t in range(1000):
                i = (t * 2654435761) % (K ** H)
                k = H256(b'file\0' + leaves[i][:-8] + t.to_bytes(8, 'big')); store[k] = None; lv[0][i] = k
                for h in range(1, H + 1):
                    i //= K
                    d = encode_dir(lv[h - 1][i * K:(i + 1) * K]); k = H256(d); store[k] = None; lv[h][i] = k
        update.setup = levels
        cpu, wall, _ = timed(update)
        out['update'] = dict(cpu=cpu, wall=wall, ops=1000, hashes_per_update=H + 1)
        store, root = build(None)
        def verify(s):
            seen = 0
            stack = [root]
            while stack:
                k = stack.pop(); y = store[k]; seen += 1
                if H256(y) != k: raise ValueError('corrupt')
                if y.startswith(b'dir\0'):
                    body = y[4:]
                    j = 0
                    while j < len(body):
                        z = body.index(b'\0', j); stack.append(body[z + 1:z + 33]); j = z + 33
            return seen
        cpu, wall, seen = timed(verify)
        out['verify'] = dict(cpu=cpu, wall=wall, ops=1, objects=seen)
    elif name == 'fsync':
        base = peak()
        fd, path = tempfile.mkstemp()
        try:
            block = os.urandom(4096)
            for label, flush in [('fsync', os.fsync)] + ([('F_FULLFSYNC', lambda f: __import__('fcntl').fcntl(f, __import__('fcntl').F_FULLFSYNC))] if hasattr(__import__('fcntl'), 'F_FULLFSYNC') else []):
                times = []
                for _ in range(200):
                    os.write(fd, block)
                    w0 = time.perf_counter(); flush(fd); times.append(time.perf_counter() - w0)
                out[label] = dict(median=statistics.median(times), ops=200)
        finally:
            os.close(fd); os.unlink(path)
    out['_peak'] = peak(); out['_base'] = base
    print(json.dumps(out))


def run(name, times=3):
    runs = []
    for _ in range(times):
        res = subprocess.run([sys.executable, os.path.abspath(__file__), '--child', name], check=True, capture_output=True, text=True)
        runs.append(json.loads(res.stdout))
    best = {}
    for op in runs[0]:
        if op.startswith('_'): best[op] = max(r[op] for r in runs)
        elif 'cpu' in runs[0][op]: best[op] = min((r[op] for r in runs), key=lambda m: m['cpu'])
        else: best[op] = min((r[op] for r in runs), key=lambda m: m['median'])
    best['_extra'] = max(r['_peak'] - r['_base'] for r in runs)
    return best


def us(sec, ops): return f'{sec / ops * 1e6:.2f} µs' if sec / ops < 1e-3 else f'{sec / ops * 1e3:.2f} ms'
def mb(b): return f'{b / 1e6:.1f} MB'


if __name__ == '__main__':
    if '--child' in sys.argv:
        child(sys.argv[sys.argv.index('--child') + 1]); sys.exit()
    cpu = subprocess.run(['sysctl', '-n', 'machdep.cpu.brand_string'], capture_output=True, text=True).stdout.strip() or platform.processor()
    print(f'{cpu}, {platform.system()} {platform.mac_ver()[0] or platform.release()}, Python {platform.python_version()}, '
          f'hashlib SHA-256 ({__import__("ssl").OPENSSL_VERSION}), SQLite {sqlite3.sqlite_version}.')
    print(f'Objects: {N_OBJ:,} of {SIZE} bytes, {N_DISTINCT:,} distinct. Tree: fanout {K}, depth {H}, {K ** H:,} files of {SIZE} bytes.')
    print('Each child process runs once, three times; fastest CPU time and largest peak RSS reported. Peak = peak RSS of the child; extra = growth of the peak during the operation.\n')
    print('| Measurement | Operations | CPU total | CPU per operation | Wall total | Peak RSS | Extra RSS |')
    print('| --- | --- | --- | --- | --- | --- | --- |')
    notes = []
    for name in ['hash', 'put-dict', 'get-dict', 'put-sql', 'get-sql', 'merkle']:
        r = run(name)
        p, b, x = r.pop('_peak'), r.pop('_base'), r.pop('_extra')
        for op, m in r.items():
            label = {'hash': f'SHA-256 of {op}', 'put-dict': 'put, dict index', 'get-dict': 'get + verify, dict index',
                     'put-sql': 'put, SQLite B-tree index', 'get-sql': 'get + verify, SQLite B-tree index',
                     'merkle': {'build': 'Merkle: build the tree', 'update': 'Merkle: update one file', 'verify': 'Merkle: verify the snapshot'}.get(op)}[name]
            extra = {k: v for k, v in m.items() if k not in ('cpu', 'wall', 'ops')}
            print(f'| {label} | {m["ops"]:,} | {m["cpu"]:.3f} s | {us(m["cpu"], m["ops"])} | {m["wall"]:.3f} s | {mb(p)} | {mb(x)} |')
            if extra: notes.append(f'{label}: {extra}')
    print()
    for line in notes: print(line)
    r = run('fsync')
    r.pop('_peak'); r.pop('_base'); r.pop('_extra')
    print()
    for label, m in r.items():
        print(f'{label} after a 4 KiB write, median of {m["ops"]}: {m["median"] * 1e6:.0f} µs')
