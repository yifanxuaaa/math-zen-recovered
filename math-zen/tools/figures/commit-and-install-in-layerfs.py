# Figures and numbers for "Commit, Merge and Install, Seen From the Workspace in LayerFS".
#
#   python3 tools/figures/commit-and-install-in-layerfs.py \
#       ../find-peace-in-math/notes/commit-and-install-in-layerfs/assets [--model]
#
# commit.svg   the plain version of commit.js: its last step in the "head moved" story.
#              The merged root is installed under the live page and the Installer has
#              told the kernel to forget the two inodes the merge changed.
# fields.svg   the structures a Commit touches: the Branch row and its compare-and-set,
#              the set of serials a merge changed, and the install fields of the Notebook.
# cost.svg     two bar groups: bytes one Commit of the story writes, LayerFS against a
#              Docker commit of an overlayfs upper directory; and inode-table pages the
#              Commit reads and writes as the repository grows from 10^3 to 10^7 inodes.
# With --model it prints every number the page quotes and the step data of commit.js.
#
# The model copies, at the level of page counts and serial sets, these pieces of
# LayerFS 2.0 (branch layerfs_v2_0_0 at 8676948f10):
#   core/crates/layerfs-content/src/filesystem/limits.rs
#       inode leaf pages hold 50 to 100 rows, branch pages 64 to 127 children; a row is
#       a serial (8 B) and a 73-byte InodeValue, 81 B; a page is 44 B plus its rows
#       (docs/architecture/core/filesystem-trees/README.md, "Pages and the root").
#   core/crates/layerfs-content/src/filesystem/sorted/page.rs
#       a localized update rewrites the pages on the paths to its changes and reads only
#       the children its changes reach plus the neighbour an underfull page joins.
#   core/crates/layerfs-content/src/merge/serial.rs
#       merge by serial: walk one side's changed serials from the base, read each on the
#       other side; unchanged there -> take it; equal -> nothing; else decide.
#   engine/crates/layerfs-store-service/src/store/live.rs
#       changed_serials(candidate, merged) and the scan of live rows against that set.
#   engine/crates/layerfs-store-service/src/store/commit_merge.rs
#       stale_after_install: one inode notice per changed or vanished serial the
#       Workspace showed, one entry notice per rebound name of a directory in both.
# What it does not copy: the exact split points of the sorted engine (it re-partitions a
# run of touched pages evenly), directory pages (counted as one page per changed
# directory, true for directories under about 300 names), and file pages, which the
# "Files as Ropes and Trees" page models (5 pages, one 40-byte piece and a file root for
# the 24 MiB story file, big.txt).
#
# The story's repository has 70,000 files, the size of LayerFS's largest test fixture
# (engine/crates/layerfs-store-service/tests/support/installed_store.rs); the model
# counts it as N = 70,000 inodes. Serials are given breadth first as Init gives them
# (engine/crates/layerfs-project/src/import/scan.rs), every inode page full at the start.
# Where the story's inodes sit is chosen, as a fraction of N, and said below. The bars
# also run the same story on repositories of 10^3 to 10^7 inodes.
import math, os, resource, sys, time

INK = '#26392f'; MUTED = '#5d6b60'; RULE = '#d3d9c6'; PAPER = '#ffffff'
ORANGE = '#cf7b26'; BLUE = '#3275b4'; GREEN = '#318454'; RED = '#c34f4b'
TONE_SOFT = '#eae7f8'; TONE_INK = '#554b74'   # --color-language-soft / -ink
SURFACE = '#fdfcf8'

LEAF_MIN, LEAF_MAX = 50, 100
BRANCH_MIN, BRANCH_MAX = 64, 127
ROW = 81                  # serial 8 B + InodeValue 73 B
CHILD = 40                # serial 8 B + child id 32 B
PAGE_HEAD = 44            # envelope 13 + node header 31
PAGE_BYTES = 8192

# ---------------------------------------------------------------------------
# The inode table: a B+ tree of counts. Level 0 holds leaves (rows), level l > 0
# branch pages (children). Each page knows the range of serials beneath it.

