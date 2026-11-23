# Figure and numbers for "overlayfs, call after call" in "Why LayerFS Has Its Own Overlay".
#
#   python3 tools/figures/layerfs-overlay-stack.py \
#       ../find-peace-in-math/notes/layerfs-overlay-and-overlayfs/assets [--model]
#
# stack.svg   the plain version of stack.js: the stack of lower layers ("plates") after
#             call 130, when call 131's mount is refused, with the four counters.
# With --model it prints every number stack.js and the page quote, and the model's CPU
# time and peak RSS.
#
# The story (chapter 1's spec): one Workspace per Bash call. Every call mounts overlayfs
# over the latest commit, runs, and commits; overlayfs has no commit, so the call's upper
# directory becomes one more lower directory (a plate) under the next call.
#   call 1        edit 40 bytes at byte 9,000,000 of src/big.txt (24 MiB)
#   call 2        mv src lib (1,000 files: big.txt and 999 of 4 KiB); default overlayfs:
#                 rename(2) answers EXDEV, mv(1) copies the tree and removes src/
#   agent B       commits README.md and one line of src/util.rs, from its own mount
#   call 3        rm -r build (100 files)
#   call 4        create notes.md (4 KiB)
#   calls 5..N    each edits one 40-byte line of lib/big.txt
#
# Sources for overlayfs's behaviour:
#   Documentation/filesystems/overlayfs.rst   lookup searches the upper layer, then each lower
#                                             layer top down; the first write copies a file up
#                                             whole; rename of a lower directory is EXDEV
#                                             unless redirect_dir; whiteouts are 0/0 char
#                                             devices; lower layers must not change while
#                                             mounted
#   fs/overlayfs/params.h                     #define OVL_MAX_STACK 500 (lower layers per mount)
#   moby daemon/graphdriver/overlay2/overlay.go  maxDepth = 128; more lowers -> "max depth
#                                             exceeded"; Diff builds a layer as a tar of the
#                                             upper directory; `docker commit` pauses the
#                                             container by default
#
# Modelled (say so wherever quoted):
#   - files other than big.txt are 4 KiB each, so the 70,000-file tree is
#     25,165,824 + 69,999 x 4,096 bytes. The series fixes only big.txt's size and the count.
#   - overlayfs cannot merge, so to start call 3 from agent B's commit as well as A's, the
#     merged tree is built outside overlayfs and extracted onto local disk as one plate.
#   - "bytes copied" counts file data only (copy-up, mv's copies, extraction, squash);
#     directories, whiteouts and metadata count 0. Docker's commit archives are counted
#     apart: overlayfs itself could reuse an upper directory as the next lower for free on
#     the same machine.
#   - lookup steps: layers consulted for README.md on a fresh mount (each call's mount has
#     a new, empty dentry cache); README.md lives in the bottom plate.
# The model times nothing; there are no seconds anywhere. The mount(2) call itself is quick;
# what costs is having every plate ready as a local directory.
import os, resource, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from plot import Figure, INK, MUTED, RULE, PAPER
TONE_SOFT = '#eae7f8'; TONE_INK = '#554b74'   # --color-language-soft / -ink

MIB = 2 ** 20
BIG = 24 * MIB                 # big.txt, edit_localized.rs's larger file
SMALL = 4096                   # every other file (modelled)
REPO_FILES = 70_000            # installed_store.rs
SRC_FILES, BUILD_FILES = 1000, 100
DOCKER_MAX = 128               # moby overlay2 maxDepth
KERNEL_MAX = 500               # fs/overlayfs/params.h OVL_MAX_STACK
LAST_OK = 130                  # the last call Docker mounts (see model)


def base_tree():
    """path -> ('f', size) | ('d', 0): src/ (big.txt + 999), build/ (100), README.md,
    src/util.rs among src's files, and the rest of the 70,000 files under other/"""
    t = {'src': ('d', 0), 'build': ('d', 0), 'other': ('d', 0)}
    t['src/big.txt'] = ('f', BIG)
    t['src/util.rs'] = ('f', SMALL)
    for i in range(SRC_FILES - 2):
        t[f'src/f{i}.rs'] = ('f', SMALL)
    for i in range(BUILD_FILES):
        t[f'build/o{i}'] = ('f', SMALL)
    t['README.md'] = ('f', SMALL)
    files = sum(1 for v in t.values() if v[0] == 'f')
    for i in range(REPO_FILES - files):
        t[f'other/x{i}'] = ('f', SMALL)
    return t


