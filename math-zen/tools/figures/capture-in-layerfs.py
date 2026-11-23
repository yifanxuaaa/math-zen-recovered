# Figures and numbers for "Capture: Sealing the Overlay While Writes Go On in LayerFS".
#
#   python3 tools/figures/capture-in-layerfs.py \
#       ../find-peace-in-math/notes/capture-in-layerfs/assets [--model]
#
# generations.svg  the three numbers that make the pages: installed, captured, active, and
#                  the view (installed, active] on a number line of generations.
# timeline.svg     the plain version of timeline.js: its last step on the success path.
# seal-cost.svg    bytes copied while writers are held: LayerFS's capture against a tar of
#                  the overlayfs upper directory, for three sizes of the story's big file.
# With --model it also prints every number the note quotes and the step data of
# timeline.js, then the model's CPU time and peak RSS.
#
# The model copies, at the level of rows and counters, LayerFS 2.0
# (layerfs_v2_0_0 at 8676948f10):
#   layerfs-overlay/src/lifetime/workspace.rs    open_workspace, dirty_counts, source_count
#   layerfs-overlay/src/namespace/inode.rs       settle: revision + 1, dirty counts, one ticket
#   layerfs-overlay/src/lifetime/tickets.rs      issue, attempted -> Pending | Last | Watched
#   layerfs-overlay/src/lifetime/generation.rs   capture_ready, capture, install_ready, install
#   layerfs-overlay/src/lifetime/composition.rs  resolve_failed_capture, fold_namespace
#   layerfs-overlay/src/maintenance/ready.rs     PAGE = 14 cells, 64 rows; Page::fit; maintain
#   layerfs-overlay/src/maintenance/garbage.rs   retire_generation, phases 0 to 4
#   layerfs-store-service/src/overlay/state.rs   behind_frontier, front (captures_waiting)
# Rows are dictionary entries; a "statement" is one SQL statement the code would run.
# The shapes of the story's rows (which rows each change writes) are illustrative and
# simplified (a create and its write drawn as one job); the algorithm over them is the
# code's. The model times nothing in LayerFS.
import bisect, json, math, os, resource, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from plot import Figure, INK, MUTED, RULE, PAPER

CELL_BYTES = 4096            # contract/types.rs
RUN_BYTES = 32 * 1024        # contract/types.rs
MASK_BYTES = CELL_BYTES // 8 # contract/types.rs, 512
PAGE_CELLS, PAGE_ROWS_STEP = 14, 64   # maintenance/ready.rs PAGE
PAGE_ROWS = 1024             # contract/types.rs, a captured-reader window
RECEIVE_SLOTS = 2            # layerfs-fuse/src/dispatch/types.rs
FOLD, RETIRE = 1, 3          # maintenance/ready.rs

# ---------- the model ----------


class Refused(Exception):
    pass