class Table:
    def __init__(self, n):
        self.n = n
        leaves = []
        lo = 1
        while lo <= n:
            hi = min(n, lo + LEAF_MAX - 1)
            leaves.append([lo, hi, hi - lo + 1])
            lo = hi + 1
        if len(leaves) > 1 and leaves[-1][2] < LEAF_MIN:   # keep the last leaf filled
            a, b = leaves[-2], leaves[-1]
            total = a[2] + b[2]
            cut = a[0] + total // 2
            leaves[-2] = [a[0], cut - 1, cut - a[0]]
            leaves[-1] = [cut, b[1], b[1] - cut + 1]
        self.levels = [leaves]
        level = leaves
        while len(level) > 1:
            up = []
            for j in range(0, len(level), BRANCH_MAX):
                group = level[j:j + BRANCH_MAX]
                up.append([group[0][0], group[-1][1], len(group)])
            if len(up) > 1 and up[-1][2] < BRANCH_MIN:
                total = up[-2][2] + up[-1][2]
                k = total // 2
                first = len(level) - total
                up[-2] = [level[first][0], level[first + k - 1][1], k]
                up[-1] = [level[first + k][0], level[-1][1], total - k]
            self.levels.append(up)
            level = up

    @property
    def height(self): return len(self.levels)

    def pages(self): return sum(len(l) for l in self.levels)

    def bytes(self):
        b = sum(PAGE_HEAD + ROW * p[2] for p in self.levels[0])
        b += sum(PAGE_HEAD + CHILD * p[2] for l in self.levels[1:] for p in l)
        return b

    def leaf_of(self, serial):
        leaves = self.levels[0]
        lo, hi = 0, len(leaves) - 1
        while lo < hi:
            mid = (lo + hi) // 2
            if serial > leaves[mid][1]: lo = mid + 1
            else: hi = mid
        return lo

    def path_pages(self, serials):
        """distinct pages on the root-to-leaf paths of these serials"""
        seen = set()
        for s in serials:
            j = self.leaf_of(min(s, self.n))
            for d in range(self.height):
                seen.add((d, j))
                j = self.parent(d, j)
        return seen

    def parent(self, d, j):
        if d + 1 >= self.height: return 0
        # children of level d+1 page k cover consecutive pages of level d
        acc = 0
        for k, p in enumerate(self.levels[d + 1]):
            acc += p[2]
            if j < acc: return k
        return len(self.levels[d + 1]) - 1


