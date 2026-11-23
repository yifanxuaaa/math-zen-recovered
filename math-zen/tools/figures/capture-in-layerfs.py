# Figures and numbers for "Capture: Sealing the Overlay While Writes Go On in LayerFS".
#
#   python3 tools/figures/capture-in-layerfs.py \
#       ../find-peace-in-math/notes/capture-in-layerfs/assets [--model]
#
# flip.svg         the plain version of flip.js, "a flip, not a copy": the seal has flipped
#                  page 1's tab to sealed and the build's writes land on page 2, while
#                  Docker, paused, sweeps a tar across the overlayfs upper directory and
#                  the same writes wait.
# generations.svg  chapter 2's ruler of generations with its floor, sealed and live
#                  markers, at mount, after the seal and after the install.
# timeline.svg     the plain version of timeline.js, "tickets and the rope": tickets 107
#                  and 108 out, the seal waiting for them, two later writes queued.
# seal-cost.svg    bytes copied while writers are held: LayerFS's capture against a tar of
#                  the overlayfs upper directory, for three sizes of the story's big file.
# The overlayfs numbers in flip.svg and flip.js are chapter 1's
# (layerfs-overlay-stack.py --model): the copied-up big.txt is 25,165,824 B; Docker's
# commits archive 3,225,321,472 B by call 130.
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
# muted on the surface, green = shared or nothing copied, red = overlayfs and Docker, the
# Overlay corner's tone for the part speaking. The stills use the geometry of flip.js and
# timeline.js; mix() stands in for their color-mix() over the figure colour (white).
ORANGE, BLUE, GREEN, RED = '#cf7b26', '#3275b4', '#318454', '#c34f4b'   # --color-plot-*
SURFACE = '#fefdf9'                              # --color-surface
TONE_SOFT, TONE = '#eae7f8', '#554b74'           # --color-language-soft / -ink
W = 340
BIG = 24 * 2**20                                 # chapter 1's big.txt, copied up whole
ARCHIVED_130 = 3_225_321_472                     # chapter 1: Docker's archives by call 130


def mix(hex_colour, p):
    c = [int(hex_colour[i:i + 2], 16) for i in (1, 3, 5)]
    return '#' + ''.join(f'{round(255 + (v - 255) * p / 100):02x}' for v in c)


def esc(t):
    return str(t).replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')


