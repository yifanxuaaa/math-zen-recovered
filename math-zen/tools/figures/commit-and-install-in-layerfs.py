# Figures and numbers for "Commit, Merge and Install, Seen From the Workspace in LayerFS".
#
#   python3 tools/figures/commit-and-install-in-layerfs.py \
#       ../find-peace-in-math/notes/commit-and-install-in-layerfs/assets [--model]
#
# commit.svg   the plain version of commit.js: call 1's commit, its bytes stored. The
#              inode table with 3 new pages on the path to big.txt's serial, every other
#              page shared by the new root (green), and a strip with Docker's archive of
#              the same call and the plates under the next call.
# publish.svg  the plain version of publish.js, its last step: call 2 won the race for the
#              head (c1 -> c2), agent B merged by serial (two change lists, no serial on
#              both) and published B over c2; overlayfs would extract a merged tree.
# install.svg  the plain version of install.js, story "merged root", its last step: the
#              merged root is B's Base under the live page, the floor above the sealed
#              page, and the kernel told to forget /, src and lib.
# fields.svg   the structures a Commit touches: the Branch row and its compare-and-set,
#              the set of serials a merge changed, and the install fields of the Notebook.
# cost.svg     bytes each commit of the story writes, LayerFS against Docker, to scale;
#              and inode-table pages one commit writes as the repository grows from 10^3
#              to 10^7 files.
# With --model it prints every number the page and its pictures quote. Chapter 1's
# layerfs-overlay-layerfs.py imports this file's model (Table, update, story and the
# byte constants); keep those names.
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
#   engine/crates/layerfs-store-service/src/store/commit.rs, commit_merge.rs
#       head read, merge before the lane, then in the lane a second read and, if the head
#       moved again, merge_in_lane over only what landed (at most LANE_MERGE_PATHS 1,024).
#   engine/crates/layerfs-store-service/src/store/live.rs
#       hold_live: a live inode row of a changed serial, or a live name under a changed
#       directory, refuses LiveConflict (at most 16 paths named).
#   engine/crates/layerfs-store-service/src/store/commit_merge.rs
#       stale_after_install: one inode notice per changed or vanished serial the
#       Workspace showed, one entry notice per rebound name of a directory in both.
# What it does not copy: the exact split points of the sorted engine (it re-partitions a
# run of touched pages evenly), directory pages (counted as one page of at most 8 KiB per
# changed directory, true for directories under about 300 names), and file pages, which
# the "Files as Ropes and Trees" page models (5 pages, one 40-byte piece and a file root
# for the 24 MiB story file, big.txt).
#
# The story is chapter 1's, one commit per Bash call: call 1 edits one 40-byte line of
# src/big.txt (24 MiB); call 2 runs mv src lib; agent B, its long call mounted over c1,
# commits README.md and one line of src/util.rs at the same moment as call 2, loses the
# race for the head and merges by serial; call 3 runs rm -r build (100 files); call 4
# creates notes.md (4 KiB); calls 5 on each edit one more line of lib/big.txt. The
# repository has 70,000 files, the size of LayerFS's largest test fixture
# (engine/crates/layerfs-store-service/tests/support/installed_store.rs); the model
# counts it as N = 70,000 inodes. Serials are given breadth first as Init gives them
# (engine/crates/layerfs-project/src/import/scan.rs), every inode page full at the start.
# Where the story's inodes sit is chosen, as a fraction of N, and said below.
# Docker's side (bytes archived per call, plates, the extracted merged tree) is chapter
# 1's stack model, layerfs-overlay-stack.py, loaded here and printed with --model.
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
# The story. Serials are breadth first: the root is 1 and the top-level names follow, so
# they share the first leaf with the root; their numbers are chapter 2's illustrative ones
# (src 2, README.md 7), which the series uses on every page. build/'s 100 files are contiguous, as breadth-first numbering gives one
# directory's children; where they and src/'s files sit is chosen as a fraction of N.

def story(n):
    return {
        'root': 1, 'src/': 2, 'build/': 3, 'README.md': 7,
        'build/* (100 files)': range(int(0.01 * n), int(0.01 * n) + 100),
        'src/util.rs': int(0.45 * n),
        'src/big.txt': int(0.60 * n),
        'notes.md (new)': n + 1,
    }


STORY_N = 70_000

# Bytes of a commit, besides the inode pages.
MIB = 2 ** 20
BIG = 24 * MIB            # src/big.txt, later lib/big.txt: the edit_localized test's 24 MiB file
SMALL = 4096              # notes.md and the story's other files, 4 KiB as in chapter 1
FILE_PAGES_WRITTEN = 5    # Files as Ropes and Trees, model at 24 MiB
PIECE = 40
FILE_STATE = 93           # FileState bytes (docs/architecture/core/files/edits.md)
FS_ROOT = 116             # FilesystemRoot value bytes (filesystem-trees/README.md)
ROPE = FILE_PAGES_WRITTEN * PAGE_BYTES + PIECE + FILE_STATE   # an edited 24 MiB file


def calls(n):
    """what each call of the story changes, as serials and other objects"""
    s = story(n)
    build = [s['build/']] + list(s['build/* (100 files)'])
    return {
        1: dict(what='edit one line of src/big.txt', changed=[s['src/big.txt']], files=ROPE),
        2: dict(what='mv src lib', changed=[s['root']], dirs=1),
        3: dict(what='rm -r build', deleted=build, changed=[s['root']], dirs=1),
        4: dict(what='create notes.md', inserted=[n + 1], changed=[s['root']], dirs=1, files=SMALL),
        'ff': dict(what='edit one line of lib/big.txt', changed=[s['src/big.txt']], files=ROPE),
    }