def update(table, deleted=(), inserted=(), changed=()):
    """Pages read and written when rows change. A run of adjacent touched pages is
    re-partitioned evenly into pages within the fill bounds; a run left underfull reads
    and joins a neighbour. Parents of every rewritten page are rewritten, level by level.
    Returns (read, written, bytes written)."""
    deleted, inserted, changed = set(deleted), set(inserted), set(changed)
    leaves = table.levels[0]
    delta = {}
    for s in deleted: j = table.leaf_of(s); delta[j] = delta.get(j, 0) - 1
    for s in inserted: j = table.leaf_of(min(s, table.n)); delta[j] = delta.get(j, 0) + 1
    touched = set(delta) | {table.leaf_of(s) for s in changed}
    counts = [p[2] for p in leaves]
    read = 0; written = 0; nbytes = 0
    level_counts = counts
    lo_fill, hi_fill, width = LEAF_MIN, LEAF_MAX, ROW
    for d in range(table.height):
        n = len(level_counts)
        root = d == table.height - 1
        new = {j: level_counts[j] + delta.get(j, 0) for j in touched}
        runs = []
        for j in sorted(touched):
            if runs and j == runs[-1][-1] + 1: runs[-1].append(j)
            else: runs.append([j])
        parents_delta = {}
        parents_touched = set()
        for run in runs:
            total = sum(new[j] for j in run)
            read += len(run)
            span = list(run)
            if not root:
                k = max(1, math.ceil(total / hi_fill))
                while total < lo_fill * k and k > 1: k -= 1
                if total < lo_fill and n > len(span):   # join a neighbour
                    nb = span[-1] + 1 if span[-1] + 1 < n else span[0] - 1
                    read += 1
                    total += level_counts[nb]
                    span = sorted(span + [nb])
                    k = max(1, math.ceil(total / hi_fill))
            else:
                k = 1 if total > 0 else 0
            pages = [total // k + (1 if i < total % k else 0) for i in range(k)] if k else []
            written += len(pages)
            nbytes += sum(PAGE_HEAD + width * p for p in pages)
            if not root:
                ps = sorted({table.parent(d, j) for j in span})
                parents_touched.update(ps)
                parents_delta[ps[0]] = parents_delta.get(ps[0], 0) + len(pages) - len(span)
        if root: break
        touched = parents_touched
        delta = parents_delta
        level_counts = [p[2] for p in table.levels[d + 1]]
        lo_fill, hi_fill, width = BRANCH_MIN, BRANCH_MAX, CHILD
    return read, written, nbytes


# ---------------------------------------------------------------------------
# The story. Serials are breadth first: the root is 1, the top-level names follow in
# byte order (README.md, build, docs, src, tests, ...), so they share the first leaf with
# the root. build/'s 100 files are contiguous, as breadth-first numbering gives one
# directory's children; where they and src/'s files sit is chosen as a fraction of N.

def story(n):
    s = {
        'root': 1, 'README.md': 2, 'build/': 3, 'src/': 5,
        'build/* (100 files)': range(int(0.01 * n), int(0.01 * n) + 100),
        'src/util.rs': int(0.45 * n),
        'src/big.txt': int(0.60 * n),
        'notes.md (new)': n + 1,
        'lib/todo.txt (new, after the capture)': n + 2,
    }
    return s


def changes(n):
    s = story(n)
    ours_deleted = [s['build/']] + list(s['build/* (100 files)'])
    ours_changed = [s['root'], s['src/big.txt']]   # the root's listing (src -> lib, build gone, notes.md), the big file
    ours_inserted = [s['notes.md (new)']]
    theirs_changed = [s['README.md'], s['src/util.rs']]
    return s, ours_deleted, ours_changed, ours_inserted, theirs_changed


# A tiny merge by serial over values, to show the decisions the story makes. A value is
# (kind, content); None is absent. Base, ours and theirs are dicts serial -> value.
def merge_by_serial(base, ours, theirs):
    changed_from = sorted(s for s in set(base) | set(ours) if base.get(s) != ours.get(s))
    result = dict(theirs)
    decisions = {'take ours': 0, 'nothing to do': 0, 'decide': 0, 'deleted on theirs': 0}
    for s in changed_from:
        b, f, i = base.get(s), ours.get(s), theirs.get(s)
        if i == f: decisions['nothing to do'] += 1
        elif i == b:
            decisions['take ours'] += 1
            if f is None: result.pop(s, None)
            else: result[s] = f
        elif b is not None and f is not None and i is None: decisions['deleted on theirs'] += 1
        else: decisions['decide'] += 1
    return result, changed_from, decisions


def story_merge():
    base = {1: ('dir', 'root: README.md build docs src tests'), 2: ('file', 'readme v0'),
            3: ('dir', 'build'), 5: ('dir', 'src'), 7: ('file', 'util v0'), 8: ('file', 'big v0')}
    for k in range(200, 300): base[k] = ('file', f'build file {k}')
    ours = dict(base)
    ours[1] = ('dir', 'root: README.md docs lib notes.md tests')    # src -> lib (same serial 5), build gone
    ours[8] = ('file', 'big v1 (one line)')
    ours[1000] = ('file', 'notes.md')
    for k in [3] + list(range(200, 300)): del ours[k]
    theirs = dict(base)
    theirs[2] = ('file', 'readme v1')
    theirs[7] = ('file', 'util v1')
    merged, walked, decisions = merge_by_serial(base, ours, theirs)
    changed = sorted(s for s in set(ours) | set(merged) if ours.get(s) != merged.get(s))
    return walked, decisions, changed


def live_overlap(changed, live_inode_rows, live_entry_parents, cap=16):
    """live.rs hold_live: an inode row of a changed serial, or a name under a changed
    directory, overlaps. Changed is sorted; each lookup is a binary search."""
    import bisect
    hit = lambda s: (lambda i: i < len(changed) and changed[i] == s)(bisect.bisect_left(changed, s))
    found = sorted({s for s in live_inode_rows if hit(s)} | {p for p in live_entry_parents if hit(p)})
    return found[:cap]


STORY_N = 70_000


def model(out=print):
    t0 = time.process_time()
    rows = []
    for n in [10 ** 3, 10 ** 4, STORY_N, 10 ** 5, 10 ** 6, 10 ** 7]:
        t = Table(n)
        s, od, oc, oi, tc = changes(n)
        c_o = len(od) + len(oc) + len(oi)
        r, w, b = update(t, deleted=od, inserted=oi, changed=oc)     # construction
        mr, mw, mb = update(t, deleted=od, inserted=oi, changed=oc + tc)  # merged root, built on theirs
        theirs_read = len(t.path_pages(od + oc + [n]))               # values read on theirs, per serial
        diff_read = len(t.path_pages(od + oc + [n])) + w             # inode_changes(base, ours)
        changed_read = 2 * len(t.path_pages(tc))                      # changed_serials(candidate, merged)
        # Pages of the merged root that hold changes from both sides: every other page it
        # emits is byte-identical to one of our candidate or of the head, so the Save,
        # which names objects by content, stores it once.
        merge_new = len(t.path_pages(od + oc + [n]) & t.path_pages(tc))
        rows.append(dict(n=n, h=t.height, pages=t.pages(), bytes=t.bytes(), c_o=c_o, read=r, written=w,
                         wbytes=b, merge_read=diff_read + theirs_read, merge_written=mw, merge_bytes=mb, merge_new=merge_new,
                         changed_read=changed_read, invalidate_read=changed_read,
                         objects=w + 1 + FILE_PAGES_WRITTEN + 4, merge_objects=merge_new + 1))
    cpu = time.process_time() - t0
    rss = resource.getrusage(resource.RUSAGE_SELF).ru_maxrss
    rss_mib = rss / 2**20 if sys.platform == 'darwin' else rss / 1024
    walked, decisions, changed = story_merge()
    return rows, cpu, rss_mib, walked, decisions, changed


# ---------------------------------------------------------------------------
# Bytes of the story's Commit.
MIB = 2 ** 20
BIG = 24 * MIB            # lib/big.txt, the edit_localized test's 24 MiB file
NEW_FILE = 4096           # notes.md, 4 KiB as in the first chapter's model
FILE_PAGES_WRITTEN = 5    # Files as Ropes and Trees, model at 24 MiB
PIECE = 40
FILE_STATE = 93           # FileState bytes (docs/architecture/core/files/edits.md)
FS_ROOT = 116             # FilesystemRoot value bytes (filesystem-trees/README.md)


def layerfs_bytes(row):
    """an upper bound on bytes the story's Commit stores, before compression or deltas:
    inode pages exact (model), each directory and file page at most 8 KiB"""
    dirs = 1 * PAGE_BYTES                       # the root's listing; lib/'s is unchanged
    files = FILE_PAGES_WRITTEN * PAGE_BYTES + PIECE + FILE_STATE + NEW_FILE
    merge = row['merge_new'] * PAGE_BYTES + FS_ROOT  # the merged root's own new pages
    return row['wbytes'] + dirs + files + FS_ROOT + merge


SMALL = 4096              # the story's small files, 4 KiB as in the first chapter's model
SRC_FILES = 1000          # src/, renamed lib/, with big.txt among them


def docker_bytes():
    """a floor on the layer a Docker commit writes for the same story: file bytes before
    tar headers. An image layer is a tar of paths. With redirect_dir off, mv copies all of
    src/ into the upper directory as lib/; with it on, moby compares against the parent
    layer instead (daemon/graphdriver/overlay2/check.go), where lib/ is a new path. Either
    way every file of lib/ (big.txt whole and 999 small files) and notes.md go in."""
    return BIG + (SRC_FILES - 1) * SMALL + NEW_FILE


# ---------------------------------------------------------------------------
# Drawing helpers.

def esc(t): return str(t).replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')


class Svg:
    def __init__(self, w, h, title):
        self.w, self.h = w, h
        self.o = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}" '
                  f'font-family="\'DM Sans\', system-ui, sans-serif" font-size="12" fill="{MUTED}">',
                  f'<title>{esc(title)}</title>']

    def rect(self, x, y, w, h, fill=PAPER, stroke=INK, sw=1.1, dash=None, rx=3, opacity=None):
        d = f' stroke-dasharray="{dash}"' if dash else ''
        op = f' opacity="{opacity}"' if opacity is not None else ''
        self.o.append(f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" rx="{rx}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"{d}{op}/>')

    def text(self, x, y, t, anchor='start', fill=MUTED, size=12, weight=None, italic=False):
        extra = (f' font-weight="{weight}"' if weight else '') + (' font-style="italic"' if italic else '')
        self.o.append(f'<text x="{x:.1f}" y="{y:.1f}" text-anchor="{anchor}" fill="{fill}" font-size="{size}"{extra}>{esc(t)}</text>')

    def line(self, x1, y1, x2, y2, stroke=MUTED, sw=1, dash=None):
        d = f' stroke-dasharray="{dash}"' if dash else ''
        self.o.append(f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{stroke}" stroke-width="{sw}"{d}/>')

    def arrow(self, x1, y, x2, stroke=TONE_INK, sw=1.6, dash=None):
        self.line(x1, y, x2, y, stroke, sw, dash)
        d = 1 if x2 > x1 else -1
        self.o.append(f'<path d="M {x2 - 6 * d:.1f} {y - 4:.1f} L {x2:.1f} {y:.1f} L {x2 - 6 * d:.1f} {y + 4:.1f}" fill="none" stroke="{stroke}" stroke-width="{sw}"/>')

    def save(self, path):
        self.o.append('</svg>')
        with open(path, 'w') as f: f.write('\n'.join(self.o) + '\n')


def wrap(text, width):
    lines = ['']
    for word in text.split(' '):
        if lines[-1] and len(lines[-1] + ' ' + word) > width: lines.append(word)
        else: lines[-1] = (lines[-1] + ' ' + word).strip()
    return lines


# ---------------------------------------------------------------------------
# commit.svg: the last step of commit.js, story "head moved". Geometry shared with it.
CW, CH = 360, 412
ACTORS = ['Notebook', 'Sealer', 'Publisher', 'Store', 'Installer', 'Kernel']
PX0, PGAP, PY, PH = 4, 3, 6, 24
PW = (CW - 2 * PX0 - PGAP * (len(ACTORS) - 1)) / len(ACTORS)
TOP = 114
def pill_x(j): return PX0 + j * (PW + PGAP) + PW / 2


def commit_svg(path):
    g = Svg(CW, CH, 'The last step of a Commit whose Branch head had moved: the merged root Rm is the new Base under the live page, '
                     'the sealed page is retired, the head moved from C1 to C2 by compare-and-set, and the Installer tells the kernel to forget '
                     'the two inodes the merge changed, README.md and lib/util.rs.')
    for j, name in enumerate(ACTORS):
        on, asked = name == 'Installer', name == 'Kernel'
        g.rect(pill_x(j) - PW / 2, PY, PW, PH, TONE_SOFT if on else PAPER, TONE_INK if on else INK if asked else RULE,
               1.6 if on else 1.8 if asked else 1, dash='4 3' if asked else None, rx=12)
        g.text(pill_x(j), PY + 16, name, 'middle', TONE_INK if on else INK, 11, 600)
    g.arrow(pill_x(4) + 6, 38, pill_x(5) - 8)
    who = 'Installer → Kernel:'
    for k, line in enumerate(wrap(f'{who} forget inode README.md, forget inode lib/util.rs', 52)):
        if k == 0:
            g.o.append(f'<text x="6" y="62" fill="{INK}" font-size="12"><tspan font-weight="700" fill="{TONE_INK}">{esc(who)}</tspan>{esc(line[len(who):])}</text>')
        else:
            g.text(6, 62 + 15 * k, line, fill=INK)
    t = TOP
    g.text(6, t + 12, 'Notebook', fill=INK, weight=600)
    g.rect(6, t + 20, 168, 50, PAPER, RULE, 1, dash='4 3')
    g.text(12, t + 34, 'sealed page G', fill=MUTED, size=11, weight=600)
    g.text(12, t + 49, 'below the floor: retired', fill=MUTED, size=11)
    g.text(12, t + 62, 'in pages (RETIRE)', fill=MUTED, size=11)
    g.rect(6, t + 76, 168, 34, PAPER, ORANGE, 1.8)
    g.text(12, t + 89, 'live page G+1', fill=ORANGE, size=11, weight=600)
    g.text(12, t + 103, 'lib/todo.txt (new file)', fill=INK, size=11)
    g.rect(6, t + 116, 168, 26, SURFACE, RULE, 1)
    g.text(12, t + 133, 'Base = Rm', fill=MUTED, size=11, weight=600)
    x = 186
    g.text(x, t + 12, 'Store: Branch row', fill=INK, weight=600)
    g.rect(x, t + 20, 168, 50, PAPER, INK, 1)
    g.text(x + 6, t + 36, 'head = C2', fill=INK, size=11, weight=700)
    g.text(x + 6, t + 50, 'C2: parent C1, merged from C0', fill=MUTED, size=10.5)
    g.text(x + 6, t + 63, 'expected head: C1', fill=MUTED, size=10.5)
    g.text(x, t + 88, 'Install fields', fill=INK, weight=600)
    g.rect(x, t + 94, 168, 48, PAPER, INK, 1)
    for k, (a, b) in enumerate([('base_root', 'Rm'), ('installed', 'G'), ('captured', 'none')]):
        g.text(x + 6, t + 108 + 13 * k, a, fill=MUTED, size=11)
        g.text(x + 162, t + 108 + 13 * k, b, 'end', INK, 11, 600)
    y1 = t + 162
    g.text(6, y1, 'Roots built', fill=INK, weight=600)
    for k, name in enumerate(['R: our candidate', 'Rm: merged on C1']):
        g.rect(6 + 176 * k, y1 + 6, 168, 22, PAPER, GREEN, 1.6)
        g.text(14 + 176 * k, y1 + 21, name, fill=INK, size=11)
    y2 = y1 + 50
    g.text(6, y2, 'Serials the merge changed', fill=INK, weight=600)
    for k, name in enumerate(['README.md', 'lib/util.rs']):
        g.rect(6 + 116 * k, y2 + 6, 108, 22, PAPER, INK, 1)
        g.text(60 + 116 * k, y2 + 21, name, 'middle', INK, 11)
    y3 = y2 + 50
    g.text(6, y3, 'Kernel caches', fill=INK, weight=600)
    g.rect(6, y3 + 6, 348, 26, PAPER, INK, 1.4, dash='4 3')
    g.text(14, y3 + 23, '2 notices: inode README.md, inode lib/util.rs', fill=INK, size=11)
    g.save(path)


# ---------------------------------------------------------------------------
# fields.svg: the structures.

def fields_svg(path):
    W, H = 360, 420
    g = Svg(W, H, 'The structures a Commit touches. The Branch row in the Store, whose head moves only by a compare-and-set on its old value; '
                  'the publish request, which carries the expected head; the sorted set of serials a merge changed; and the Notebook\'s '
                  'install fields before and after an install.')
    # Branch row
    g.text(6, 18, 'Branch row (Store)', fill=INK, weight=600, size=13)
    cols = [('branch_id', '17 B'), ('base_layer_id', '33 B'), ('head_commit_id', '33 B')]
    x = 6
    for k, (name, size) in enumerate(cols):
        w = [100, 120, 124][k]
        g.rect(x, 26, w, 40, SURFACE if k < 2 else TONE_SOFT, INK if k == 2 else RULE, 1.6 if k == 2 else 1)
        g.text(x + w / 2, 42, name, 'middle', INK, 11, 600)
        g.text(x + w / 2, 58, size, 'middle', MUTED, 11)
        x += w + 2
    g.text(6, 84, 'Publish: one transaction, ending in', fill=MUTED, size=11)
    g.o.append(f'<text x="6" y="100" fill="{INK}" font-size="10.5" font-family="ui-monospace, monospace">UPDATE branch SET head_commit_id = new</text>')
    g.o.append(f'<text x="6" y="114" fill="{INK}" font-size="10.5" font-family="ui-monospace, monospace">WHERE branch_id = b AND base_layer_id = l</text>')
    g.o.append(f'<text x="6" y="128" fill="{INK}" font-size="10.5" font-family="ui-monospace, monospace">  AND head_commit_id = expected</text>')
    g.text(6, 146, '1 row updated: published. 0 rows: HeadMoved.', fill=MUTED, size=11)
    # changed serials
    y = 176
    g.text(6, y, 'Serials a merge changed', fill=INK, weight=600, size=13)
    vals = ['2', f'{story(STORY_N)["src/util.rs"]:,}', '…']   # README.md and util.rs
    for k, v in enumerate(vals):
        g.rect(6 + 64 * k, y + 8, 60, 24, PAPER, INK, 1.2)
        g.text(36 + 64 * k, y + 24, v, 'middle', INK, 11)
    g.text(200, y + 18, 'sorted u64, shared,', fill=MUTED, size=11)
    g.text(200, y + 32, 'binary search per row', fill=MUTED, size=11)
    g.text(6, y + 50, 'differ between our candidate and the merged root', fill=MUTED, size=11)
    # install fields
    y = 252
    g.text(6, y, 'Install fields (Notebook)', fill=INK, weight=600, size=13)
    head = [('field', 'before', 'after install')]
    rowsd = [('active', 'G+1', 'G+1'), ('captured', 'G', 'none'), ('installed', 'G−1', 'G'),
             ('base_root', 'R0', 'R (ours) or Rm'), ('base_readers', '0 (waited for)', '0'),
             ('maintenance', '', 'RETIRE G queued')]
    xs = [6, 112, 212]
    for k, (a, b, c) in enumerate(head + rowsd):
        yy = y + 22 + 22 * k
        if k == 0:
            for xx, t in zip(xs, (a, b, c)): g.text(xx + 4, yy, t, fill=MUTED, size=11, weight=600)
            g.line(6, yy + 6, 354, yy + 6, RULE)
            continue
        g.text(xs[0] + 4, yy, a, fill=INK, size=11, weight=600)
        g.text(xs[1] + 4, yy, b, fill=BLUE if b == 'G' else MUTED, size=11)
        changed = b != c
        g.text(xs[2] + 4, yy, c, fill=ORANGE if c == 'G+1' else INK if changed else MUTED, size=11, weight=600 if changed else None)
    g.text(6, y + 22 + 22 * len(head + rowsd) + 4, 'Rows of G+1 are not touched; a merged install also deletes', fill=MUTED, size=11)
    g.text(6, y + 22 + 22 * len(head + rowsd) + 18, 'carried mtime-only rows of changed serials.', fill=MUTED, size=11)
    g.save(path)


# ---------------------------------------------------------------------------
# cost.svg

def fmt_dec(b):
    return f'{b / 1e6:.1f} MB' if b >= 1e6 else f'{b / 1e3:.0f} kB'


def fmt_bytes(b):
    if b >= MIB: return f'{b / MIB:.1f} MiB'
    return f'{b / 1024:.0f} KiB'


def cost_svg(path, rows):
    W, H = 360, 424
    r5 = next(r for r in rows if r['n'] == STORY_N)
    lb, db = layerfs_bytes(r5), docker_bytes()
    g = Svg(W, H, f'Bars. Bytes one Commit of the story writes: LayerFS at most {fmt_dec(lb)}, a Docker commit of the overlayfs upper directory at least {fmt_dec(db)}, all of lib/ included. '
                  'Below, inode-table pages the Commit writes and the merge reads, for repositories of a thousand to ten million inodes: they grow with the height of the tree, not with its size.')
    g.text(6, 18, 'Bytes one Commit writes (the story)', fill=INK, weight=600, size=13)
    lo, hi = math.log10(1e3), math.log10(1e8)
    X0, X1 = 96, 340
    X = lambda v: X0 + (math.log10(max(v, 1e3)) - lo) / (hi - lo) * (X1 - X0)
    for k, (label, v, col, note) in enumerate([('LayerFS', lb, GREEN, f'≤ {fmt_dec(lb)}'),
                                                ('Docker commit', db, RED, f'≥ {fmt_dec(db)}')]):
        y = 32 + 30 * k
        g.text(X0 - 6, y + 14, label, 'end', INK, 11, 600)
        g.rect(X0, y, X(v) - X0, 20, col, col, 1, rx=2, opacity=0.85)
        g.text(min(X(v) + 4, X1 - 60), y + 14, note, fill=INK, size=11) if X(v) + 70 < W else g.text(X(v) - 4, y + 14, note, 'end', PAPER, 11, 600)
    for v, t in [(1e3, '1 kB'), (1e5, '100 kB'), (1e7, '10 MB')]:
        g.line(X(v), 94, X(v), 98, MUTED)
        g.text(X(v), 110, t, 'middle', MUTED, 10.5)
    g.line(X0, 94, X1, 94, MUTED)
    g.text(6, 128, 'log scale. Docker\'s layer holds all of lib/, big.txt whole.', fill=MUTED, size=11)
    # pages vs N
    y0 = 158
    g.text(6, y0, 'Inode-table pages, same story, growing repository', fill=INK, weight=600, size=13)
    rows = [r for r in rows if r['n'] != STORY_N]   # the bars: powers of ten
    maxv = max(max(r['written'], r['merge_read']) for r in rows)
    BX0, BX1 = 96, 300
    Xp = lambda v: BX0 + v / maxv * (BX1 - BX0)
    g.rect(96, y0 + 10, 10, 10, ORANGE, ORANGE, 1, rx=1); g.text(110, y0 + 19, 'written by construction', fill=INK, size=10.5)
    g.rect(236, y0 + 10, 10, 10, BLUE, BLUE, 1, rx=1); g.text(250, y0 + 19, 'read by the merge', fill=INK, size=10.5)
    y = y0 + 30
    for r in rows:
        label = 'N = 10' + '⁰¹²³⁴⁵⁶⁷⁸⁹'[round(math.log10(r['n']))]
        g.text(BX0 - 6, y + 13, label, 'end', INK, 11, 600)
        g.rect(BX0, y, Xp(r['written']) - BX0, 10, ORANGE, ORANGE, 1, rx=1)
        g.text(Xp(r['written']) + 4, y + 9, f'{r["written"]} written', fill=INK, size=10)
        g.rect(BX0, y + 12, Xp(r['merge_read']) - BX0, 10, BLUE, BLUE, 1, rx=1)
        g.text(Xp(r['merge_read']) + 4, y + 21, f'{r["merge_read"]} read', fill=INK, size=10)
        g.text(6, y + 23, f'height {r["h"]}', fill=MUTED, size=10)
        y += 40
    g.text(6, y + 8, f'Pages in the table grow from {rows[0]["pages"]:,} to {rows[-1]["pages"]:,}', fill=MUTED, size=11)
    g.text(6, y + 22, '(10,000×); the Commit\'s pages grow with the height.', fill=MUTED, size=11)
    g.save(path)


def main():
    out = sys.argv[1] if len(sys.argv) > 1 and not sys.argv[1].startswith('--') else '.'
    rows, cpu, rss, walked, decisions, changed = model()
    commit_svg(os.path.join(out, 'commit.svg'))
    fields_svg(os.path.join(out, 'fields.svg'))
    cost_svg(os.path.join(out, 'cost.svg'), rows)
    if '--model' in sys.argv:
        print('Inode table and the story Commit (pages):')
        print(f'{"N":>12} {"h":>2} {"pages":>8} {"table MiB":>9} {"c_o":>4} {"read":>5} {"written":>7} {"wbytes":>7} {"merge read":>10} {"merge written":>13} {"changed read":>12}')
        for r in rows:
            print(f'{r["n"]:>12,} {r["h"]:>2} {r["pages"]:>8,} {r["bytes"] / MIB:>9.1f} {r["c_o"]:>4} {r["read"]:>5} {r["written"]:>7} {r["wbytes"]:>7,} {r["merge_read"]:>10} {r["merge_written"]:>13} {r["changed_read"]:>12}')
        r5 = next(r for r in rows if r['n'] == STORY_N)
        print(f'\nStory at N = {STORY_N:,}: our changed serials c_o = {r5["c_o"]}')
        s = story(STORY_N)
        for k, v in s.items():
            print(f'  {k:42} {v if isinstance(v, int) else f"{v.start:,}..{v.stop - 1:,}"}')
        print(f'Objects stored by construction: {r5["objects"]} = {r5["written"]} inode pages + 1 directory page + {FILE_PAGES_WRITTEN} file pages + piece + file root + new file + filesystem root')
        print(f'Merged root: emits {r5["merge_written"]} inode pages, {r5["merge_new"]} new after content addressing; objects added {r5["merge_objects"]} (with its filesystem root)')
        print('merge_new by N: ' + ', '.join(f'{r["n"]:,}: {r["merge_new"]}' for r in rows))
        print(f'LayerFS Commit bytes (upper bound): {layerfs_bytes(r5):,} B = {fmt_dec(layerfs_bytes(r5))} = {fmt_bytes(layerfs_bytes(r5))}')
        print(f'  inode pages {r5["wbytes"]:,} B exact; 1 directory page and {FILE_PAGES_WRITTEN} file pages at most {PAGE_BYTES:,} B each;'
              f' piece {PIECE} B, FileState {FILE_STATE} B, new file {NEW_FILE} B, FilesystemRoot {FS_ROOT} B')
        print(f'Docker commit layer (floor, file bytes before tar headers): {docker_bytes():,} B = {fmt_dec(docker_bytes())}')
        print(f'Ratio: {docker_bytes() / layerfs_bytes(r5):.0f}x')
        print(f'\nMerge by serial (story values): walked {len(walked)} changed serials of ours; decisions {decisions}')
        print(f'changed_serials(candidate, merged) = {changed}  -> {len(changed)} serials, {len(changed)} inode notices, 0 entry notices')
        s5 = story(STORY_N)
        ch = sorted([s5['README.md'], s5['src/util.rs']])
        print(f'Live check, head moved: overlap = {live_overlap(ch, [s5["lib/todo.txt (new, after the capture)"]], [s5["src/"]])}')
        print(f'Live check, overlap story: overlap = {live_overlap(ch, [s5["src/util.rs"]], [])}  (LiveConflict names lib/util.rs)')
        print(f'\nModel CPU {cpu:.3f} s, peak RSS {rss:.1f} MiB (Python {sys.version.split()[0]})')


if __name__ == '__main__':
    main()
