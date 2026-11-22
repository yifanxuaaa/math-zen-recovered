# Figures and numbers for "Files as Ropes and Trees in LayerFS".
#
#   python3 tools/figures/files-as-ropes-and-trees-in-layerfs.py \
#       ../find-peace-in-math/notes/files-as-ropes-and-trees-in-layerfs/assets [--model]
#
# edit.svg     the plain version of edit.js (its last step, 24 MiB): the file after the
#              40-byte change of the note's story. New pages orange, shared pages faded.
# touched.svg  pages in the file against pages the same change reads and writes, worst of
#              200 random places (the model's table), by file size.
# layers.svg   the trees of one filesystem, in plain names.
# With --model it also prints the tables of the note and the step data of edit.js.
#
# The model counts pages; it copies, at the level of page summaries, three pieces of
# LayerFS 2.0 (origin/layerfs_v2_0_0 at 04e55a7f4c; unchanged since 8cfb6e2734 in these
# files), under core/crates/layerfs-content/src/file/:
#   mapping/build.rs   ExtentBuilder: a level emits a full page of 128 entries whenever it
#                      holds more than 192 (stream_flush_entries); finish_levels emits the
#                      rest, halving a level that holds more than 128;
#   edit/tree.rs       split, concat, concat_inner, root_from_extents, root_from_children;
#   edit/apply.rs      replace_chunked: split at the start, split off the removed range,
#                      discard it, scan the replacement into its own subtree, concat the
#                      left part with it and the result with the right part.
# Extents are counted, not stored: each base extent has length 1, so offsets are extent
# indexes. Two edit shapes:
#   test   LayerFS's tests/edit_localized.rs: 3 whole extents from extent E/4 replaced by
#          3 new chunks. The model gives the test's counts (3 and 4 pages read, 4 and 5
#          written, for 8 MiB and 24 MiB).
#   story  40 bytes changed inside one extent: the extent becomes two slices around one
#          new chunk, modelled as replacing that extent by 3 entries (slice, new, slice).
# A "read" is a stored base page the edit loads; pages the edit built itself are drafts
# and cost no read. "Written" pages are the new pages the final root reaches
# (edit/finish.rs); the new FileState is not counted. Extent size: 8 MiB / 432 = 19,418
# bytes, the mean of the test's random file. The model times nothing in LayerFS.
import math, os, random, resource, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from plot import Figure, INK, MUTED, RULE, PAPER

MAX_ENTRIES = 128          # contract/policy.rs MAX_MAPPING_ENTRIES
FLUSH_AT = MAX_ENTRIES + 64  # stream_flush_entries
MIN_ENTRIES = 64           # mapping/types.rs, a non-root page
MEAN_EXTENT = 8 * 2**20 / 432  # bytes per extent in the test's 8 MiB noise file

# ---------- the model ----------


class Tree:
    def __init__(self):
        self.nodes = {}   # id -> ('leaf', [(kind, count)], size) or ('branch', level, [ids], size)
        self.stored = set()
        self.reads = set()
        self.next = 0

    def new(self, node, stored=False):
        self.next += 1
        self.nodes[self.next] = node
        if stored: self.stored.add(self.next)
        return self.next

    def leaf(self, segs, stored=False):
        out = []
        for kind, n in segs:  # merge neighbouring segments of one kind
            if n == 0: continue
            if out and out[-1][0] == kind: out[-1] = (kind, out[-1][1] + n)
            else: out.append((kind, n))
        return self.new(('leaf', out, sum(n for _, n in out)), stored)

    def branch(self, kids, stored=False):
        return self.new(('branch', self.level(kids[0]) + 1, list(kids), sum(self.size(k) for k in kids)), stored)

    def size(self, i): return self.nodes[i][-1]
    def level(self, i): return 0 if self.nodes[i][0] == 'leaf' else self.nodes[i][1]
    def entries(self, i): n = self.nodes[i]; return n[2] if n[0] == 'leaf' else len(n[2])

    def load(self, i):
        if i in self.stored: self.reads.add(i)
        return self.nodes[i]


def cut(segs, k):
    """split a leaf's segments after k entries"""
    left, right, seen = [], [], 0
    for kind, n in segs:
        if seen + n <= k: left.append((kind, n))
        elif seen >= k: right.append((kind, n))
        else: left.append((kind, k - seen)); right.append((kind, n - (k - seen)))
        seen += n
    return left, right