class Mount:
    """one overlayfs mount: an empty upper over plates (top plate last in the list)"""
    def __init__(self, plates):
        self.plates = plates
        self.upper = {}
        self.copied = 0

    def layers(self):
        return [self.upper] + self.plates[::-1]         # top down

    def find(self, path):
        """(entry, layers consulted) for one path, walking top down; a whiteout stops"""
        steps = 0
        for layer in self.layers():
            steps += 1
            if path in layer:
                e = layer[path]
                return (None if e[0] == 'w' else e), steps
        return None, steps

    def merged(self):
        """the merged view as path -> entry (a whiteout or a non-merged name hides below)"""
        view, blocked = {}, set()

        def is_blocked(p):
            parts = p.split('/')
            return any('/'.join(parts[:i]) in blocked for i in range(1, len(parts) + 1))

        for layer in self.layers():
            stops = []
            for p, e in layer.items():
                if is_blocked(p):
                    continue
                if e[0] in 'wf':                  # a whiteout or a file hides the name below
                    stops.append(p)
                if e[0] != 'w' and p not in view:
                    view[p] = e
            blocked.update(stops)
        return view

    def _copy_up(self, path):
        parts = path.split('/')
        for i in range(1, len(parts)):
            d = '/'.join(parts[:i])
            self.upper.setdefault(d, ('d', 0))
        e, _ = self.find(path)
        self.upper[path] = e
        if e[0] == 'f':
            self.copied += e[1]

    def edit(self, path):
        if path not in self.upper:
            self._copy_up(path)

    def rmtree(self, path):
        names = [p for p in self.merged() if p.startswith(path + '/')]
        self.upper.setdefault(path, ('d', 0))
        for p in names:                       # one whiteout per name ...
            self.upper[p] = ('w', 0)
        for p in names:                       # ... folded into one when the directory goes
            del self.upper[p]
        self.upper[path] = ('w', 0)
        return len(names)

    def mv_dir(self, src, dst):
        """default overlayfs: rename(2) -> EXDEV, so mv copies the tree, then removes src"""
        view = self.merged()
        self.upper[dst] = ('d', 0)
        n = 0
        for p, e in sorted(view.items()):
            if p.startswith(src + '/'):
                self.upper[dst + p[len(src):]] = e
                if e[0] == 'f':
                    self.copied += e[1]
                    n += 1
        self.rmtree(src)
        return n

    def create(self, path, size):
        self.upper[path] = ('f', size)


def data_bytes(layer):
    return sum(e[1] for e in layer.values() if e[0] == 'f')


def files_of(view):
    return sum(1 for e in view.values() if e[0] == 'f')


def play(last=LAST_OK + 1):
    """returns one record per event, with the counters stack.js shows"""
    plates = [base_tree()]
    ev = []
    tot = dict(copied=0, archived=0)

    def call(n, work):
        m = Mount(plates)
        _, look = m.find('README.md')
        lowers = len(plates)
        if lowers > DOCKER_MAX:
            ev.append(dict(call=n, refused=True, lowers=lowers, plates=len(plates), **tot))
            return None
        note = work(m)
        tot['copied'] += m.copied
        archived = data_bytes(m.upper)
        tot['archived'] += archived
        plates.append(m.upper)
        ev.append(dict(call=n, lowers=lowers, look=look, copied_now=m.copied, archived_now=archived,
                       plates=len(plates), note=note, **tot))
        return m

    call(1, lambda m: m.edit('src/big.txt'))
    call(2, lambda m: f"{m.mv_dir('src', 'lib')} files copied")
    # agent B: its own mount over the base plate, its own upper
    mb = Mount([plates[0]])
    mb.edit('README.md'); mb.edit('src/util.rs')
    b_plate = mb.upper
    # stack B's plate on A's: the view a path-only stack gives
    wrong = Mount(plates + [b_plate]).merged()
    wrong_view = dict(src_util='src/util.rs' in wrong, src_files=sum(1 for p in wrong if p.startswith('src/')),
                      lib_util_from_b=False)
    # the merged tree, made outside overlayfs, extracted as one plate
    merged = Mount(plates).merged()
    merged['README.md'] = ('f', SMALL)        # B's version
    merged['lib/util.rs'] = ('f', SMALL)      # B's line, at A's new path
    tree_bytes, tree_files = data_bytes(merged), files_of(merged)
    tot['copied'] += tree_bytes
    plates[:] = [merged]
    ev.append(dict(call='B', extract=tree_bytes, files=tree_files, plates=1, b_plate=data_bytes(b_plate),
                   wrong=wrong_view, **tot))
    call(3, lambda m: f"{m.rmtree('build')} whiteouts folded into 1")
    call(4, lambda m: m.create('notes.md', SMALL))
    for n in range(5, last + 1):
        r = call(n, lambda m: m.edit('lib/big.txt'))
        if r is None:
            break
    # squash: the whole tree into one plate
    view = Mount(plates).merged()
    sq_bytes, sq_files = data_bytes(view), files_of(view)
    on_disk = sum(data_bytes(p) for p in plates)
    tot['copied'] += sq_bytes
    ev.append(dict(call='squash', squash=sq_bytes, files=sq_files, plates=1, on_disk_before=on_disk, **tot))
    return ev