class Pic:
    def __init__(self, h, title):
        self.fig = Figure(W, h, esc(title))
        self.o = self.fig.o

    def text(self, x, y, t, fill=MUTED, size=11, weight=None, anchor='start', fit=None, opacity=None):
        extra = (f' font-weight="{weight}"' if weight else '') + (f' textLength="{fit}" lengthAdjust="spacingAndGlyphs"' if fit else '')
        extra += f' opacity="{opacity}"' if opacity is not None else ''
        self.o.append(f'<text x="{x:.1f}" y="{y:.1f}" text-anchor="{anchor}" fill="{fill}" font-size="{size}"{extra}>{esc(t)}</text>')

    def rect(self, x, y, w, h, fill='none', stroke='none', sw=1, dash=None, rx=3, opacity=None):
        extra = (f' stroke-dasharray="{dash}"' if dash else '') + (f' opacity="{opacity}"' if opacity is not None else '')
        self.o.append(f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" rx="{rx}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"{extra}/>')

    def line(self, x1, y1, x2, y2, stroke=MUTED, sw=1.2, dash=None):
        d = f' stroke-dasharray="{dash}"' if dash else ''
        self.o.append(f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{stroke}" stroke-width="{sw}"{d}/>')

    def chip(self, x, y, w, label, colour, fill_p=24, dash=None, ink=INK):
        self.rect(x, y, w, 17, mix(colour, fill_p) if fill_p else PAPER, colour, 1.2, dash)
        fit = w - 6 if len(label) * 6 > w - 4 else None
        self.text(x + w / 2, y + 12.5, label, ink, anchor='middle', fit=fit)

    def sheet(self, x, y0, w, h, colour, tab_w, tab, dash=None):
        self.rect(x, y0, w, h, mix(colour, 12), colour, 1.6, dash, rx=4)
        th = 15
        self.o.append(f'<path d="M {x} {y0} L {x} {y0 - th + 4} Q {x} {y0 - th} {x + 4} {y0 - th} L {x + tab_w - 4} {y0 - th} '
                      f'Q {x + tab_w} {y0 - th} {x + tab_w} {y0 - th + 4} L {x + tab_w} {y0} Z" fill="{colour}"/>')
        self.text(x + tab_w / 2, y0 - 4, tab, PAPER, weight=700, anchor='middle')

    def ruler(self, y, gx, last=3, x0=14, x1=236):
        self.line(x0, y, x1, y)
        self.text(gx(0), y + 13, 'Base', MUTED, weight=700, anchor='middle')
        for g in range(1, last + 1):
            self.line(gx(g), y - 4, gx(g), y + 4)
            self.text(gx(g), y + 13, str(g), INK, anchor='middle')

    def marker(self, x, y, label, colour):
        self.o.append(f'<path d="M {x - 6} {y - 14} L {x + 6} {y - 14} L {x} {y - 3} Z" fill="{colour}"/>')
        self.text(x, y - 18, label, colour, weight=700, anchor='middle')

    def save(self, fname):
        self.fig.save(fname)


def flip_svg(fname):
    """flip.js at step 'Writes go on', with tar at 15 MiB of the 24 MiB copy"""
    p = Pic(472, 'One call commits while its build still writes. LayerFS has flipped page 1’s tab from live to sealed and laid an empty live page 2 on top, copying no row; the build’s d.o and b.o land on page 2. Under it, overlayfs with Docker: the container is paused, a red tar sweeps the upper directory (15,728,640 of at least 25,165,824 B), and the same two writes are held. Copied at commit so far: LayerFS 0 B, Docker 15,728,640 B.')
    p.text(10, 18, 'Writes go on', INK, 13, 700)
    p.text(W - 10, 18, 'floor 0 · sealed 1 · live 2', anchor='end')
    for i, label in enumerate(['1 mount', '2 run', '3 commit', '4 unmount']):
        on = i == 2
        x = 10 + i * 81
        p.rect(x, 28, 75, 18, TONE_SOFT if on else PAPER, TONE if on else RULE, 1.5 if on else 1, rx=9)
        p.text(x + 37.5, 41, label, TONE if on else MUTED, weight=700 if on else None, anchor='middle')
    p.text(10, 66, 'LayerFS', INK, 12, 700)
    p.text(62, 66, '· the Notebook’s pages')
    p.rect(262, 74, 68, 32, SURFACE, MUTED, 1.1, '3 2', rx=4)
    p.text(296, 88, 'build &', INK, weight=700, anchor='middle')
    p.text(296, 101, 'still writing', anchor='middle')
    slot = lambda y0, i: (16 + (i % 4) * 58, y0 + 8 + (i // 4) * 22)
    p.sheet(10, 88, 240, 54, ORANGE, 76, 'live · 2')
    for i, c in enumerate(['d.o', 'b.o']):
        p.chip(*slot(88, i), 54, c, ORANGE)
    p.sheet(10, 166, 240, 54, BLUE, 76, 'sealed · 1')
    for i, c in enumerate(['big.txt', 'src → lib', 'build ×', 'notes.md', 'build/', 'a.o', 'b.o', 'c.o']):
        p.chip(*slot(166, i), 54, c, BLUE)
    p.text(296, 172, 'the seal copied', anchor='middle')
    p.text(296, 194, '0 rows', GREEN, 18, 700, anchor='middle')
    p.text(296, 210, 'writes go on', anchor='middle')
    gx = lambda g: 34 + 58 * g
    p.ruler(262, gx)
    p.marker(gx(0), 262, 'floor', MUTED)
    p.marker(gx(1), 262, 'sealed', BLUE)
    p.marker(gx(2), 262, 'live', ORANGE)
    p.line(10, 290, W - 10, 290, RULE, 1)
    p.text(10, 308, 'overlayfs + Docker', RED, 12, 700)
    p.o.append(f'<circle cx="214" cy="304" r="10" fill="{RED}"/>')
    p.rect(209.5, 298, 3, 12, PAPER, rx=0)
    p.rect(215.5, 298, 3, 12, PAPER, rx=0)
    p.text(W - 10, 308, 'container paused', RED, weight=700, anchor='end')
    p.rect(10, 318, 240, 60, SURFACE, RED, 1.4, rx=4)
    p.text(16, 331, 'upper directory: whole files')
    p.chip(16, 336, 170, 'big.txt · whole 24 MiB copy', RED, 22)
    p.chip(190, 336, 54, 'notes.md', RED, 10)
    for i, c in enumerate(['a.o', 'b.o', 'c.o']):
        p.chip(16 + i * 39, 356, 36, c, RED, 10)
    p.text(296, 330, 'held', RED, weight=700, anchor='middle')
    for j, c in enumerate(['d.o', 'b.o']):
        p.chip(262, 338 + 20 * j, 68, c, RED, 0, '3 2', MUTED)
    frac = 15 * 2**20 / BIG
    p.rect(10, 318, 240 * frac, 60, RED, opacity=0.22, rx=4)
    p.line(10 + 240 * frac, 315, 10 + 240 * frac, 381, RED, 2.5)
    p.text(10, 393, f'tar: {15 * 2**20:,} of ≥ {BIG:,} B', RED, weight=700)
    y = 414
    p.line(10, y - 12, W - 10, y - 12, RULE, 1)
    p.text(10, y + 4, 'Copied at commit, this call', INK, weight=700)
    for j, (label, colour, value, frac) in enumerate((('LayerFS seals', GREEN, '0 B', 0), ('Docker’s tars', RED, f'{15 * 2**20:,} B', 15 * 2**20 / ARCHIVED_130))):
        yy = y + 15 + 21 * j
        p.text(10, yy + 10, label, INK if j == 0 else RED, weight=600)
        p.rect(100, yy, 120, 13, SURFACE, RULE, 1, rx=2)
        p.rect(100, yy, max(2, 120 * frac), 13, colour, rx=0 if j == 0 else 2)
        p.text(W - 10, yy + 10, value, colour, weight=700, anchor='end')
    p.save(fname)


def generations_svg(fname):
    """chapter 2's ruler at three moments: at mount, after the seal, after the install"""
    p = Pic(312, 'Three rulers of generations with floor, sealed and live markers. At mount: floor 0, live 1. After the seal: floor 0, sealed 1, live 2; no row moved. After the install: floor 1, live 2; page 1 is under the floor and retires later. The band between the floor and live is the view.')
    gx = lambda g: 40 + 62 * g
    rows = [('At mount', 0, None, 1, 'one empty live page over the Base'),
            ('After the seal', 0, 1, 2, 'three numbers changed, no row moved'),
            ('After the install', 1, None, 2, 'page 1 is under the floor; it retires later')]
    for j, (title, floor, sealed, live, note) in enumerate(rows):
        y = 58 + 84 * j
        p.text(10, y - 36, title, INK, 12, 700)
        p.text(W - 10, y - 36, f'floor {floor} · sealed {sealed if sealed else "–"} · live {live}', anchor='end')
        a = gx(floor) + 31
        p.rect(a, y - 6, gx(live) + 31 - a, 12, TONE_SOFT, TONE, 1, rx=2)
        p.ruler(y, gx, 4, 14, 300)
        p.marker(gx(floor), y, 'floor', MUTED)
        if sealed:
            p.marker(gx(sealed), y, 'sealed', BLUE)
        p.marker(gx(live), y, 'live', ORANGE)
        p.text(10, y + 28, note, INK if j == 1 else MUTED)
    p.text(10, 290, 'The band is the view: a lookup takes the newest row above the')
    p.text(10, 304, 'floor, up to live; no row at all, and the Base answers.')
    p.save(fname)


def timeline_svg(fname):
    """timeline.js at step 'Later writes queue'"""
    p = Pic(402, 'The build’s writes: a.o answered; b.o and c.o written onto page 1, each holding a reply ticket, 107 and 108; a rope behind them; d.o and a rewrite of b.o queued behind the rope. The Sealer waits for tickets 107 and 108. Page 1 is live over the Base, commit 0; floor 0, live 1.')
    p.text(10, 18, 'Later writes queue', INK, 13, 700)
    p.text(W - 8, 18, 'floor 0 · sealed – · live 1', anchor='end')
    p.text(10, 35, 'the build’s writes')
    WX = lambda i: 10 + i * 54
    looks = ['answered', 'out', 'out', 'waiting', 'waiting', None]
    for i, (name, st) in enumerate(zip(['a.o', 'b.o', 'c.o', 'd.o', 'b.o', 'e.o'], looks)):
        x = WX(i)
        if st == 'answered':
            p.rect(x, 42, 50, 17, mix(ORANGE, 30), ORANGE, 1.3)
        elif st == 'out':
            p.rect(x, 42, 50, 17, PAPER, ORANGE, 1.8)
        elif st == 'waiting':
            p.rect(x, 42, 50, 17, PAPER, MUTED, 1.2, '3 2')
        else:
            p.rect(x, 42, 50, 17, 'none', RULE, 1, '2 3')
        p.text(x + 25, 54.5, name + (' ✓' if st == 'answered' else ''), INK if st else MUTED, weight=700 if st == 'out' else None, anchor='middle')
        if st == 'waiting':
            p.text(x + 25, 74, 'queued', anchor='middle')
        if st == 'out':
            p.rect(x + 7, 63, 36, 16, mix(ORANGE, 14), ORANGE, 1.2, rx=2)
            p.line(x + 7, 63, x + 43, 63, PAPER, 1.4, '2 2')
            p.text(x + 25, 75, str(106 + i), ORANGE, weight=700, anchor='middle')
    rx = WX(3) - 2
    p.line(rx, 34, rx, 80, TONE, 2.4, '5 3')
    for y in (34, 80):
        p.o.append(f'<circle cx="{rx}" cy="{y}" r="3.2" fill="{TONE}"/>')
    p.rect(10, 88, 58, 20, TONE_SOFT, TONE, 1.5, rx=10)
    p.text(39, 102, 'Sealer', TONE, weight=700, anchor='middle')
    p.text(76, 102, 'the seal waits for tickets 107 and 108', TONE, weight=600)
    p.sheet(10, 132, 320, 50, ORANGE, 82, 'live · 1')
    for i, c in enumerate(['big.txt', 'src → lib', 'build ×', 'notes.md', 'build/', 'a.o', 'b.o', 'c.o']):
        p.chip(16 + (i % 5) * 62.5, 139 + (i // 5) * 22, 60, c, ORANGE)
    p.rect(10, 200, 320, 50, 'none', RULE, 1.2, '4 3', rx=4)
    p.text(170, 230, 'no sealed page', anchor='middle')
    p.rect(10, 262, 320, 40, SURFACE, MUTED, 1.2, rx=4)
    p.text(18, 278, 'Base · commit 0', INK, weight=700)
    p.text(18, 293, 'the commit this call mounted over')
    gx = lambda g: 40 + 64 * g
    p.ruler(340, gx)
    p.marker(gx(0), 340, 'floor', MUTED)
    p.marker(gx(1), 340, 'live', ORANGE)
    p.text(250, 338, 'the view: above')
    p.text(250, 351, 'the floor, to live')
    p.text(10, 380, 'Maintenance: empty')
    p.save(fname)


def seal_cost_svg(fname):
    RH = 52
    p = Pic(70 + RH * len(SIZES), 'Bytes copied while writers are held: a tar of the overlayfs upper directory copies at least the whole copied-up big file; LayerFS’s seal copies nothing, and its Commit later reads at most 4.5 KiB of that file while writes go on')
    p.text(6, 14, 'bytes copied while writers wait (log scale)', INK, 12, 600)
    p.rect(6, 24, 14, 9, RED, RED, 1, rx=2)
    p.text(24, 33, 'overlayfs + Docker: tar the upper')
    p.rect(206, 24, 14, 9, PAPER, BLUE, 1.6, rx=2)
    p.text(224, 33, 'LayerFS: read later')
    x0, x1 = 64, 330
    lo, hi = 2 ** 10, 2 ** 31
    X = lambda v: x0 + (x1 - x0) * math.log(v / lo) / math.log(hi / lo)
    yax = 46 + RH * len(SIZES)
    for v, t in ((2**10, '1 KiB'), (2**20, '1 MiB'), (2**30, '1 GiB')):
        p.line(X(v), 42, X(v), yax, RULE, 1)
        p.text(X(v), yax + 14, t, anchor='middle')
    read = CELL_BYTES + MASK_BYTES
    for j, (label, size) in enumerate(SIZES):
        y = 46 + RH * j
        p.text(6, y + 20, label, INK, 12, 600)
        p.rect(x0, y, X(size) - x0, 12, RED, rx=2)
        right = X(size) > 250
        p.text(X(size) - 4 if right else X(size) + 4, y + 10, f'≥ {label}', PAPER if right else INK, anchor='end' if right else 'start')
        p.text(x0, y + 27, 'LayerFS seal: 0 B copied', GREEN, weight=600)
        p.rect(x0, y + 33, X(read) - x0, 10, PAPER, BLUE, 1.6, rx=2)
        p.text(X(read) + 6, y + 42, '≤ 4.5 KiB of it read later')
    p.save(fname)


if __name__ == '__main__':
    out = next((a for a in sys.argv[1:] if not a.startswith('--')), '.')
    os.makedirs(out, exist_ok=True)
    flip_svg(os.path.join(out, 'flip.svg'))
    generations_svg(os.path.join(out, 'generations.svg'))
    timeline_svg(os.path.join(out, 'timeline.svg'))
    seal_cost_svg(os.path.join(out, 'seal-cost.svg'))
    if '--model' in sys.argv: model()