def build(t, n_extents, kind='old', stored=True):
    """ExtentBuilder over n_extents extents of length 1: returns the root id"""
    levels = [0]          # level 0 holds a count of pending extents
    up = [[]]             # levels >= 1 hold child ids; up[0] unused
    start = [0]

    def emit(level, count, root=False):
        if level == 0:
            levels[0] -= count
            return t.leaf([(kind, count)], stored)
        kids = up[level][:count]; del up[level][:count]
        return t.branch(kids, stored)

    def push(level, child):
        while len(up) <= level: up.append([])
        up[level].append(child)

    def length(level): return levels[0] if level == 0 else len(up[level])

    def flush(level):
        cur = level
        while length(cur) > FLUSH_AT:
            push(cur + 1, emit(cur, MAX_ENTRIES))
            if length(cur) <= FLUSH_AT: cur += 1

    remaining = n_extents
    while remaining:  # push extents in bulk up to the next flush
        step = min(remaining, FLUSH_AT + 1 - levels[0])
        levels[0] += step; remaining -= step
        flush(0)
    level = 0
    while True:
        higher = any(length(l) for l in range(level + 1, len(up)))
        n = length(level)
        if not higher and n <= MAX_ENTRIES:
            if level > 0 and n == 1: return up[level][0]
            return emit(level, n, True)
        if n:
            first = n // 2 if n > MAX_ENTRIES else n
            push(level + 1, emit(level, first))
            continue
        level += 1