def model():
    t0 = time.process_time()
    ev = play()
    by = {e['call']: e for e in ev}
    print('## The story, call after call (overlayfs, default options; Docker limits)')
    print(f'big.txt {BIG:,} B; other files {SMALL:,} B each [modelled]; repository {REPO_FILES:,} files')
    for e in ev:
        c = e['call']
        if c == 'B':
            print(f"  agent B   plate of {e['b_plate']:,} B (README.md, src/util.rs copied up whole)")
            w = e['wrong']
            print(f"            B's plate stacked on A's: src/util.rs visible again: {w['src_util']}, "
                  f"files under src/: {w['src_files']}; lib/util.rs keeps A's old copy")
            print(f"            merged tree extracted: {e['files']:,} files, {e['extract']:,} B [modelled]; "
                  f"plates 1; copied {e['copied']:,} B")
        elif c == 'squash':
            print(f"  squash    {e['files']:,} files, {e['squash']:,} B into 1 plate [modelled]; "
                  f"plates' data on disk before it {e['on_disk_before']:,} B; copied in all {e['copied']:,} B")
        elif e.get('refused'):
            print(f"  call {c:<4} refused: needs {e['lowers']} lower layers > {DOCKER_MAX} "
                  f"(\"max depth exceeded\"); the kernel's limit is {KERNEL_MAX}")
        elif c in (1, 2, 3, 4, 5, 6) or c >= LAST_OK - 1:
            print(f"  call {c:<4} mount over {e['lowers']:>3} plates, README.md after {e['look']:>3} layers; "
                  f"copied +{e['copied_now']:>12,} B (total {e['copied']:>14,}); "
                  f"Docker archive +{e['archived_now']:>11,} (total {e['archived']:>14,}); plates now {e['plates']}"
                  + (f"  [{e['note']}]" if isinstance(e.get('note'), str) else ''))
        elif c == 7:
            print('  ...')
    f = by[LAST_OK]
    print()
    print('## Numbers for the prose')
    print(f'  per call that edits big.txt: copy-up {BIG:,} B, Docker archive {BIG:,} B, one more plate, '
          f'lookup one layer deeper')
    print(f"  call 2's mv: {by[2]['copied_now']:,} B in {SRC_FILES:,} files (big.txt's copy again)")
    print(f"  after call {LAST_OK}: {f['plates']} plates; its mount had {f['lowers']} lowers and looked "
          f"README.md up in {f['look']} layers; copied {f['copied']:,} B; Docker archived {f['archived']:,} B")
    print(f"  calls 5..{LAST_OK}: {LAST_OK - 4} calls x {BIG:,} B = {(LAST_OK - 4) * BIG:,} B copied up")
    print(f'  Docker refuses call {LAST_OK + 1}; at one plate per call the kernel would refuse the mount '
          f'needing {KERNEL_MAX + 1} lowers (call {KERNEL_MAX + 1 + 2} in this story)')
    cpu = time.process_time() - t0
    rss = resource.getrusage(resource.RUSAGE_SELF).ru_maxrss
    rss_mib = rss / 2 ** 20 if sys.platform == 'darwin' else rss / 1024
    print(f'\nmodel CPU time {cpu:.3f} s, peak RSS {rss_mib:.1f} MiB (Python {sys.version.split()[0]}, '
          f'{os.uname().machine})')
    return ev


# ---------- the picture (geometry shared with stack.js) ----------
# The Overlay chapters' colours (DESIGN.md, "Colours"), as the hex of their tokens.
RED = '#c34f4b'; RED_SOFT = '#f4dfdf'; RED_MID = '#e7b9b7'   # --color-plot-red at 18% / 40% on white
SURFACE = '#fefdf9'                                          # --color-surface
PALE = '#f6f4ec'                                             # --color-paper (stat tiles)
W, H = 340, 402
X0, X1, RX = 10, 200, 216      # plates span X0..X1; the right column starts at RX
BOT, TOP = 300, 84             # stack zone
BASE_H = 18                    # the bottom plate (the whole tree) always shows
UY, UH = 36, 34                # the upper directory's box (here: the refusal)


def plate_geom(n):
    """(y, h) of each plate, bottom first; the bottom plate keeps BASE_H"""
    rest = n - 1
    h = min(24, (BOT - TOP - BASE_H) / rest) if rest else 0
    out = [(BOT - BASE_H, BASE_H)]
    y = BOT - BASE_H
    for _ in range(rest):
        y -= h
        out.append((y, h))
    return out


def rect(o, x, y, w, h, fill, stroke='none', sw=1, dash=None, rx=2):
    d = f' stroke-dasharray="{dash}"' if dash else ''
    o.append(f'<rect x="{x:.1f}" y="{y:.2f}" width="{w:.1f}" height="{h:.2f}" rx="{rx}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"{d}/>')