def commit_cost(table, c):
    """pages and bytes one call's commit stores: inode pages exact (the model), each
    directory and file page at most 8 KiB: an upper bound before compression and deltas"""
    r, w, b = update(table, deleted=c.get('deleted', ()), inserted=c.get('inserted', ()), changed=c.get('changed', ()))
    dirs, files = c.get('dirs', 0), c.get('files', 0)
    objects = w + dirs + (FILE_PAGES_WRITTEN + 2 if files == ROPE else 1 if files else 0) + 1
    serials = len(c.get('deleted', ())) + len(c.get('inserted', ())) + len(c.get('changed', ()))
    return dict(read=r, pages=w, inode_bytes=b, bytes=b + dirs * PAGE_BYTES + files + FS_ROOT,
                objects=objects, serials=serials)


def merge_pages(table, n):
    """B's merge: pages of the merged root that hold changes of both sides. What landed
    (c1 -> c2) is the root's row; B changed README.md and util.rs. Every other page the
    merged root has is byte-identical to one of c2's or of B's own candidate, so a Save,
    which names objects by content, stores it once."""
    s = story(n)
    new = len(table.path_pages([s['root']]) & table.path_pages([s['README.md'], s['src/util.rs']]))
    return dict(pages=new, bytes=new * PAGE_BYTES + FS_ROOT)


# A tiny merge by serial over values, to show the decisions B's merge makes. A value is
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


def story_merge(n=STORY_N):
    """base c1, theirs c2 (call 2: the root's listing says lib, serial 2 kept), ours B
    (README.md and util.rs). Returns the serials each side changed, the decisions, the
    serials whose value differs between B's candidate and the merged root, and the
    directory util.rs ends up in."""
    s = story(n)
    util = s['src/util.rs']
    c1 = {1: ('dir', {'README.md': 7, 'build': 3, 'docs': 4, 'src': 2, 'tests': 6}), 7: ('file', 'readme v0'),
          2: ('dir', {'util.rs': util, 'big.txt': s['src/big.txt']}), util: ('file', 'util v0')}
    c2 = dict(c1)
    c2[1] = ('dir', {'README.md': 7, 'build': 3, 'docs': 4, 'lib': 2, 'tests': 6})
    b = dict(c1)
    b[7] = ('file', 'readme vB')
    b[util] = ('file', 'util vB')
    landed = sorted(k for k in c2 if c2[k] != c1.get(k))
    merged, walked, decisions = merge_by_serial(c1, b, c2)
    changed = sorted(k for k in set(b) | set(merged) if b.get(k) != merged.get(k))
    parent = next(name for name, ser in merged[1][1].items() if ser == 2)
    return dict(landed=landed, walked=walked, decisions=decisions, changed=changed,
                both=sorted(set(landed) & set(walked)), util_at=f'{parent}/util.rs')


def notices(n=STORY_N):
    """stale_after_install(shown = B's candidate, installed = the merged root): an inode
    notice per changed serial the Workspace showed and, for a directory in both, an entry
    notice per name whose binding differs"""
    m = story_merge(n)
    before = {'README.md', 'build', 'docs', 'src', 'tests'}
    after = {'README.md', 'build', 'docs', 'lib', 'tests'}
    return dict(inode=len(m['changed']), entry=len(before ^ after), names=sorted(before ^ after))


def live_overlap(changed, live_inode_rows, live_entry_parents, cap=16):
    """live.rs hold_live: an inode row of a changed serial, or a name under a changed
    directory, overlaps. Changed is sorted; each lookup is a binary search."""
    import bisect
    hit = lambda s: (lambda i: i < len(changed) and changed[i] == s)(bisect.bisect_left(changed, s))
    found = sorted({s for s in live_inode_rows if hit(s)} | {p for p in live_entry_parents if hit(p)})
    return found[:cap]


def docker_story():
    """Docker's side, from chapter 1's stack model: per call the bytes archived from the
    upper directory and the plates under the next call; B's extracted merged tree"""
    import importlib.util
    here = os.path.dirname(os.path.abspath(__file__))
    spec = importlib.util.spec_from_file_location('stack', os.path.join(here, 'layerfs-overlay-stack.py'))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    ev = {e['call']: e for e in mod.play()}
    return ev


def model():
    t0 = time.process_time()
    rows = []
    for n in [10 ** 3, 10 ** 4, STORY_N, 10 ** 5, 10 ** 6, 10 ** 7]:
        t = Table(n)
        per = {k: commit_cost(t, c) for k, c in calls(n).items()}
        rows.append(dict(n=n, h=t.height, pages=t.pages(), bytes=t.bytes(), per=per, merge=merge_pages(t, n),
                         theirs_read=len(t.path_pages([story(n)['README.md'], story(n)['src/util.rs']]))))
    cpu = time.process_time() - t0
    rss = resource.getrusage(resource.RUSAGE_SELF).ru_maxrss
    rss_mib = rss / 2**20 if sys.platform == 'darwin' else rss / 1024
    return rows, cpu, rss_mib


# ---------------------------------------------------------------------------
# Drawing helpers.

def esc(t): return str(t).replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')


def mix(c, p):
    """c at p % over white, as color-mix(in oklab, c p%, white) roughly does"""
    r, g, b = (int(c[i:i + 2], 16) for i in (1, 3, 5))
    f = lambda v: round(v * p / 100 + 255 * (1 - p / 100))
    return f'#{f(r):02x}{f(g):02x}{f(b):02x}'