def root_from_extents(t, segs):
    total = sum(n for _, n in segs)
    if total <= MAX_ENTRIES: return t.leaf(segs)
    a, b = cut(segs, total // 2)
    return t.branch([t.leaf(a), t.leaf(b)])


def root_from_children(t, kids):
    if not kids: return None
    if len(kids) == 1: return kids[0]
    if len(kids) <= MAX_ENTRIES: return t.branch(kids)
    h = len(kids) // 2
    return t.branch([t.branch(kids[:h]), t.branch(kids[h:])])


def split(t, i, off):
    if off == 0: return None, i
    if off == t.size(i): return i, None
    node = t.load(i)
    if node[0] == 'leaf':
        a, b = cut(node[1], off)
        return t.leaf(a), t.leaf(b)
    kids, before, idx = node[2], 0, 0
    while before + t.size(kids[idx]) < off: before += t.size(kids[idx]); idx += 1
    cl, cr = split(t, kids[idx], off - before)
    prefix = root_from_children(t, kids[:idx])
    suffix = root_from_children(t, kids[idx + 1:])
    return concat_opt(t, prefix, cl), concat_opt(t, cr, suffix)


def concat_opt(t, a, b):
    if a is None: return b
    if b is None: return a
    return concat(t, a, b)


def concat(t, a, b):
    la, lb = t.level(a), t.level(b)
    if la == lb:
        na, nb = t.load(a), t.load(b)
        if na[0] == 'leaf': return root_from_extents(t, na[1] + nb[1])
        return root_from_children(t, na[2] + nb[2])
    if la > lb:
        kids = t.load(a)[2]
        last = kids[-1]; t.load(last)
        prefix = root_from_children(t, kids[:-1])
        boundary = concat(t, last, b)
        if prefix is None: return boundary
        if t.level(prefix) == t.level(boundary): return concat(t, prefix, boundary)
        if t.level(prefix) + 1 == t.level(boundary):
            return root_from_children(t, [prefix] + t.load(boundary)[2])
        return root_from_children(t, t.load(prefix)[2] + [boundary])
    kids = t.load(b)[2]
    first = kids[0]; t.load(first)
    boundary = concat(t, a, first)
    suffix = root_from_children(t, kids[1:])
    if suffix is None: return boundary
    if t.level(suffix) == t.level(boundary): return concat(t, boundary, suffix)
    if t.level(suffix) + 1 == t.level(boundary):
        return root_from_children(t, t.load(boundary)[2] + [suffix])
    return root_from_children(t, [boundary] + t.load(suffix)[2])


def reachable_new(t, root):
    out, stack = [], [root]
    while stack:
        i = stack.pop()
        if i in t.stored: continue
        out.append(i)
        if t.nodes[i][0] == 'branch': stack.extend(t.nodes[i][2])
    return out


def edit(n_extents, start, removed=3, new_chunks=3):
    """overwrite `removed` extents from extent `start` with `new_chunks` new chunks"""
    t = Tree()
    root = build(t, n_extents)
    pages = len(t.stored)
    height = t.level(root) + 1
    left, tail = split(t, root, start)
    gone, right = split(t, tail, removed) if tail is not None else (None, None)
    middle = build(t, new_chunks, kind='new', stored=False)
    joined = concat_opt(t, concat_opt(t, left, middle), right)
    new = reachable_new(t, joined)
    leaves = []
    def walk(i):
        if t.nodes[i][0] == 'leaf': leaves.append((t.entries(i), i not in t.stored))
        else:
            for k in t.nodes[i][2]: walk(k)
    walk(joined)
    return dict(extents=n_extents, pages=pages, height=height, read=len(t.reads),
                written=len(new), leaves=leaves, base_leaves=None)


def base_leaves(n_extents):
    t = Tree(); root = build(t, n_extents)
    out = []
    def walk(i):
        if t.nodes[i][0] == 'leaf': out.append(t.entries(i))
        else:
            for k in t.nodes[i][2]: walk(k)
    walk(root)
    return out, t.level(root) + 1


SIZES = (('8 MiB', 8 * 2**20), ('24 MiB', 24 * 2**20), ('256 MiB', 2**28), ('1 GiB', 2**30), ('64 GiB', 2**36))
PIECE = round(MEAN_EXTENT)   # 19,418 bytes: every piece of the story is drawn at this size
STORY_AT = 9_000_000 / (24 * 2**20)   # the story's change sits at 36 % of the file


def levels_of(t, root):
    rows = {}
    def walk(i, d):
        rows.setdefault(d, []).append(i)
        if t.nodes[i][0] == 'branch':
            for k in t.nodes[i][2]: walk(k, d + 1)
    walk(root, 0)
    return [rows[d] for d in sorted(rows)]


def story(size):
    """the 40-byte change at STORY_AT: pages per level before (read?) and after (new?)"""
    e = round(size / MEAN_EXTENT)
    k = int(STORY_AT * size / MEAN_EXTENT)
    t = Tree()
    root = build(t, e)
    before = levels_of(t, root)
    left, tail = split(t, root, k)
    gone, right = split(t, tail, 1)
    middle = build(t, 3, kind='new', stored=False)
    joined = concat_opt(t, concat_opt(t, left, middle), right)
    after = levels_of(t, joined)
    rows_before = [[(t.entries(i), i in t.reads) for i in row] for row in before]
    rows_after = [[(t.entries(i), i not in t.stored) for i in row] for row in after]
    leaf_starts, acc = [], 0
    for i in before[-1]: leaf_starts.append(acc); acc += t.entries(i)
    leaf = max(j for j, a in enumerate(leaf_starts) if a <= k)
    # Exact slices if every piece holds PIECE bytes: piece k (from 0) holds bytes
    # k * PIECE to (k + 1) * PIECE, and the 40 changed bytes start at the story's offset.
    offset = round(STORY_AT * size)
    assert offset // PIECE == k, (offset, k)
    first = offset - k * PIECE
    return dict(extents=e, piece=k, leaf=leaf, before=rows_before, after=rows_after,
                read=len(t.reads), written=len(reachable_new(t, joined)), pages=len(t.stored),
                first=first, last=PIECE - first - 40, offset=offset)


def ranges(size, shape, n=200, seed=1):
    rng = random.Random(seed)
    e = round(size / MEAN_EXTENT)
    out = []
    for _ in range(n):
        if shape == 'story': r = edit(e, rng.randrange(1, e - 2), removed=1, new_chunks=3)
        else: r = edit(e, rng.randrange(0, e - 3))
        out.append((r['read'], r['written']))
    t = Tree(); root = build(t, e)
    return dict(extents=e, pages=len(t.stored), height=t.level(root) + 1,
                read=(min(a for a, _ in out), max(a for a, _ in out)),
                written=(min(b for _, b in out), max(b for _, b in out)))


def model():
    t0 = time.process_time()
    print('## LayerFS edit_localized.rs, reproduced: 3 whole extents from extent E/4')
    print('| file | extents | mapping pages | height | pages read | pages written |')
    for mib, e in ((8, 432), (24, 1293)):
        r = edit(e, e // 4)
        print(f"| {mib} MiB | {e:,} | {r['pages']} | {r['height']} | {r['read']} | {r['written']} |")
    print()
    print('## The story: 40 bytes changed inside one extent, at 36 % of the file')
    for label, size in SIZES[:4]:
        st = story(size)
        print(f"{label}: piece {st['piece']:,} (#{st['piece'] + 1:,} from 1) in leaf {st['leaf']} (leaf page {st['leaf'] + 1} from 1), read {st['read']}, written {st['written']}, pages {st['pages']}, slices {st['first']} + {st['last']}")
        for d, (b, a) in enumerate(zip(st['before'], st['after'])):
            print(f'   level {d}: before {len(b)} pages, read at', [j for j, (n, r) in enumerate(b) if r],
                  '; after', len(a), 'pages, new at', [(j, n) for j, (n, new) in enumerate(a) if new])
    print()
    print('## 200 random positions: the story edit, and the test edit')
    print('| file | extents | levels | pages in file | story: read | story: written | test: read | test: written |')
    for label, size in SIZES:
        a, b = ranges(size, 'story'), ranges(size, 'test')
        print(f"| {label} | {a['extents']:,} | {a['height']} | {a['pages']:,} | {a['read'][0]}–{a['read'][1]} | {a['written'][0]}–{a['written'][1]} | {b['read'][0]}–{b['read'][1]} | {b['written'][0]}–{b['written'][1]} |")
    cpu = time.process_time() - t0
    rss = resource.getrusage(resource.RUSAGE_SELF).ru_maxrss
    rss_mib = rss / 2**20 if sys.platform == 'darwin' else rss / 1024
    print(f'\nmodel CPU time {cpu:.2f} s, peak RSS {rss_mib:.1f} MiB (Python {sys.version.split()[0]})')


# ---------- the pictures ----------
# One palette across the three LayerFS storage pages: orange = new pages and pieces,
# a thick dark outline = a page read, faded = shared, amber = the part speaking or this
# page's part (the File tree), red = the change.

ORANGE = '#c4872f'
ORANGE_SOFT = '#f1e2cd'   # 24 % orange on white, as edit.js mixes it
AMBER_SOFT = '#faeed0'; AMBER_INK = '#61481b'   # --color-generative-soft / -ink
W = 340


def box(o, x, y, w, h, fill=PAPER, stroke=INK, sw=1.1, dash=None, opacity=1, rx=3):
    d = f' stroke-dasharray="{dash}"' if dash else ''
    op = f' opacity="{opacity}"' if opacity < 1 else ''
    o.append(f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h}" rx="{rx}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"{d}{op}/>')


def wrap(text, width):
    lines = ['']
    for word in text.split(' '):
        if lines[-1] and len(lines[-1] + ' ' + word) > width: lines.append(word)
        else: lines[-1] = (lines[-1] + ' ' + word).strip()
    return lines


# Geometry shared with edit.js.
EH, PILL_Y, PILL_H, PILL_X0, PILL_GAP = 352, 6, 24, 22, 4
ACTORS = ['File tree', 'Chunker', 'Namer', 'Index', 'Packs']
PILL_W = (W - PILL_X0 - PILL_GAP * (len(ACTORS) - 1)) / len(ACTORS)
TALK_Y, TOP, PY = 62, 116, 304
def pill_x(j): return PILL_X0 + j * (PILL_W + PILL_GAP) + PILL_W / 2


def edit_svg(fname):
    """the last step of edit.js for 24 MB: the save is published, the tree after the change"""
    st = story(24 * 2**20)
    fresh = sum(1 for row in st['after'] for _, new in row if new)
    names = fresh + 2   # the new pages, the new piece and the new file root
    fig = Figure(W, EH, f"A 24 MiB file after a 40-byte change: {st['read']} pages read, {fresh} new pages, one new piece and a new file root stored, the other leaf pages shared; the Index learns the {names} new names when the save is published")
    o = fig.o
    # the parts: the Packs speak to the Index
    for j, name in enumerate(ACTORS):
        speaking, spoken = name == 'Packs', name == 'Index'
        box(o, pill_x(j) - PILL_W / 2, PILL_Y, PILL_W, PILL_H, AMBER_SOFT if speaking else PAPER,
            AMBER_INK if speaking else INK if spoken else RULE, 1.6 if speaking else 1.8 if spoken else 1, rx=12,
            dash='4 3' if spoken else None)   # dashed: the part spoken to (solid ink means a read)
        fig.text(pill_x(j), PILL_Y + 16, name, anchor='middle', fill=AMBER_INK if speaking else INK, halo=False, size=12, weight=600)
    xa, xb = pill_x(4) - 6, pill_x(3) + 8
    o.append(f'<line x1="{xa:.1f}" y1="38" x2="{xb:.1f}" y2="38" stroke="{AMBER_INK}" stroke-width="1.6"/>')
    o.append(f'<path d="M {xb + 6:.1f} 34 L {xb:.1f} 38 L {xb + 6:.1f} 42" fill="none" stroke="{AMBER_INK}" stroke-width="1.6"/>')
    who = 'Packs → Index:'
    for j, line in enumerate(wrap(f'{who} the save is published, here are {names} new names and where they live', 50)):
        if j == 0:
            o.append(f'<text x="6" y="{TALK_Y}" fill="{INK}" font-size="12"><tspan font-weight="700" fill="{AMBER_INK}">{who}</tspan>{line[len(who):]}</text>')
        else:
            fig.text(6, TALK_Y + 15 * j, line, fill=INK, halo=False, size=12)
    # the File tree after the change
    box(o, 130, TOP, 80, 20, ORANGE_SOFT, ORANGE, 1.8)
    fig.text(170, TOP + 14, 'file root', anchor='middle', fill=INK, halo=False, size=12)
    r0, r1 = TOP + 30, TOP + 30 + 76
    o.append(f'<line x1="170" y1="{TOP + 20}" x2="170" y2="{r0}" stroke="{MUTED}" stroke-width="1"/>')
    leaves = st['after'][-1]
    n, gap = len(leaves), 3
    lw = min(48, (W - 12 - gap * (n - 1)) / n)
    x0 = (W - (n * lw + gap * (n - 1))) / 2
    for j, (count, new) in enumerate(leaves):
        x = x0 + j * (lw + gap)
        o.append(f'<line x1="170" y1="{r0 + 22}" x2="{x + lw / 2:.1f}" y2="{r1}" stroke="{ORANGE if new else MUTED}" stroke-width="{1.6 if new else 1}" opacity="{1 if new else 0.4}"/>')
    box(o, 110, r0, 120, 22, ORANGE_SOFT, ORANGE, 1.8)
    fig.text(170, r0 + 15, f'root page · {n}', anchor='middle', fill=INK, halo=False, size=12)
    for j, (count, new) in enumerate(leaves):
        x = x0 + j * (lw + gap)
        box(o, x, r1, lw, 22, ORANGE_SOFT if new else PAPER, ORANGE if new else MUTED, 1.8 if new else 1, opacity=1 if new else 0.4)
        o.append(f'<text x="{x + lw / 2:.1f}" y="{r1 + 15}" text-anchor="middle" fill="{INK}" font-size="11.5"{"" if new else " opacity=\"0.4\""}>{count}</text>')
    fig.text(6, r1 + 35, f'{n} leaf pages; each number = pieces it lists', fill=MUTED, halo=False, size=11.5)
    # the pieces around the change
    fig.text(6, PY - 8, f"pieces around the change (#{st['piece'] + 1:,} changes)", fill=MUTED, halo=False, size=11.5)
    p = st['piece']
    p += 1   # shown from 1
    pieces = [(f'#{p - 1}', f'{PIECE:,} B', False), (f'#{p}', f"{st['first']:,} B", False), ('new', '40 B', True),
              (f'#{p}', f"{st['last']:,} B", False), (f'#{p + 1}', f'{PIECE:,} B', False)]
    pw = (W - 12 - 4 * 4) / 5
    for j, (name, size, new) in enumerate(pieces):
        x = 6 + j * (pw + 4)
        box(o, x, PY, pw, 38, ORANGE_SOFT if new else PAPER, ORANGE if new else MUTED, 1.8 if new else 1)
        fig.text(x + pw / 2, PY + 16, name, anchor='middle', fill=INK, halo=False, size=12)
        fig.text(x + pw / 2, PY + 31, size, anchor='middle', fill=MUTED, halo=False, size=12)
    fig.save(fname)


def touched_svg(fname):
    """pages in the file against pages the story edit reads and writes, worst of 200 random places"""
    rows = [(label, ranges(size, 'story')) for label, size in SIZES]
    RH = 43
    fig = Figure(W, 66 + RH * len(rows), 'Pages in the file grow with its size; pages a 40-byte change reads and writes, at the worst of 200 random places, stay a handful')
    o = fig.o
    x0, x1 = 64, 330
    top = 2 ** 15
    X = lambda v: x0 + (x1 - x0) * math.log(max(v, 1), 2) / math.log(top, 2)
    fig.text(6, 14, 'pages, log scale; worst of 200 random places', fill=INK, halo=False, size=12, weight=600)
    box(o, 6, 22, 14, 9, RULE, RULE, 1, rx=2)
    fig.text(24, 31, 'in the file', fill=MUTED, halo=False, size=11.5)
    box(o, 96, 22, 14, 9, PAPER, INK, 1.8, rx=2)
    fig.text(114, 31, 'read', fill=MUTED, halo=False, size=11.5)
    box(o, 154, 22, 14, 9, ORANGE, ORANGE, 1, rx=2)
    fig.text(172, 31, 'written', fill=MUTED, halo=False, size=11.5)
    y_axis = 44 + RH * len(rows)
    for v in (1, 10, 100, 1000, 10000):
        o.append(f'<line x1="{X(v):.1f}" y1="38" x2="{X(v):.1f}" y2="{y_axis}" stroke="{RULE}" stroke-width="1"/>')
        fig.text(X(v), y_axis + 14, f'{v:,}', anchor='middle', fill=MUTED, halo=False, size=11.5)
    for j, (label, r) in enumerate(rows):
        y = 44 + RH * j
        fig.text(6, y + 24, label, fill=INK, halo=False, size=12, weight=600)
        o.append(f'<rect x="{x0}" y="{y}" width="{X(r["pages"]) - x0:.1f}" height="12" rx="2" fill="{RULE}"/>')
        right = X(r['pages']) >= 250
        fig.text(X(r['pages']) - 4 if right else X(r['pages']) + 4, y + 10, f"{r['pages']:,} in the file", anchor='end' if right else 'start', fill=INK, halo=False, size=11.5)
        read, written = r['read'][1], r['written'][1]
        box(o, x0, y + 15, X(read) - x0, 11, PAPER, INK, 1.6, rx=2)
        o.append(f'<rect x="{x0}" y="{y + 29}" width="{X(written) - x0:.1f}" height="11" rx="2" fill="{ORANGE}"/>')
        fig.text(max(X(read), X(written)) + 6, y + 36, f'up to {read} read, {written} written', fill=INK, halo=False, size=11.5)
    fig.save(fname)


def layers_svg(fname):
    fig = Figure(W, 268, 'The trees of one LayerFS filesystem: one root, a table of files, and a File tree for each file down to its pieces')
    o = fig.o
    def node(x, y, w, label, sub=None, fill=PAPER, stroke=INK, sw=1.2):
        box(o, x, y, w, 34 if sub else 22, fill, stroke, sw)
        fig.text(x + w / 2, y + 15, label, anchor='middle', fill=AMBER_INK if stroke == AMBER_INK else INK, halo=False, size=11.5, weight=600)
        if sub: fig.text(x + w / 2, y + 28, sub, anchor='middle', fill=MUTED, halo=False, size=11.5)
    def line(x1, y1, x2, y2, dash=False):
        d = ' stroke-dasharray="4 3"' if dash else ''
        o.append(f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="{MUTED}" stroke-width="1.2"{d}/>')
    node(105, 4, 130, 'filesystem root', 'one name for it all')
    line(170, 38, 170, 50)
    node(85, 50, 170, 'table of files', 'a tree, by file number')
    line(170, 84, 170, 96)
    node(60, 96, 220, 'one row per file', 'its kind and its content')
    line(110, 130, 52, 150); line(170, 130, 170, 150); line(230, 130, 288, 150)
    node(6, 150, 96, 'folder', 'name → number')
    node(116, 150, 108, 'small file', 'one piece')
    node(238, 150, 96, 'large file', 'a File tree', AMBER_SOFT, AMBER_INK, 1.6)
    line(286, 184, 286, 200)
    node(238, 200, 96, 'pages', '64–128 entries', AMBER_SOFT, AMBER_INK, 1.6)
    line(286, 234, 286, 244)
    node(238, 244, 96, 'pieces')
    fig.text(54, 204, 'a name points at a', anchor='middle', fill=MUTED, halo=False, size=11.5)
    fig.text(54, 220, 'file number,', anchor='middle', fill=MUTED, halo=False, size=11.5)
    fig.text(54, 236, 'not at its content', anchor='middle', fill=MUTED, halo=False, size=11.5)
    fig.save(fname)


if __name__ == '__main__':
    out = sys.argv[1]
    os.makedirs(out, exist_ok=True)
    edit_svg(os.path.join(out, 'edit.svg'))
    layers_svg(os.path.join(out, 'layers.svg'))
    touched_svg(os.path.join(out, 'touched.svg'))
    if '--model' in sys.argv: model()