def stack_svg(fname, ev):
    """the state stack.js shows at call 131: 129 plates, the mount refused"""
    by = {e['call']: e for e in ev}
    f = by[LAST_OK]
    n = f['plates']
    fig = Figure(W, H + 76, f'overlayfs, call after call: after {LAST_OK} calls the stack holds {n} plates, '
                 f'and Docker refuses call {LAST_OK + 1}: max depth exceeded')
    o = fig.o
    T = lambda x, y, t, **kw: fig.text(x, y, t, halo=False, **kw)
    # header: the call and its phase
    T(X0, 18, f'Call {LAST_OK + 1}', fill=INK, weight=700, size=13)
    for j, p in enumerate(('mount', 'run', 'commit')):
        x = 178 + j * 52
        on = p == 'mount'
        rect(o, x, 5, 48, 18, TONE_SOFT if on else 'none', TONE_INK if on else RULE, 1.6 if on else 1, rx=9)
        T(x + 24, 18, p, anchor='middle', fill=TONE_INK if on else MUTED, weight=700 if on else None, size=11)
    # the plates: the extracted tree, then one per call 3..130
    geo = plate_geom(n)
    for i, (y, h) in enumerate(geo):
        if i == 0:
            rect(o, X0, y, X1 - X0, h - 1.5, SURFACE, RULE, 1.2)
            T(X0 + 6, y + 12.5, 'extracted tree · 70,000 files', size=11)
        else:
            fill = PAPER if i == 2 else '#ece9e9' if i == 1 else (RED_SOFT if i % 2 else RED_MID)
            rect(o, X0, y, X1 - X0, max(h - 0.4, 0.8), fill, rx=0)
    top = geo[-1][0]
    T(X0, top - 5, f'call {LAST_OK}’s plate on top', size=11)
    # the refusal
    rect(o, X0, UY, 320, UH, RED, rx=4)
    T(X0 + 160, UY + 15, 'mount: max depth exceeded', anchor='middle', fill=PAPER, weight=700, size=12.5)
    T(X0 + 160, UY + 29, f'{n} lower layers needed; Docker stops at {DOCKER_MAX}', anchor='middle', fill=PAPER, size=11)
    # right column: the last lookup, the count
    T(RX, 98, 'find README.md:', size=11)
    T(RX, 114, f"{f['look']} layers checked ✓", fill=INK, weight=700, size=11)
    T(RX, 129, 'it lives in the', size=11)
    T(RX, 143, 'bottom plate', size=11)
    mid = max((top + BOT - BASE_H) / 2, 176)
    T(RX, mid, f'{n - 1} plates', fill=INK, weight=700, size=12)
    T(RX, mid + 15, 'above the tree', size=11)
    # an honest line where stack.js shows its extraction and squash bars
    T(X0, 320, 'mount(2) itself is quick; the cost is making', size=11)
    T(X0, 335, 'every plate a local directory first.', size=11)
    # the depth gauge, 0..520 plates
    gy = 370
    X = lambda v: 10 + 320 * min(v, 520) / 520
    T(X0, gy - 8, 'plates in the stack', fill=INK, weight=600, size=11)
    T(330, gy - 8, f'{n}', anchor='end', fill=RED, weight=700, size=13)
    rect(o, 10, gy, 320, 12, SURFACE, RULE, 1)
    rect(o, 10, gy, X(n) - 10, 12, RED)
    for v, name in ((DOCKER_MAX, 'Docker 128'), (KERNEL_MAX, 'kernel 500')):
        o.append(f'<line x1="{X(v):.1f}" y1="{gy - 3}" x2="{X(v):.1f}" y2="{gy + 15}" stroke="{INK}" stroke-width="1.6"/>')
        T(X(v), gy + 26, name, anchor='end' if v > 400 else 'middle', fill=INK, size=11)
    # the counters (HTML in stack.js)
    stats = [('plates in the stack', f'{n}'), ('layers checked (lookup)', f"{f['look']}"),
             ('bytes copied', f"{f['copied']:,}"), ('Docker commits archived', f"{f['archived']:,}")]
    for j, (k, v) in enumerate(stats):
        x = 10 + (j % 2) * 162
        y = H + 4 + (j // 2) * 36
        rect(o, x, y, 158, 32, PALE, rx=5)
        T(x + 7, y + 12.5, k, size=11)
        T(x + 7, y + 27, v, fill=INK, weight=700, size=13)
    fig.save(fname)


if __name__ == '__main__':
    out = next((a for a in sys.argv[1:] if not a.startswith('--')), '.')
    os.makedirs(out, exist_ok=True)
    ev = model() if '--model' in sys.argv else play()
    stack_svg(os.path.join(out, 'stack.svg'), ev)