class Svg:
    def __init__(self, w, h, title):
        self.w, self.h = w, h
        self.o = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}" '
                  f'font-family="\'DM Sans\', system-ui, sans-serif" font-size="11" fill="{MUTED}">',
                  f'<title>{esc(title)}</title>']

    def rect(self, x, y, w, h, fill=PAPER, stroke=INK, sw=1.1, dash=None, rx=3, opacity=None):
        d = f' stroke-dasharray="{dash}"' if dash else ''
        op = f' opacity="{opacity}"' if opacity is not None else ''
        self.o.append(f'<rect x="{x:.1f}" y="{y:.1f}" width="{max(0, w):.1f}" height="{h:.1f}" rx="{rx}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"{d}{op}/>')

    def text(self, x, y, t, anchor='start', fill=MUTED, size=11, weight=None, italic=False, mono=False):
        extra = (f' font-weight="{weight}"' if weight else '') + (' font-style="italic"' if italic else '')
        extra += ' font-family="ui-monospace, monospace"' if mono else ''
        self.o.append(f'<text x="{x:.1f}" y="{y:.1f}" text-anchor="{anchor}" fill="{fill}" font-size="{size}"{extra}>{esc(t)}</text>')

    def line(self, x1, y1, x2, y2, stroke=MUTED, sw=1, dash=None):
        d = f' stroke-dasharray="{dash}"' if dash else ''
        self.o.append(f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{stroke}" stroke-width="{sw}"{d}/>')

    def path(self, d, stroke=INK, sw=1.4, fill='none'):
        self.o.append(f'<path d="{d}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"/>')

    def save(self, path):
        self.o.append('</svg>')
        with open(path, 'w') as f: f.write('\n'.join(self.o) + '\n')


def fmt(n): return f'{round(n):,}'


# ---------------------------------------------------------------------------
# commit.svg: commit.js at "Call 1 · bytes stored". Geometry shared with it.
BX = [32, 87, 142, 197, 252, 307]
ROOT_Y, BR_Y, LF_Y, OLD_X, NEW_X = 84, 132, 182, 116, 226


def leaf_x(k, i): return BX[k] + (12 if i else -12)


def commit_svg(path, c1, docker1):
    W, H = 340, 410
    g = Svg(W, H, f'Call 1’s commit. The inode table of the Base, 1 root, 6 branches and 700 leaves (12 drawn): the new root of commit 1 '
                  f'has new pages only on the path to big.txt’s serial, 3 of 707, and points at every other page of the old tree, shared, '
                  f'not copied. It stores {fmt(c1)} B at most; Docker archives the call’s upper directory, {fmt(docker1)} B, and stacks one more plate.')
    g.text(10, 18, 'Call 1 · bytes stored', fill=INK, size=13, weight=700)
    g.text(W - 6, 18, 'head c0', 'end', TONE_INK, weight=700)
    g.rect(10, 28, W - 16, 24, mix(BLUE, 10), BLUE, 1.4, rx=4)
    g.text(16, 44, 'sealed', fill=BLUE, weight=700)
    x = 62
    for r in ['big.txt inode row', 'cell row 1,269 B']:
        w = max(54, len(r) * 5.6 + 10)
        g.rect(x, 32, w, 16, mix(BLUE, 22), BLUE, 1)
        g.text(x + w / 2, 44, r, 'middle', INK)
        x += w + 4
    g.text(10, ROOT_Y + 4, 'root', italic=True)
    shared_f, shared_s = mix(GREEN, 26), GREEN
    for k in range(6):
        g.line(OLD_X, ROOT_Y + 10, BX[k], BR_Y - 8, RULE, 1.1)
        for i in (0, 1):
            g.line(BX[k], BR_Y + 8, leaf_x(k, i), LF_Y - 7, RULE, 1.1)
    for k in range(6):
        if k == 3: g.line(NEW_X, ROOT_Y + 10, BX[k] + 5, BR_Y - 13, INK, 1.6)
        else: g.line(NEW_X, ROOT_Y + 10, BX[k], BR_Y - 8, GREEN, 1.5)
    g.line(BX[3] + 5, BR_Y + 3, leaf_x(3, 0) + 5, LF_Y - 12, INK, 1.6)
    g.line(BX[3] + 5, BR_Y + 3, leaf_x(3, 1), LF_Y - 7, GREEN, 1.4)
    for k in range(6):
        if k == 3: g.rect(BX[k] - 22, BR_Y - 8, 44, 16, PAPER, MUTED, 1, dash='3 2')
        else: g.rect(BX[k] - 22, BR_Y - 8, 44, 16, shared_f, shared_s, 1.2)
        for i in (0, 1):
            if (k, i) == (3, 0): g.rect(leaf_x(k, i) - 10, LF_Y - 7, 20, 14, PAPER, MUTED, 1, dash='3 2', rx=2)
            else: g.rect(leaf_x(k, i) - 10, LF_Y - 7, 20, 14, shared_f, shared_s, 1.1, rx=2)
    g.rect(leaf_x(3, 0) - 5, LF_Y - 12, 20, 14, PAPER, INK, 2)
    g.text(leaf_x(3, 0) + 3, LF_Y + 15, 'big.txt', 'middle', INK, weight=600)
    g.rect(BX[3] - 17, BR_Y - 13, 44, 16, PAPER, INK, 2)
    g.text(BX[3] + 5, BR_Y - 1, 'new', 'middle', INK, weight=700)
    g.rect(OLD_X - 30, ROOT_Y - 10, 60, 20, SURFACE, MUTED, 1.4, rx=4)
    g.text(OLD_X, ROOT_Y + 4, 'c0', 'middle', MUTED, weight=700)
    g.text(OLD_X, ROOT_Y - 15, 'old root', 'middle')
    g.rect(NEW_X - 25, ROOT_Y - 15, 60, 20, PAPER, INK, 2, rx=4)
    g.text(NEW_X + 5, ROOT_Y - 1, 'c1', 'middle', INK, weight=700)
    g.text(NEW_X + 41, ROOT_Y - 1, 'new root', fill=INK)
    g.text(10, LF_Y + 28, '1 root, 6 branches, 700 leaves (12 drawn)', italic=True)
    g.text(10, 230, 'files', italic=True)
    for fid, label, x in [('list', '/ listing', 112), ('big', 'big.txt', 172), ('util', 'util.rs', 232), ('notes', 'notes.md', 292)]:
        if fid == 'notes': g.rect(x - 28, 220, 56, 16, 'none', RULE, 1, dash='3 2')
        elif fid == 'big': g.rect(x - 28, 220, 56, 16, PAPER, INK, 2)
        else: g.rect(x - 28, 220, 56, 16, shared_f, shared_s, 1.1)
        g.text(x, 232, label, 'middle', MUTED if fid == 'notes' else INK, weight=700 if fid == 'big' else None)
    g.text(172, 249, '5 pages', 'middle', INK, weight=600)
    g.text(10, 249, 'green: shared', fill=GREEN, weight=600)
    sy, BX0, BW, SCALE = 266, 84, 170, 30e6
    X = lambda b: BX0 + BW * min(b, SCALE) / SCALE
    g.line(10, sy, W - 6, sy, RULE)
    g.text(10, sy + 16, 'What call 1’s commit writes', fill=INK, weight=700)
    g.text(10, sy + 35, 'LayerFS', fill=INK, weight=600)
    g.rect(BX0, sy + 25, BW, 13, SURFACE, RULE, 1, rx=2)
    g.rect(BX0, sy + 25, max(2.5, X(c1) - BX0), 13, INK, 'none', 0, rx=2)
    g.text(W - 6, sy + 35, f'{fmt(c1)} B', 'end', INK, weight=700)
    g.text(10, sy + 54, 'Docker', fill=RED, weight=600)
    g.rect(BX0, sy + 44, BW, 13, SURFACE, RULE, 1, rx=2)
    g.rect(BX0, sy + 44, X(docker1) - BX0, 13, RED, 'none', 0, rx=2)
    g.text(W - 6, sy + 54, f'{fmt(docker1)} B', 'end', RED, weight=700)
    g.text(BX0, sy + 70, '0', 'middle')
    g.line(X(BIG), sy + 58, X(BIG), sy + 61, MUTED)
    g.text(X(BIG), sy + 70, '24 MiB', 'middle')
    g.text(10, sy + 90, 'Under the next call’s mount', fill=INK, weight=700)
    g.text(10, sy + 108, 'LayerFS', fill=INK, weight=600)
    g.rect(BX0, sy + 98, BW, 13, SURFACE, RULE, 1, rx=2)
    g.rect(BX0, sy + 98, 3, 13, INK, 'none', 0, rx=1)
    g.text(W - 6, sy + 108, '1 root', 'end', INK, weight=700)
    g.text(10, sy + 126, 'overlayfs', fill=RED, weight=600)
    g.rect(BX0, sy + 116, BW, 13, SURFACE, RULE, 1, rx=2)
    PX = lambda v: BX0 + BW * min(v, 140) / 140
    g.rect(BX0, sy + 116, PX(2) - BX0, 13, mix(RED, 45), 'none', 0, rx=2)
    g.line(PX(1), sy + 116, PX(1), sy + 129, PAPER)
    g.line(PX(128), sy + 113, PX(128), sy + 133, INK, 1.4)
    g.text(PX(128), sy + 143, 'Docker’s limit, 128', 'middle')
    g.text(W - 6, sy + 126, '2 plates', 'end', RED, weight=700)
    g.save(path)


# ---------------------------------------------------------------------------
# publish.svg: publish.js's last step.

def publish_svg(path, m, merge, extract):
    W, H = 340, 404
    g = Svg(W, H, f'Two commits over c1 raced for the Branch head. Call 2 went through the lane first and moved the head from c1 to c2 '
                  f'by compare-and-set; agent B then found c2, merged by serial (the changes that landed, serial 1, and B’s, serials 7 '
                  f'and {m["walked"][-1]:,}, share no serial, so nothing conflicts and util.rs lands at {m["util_at"]}), and published B where head = c2. '
                  f'The merged root has {merge["pages"]} new pages, at most {fmt(merge["bytes"])} B. overlayfs, matching by path, would extract a merged tree, {fmt(extract)} B.')
    g.text(10, 18, 'B publishes', fill=INK, size=13, weight=700)
    LA, LB, CW, GX, IN = 56, 92, 74, 150, 240 - 74 - 6
    for y in (LA, LB): g.line(10, y + 13, 236, y + 13, RULE, 1, dash='2 3')
    g.line(GX, LA - 20, GX, LB + 20, TONE_INK, 2.4, dash='5 3')
    g.text(GX, LB + 33, 'the lane: one Commit at a time', 'middle', TONE_INK)
    g.rect(240, 44, 94, 60, TONE_SOFT, TONE_INK, 1.6, rx=5)
    g.text(287, 59, 'Branch head', 'middle', TONE_INK, weight=600)
    g.text(287, 86, 'B', 'middle', GREEN, 22, 700)
    g.text(10, LA + 4, 'call 2: published c2 ✓', fill=TONE_INK, weight=600)
    g.rect(IN, LB - 12, CW, 26, mix(GREEN, 12), GREEN, 1.6, rx=5)
    g.text(IN + CW / 2, LB - 1, 'agent B', 'middle', INK, weight=700)
    g.text(IN + CW / 2, LB + 11, 'expects c2', 'middle')
    g.text(IN + CW / 2, LB - 17, 'published ✓', 'middle', GREEN, weight=700)
    g.text(W - 6, LB + 33, '1 row ✓', 'end', TONE_INK, weight=700)
    g.text(W / 2, LB + 52, 'UPDATE: head := B where head = c2', 'middle', TONE_INK, weight=600)
    z0 = 184
    g.line(10, z0 - 22, W - 6, z0 - 22, RULE)
    g.text(10, z0 - 6, 'landed: c1 → c2 (call 2)', fill=INK, weight=700)
    g.text(W - 6, z0 - 6, 'B: c1 → B', 'end', GREEN, weight=700)
    g.text(W / 2, z0 + 2, 'serial', 'middle')
    rows = [('1', 'a', '/  (src → lib)'), ('7', 'b', 'README.md'), (f'{m["walked"][-1]:,}', 'b', 'src/util.rs')]
    for i, (ser, side, what) in enumerate(rows):
        y = z0 + 14 + 22 * i
        g.line(10, y + 9, W - 6, y + 9, RULE, 1, dash='2 3')
        g.text(W / 2, y + 4, ser, 'middle', INK, weight=700)
        left = side == 'a'
        col = INK if left else GREEN
        cx = 10 if left else W - 6 - 112
        g.rect(cx, y - 8, 112, 16, mix(col, 16), col, 1.8)
        g.text(cx + 56, y + 4, what, 'middle', INK)
        ex = W - 6 - 112 if left else 10
        g.text(ex + 56, y + 4, '— unchanged —', 'middle')
        ax, d = (128, 1) if left else (W - 6 - 118, -1)
        g.path(f'M {ax} {y} L {ax + d * 14} {y}', col, 2)
        g.path(f'M {ax + d * 9} {y - 4} L {ax + d * 14} {y} L {ax + d * 9} {y + 4}', col, 2)
    y3 = z0 + 14 + 22 * 2
    g.text(W / 2, y3 + 26, 'no serial on both lists: no conflict', 'middle', TONE_INK, weight=600)
    ry = y3 + 44
    g.text(10, ry + 2, 'merged:')
    for x, w, label, col in [(58, 22, '/', INK), (90, 62, 'lib (2)', INK), (162, 96, f'util.rs ({m["walked"][-1]:,})', GREEN)]:
        g.rect(x, ry - 11, w, 18, mix(col, 18 if col == GREEN else 8), col, 1.4)
        g.text(x + w / 2, ry + 2, label, 'middle', INK, weight=600)
    for x1, x2 in [(80, 90), (152, 162)]: g.line(x1, ry - 2, x2, ry - 2, INK, 1.2)
    g.text(W - 6, ry + 2, 'B’s edit', 'end', GREEN, weight=700)
    py = ry + 24
    g.text(10, py + 4, 'pages:')
    for i in range(merge['pages']): g.rect(58 + 13 * i, py - 7, 10, 14, PAPER, INK, 2, rx=2)
    g.rect(100, py - 7, W - 6 - 100, 14, mix(GREEN, 26), GREEN, 1.2, rx=2)
    g.text(100 + (W - 106) / 2, py + 4, '704 shared with c2 and B’s own', 'middle', INK, weight=600)
    sy = 352
    g.line(10, sy - 10, W - 6, sy - 10, RULE)
    g.text(10, sy + 4, 'overlayfs at the same moment', fill=RED, weight=700)
    g.text(10, sy + 22, 'B’s plate stacked by path:', fill=INK)
    for x, w, label in [(150, 86, 'src/: util.rs only'), (240, 94, 'lib/util.rs: old')]:
        g.rect(x, sy + 12, w, 16, mix(RED, 10), RED, 1.2)
        g.text(x + w / 2, sy + 24, label, 'middle', INK)
    g.text(10, sy + 46, 'so: extract a merged tree', fill=INK)
    g.rect(150, sy + 36, W - 156, 13, RED, 'none', 0, rx=2)
    g.text(150 + (W - 156) / 2, sy + 46, f'{fmt(extract)} B', 'middle', PAPER, weight=700)
    g.save(path)


# ---------------------------------------------------------------------------
# install.svg: install.js, story "merged root", its last step.

def install_svg(path, nt):
    W, H = 340, 352
    g = Svg(W, H, f'Install after a merge, in agent B’s long call. Its live page, page 2, keeps tests/out.log on top; the sealed page 1 is under '
                  f'the floor; the merged root is the new Base, slid in under the Notebook with no byte copied. The kernel was told to forget '
                  f'{nt["inode"] + nt["entry"]} entries, /’s attributes and the names {" and ".join(nt["names"])} in /; everything else it caches stays true, '
                  f'and ls / now shows lib. overlayfs cannot change a lower layer while it is mounted.')
    SX, SW, LY, SY, BY, PH = 34, 172, 44, 84, 124, 34
    g.text(10, 18, 'Writes resume', fill=INK, size=13, weight=700)
    g.text(W - 6, 18, 'head B', 'end', TONE_INK, weight=700)
    g.text(SX, 38, 'Agent B’s view', italic=True)
    g.rect(SX, LY, SW, PH, mix(ORANGE, 10), ORANGE, 1.6, rx=4)
    g.text(SX + 6, LY + 12, 'page 2, live', fill=ORANGE, weight=700)

    def chips(x, y, items, col):
        for c in items:
            w = len(c) * 5.8 + 12
            g.rect(x, y - 11, w, 16, mix(col, 22), col, 1)
            g.text(x + w / 2, y + 1, c, 'middle', INK)
            x += w + 4
    chips(SX + 6, LY + 27, ['tests/out.log'], ORANGE)
    g.rect(SX, SY, SW, PH, PAPER, MUTED, 1, dash='3 2', rx=4)
    g.text(SX + 6, SY + 12, 'page 1, under the floor', weight=700)
    chips(SX + 6, SY + 27, ['README.md', 'src/util.rs'], MUTED)
    g.rect(SX, BY, SW, PH, SURFACE, MUTED, 1.6, rx=4)
    g.text(SX + SW / 2, BY + 21, 'Base: B: merged root', 'middle', MUTED, weight=700)
    fy = SY - 4
    g.path(f'M 12 {fy - 6} L 26 {fy} L 12 {fy + 6} Z', 'none', 0, MUTED)
    g.text(4, fy - 9, 'floor', weight=700)
    KX = 216
    KW = W - 6 - KX
    g.text(KX, 38, 'the kernel’s cache', italic=True)
    g.rect(KX, 46, KW, 112, PAPER, INK, 1.2, dash='4 3', rx=4)
    for i, c in enumerate(['/ attributes', '/src → 2', '/lib → none', '/README.md', 'src/util.rs']):
        y = 64 + 19 * i
        if i < 3:
            g.text(KX + 7, y, c, fill=MUTED)
            g.line(KX + 7, y - 4, KX + 7 + len(c) * 5.6, y - 4, MUTED, 1)
            g.text(KX + KW - 6, y, 'forget', 'end', TONE_INK, weight=700)
        else:
            g.text(KX + 7, y, c, fill=INK)
            g.text(KX + KW - 6, y, '✓', 'end', GREEN, weight=700)
    g.text(SX, 178, 'changed by the merge: serial 1 ( / )', fill=GREEN, weight=700)
    g.text(SX, 194, 'live rows: no overlap ✓', fill=GREEN)
    ly = 220
    g.text(10, ly, 'ls /', fill=INK, weight=700, mono=True)
    x = 44
    for name in ['README.md', 'build', 'docs', 'lib', 'tests']:
        w = len(name) * 6 + 12
        lib = name == 'lib'
        g.rect(x, ly - 11, w, 16, mix(GREEN, 22) if lib else SURFACE, GREEN if lib else RULE, 1.4 if lib else 1)
        g.text(x + w / 2, ly + 1, name, 'middle', INK, weight=700 if lib else None)
        x += w + 4
    sy = 290
    g.line(10, sy - 10, W - 6, sy - 10, RULE)
    g.text(10, sy + 4, 'overlayfs at the same moment', fill=RED, weight=700)
    for k, t in enumerate(['a lower layer must not change while it is mounted:', 'no new Base under a running mount; unmount, mount again',
                           'over a new stack, and drop every cached page and name']):
        g.text(10, sy + 22 + 16 * k, t, fill=INK)
    g.save(path)


# ---------------------------------------------------------------------------
# fields.svg: the structures.

def fields_svg(path):
    W, H = 360, 456
    g = Svg(W, H, 'The structures a Commit touches. The Branch row in the Store, whose head moves only by a compare-and-set on its old value; '
                  'the sorted set of serials a merge changed; and the Notebook\'s install fields before and after an install.')
    g.text(6, 18, 'Branch row (Store)', fill=INK, weight=600, size=13)
    x = 6
    for k, (name, size) in enumerate([('Branch id', '17 B'), ('layer id', '33 B'), ('head commit', '33 B')]):
        w = [100, 120, 124][k]
        g.rect(x, 26, w, 40, SURFACE if k < 2 else TONE_SOFT, INK if k == 2 else RULE, 1.6 if k == 2 else 1)
        g.text(x + w / 2, 42, name, 'middle', INK, 11, 600)
        g.text(x + w / 2, 58, size, 'middle', MUTED, 11)
        x += w + 2
    g.text(6, 84, 'Publish: one transaction, ending in', fill=MUTED)
    for k, t in enumerate(['UPDATE branch SET head_commit_id = new', 'WHERE branch_id = b AND base_layer_id = l', '  AND head_commit_id = expected']):
        g.text(6, 100 + 14 * k, t, fill=INK, size=11, mono=True)
    g.text(6, 146, '1 row changed: published. 0 rows: the head moved.', fill=MUTED)
    y = 176
    g.text(6, y, 'Serials a merge changed', fill=INK, weight=600, size=13)
    for k, v in enumerate(['1', '…']):
        g.rect(6 + 64 * k, y + 8, 60, 24, PAPER, INK, 1.2)
        g.text(36 + 64 * k, y + 24, v, 'middle', INK)
    g.text(200, y + 18, 'sorted 64-bit serials,', fill=MUTED)
    g.text(200, y + 32, 'one binary search a row', fill=MUTED)
    g.text(6, y + 50, 'that differ between our own root and the merged one (B’s: just /)', fill=MUTED)
    y = 252
    g.text(6, y, 'Install fields (Notebook, in memory)', fill=INK, weight=600, size=13)
    rowsd = [('field', 'before', 'after install'), ('live page', 'G+1', 'G+1'), ('sealed page', 'G', 'none'), ('floor', 'G−1', 'G'),
             ('Base root', 'old', 'ours or merged'), ('Base reads open', '0 (waited for)', '0'), ('maintenance', '', 'retire G, queued')]
    xs = [6, 112, 212]
    for k, (a, b, c) in enumerate(rowsd):
        yy = y + 22 + 22 * k
        if k == 0:
            for xx, t in zip(xs, (a, b, c)): g.text(xx + 4, yy, t, fill=MUTED, weight=600)
            g.line(6, yy + 6, 354, yy + 6, RULE)
            continue
        g.text(xs[0] + 4, yy, a, fill=INK, weight=600)
        g.text(xs[1] + 4, yy, b, fill=BLUE if b == 'G' else MUTED)
        changed = b != c
        g.text(xs[2] + 4, yy, c, fill=ORANGE if c == 'G+1' else INK if changed else MUTED, weight=600 if changed else None)
    g.text(6, y + 22 + 22 * len(rowsd) + 4, 'Rows of G+1 are not touched; a merged install also deletes', fill=MUTED)
    g.text(6, y + 22 + 22 * len(rowsd) + 18, 'rows carried only for a time change of a changed serial.', fill=MUTED)
    g.save(path)


# ---------------------------------------------------------------------------
# cost.svg

def cost_svg(path, rows, ev):
    W, H = 340, 500
    r = next(r for r in rows if r['n'] == STORY_N)
    per, merge = r['per'], r['merge']
    bars = [('call 1', per[1]['bytes'], ev[1]['archived_now'], None),
            ('call 2', per[2]['bytes'], ev[2]['archived_now'], None),
            ('B’s merge', merge['bytes'], ev['B']['extract'], 'extracted'),
            ('call 3', per[3]['bytes'], ev[3]['archived_now'], None),
            ('call 4', per[4]['bytes'], ev[4]['archived_now'], None),
            ('5 … 130, each', per['ff']['bytes'], ev[5]['archived_now'], None)]
    g = Svg(W, H, 'Bars to scale. Bytes each commit of the story writes: LayerFS at most 54,761, 21,860, 24,692 for B’s merge, 29,883, 36,909 '
                  'and 54,761 per later call (modelled); Docker archives 25,165,824, 29,257,728, nothing but a whiteout, 4,096 and 25,165,824 '
                  'per call, and takes in B’s commit only by extracting a merged tree of 311,881,728 B. Below, inode-table pages one commit writes '
                  'as the repository grows from a thousand to ten million files: they follow the height of the tree, not its size.')
    g.text(6, 18, 'Bytes each commit writes, to scale', fill=INK, weight=700, size=13)
    X0, X1, SCALE = 96, 250, 30e6
    X = lambda v: X0 + (X1 - X0) * min(v, SCALE) / SCALE
    g.rect(X0, 28, 10, 10, INK, INK, 1, rx=1); g.text(X0 + 14, 37, 'LayerFS (modelled)', fill=INK)
    g.rect(X0 + 124, 28, 10, 10, RED, RED, 1, rx=1); g.text(X0 + 138, 37, 'Docker', fill=INK)
    y = 50
    for label, lf, dk, note in bars:
        g.text(X0 - 6, y + 14, label, 'end', INK, weight=600)
        g.rect(X0, y, max(2.5, X(lf) - X0), 9, INK, 'none', 0, rx=1)
        g.text(W - 4, y + 8, f'{fmt(lf)}', 'end', INK)
        if note:
            g.rect(X0, y + 11, X1 - X0, 9, RED, 'none', 0, rx=1)
            g.text(X1 - 3, y + 19, '▸', 'end', PAPER, weight=700)
            g.text(W - 4, y + 19, f'{fmt(dk)}', 'end', RED)
        else:
            g.rect(X0, y + 11, max(1.5, X(dk) - X0), 9, RED, 'none', 0, rx=1)
            g.text(W - 4, y + 19, f'{fmt(dk)}' if dk else '0 (a whiteout)', 'end', RED)
        y += 28
    g.line(X0, y, X1, y, MUTED)
    for v, t in [(0, '0'), (BIG, '24 MiB')]:
        g.line(X(v), y, X(v), y + 4, MUTED)
        g.text(X(v), y + 15, t, 'middle')
    g.text(6, y + 32, 'B’s commit: overlayfs extracts a merged tree (▸ off scale).', fill=MUTED)
    g.text(6, y + 46, 'Every Docker layer is also one more plate under the next call.', fill=MUTED)
    y0 = y + 76
    g.text(6, y0, 'Inode-table pages one commit writes', fill=INK, weight=700, size=13)
    g.rect(X0, y0 + 10, 10, 10, INK, INK, 1, rx=1); g.text(X0 + 14, y0 + 19, 'one line (call 1)', fill=INK)
    g.rect(X0 + 124, y0 + 10, 10, 10, MUTED, MUTED, 1, rx=1); g.text(X0 + 138, y0 + 19, '101 removed (call 3)', fill=INK)
    big = [x for x in rows if x['n'] != STORY_N]
    maxv = max(x['per'][3]['pages'] for x in big)
    Xp = lambda v: X0 + v / maxv * (X1 - 30 - X0)
    yy = y0 + 30
    for x in big:
        lab = 'N = 10' + '⁰¹²³⁴⁵⁶⁷⁸⁹'[round(math.log10(x['n']))]
        g.text(X0 - 6, yy + 13, lab, 'end', INK, weight=600)
        g.rect(X0, yy, Xp(x['per'][1]['pages']) - X0, 9, INK, 'none', 0, rx=1)
        g.text(Xp(x['per'][1]['pages']) + 4, yy + 8, str(x['per'][1]['pages']), fill=INK)
        g.rect(X0, yy + 11, Xp(x['per'][3]['pages']) - X0, 9, MUTED, 'none', 0, rx=1)
        g.text(Xp(x['per'][3]['pages']) + 4, yy + 19, str(x['per'][3]['pages']), fill=INK)
        g.text(W - 4, yy + 14, f'height {x["h"]}', 'end')
        yy += 28
    g.text(6, yy + 10, f'The table grows from {big[0]["pages"]:,} to {big[-1]["pages"]:,} pages (×{big[-1]["pages"] // big[0]["pages"]:,});', fill=MUTED)
    g.text(6, yy + 24, 'a commit’s pages grow with its height.', fill=MUTED)
    g.save(path)


def main():
    out = next((a for a in sys.argv[1:] if not a.startswith('--')), '.')
    rows, cpu, rss = model()
    ev = docker_story()
    m = story_merge()
    nt = notices()
    r = next(x for x in rows if x['n'] == STORY_N)
    commit_svg(os.path.join(out, 'commit.svg'), r['per'][1]['bytes'], ev[1]['archived_now'])
    publish_svg(os.path.join(out, 'publish.svg'), m, r['merge'], ev['B']['extract'])
    install_svg(os.path.join(out, 'install.svg'), nt)
    fields_svg(os.path.join(out, 'fields.svg'))
    cost_svg(os.path.join(out, 'cost.svg'), rows, ev)
    if '--model' not in sys.argv:
        return
    print(f'Inode table at N = {STORY_N:,}: height {r["h"]}, {r["pages"]:,} pages, {r["bytes"] / MIB:.1f} MiB')
    print('\nPer call (LayerFS: [modelled, upper bound]; Docker: chapter 1\'s stack model):')
    lf_total = 0
    for k in [1, 2, 'B', 3, 4, 'ff']:
        if k == 'B':
            lf_total += r['merge']['bytes']
            print(f'  agent B   merged root: {r["merge"]["pages"]} new pages, <= {r["merge"]["bytes"]:,} B;'
                  f' overlayfs extracts a merged tree, {ev["B"]["extract"]:,} B; plates under call 3: {ev["B"]["plates"]}')
            continue
        p = r['per'][k]
        e = ev[5 if k == 'ff' else k]
        if k != 'ff': lf_total += p['bytes']
        print(f'  call {str(k):>3}  {calls(STORY_N)[k]["what"]:30} serials {p["serials"]:>3}; inode pages read {p["read"]}, written {p["pages"]} '
              f'({p["inode_bytes"]:,} B exact); objects {p["objects"]}; stores <= {p["bytes"]:,} B | Docker archives {e["archived_now"]:,} B, plates now {e["plates"]}')
    lf130 = lf_total + (130 - 4) * r['per']['ff']['bytes']
    print(f'  after call 4: LayerFS {lf_total:,} B (B\'s merge included); Docker archived {ev[4]["archived"]:,} B')
    print(f'  after call 130: LayerFS {lf130:,} B; Docker archived {ev[130]["archived"]:,} B, plates {ev[130]["plates"]} (call 131 refused)')
    print('\nPer call, as the repository grows (inode pages written / bytes stored):')
    for x in rows:
        print(f'  N = {x["n"]:>10,}  h {x["h"]}  pages {x["pages"]:>7,}  ' + '  '.join(
            f'call {k}: {x["per"][k]["pages"]} / {x["per"][k]["bytes"]:,}' for k in [1, 2, 3, 4])
            + f'  merge new {x["merge"]["pages"]}, values read on theirs {x["theirs_read"]}')
    print(f'\nB\'s merge by serial (base c1, theirs c2, ours B): landed {m["landed"]}, B walked {m["walked"]}, on both {m["both"]};'
          f' decisions {m["decisions"]}; util.rs lands at {m["util_at"]}')
    print(f'  serials that differ between B\'s candidate and the merged root: {m["changed"]}')
    print(f'  kernel notices after the install: {nt["inode"]} inode (/) + {nt["entry"]} entry ({", ".join(nt["names"])}) = {nt["inode"] + nt["entry"]}')
    print(f'  live check, merged story (tests/out.log: a new serial, its name under tests/, serial 6): {live_overlap(m["changed"], [STORY_N + 2], [6])}')
    print(f'  live check, overlap story (/todo.md: a name under /, serial 1): {live_overlap(m["changed"], [STORY_N + 2], [1])}')
    cpu_all = time.process_time()
    peak = resource.getrusage(resource.RUSAGE_SELF).ru_maxrss
    peak = peak / 2**20 if sys.platform == 'darwin' else peak / 1024
    print(f'\nModel CPU {cpu_all:.3f} s in all (the page-count model alone {cpu:.3f} s), peak RSS {peak:.1f} MiB (Python {sys.version.split()[0]})')


if __name__ == '__main__':
    main()