class Overlay:
    def __init__(self, base_root):
        # open_workspace: active 1, installed 0, revision 0
        self.s = dict(active=1, captured=None, captured_revision=None, installed=0, revision=0,
                      base_root=base_root, dirty_inodes=0, dirty_directory_entries=0,
                      base_readers=0, consolidating=None, closed=False)
        self.inodes = {}    # (serial, gen) -> True
        self.entries = {}   # (parent, name, gen) -> serial or None (a whiteout)
        self.data = {}      # (serial, gen, offset) -> stored bytes (data + mask)
        self.tickets = {}   # revision -> generation (tickets.rs `pending`)
        self.watched = False
        self.queue = {}     # (kind, 0, target) -> item dict (cleanup_task)
        self.statements = 0
        self.held_generations = set()   # generations a captured reader holds

    # tickets.rs
    def issue(self, revision, gen):
        self.tickets[revision] = gen

    def watch(self):
        pending = bool(self.tickets)
        self.watched |= pending
        return pending

    def attempted(self, revision):
        if revision not in self.tickets:
            raise Refused('Stale')
        del self.tickets[revision]
        if self.tickets:
            return 'Pending'
        if self.watched:
            self.watched = False
            return 'Watched'
        return 'Last'

    # inode.rs publish/settle: one job, its rows at the active generation
    def publish(self, inodes=(), names=(), data=()):
        g = self.s['active']
        added_i = added_n = 0
        for serial in inodes:
            if (serial, g) not in self.inodes:
                added_i += 1
            self.inodes[(serial, g)] = True
            self.statements += 1
        for parent, name, target in names:
            if (parent, name, g) not in self.entries:
                added_n += 1
            self.entries[(parent, name, g)] = target
            self.statements += 1
        for serial, offset, stored in data:
            self.data[(serial, g, offset)] = stored
            self.statements += 1
        self.s['dirty_inodes'] += added_i
        self.s['dirty_directory_entries'] += added_n
        self.s['revision'] += 1
        self.issue(self.s['revision'], g)
        return self.s['revision']

    # generation.rs
    def capture_ready(self):
        if self.s['captured'] is not None:
            raise Refused('CaptureInFlight')
        if self.s['consolidating'] is not None:
            return False
        return not self.watch()

    def capture(self):
        s = self.s
        if s['captured'] is not None:
            raise Refused('CaptureInFlight')
        if s['consolidating'] is not None:
            raise Refused('Consolidating')
        if self.tickets:
            raise Refused('ReplyAttemptsPending')
        before = self.statements
        cap = dict(generation=s['active'], revision=s['revision'], base_root=s['base_root'])
        s['captured'] = s['active']
        s['captured_revision'] = s['revision']
        s['active'] += 1
        s['dirty_inodes'] = s['dirty_directory_entries'] = 0
        assert self.statements == before   # no SQL: a job that writes nothing begins nothing
        return cap

    def checked(self, cap):
        s = self.s
        if (s['captured'] != cap['generation'] or s['captured_revision'] != cap['revision']
                or s['base_root'] != cap['base_root']):
            raise Refused('Stale')

    def install_ready(self, cap):
        self.checked(cap)
        return self.s['base_readers'] == 0

    def enqueue(self, kind, target):
        self.queue.setdefault((kind, 0, target), dict(kind=kind, target=target, phase=0, cursor=0, aux=-1, name=b''))
        self.statements += 1

    def install(self, cap, root):
        if not self.install_ready(cap):
            raise Refused('BaseSourcesPending')
        s = self.s
        s['base_root'] = root
        s['installed'] = cap['generation']
        s['captured'] = s['captured_revision'] = None
        self.enqueue(RETIRE, cap['generation'])

    # composition.rs
    def resolve_failed_capture(self, cap):
        self.checked(cap)
        s = self.s
        s['consolidating'] = s['captured']
        s['captured'] = s['captured_revision'] = None
        self.enqueue(FOLD, cap['generation'])

    # ready.rs maintain: one step, ready rows in key order
    def maintain(self):
        if not self.queue:
            return None
        key = min(self.queue)
        item = self.queue[key]
        if item['kind'] in (FOLD, RETIRE) and item['target'] in self.held_generations:
            return ('held', 0)
        if item['kind'] == FOLD:
            return ('FOLD',) + self.fold_step(item)
        return ('RETIRE',) + self.retire_step(item)

    def keys(self, item, table, sel, key):
        """The generation's keys of one table, sorted: the indexed seek the code does.
        A target generation gains no rows while it is maintained, so one sorted
        snapshot per item and table stays exact; deleted keys are skipped."""
        cache = item.setdefault('keys', {})
        if table not in cache:
            cache[table] = sorted((key(k), k) for k in getattr(self, table) if sel(k))
        return cache[table]

    def after(self, item, table, sel, key, cursor, limit):
        rows = self.keys(item, table, sel, key)
        j = bisect.bisect_right(rows, (cursor, (float('inf'),)))
        out = []
        store = getattr(self, table)
        while j < len(rows) and len(out) < limit:
            if rows[j][1] in store:
                out.append(rows[j][1])
            j += 1
        return out

    def finish(self, item):
        del self.queue[(item['kind'], 0, item['target'])]

    # garbage.rs retire_generation
    def retire_step(self, item):
        g, phase = item['target'], item['phase']
        if phase == 0:
            rows = self.after(item, 'data', lambda k: k[1] == g, lambda k: (k[0], k[2]), (item['cursor'], item['aux']), 14)
            n = cells = 0
            for k in rows:   # Page::fit
                held = max(self.data[k] // CELL_BYTES, 1)
                if n == PAGE_ROWS_STEP or cells + held > PAGE_CELLS:
                    break
                n += 1
                cells += held
            for k in rows[:n]:
                del self.data[k]
            if n:
                item['cursor'], item['aux'] = rows[n - 1][0], rows[n - 1][2]
            count = n
        elif phase == 1:
            count = 0      # no shrink staircase rows in the story
        elif phase == 2:
            rows = self.after(item, 'entries', lambda k: k[2] == g, lambda k: (k[0], k[1]), (item['cursor'], item['name']), 64)
            for k in rows:
                del self.entries[k]
            if rows:
                item['cursor'], item['name'] = rows[-1][0], rows[-1][1]
            count = len(rows)
        elif phase == 3:
            rows = self.after(item, 'inodes', lambda k: k[1] == g, lambda k: (k[0],), (item['cursor'],), 64)
            for k in rows:
                del self.inodes[k]
            if rows:
                item['cursor'] = rows[-1][0]
            count = len(rows)
        else:              # phase 4 only when pieces were ever written: none here
            self.finish(item)
            return (0, True)
        if count == 0:
            item.update(phase=phase + 1, cursor=0, aux=-1, name=b'')
        return (count, False)

    # composition.rs fold_namespace: one name, one cell or one inode a step
    def fold_step(self, item):
        g, a = item['target'], self.s['active']
        if item['phase'] == 0:
            rows = self.after(item, 'entries', lambda k: k[2] == g, lambda k: (k[0], k[1]), (item['cursor'], item['name']), 1)
            if rows:
                parent, name, _ = rows[0]
                serial = self.entries[rows[0]]
                active = self.entries.get((parent, name, a), 'absent')
                final = serial if active == 'absent' else active
                if (parent, name, a) not in self.entries:
                    self.s['dirty_directory_entries'] += 1
                self.entries[(parent, name, a)] = final     # an active row wins
                del self.entries[rows[0]]
                item['cursor'], item['name'] = parent, name
                return (1, False)
            item.update(phase=1, cursor=0, aux=-1, name=b'')
            return (0, False)
        lower = [k[0] for k in self.after(item, 'inodes', lambda k: k[1] == g, lambda k: (k[0],), (item['cursor'] - 1,), 1)]
        if not lower:
            self.s['consolidating'] = None
            self.enqueue(RETIRE, g)
            self.finish(item)
            return (0, True)
        serial = lower[0]
        if (serial, a) not in self.inodes:
            self.inodes[(serial, a)] = True
            self.s['dirty_inodes'] += 1
        aux = item['aux'] if serial == item['cursor'] else -1
        cells = self.after(item, 'data', lambda k: k[1] == g, lambda k: (k[0], k[2]), (serial, aux), 1)
        cells = [k[2] for k in cells if k[0] == serial]
        if cells:
            o = cells[0]
            stored = self.data.pop((serial, g, o))
            if (serial, a, o) not in self.data:
                self.data[(serial, a, o)] = stored          # moves
            item['cursor'], item['aux'] = serial, o          # else the live bytes win
            return (1, False)
        del self.inodes[(serial, g)]
        item['cursor'], item['aux'] = serial, -1
        return (1, False)


def drain(db, limit=10**7):
    steps = []
    while db.queue and len(steps) < limit:
        steps.append(db.maintain())
    return steps


def rows_of(db, g):
    return (sum(1 for k in db.inodes if k[1] == g), sum(1 for k in db.entries if k[2] == g),
            sum(1 for k in db.data if k[1] == g), sum(max(v // CELL_BYTES, 1) for k, v in db.data.items() if k[1] == g))


# ---------- the story ----------
# Base serials (illustrative): 1 the root, 20 src/, 101 the big file (src/big.txt), 30
# build/ with its 100 files, 1001..1100. New serials: 200 notes.md, 300 a new build/
# (the old one was deleted), 301.. the build's object files written into it.
BUILD_FILES = 100  # build/ holds 100 files in the shared story
NOTES = 4096      # notes.md, 4 KiB as in the first chapter
OBJ = 48 * 1024   # an object file: one 32 KiB run and one 16 KiB run (whole cells, no mask)
BIG = 24 * 2**20  # the big file of LayerFS's edit test (layerfs-content tests/edit_localized.rs)


def obj_rows(serial, name):
    return dict(inodes=[serial], names=[(300, name, serial)],
                data=[(serial, 0, RUN_BYTES), (serial, RUN_BYTES, OBJ - RUN_BYTES)])


def story(path):
    """Replays the timeline of the note; returns the trace the animation draws."""
    db = Overlay('R0')
    trace = []
    rows = {}   # chip -> generation it lives in

    def snap(step, say, cards, sealer, queue=''):
        s = db.s
        trace.append(dict(step=step, say=say, cards=dict(cards), sealer=sealer, queue=queue,
                          active=s['active'], captured=s['captured'], installed=s['installed'],
                          consolidating=s['consolidating'], revision=s['revision'],
                          dirty=[s['dirty_inodes'], s['dirty_directory_entries']],
                          tickets=len(db.tickets), base=s['base_root'],
                          chips={k: v for k, v in rows.items()},
                          sealed_rows=rows_of(db, s['captured'] or s['consolidating'] or s['installed'] or 0)))

    # The agent's four changes, each job published and answered before the build starts.
    # rm -rf build/ is 100 unlinks (the file's row at link count 0, a whiteout, build/'s
    # row) and one rmdir (build/'s row, a whiteout, the root's row), as on chapter 3.
    rm_build = [dict(inodes=[1001 + k, 30], names=[(30, b'f%03d' % k, None)]) for k in range(BUILD_FILES)]
    rm_build.append(dict(inodes=[30, 1], names=[(1, b'build', None)]))
    for chip, jobs in [('big file', [dict(inodes=[101], data=[(101, 9 * 2**20, CELL_BYTES + MASK_BYTES)])]),
                       ('src → lib', [dict(inodes=[1], names=[(1, b'src', None), (1, b'lib', 20)])]),
                       ('build/ ×', rm_build),
                       ('notes.md', [dict(inodes=[200, 1], names=[(1, b'notes.md', 200)], data=[(200, 0, NOTES)])]),
                       ('new build/', [dict(inodes=[300, 1], names=[(1, b'build', 300)])])]:
        for job in jobs:
            db.attempted(db.publish(**job))
        rows[chip] = 1
    cards = {}
    r = db.publish(**obj_rows(301, b'a.o')); db.attempted(r); rows['a.o'] = 1; cards['a.o'] = 'answered'
    snap(0, 'start', cards, 'idle')
    rb = db.publish(**obj_rows(302, b'b.o')); rows['b.o'] = 1; cards['b.o'] = 'pending'
    rc = db.publish(**obj_rows(303, b'c.o')); rows['c.o'] = 1; cards['c.o'] = 'pending'
    assert len(db.tickets) <= RECEIVE_SLOTS
    snap(1, 'two published', cards, 'idle')
    # The Commit's capture job: not ready, it enters the frontier (state.rs front).
    assert db.capture_ready() is False
    captures_waiting = 1
    snap(2, 'capture waits', cards, 'waiting')
    # Two mutations arrive: behind_frontier(Mutation) -> they wait before any effect.
    assert captures_waiting != 0
    cards['d.o'] = 'waiting'; cards['b.o again'] = 'waiting'
    snap(3, 'mutations wait', cards, 'waiting')
    assert db.attempted(rb) == 'Pending'; cards['b.o'] = 'answered'
    snap(4, 'b replied', cards, 'waiting')
    assert db.attempted(rc) == 'Watched'; cards['c.o'] = 'answered'
    snap(5, 'c replied', cards, 'waking')
    assert db.capture_ready() is True
    captures_waiting = 0
    sealed_before = rows_of(db, 1)
    st0 = db.statements
    cap = db.capture()
    capture_statements = db.statements - st0
    snap(6, 'flip', cards, 'sealed')
    # The two mutations run now, into generation 2.
    rd = db.publish(**obj_rows(304, b'd.o')); db.attempted(rd); rows['d.o'] = 2; cards['d.o'] = 'answered'
    re_ = db.publish(inodes=[302], data=[(302, 0, RUN_BYTES), (302, RUN_BYTES, OBJ - RUN_BYTES)])
    db.attempted(re_); rows['b.o again'] = 2; cards['b.o again'] = 'answered'
    snap(7, 'later writes', cards, 'sealed')
    db.held_generations.add(1)   # the Commit's captured reader
    windows = math.ceil(sealed_before[0] / PAGE_ROWS) + math.ceil(sealed_before[1] / PAGE_ROWS)
    rf = db.publish(**obj_rows(305, b'e.o')); db.attempted(rf); rows['e.o'] = 2; cards['e.o'] = 'answered'
    snap(8, 'commit reads', cards, 'reading')
    out = dict(trace=trace, sealed=sealed_before, capture_statements=capture_statements, windows=windows)
    if path == 'ok':
        st0 = db.statements
        db.install(cap, 'R1')
        out['install_statements'] = db.statements - st0
        snap(9, 'install', cards, 'installed', 'RETIRE 1')
        assert db.maintain() == ('held', 0)     # the reader still holds generation 1
        db.held_generations.discard(1)          # released after the outcome is known
        steps = drain(db)
        out['retire_steps'] = steps
        for chip, g in list(rows.items()):
            if g == 1: rows[chip] = 0           # now in the Base
        snap(10, 'retired', cards, 'installed', f'RETIRE 1 done in {len(steps)} steps')
    else:
        st0 = db.statements
        db.resolve_failed_capture(cap)
        out['resolve_statements'] = db.statements - st0
        out['dirty_after_resolve'] = [db.s['dirty_inodes'], db.s['dirty_directory_entries']]
        snap(9, 'failed', cards, 'folding', 'FOLD 1')
        db.held_generations.discard(1)
        steps = drain(db)
        out['fold_steps'] = [x for x in steps if x[0] == 'FOLD']
        out['retire_steps'] = [x for x in steps if x[0] == 'RETIRE']
        for chip, g in list(rows.items()):
            if g == 1: rows[chip] = 2
        out['live_rows_after_fold'] = rows_of(db, 2)
        snap(10, 'folded', cards, 'idle', f"FOLD 1 done in {len(out['fold_steps'])} steps, then RETIRE 1 in {len(out['retire_steps'])}")
        assert db.capture_ready() is True       # the next Commit can capture
    return out


def scaling(n):
    """A generation of n new files, each one inode, one name and one 4 KiB cell."""
    out = {}
    for path in ('ok', 'fail'):
        db = Overlay('R0')
        for i in range(n):
            s = 1000 + i
            db.attempted(db.publish(inodes=[s], names=[(1, b'f%d' % i, s)], data=[(s, 0, CELL_BYTES + MASK_BYTES)]))
        st0 = db.statements
        cap = db.capture()
        out['capture'] = db.statements - st0
        st0 = db.statements
        if path == 'ok':
            db.install(cap, 'R1')
            out['install'] = db.statements - st0
            out['retire'] = len(drain(db))
        else:
            db.resolve_failed_capture(cap)
            out['resolve'] = db.statements - st0
            steps = drain(db)
            out['fold'] = sum(1 for x in steps if x[0] == 'FOLD')
            out['fold_retire'] = sum(1 for x in steps if x[0] == 'RETIRE')
    return out


def model():
    t0 = time.process_time()
    ok, fail = story('ok'), story('fail')
    print('## The story (illustrative row shapes)')
    i, e, d, c = ok['sealed']
    print(f'sealed page at the flip: {i} inode rows, {e} name rows, {d} byte rows holding {c} cells')
    print(f'statements run by capture: {ok["capture_statements"]}; by install: {ok["install_statements"]}; by resolve_failed: {fail["resolve_statements"]}')
    print(f'captured-reader windows to read the sealed inodes and names (PAGE_ROWS {PAGE_ROWS}): {ok["windows"]}')
    print(f'RETIRE of generation 1 after success: {len(ok["retire_steps"])} steps:', ok['retire_steps'])
    print(f'after failure: active dirty counts right after resolve {fail["dirty_after_resolve"]}; '
          f'FOLD {len(fail["fold_steps"])} steps, then RETIRE {len(fail["retire_steps"])} steps')
    print('live page after the fold (inodes, names, byte rows, cells):', fail['live_rows_after_fold'])
    print()
    print('## Timeline states (copied into timeline.js)')
    for path, out in (('ok', ok), ('fail', fail)):
        for t in out['trace']:
            if path == 'fail' and t['step'] < 9: continue
            print(path, json.dumps({k: t[k] for k in ('step', 'active', 'captured', 'installed', 'consolidating', 'revision', 'dirty', 'tickets', 'base', 'queue')}))
    print()
    print('## Scaling: a generation of n new files (inode + name + one 4 KiB cell each)')
    print('| n | capture statements | install statements | RETIRE steps | resolve statements | FOLD steps | RETIRE after fold |')
    for n in (10, 1000, 100000):
        r = scaling(n)
        print(f"| {n:,} | {r['capture']} | {r['install']} | {r['retire']:,} | {r['resolve']} | {r['fold']:,} | {r['fold_retire']} |")
    print()
    print('## Constants')
    print(f'PAGE {PAGE_CELLS} cells / {PAGE_ROWS_STEP} rows a step; PAGE_ROWS {PAGE_ROWS}; RECEIVE_SLOTS {RECEIVE_SLOTS}; '
          f'CELL_BYTES {CELL_BYTES}; MASK_BYTES {MASK_BYTES}; RUN_BYTES {RUN_BYTES}')
    for label, size in SIZES:
        print(f'tar of an upper directory holding the copied-up {label} file: at least {size:,} bytes; LayerFS seal: 0 bytes; '
              f'the sealed bytes of that file the Commit reads: {CELL_BYTES + MASK_BYTES:,} bytes')
    cpu = time.process_time() - t0
    rss = resource.getrusage(resource.RUSAGE_SELF).ru_maxrss
    rss_mib = rss / 2**20 if sys.platform == 'darwin' else rss / 1024
    print(f'\nmodel CPU time {cpu:.2f} s, peak RSS {rss_mib:.1f} MiB (Python {sys.version.split()[0]})')


SIZES = [('8 MiB', 8 * 2**20), ('24 MiB', 24 * 2**20), ('1 GiB', 2**30)]

# ---------- the pictures ----------
# The Overlay chapters' colours: orange = the live page, blue = the sealed page, the Base
# muted on the surface, green = shared, red = overlayfs, the Overlay corner's tone for the
# part speaking.
ORANGE, BLUE, GREEN, RED = '#cf7b26', '#3275b4', '#318454', '#c34f4b'   # --color-plot-*
ORANGE_SOFT, BLUE_SOFT = '#f6e5d3', '#dde8f3'   # 18 % of each on white, as timeline.js mixes
SURFACE = '#fefdf9'                              # --color-surface
TONE_SOFT, TONE_INK = '#eae7f8', '#554b74'       # --color-language-soft / -ink
W = 340


def box(o, x, y, w, h, fill=PAPER, stroke=INK, sw=1.1, dash=None, rx=3):
    d = f' stroke-dasharray="{dash}"' if dash else ''
    o.append(f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" rx="{rx}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"{d}/>')


def generations_svg(fname):
    fig = Figure(W, 250, 'Generations of one Workspace on a number line: retired generations at or below installed leave the view; the captured generation is sealed for a Commit; new rows go to the active one; the view is installed &lt; g &lt;= active')
    o = fig.o
    fig.text(6, 16, 'generations of one Notebook', fill=INK, halo=False, size=12, weight=600)
    x0, step, y = 26, 72, 92
    o.append(f'<line x1="{x0 - 14}" y1="{y}" x2="{x0 + 4 * step + 10}" y2="{y}" stroke="{MUTED}" stroke-width="1.2"/>')
    looks = [(0, 'retired', MUTED, SURFACE, RULE), (1, 'retired', MUTED, SURFACE, RULE),
             (2, 'sealed', BLUE, BLUE_SOFT, BLUE), (3, 'live', ORANGE, ORANGE_SOFT, ORANGE)]
    for g, word, ink, fill, stroke in looks:
        x = x0 + g * step + step / 2
        box(o, x - 30, y - 50, 60, 36, fill, stroke, 1.6 if g >= 2 else 1, dash='4 3' if g < 2 else None)
        fig.text(x, y - 35, word, anchor='middle', fill=ink, halo=False, size=12, weight=600)
        fig.text(x, y - 21, f'g = {g + 1}', anchor='middle', fill=MUTED, halo=False, size=11.5)
        o.append(f'<line x1="{x}" y1="{y - 4}" x2="{x}" y2="{y + 4}" stroke="{MUTED}" stroke-width="1.2"/>')
        fig.text(x, y + 17, str(g + 1), anchor='middle', fill=INK, halo=False, size=12)
    # the three numbers
    marks = [(1, 'installed', MUTED), (2, 'captured', BLUE), (3, 'active', ORANGE)]
    for g, word, col in marks:
        x = x0 + g * step + step / 2
        o.append(f'<path d="M {x} {y + 24} L {x - 4} {y + 31} L {x + 4} {y + 31} Z" fill="{col}"/>')
        fig.text(x, y + 45, word, anchor='middle', fill=col, halo=False, size=11.5, weight=600)
        fig.text(x, y + 58, f'= {g + 1}', anchor='middle', fill=col, halo=False, size=11.5, weight=600)
    # the view bracket
    xa, xb = x0 + 2 * step + 4, x0 + 4 * step - 4
    o.append(f'<path d="M {xa} {y + 70} L {xa} {y + 76} L {xb} {y + 76} L {xb} {y + 70}" fill="none" stroke="{INK}" stroke-width="1.2"/>')
    fig.text((xa + xb) / 2, y + 91, 'the view: installed &lt; g ≤ active', anchor='middle', fill=INK, halo=False, size=11.5)
    xr = x0 + 2 * step - 4
    o.append(f'<path d="M {x0} {y + 70} L {x0} {y + 76} L {xr} {y + 76} L {xr} {y + 70}" fill="none" stroke="{MUTED}" stroke-width="1" stroke-dasharray="3 3"/>')
    fig.text((x0 + xr) / 2, y + 91, 'in the Base now', anchor='middle', fill=MUTED, halo=False, size=11.5)
    lines = ['Capture: active 3 → captured 3, active 4. No row moves.',
             'Install: installed 2 → 3. Rows of 3 retire later.',
             'A row is found as the newest one in the view;',
             'no row at all means the Base decides.']
    for j, t in enumerate(lines):
        fig.text(6, 204 + 14 * j, t, fill=INK if j < 2 else MUTED, halo=False, size=11.5)
    fig.save(fname)


def seal_cost_svg(fname):
    RH = 52
    fig = Figure(W, 70 + RH * len(SIZES), 'Bytes copied while writers are held: a tar of the overlayfs upper directory copies at least the whole copied-up big file; LayerFS capture copies nothing; its Commit later reads only the sealed cell of that file')
    o = fig.o
    fig.text(6, 14, 'bytes copied while writers wait (log scale)', fill=INK, halo=False, size=12, weight=600)
    box(o, 6, 24, 14, 9, RED, RED, 1, rx=2)
    fig.text(24, 33, 'overlayfs: tar the upper dir', fill=MUTED, halo=False, size=11.5)
    box(o, 196, 24, 14, 9, PAPER, BLUE, 1.6, rx=2)
    fig.text(214, 33, 'LayerFS: read later', fill=MUTED, halo=False, size=11.5)
    x0, x1 = 64, 330
    lo, hi = 2 ** 10, 2 ** 31
    X = lambda v: x0 + (x1 - x0) * math.log(v / lo) / math.log(hi / lo)
    yax = 46 + RH * len(SIZES)
    for v, t in ((2**10, '1 KiB'), (2**20, '1 MiB'), (2**30, '1 GiB')):
        o.append(f'<line x1="{X(v):.1f}" y1="42" x2="{X(v):.1f}" y2="{yax}" stroke="{RULE}" stroke-width="1"/>')
        fig.text(X(v), yax + 14, t, anchor='middle', fill=MUTED, halo=False, size=11.5)
    for j, (label, size) in enumerate(SIZES):
        y = 46 + RH * j
        fig.text(6, y + 20, label, fill=INK, halo=False, size=12, weight=600)
        o.append(f'<rect x="{x0}" y="{y}" width="{X(size) - x0:.1f}" height="12" rx="2" fill="{RED}"/>')
        right = X(size) > 250
        fig.text(X(size) - 4 if right else X(size) + 4, y + 10, f'≥ {label}', anchor='end' if right else 'start',
                 fill=PAPER if right else INK, halo=False, size=11.5)
        fig.text(x0, y + 27, 'LayerFS seal: 0 B copied', fill=GREEN, halo=False, size=11.5, weight=600)
        read = CELL_BYTES + MASK_BYTES
        box(o, x0, y + 33, X(read) - x0, 10, PAPER, BLUE, 1.6, rx=2)
        fig.text(X(read) + 6, y + 42, '4.5 KiB of it read later, writes going on', fill=INK, halo=False, size=11.5)
    fig.save(fname)


def timeline_svg(fname):
    """the last step of timeline.js on the success path, drawn with its geometry"""
    out = story('ok')
    t = out['trace'][-1]
    H = 404
    fig = Figure(W, H, 'After a successful Commit: generation 1 is part of the new Base R1 and has been retired; the writes that came after the Capture (d.o, the rewrite of b.o, e.o) are in the live page, generation 2')
    o = fig.o
    name = {'b.o again': 'b.o²'}
    cards = ['a.o', 'b.o', 'c.o', 'd.o', 'b.o²', 'e.o']
    cw = (W - 12 - 5 * 4) / 6
    fig.text(6, 13, 'build writes, in the order the kernel sends them', fill=MUTED, halo=False, size=11.5)
    for j, c in enumerate(cards):
        x = 6 + j * (cw + 4)
        box(o, x, 20, cw, 26, ORANGE_SOFT, ORANGE, 1.4)
        fig.text(x + cw / 2, 37, c, anchor='middle', fill=INK, halo=False, size=11.5)
        fig.text(x + cw / 2, 58, 'answered', anchor='middle', fill=MUTED, halo=False, size=10.5)
    box(o, 6, 70, 64, 22, TONE_SOFT, TONE_INK, 1.6, rx=11)
    fig.text(38, 85, 'Sealer', anchor='middle', fill=TONE_INK, halo=False, size=12, weight=600)
    fig.text(78, 85, 'installed: R1 holds generation 1', fill=TONE_INK, halo=False, size=11.5)
    def page(y, title, col, fill, chips, chip_col, dash=None, empty=''):
        box(o, 6, y, W - 12, 74, fill, col, 1.6, dash=dash)
        fig.text(12, y + 15, title, fill=MUTED if col == RULE else col, halo=False, size=12, weight=600)
        chw = (W - 24 - 4 * 4) / 5
        if not chips and empty:
            fig.text(W / 2, y + 46, empty, anchor='middle', fill=MUTED, halo=False, size=11.5)
        for k, c in enumerate(chips):
            x = 12 + (k % 5) * (chw + 4); yy = y + 22 + (k // 5) * 25
            box(o, x, yy, chw, 21, PAPER, chip_col, 1)
            fig.text(x + chw / 2, yy + 15, c, anchor='middle', fill=INK, halo=False, size=11)
    live = [name.get(c, c) for c, g in t['chips'].items() if g == 2]
    base = [name.get(c, c) for c, g in t['chips'].items() if g == 0]
    page(104, f"Live page · generation {t['active']}", ORANGE, ORANGE_SOFT, live, ORANGE)
    page(184, 'Sealed page: none', RULE, PAPER, [], RULE, dash='4 3', empty='generation 1 is in the Base now')
    page(264, 'Base · committed root R1', RULE, SURFACE, base, GREEN)
    y = 364
    gx = lambda g: 50 + g * 90
    o.append(f'<line x1="24" y1="{y}" x2="320" y2="{y}" stroke="{MUTED}" stroke-width="1"/>')
    for g in range(4):
        o.append(f'<line x1="{gx(g)}" y1="{y - 4}" x2="{gx(g)}" y2="{y + 4}" stroke="{MUTED}" stroke-width="1"/>')
        fig.text(gx(g), y + 15, str(g), anchor='middle', fill=INK, halo=False, size=11.5)
    o.append(f'<path d="M {gx(t["installed"]) + 6} {y - 2} L {gx(t["active"]) + 6} {y - 2}" stroke="{INK}" stroke-width="3" opacity="0.25"/>')
    for g, word, col in ((t['installed'], 'installed', MUTED), (t['active'], 'active', ORANGE)):
        fig.text(gx(g), y - 9, word, anchor='middle', fill=col, halo=False, size=11, weight=600)
    fig.text(6, 398, f"queue: RETIRE 1 · done in {len(out['retire_steps'])} steps · revision {t['revision']}", fill=MUTED, halo=False, size=11.5)
    fig.save(fname)


if __name__ == '__main__':
    out = sys.argv[1]
    os.makedirs(out, exist_ok=True)
    generations_svg(os.path.join(out, 'generations.svg'))
    seal_cost_svg(os.path.join(out, 'seal-cost.svg'))
    timeline_svg(os.path.join(out, 'timeline.svg'))
    if '--model' in sys.argv: model()
