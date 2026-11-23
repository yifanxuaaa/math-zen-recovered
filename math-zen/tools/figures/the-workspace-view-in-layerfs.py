# Figures and numbers for "The Workspace View: Base and Overlay in LayerFS".
#
#   python3 tools/figures/the-workspace-view-in-layerfs.py \
#       ../find-peace-in-math/notes/the-workspace-view-in-layerfs/assets [--model]
#
# lookup.svg  the plain version of lookup.js: its last step. Four commands look down
#             through the live page, the sealed page and the Base while the commit runs:
#             cat README.md falls through to the Base, stat lib/big.txt stops at a sealed
#             row, ls build at a whiteout, cat notes.md at a live row; with the seeks and
#             Base page visits of each, and the layers one look may check on overlayfs at
#             call 130 (layerfs-overlay-stack.py --model) against LayerFS.
# mount.svg is drawn by the-workspace-view-mount.py; pages.svg and base.svg by
# the-workspace-view-pages.py.
# rows.svg    the Notebook's name table in key order: the rows of one name sit side by
#             side, newest generation last, and a lookup is one seek into the window
#             (installed, active].
# With --model it also prints every number the page quotes.
#
# The model has two halves, and neither runs LayerFS.
#
#   Notebook  SQLite itself, through Python's sqlite3 module, with the two tables and
#             two capture indexes of LayerFS 2.0's overlay schema copied verbatim from
#             engine/crates/layerfs-overlay/sql/schema.sql, the page size of its profile
#             (database/profile.rs: page_size 4096, journal MEMORY, synchronous OFF,
#             locking EXCLUSIVE) and the exact lookup statements of
#             database/statements.rs (INODE_LOOKUP, DIRECTORY_ENTRY_LOOKUP, NAME_LAYERS),
#             all at layerfs_v2_0_0 8676948f10. It fills the tables with N rows, reads
#             the height of each B-tree from SQLite's dbstat table, prints the query plan
#             and times the statements.
#   Base      page counts of the committed tree, from the page rules of
#             core/crates/layerfs-content/src/filesystem/limits.rs and sorted/format.rs:
#             inode table leaves of 50 to 100 rows, branches of 64 to 127 children;
#             directory pages of at most 8,192 bytes, 44 of them overhead, filled to at
#             least 3,277 bytes, leaf rows 2 + name + 8 bytes, branch rows 2 + name + 32.
import math, os, random, resource, sqlite3, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from plot import Figure, INK, MUTED, RULE, PAPER

# ---------- the Notebook: LayerFS's schema and statements in SQLite ----------

SCHEMA = """
CREATE TABLE fs_inode (
    inode INTEGER NOT NULL CHECK(inode>0),
    generation INTEGER NOT NULL CHECK(generation=-1 OR generation>0),
    kind INTEGER NOT NULL CHECK(kind BETWEEN 1 AND 3),
    mode INTEGER NOT NULL CHECK(mode>=0 AND ((kind=1 AND mode<=511) OR (kind=2 AND mode<=1023) OR (kind=3 AND mode=511))),
    mtime_seconds INTEGER NOT NULL,
    mtime_nanoseconds INTEGER NOT NULL CHECK(mtime_nanoseconds>=0 AND mtime_nanoseconds<1000000000),
    nlink INTEGER NOT NULL CHECK(nlink>=0),
    size INTEGER NOT NULL CHECK(size>=0),
    inherited_cutoff INTEGER NOT NULL CHECK(inherited_cutoff>=0),
    born INTEGER NOT NULL CHECK(born>=0 AND (generation=-1 OR born<=generation)),
    entries INTEGER NOT NULL CHECK(entries>=0 AND (kind=2 OR entries=0)),
    subdirs INTEGER NOT NULL CHECK(subdirs>=0 AND (kind=2 OR subdirs=0)),
    epoch INTEGER NOT NULL CHECK(epoch>=0),
    height INTEGER NOT NULL CHECK(height>=0 AND height<=epoch),
    referenced INTEGER NOT NULL DEFAULT 0 CHECK(referenced IN(0,1)),
    sequence INTEGER NOT NULL DEFAULT 0 CHECK(sequence>=0),
    PRIMARY KEY(inode,generation)
) STRICT, WITHOUT ROWID;
CREATE INDEX fs_inode_capture ON fs_inode(generation,inode);
CREATE TABLE fs_entry (
    parent INTEGER NOT NULL CHECK(parent>0),
    name BLOB NOT NULL CHECK(length(name)>0 AND length(name)<=255),
    generation INTEGER NOT NULL CHECK(generation>0),
    inode INTEGER CHECK(inode>0),
    inherited INTEGER NOT NULL CHECK(inherited IN(0,1)),
    PRIMARY KEY(parent,name,generation)
) STRICT, WITHOUT ROWID;
CREATE INDEX fs_entry_capture ON fs_entry(generation,parent,name);
"""

# The rest of the schema (same file), used only to size an empty overlay file.
REST_SCHEMA = """
CREATE TABLE fs_data (
    rowid INTEGER PRIMARY KEY,
    inode INTEGER NOT NULL CHECK(inode>0),
    generation INTEGER NOT NULL CHECK(generation=-1 OR generation>0),
    cell_offset INTEGER NOT NULL CHECK(cell_offset>=0 AND cell_offset%4096=0),
    epoch INTEGER NOT NULL CHECK(epoch>=0),
    data BLOB NOT NULL CHECK(length(data) BETWEEN 1 AND 32768 AND (length(data)<=4096 OR
        (validity IS NULL AND length(data)%4096=0 AND cell_offset/32768=(cell_offset+length(data)-1)/32768))),
    validity BLOB CHECK(validity IS NULL OR length(validity)=(length(data)+7)/8),
    UNIQUE(inode,generation,cell_offset)
) STRICT;
CREATE TABLE fs_truncate (
    inode INTEGER NOT NULL CHECK(inode>0),
    generation INTEGER NOT NULL CHECK(generation=-1 OR generation>0),
    depth INTEGER NOT NULL CHECK(depth>0),
    cell_offset INTEGER NOT NULL CHECK(cell_offset>=0 AND cell_offset%4096=0),
    epoch INTEGER NOT NULL CHECK(epoch>0),
    PRIMARY KEY(inode,generation,depth)
) STRICT, WITHOUT ROWID;
CREATE TABLE fs_data_ref (
    generation INTEGER NOT NULL CHECK(generation=-1 OR generation>0),
    inode INTEGER NOT NULL CHECK(inode>0),
    file_offset INTEGER NOT NULL CHECK(file_offset>=0 AND file_offset%4096=0),
    length INTEGER NOT NULL CHECK(length>0),
    epoch INTEGER NOT NULL CHECK(epoch>=0),
    source BLOB NOT NULL CHECK(length(source)=32),
    source_offset INTEGER NOT NULL CHECK(source_offset>=0),
    PRIMARY KEY(generation,inode,file_offset)
) STRICT, WITHOUT ROWID;
CREATE TABLE fs_digest (
    inode INTEGER PRIMARY KEY CHECK(inode>0),
    sequence INTEGER NOT NULL CHECK(sequence>0),
    length INTEGER NOT NULL CHECK(length>=0),
    digest BLOB NOT NULL CHECK(length(digest)=32)
) STRICT;
CREATE TABLE fs_predecessor (
    inode INTEGER PRIMARY KEY CHECK(inode>0),
    predecessor INTEGER NOT NULL CHECK(predecessor>0 AND predecessor<>inode)
) STRICT;
CREATE INDEX fs_data_generation ON fs_data(generation,inode,cell_offset);
CREATE INDEX fs_truncate_generation ON fs_truncate(generation,inode,depth);
PRAGMA application_id=1279676210;
CREATE TABLE cleanup_task (
    kind INTEGER NOT NULL CHECK(kind BETWEEN 1 AND 12),
    resource INTEGER NOT NULL CHECK(resource>=0),
    target INTEGER NOT NULL CHECK(target<>0),
    phase INTEGER NOT NULL DEFAULT 0 CHECK(phase>=0),
    cursor INTEGER NOT NULL DEFAULT 0 CHECK(cursor>=-1),
    aux INTEGER NOT NULL DEFAULT -1 CHECK(aux>=-1),
    name BLOB NOT NULL DEFAULT X'' CHECK(length(name)<=255),
    ready INTEGER NOT NULL DEFAULT 1 CHECK(ready IN(0,1)),
    PRIMARY KEY(kind,resource,target)
) STRICT, WITHOUT ROWID;
CREATE INDEX cleanup_task_ready ON cleanup_task(ready,kind,resource,target);
CREATE INDEX cleanup_task_generation ON cleanup_task(target,kind,resource);
CREATE TABLE commit_record (
    operation INTEGER NOT NULL CHECK(operation>0),
    file_scope BLOB NOT NULL CHECK(length(file_scope)=8),
    kind INTEGER NOT NULL CHECK(kind BETWEEN 0 AND 4294967295),
    key BLOB NOT NULL CHECK(length(key)=32),
    value BLOB NOT NULL CHECK(length(value)<=65536),
    PRIMARY KEY(operation,file_scope,kind,key)
) STRICT, WITHOUT ROWID;
PRAGMA user_version=39;
"""
PROFILE = ['PRAGMA page_size=4096', 'PRAGMA auto_vacuum=NONE', 'PRAGMA journal_mode=MEMORY',
           'PRAGMA synchronous=OFF', 'PRAGMA locking_mode=EXCLUSIVE', 'PRAGMA temp_store=MEMORY']
INODE_LOOKUP = """SELECT inode,kind,mode,mtime_seconds,mtime_nanoseconds,nlink,size,inherited_cutoff,born,entries,subdirs,generation,epoch,height,referenced,sequence
    FROM fs_inode WHERE inode=?1 AND generation<=?2 AND generation>?3 ORDER BY generation DESC LIMIT 1"""
DIRECTORY_ENTRY_LOOKUP = "SELECT inode,inherited FROM fs_entry WHERE parent=?1 AND name=?2 AND generation<=?3 AND generation>?4 ORDER BY generation DESC LIMIT 1"
NAME_LAYERS = """SELECT generation,inode,inherited FROM fs_entry
    WHERE parent=?1 AND name=?2 AND generation<=?3 AND generation>?4 ORDER BY generation DESC LIMIT 2"""

NAMES_PER_DIRECTORY = 50   # changed names are spread over N / 50 parent directories


def name_of(k):
    """a 12-byte file name, like many in a repository"""
    return f'file{k:05d}.rs'.encode()[:12]


def notebook(n, history=1, path=None):
    """an overlay-shaped database with n name rows and n inode rows.

    history = 1: every row in generation 1 or 2 (a sealed and a live page, the most a
    view holds). history = H > 1: each name also keeps rows of H older generations
    below the floor, as if RETIRE had not run yet; the view is (H, H + 2]."""
    db = sqlite3.connect(path or ':memory:')
    for p in PROFILE: db.execute(p)
    db.executescript(SCHEMA)
    rng = random.Random(7)
    installed = history if history > 1 else 0
    old = list(range(1, history + 1)) if history > 1 else []
    gens = [old + [installed + rng.choice((1, 2))] for _ in range(n)]
    db.executemany('INSERT INTO fs_entry VALUES(?,?,?,?,?)',
                   ((2 + k // NAMES_PER_DIRECTORY, name_of(k), g, 10_000_000 + k, 0)
                    for k in range(n) for g in gens[k]))
    db.executemany('INSERT INTO fs_inode VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)',
                   ((10_000_000 + k, g, 1, 0o644, 1_700_000_000, 0, 1, 1000, 0, 0, 0, 0, 0, 0, 0, 0)
                    for k in range(n) for g in gens[k]))
    db.commit()
    return db, installed


def heights(db):
    """levels of each B-tree, root to leaf, from SQLite's dbstat table"""
    out = {}
    for name, depth in db.execute(
            "SELECT name, max(length(path)-length(replace(path,'/',''))) FROM dbstat "
            "WHERE pagetype<>'overflow' GROUP BY name"):
        out[name] = depth
    return out


def plans(db):
    out = {}
    for label, sql, args in (('INODE_LOOKUP', INODE_LOOKUP, (1, 2, 0)),
                             ('DIRECTORY_ENTRY_LOOKUP', DIRECTORY_ENTRY_LOOKUP, (2, b'a', 2, 0)),
                             ('NAME_LAYERS', NAME_LAYERS, (2, b'a', 2, 0))):
        out[label] = ' | '.join(r[3] for r in db.execute('EXPLAIN QUERY PLAN ' + sql, args))
    return out


def time_lookups(db, n, installed, reps=50_000):
    """microseconds per statement through Python's sqlite3, hits and misses mixed"""
    rng = random.Random(11)
    keys = []
    for _ in range(reps):
        k = rng.randrange(n)
        hit = rng.random() < 0.5
        parent = 2 + k // NAMES_PER_DIRECTORY
        name = name_of(k) if hit else b'README.md'
        keys.append((parent, name, 10_000_000 + k if hit else 1))
    top = installed + 2
    cur = db.cursor()
    out = {}
    for label, sql in (('name', DIRECTORY_ENTRY_LOOKUP), ('inode', INODE_LOOKUP)):
        t0 = time.perf_counter()
        for parent, name, serial in keys:
            if label == 'name': cur.execute(sql, (parent, name, top, installed)).fetchall()
            else: cur.execute(sql, (serial, top, installed)).fetchall()
        out[label] = (time.perf_counter() - t0) / reps * 1e6
    return out


def template_bytes():
    """the whole empty overlay schema at the profile's page size: what a mount copies"""
    db = sqlite3.connect(':memory:')
    for p in PROFILE: db.execute(p)
    db.executescript(SCHEMA + REST_SCHEMA)
    pages = db.execute('PRAGMA page_count').fetchone()[0]
    return pages, pages * 4096

# ---------- the Base: page counts of the committed tree ----------

INODE_LEAF = (50, 100)        # limits.rs MINIMUM/MAXIMUM_INODE_LEAF_ROWS
INODE_BRANCH = (64, 127)      # limits.rs MINIMUM/MAXIMUM_INODE_BRANCH_CHILDREN
PAGE_BYTES, EMPTY_PAGE, FILLED = 8192, 44, 3277   # limits.rs


def levels(count, leaf, branch):
    """levels of a B+ tree holding `count` rows with `leaf` rows per leaf and `branch`
    children per branch (all pages the same fill)"""
    pages, h = math.ceil(count / leaf), 1
    while pages > 1:
        pages, h = math.ceil(pages / branch), h + 1
    return h


def inode_levels(m):
    """(fewest, most) levels of the inode table for m inodes: full pages, then pages at
    their minimum fill"""
    return levels(m, INODE_LEAF[1], INODE_BRANCH[1]), levels(m, INODE_LEAF[0], INODE_BRANCH[0])


def directory_levels(n, name_len):
    leaf_row, branch_row = 2 + name_len + 8, 2 + name_len + 32
    full = ((PAGE_BYTES - EMPTY_PAGE) // leaf_row, (PAGE_BYTES - EMPTY_PAGE) // branch_row)
    least = (math.ceil((FILLED - EMPTY_PAGE) / leaf_row), math.ceil((FILLED - EMPTY_PAGE) / branch_row))
    return levels(n, *full), levels(n, *least), full, least


def base_lookup_pages(m, n, name_len):
    """pages on the paths of one cold Base lookup: the parent's inode row, the
    directory tree, the child's inode row (worst: no page shared)"""
    hi = inode_levels(m)[1]
    hd = directory_levels(n, name_len)[1]
    return 2 * hi + hd


# The repository of the page's story: LayerFS's largest test fixture holds 70,000 files
# (engine/crates/layerfs-store-service/tests/support/installed_store.rs).
REPO_INODES = 70_001


def model():
    t0 = time.process_time()
    print('## Notebook: B-tree levels and statement times (SQLite', sqlite3.sqlite_version + ', page 4096)')
    print('| N name rows | fs_entry levels | fs_inode levels | name lookup µs | inode lookup µs |')
    for n in (1_000, 10_000, 100_000, 1_000_000):
        db, inst = notebook(n)
        h = heights(db)
        t = time_lookups(db, n, inst)
        print(f"| {n:,} | {h['fs_entry']} | {h['fs_inode']} | {t['name']:.2f} | {t['inode']:.2f} |")
        if n == 100_000: shown = plans(db)
        db.close()
    print()
    print('## Query plans')
    for k, v in shown.items(): print(f'{k}: {v}')
    print()
    print('## History: 100,000 names, each also with H older rows below the floor (RETIRE not run)')
    print('| H | fs_entry rows | fs_entry levels | name lookup µs | inode lookup µs |')
    for hist in (1, 10, 30):
        db, inst = notebook(100_000, history=hist)
        rows = db.execute('SELECT count(*) FROM fs_entry').fetchone()[0]
        h = heights(db)
        t = time_lookups(db, 100_000, inst)
        print(f"| {hist} | {rows:,} | {h['fs_entry']} | {t['name']:.2f} | {t['inode']:.2f} |")
        db.close()
    print()
    pages, size = template_bytes()
    print(f'## Empty overlay schema (all nine tables): {pages} pages, {size:,} bytes')
    print()
    print('## Base: levels of the inode table (full pages, minimum fill)')
    for m in (1_000, 10_000, REPO_INODES, 1_000_000, 10_000_000, 100_000_000):
        lo, hi = inode_levels(m)
        print(f'  M = {m:,}: {lo} to {hi}')
    print('## Base: levels of one directory tree, 12-byte names')
    for n in (20, 300, 1_000, 10_000, 100_000, 1_000_000):
        lo, hi, full, least = directory_levels(n, 12)
        print(f'  n = {n:,}: {lo} to {hi}   (leaf rows {least[0]}–{full[0]}, branch rows {least[1]}–{full[1]})')
    print('## Base: pages on a cold lookup path, worst (2 inode paths + directory path)')
    for m, n in ((REPO_INODES, 20), (REPO_INODES, 1_000), (REPO_INODES, 10_000), (10_000_000, 100_000)):
        print(f'  M = {m:,}, n = {n:,}: {base_lookup_pages(m, n, 12)} pages')
    print()
    print('## The story repository (70,001 inodes)')
    lo, hi = inode_levels(REPO_INODES)
    print(f'  inode table levels: {lo} to {hi}; root directory of 20 names: {directory_levels(20, 12)[1]} level; '
          f'src/ (lib/) of 1,000 names: {directory_levels(1_000, 12)[1]} levels')
    cpu = time.process_time() - t0
    rss = resource.getrusage(resource.RUSAGE_SELF).ru_maxrss
    rss_mib = rss / 2**20 if sys.platform == 'darwin' else rss / 1024
    print(f'\nmodel CPU time {cpu:.2f} s, peak RSS {rss_mib:.1f} MiB (Python {sys.version.split()[0]}, SQLite {sqlite3.sqlite_version})')


# ---------- the pictures ----------
# One colour language for the six Overlay pages (hex values of the site's tokens):
# live page orange, sealed page blue, Base muted on the surface colour, the part
# speaking in the Overlay tone (language), a read a solid thick ink outline, the part
# spoken to dashed, overlayfs red, a whiteout dashed with a small ×.
ORANGE = '#cf7b26'; BLUE = '#3275b4'; RED = '#c34f4b'; GREEN = '#318454'
TONE_SOFT = '#eae7f8'; TONE_INK = '#554b74'; SURFACE = '#fefdf9'
ORANGE_TINT = '#fbf4ec'; BLUE_TINT = '#f1f5fa'   # 9 % orange, 8 % blue on white, as lookup.js mixes them
W = 340


def esc(t):
    return t.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')


def rect(o, x, y, w, h, fill=PAPER, stroke=RULE, sw=1, dash=None, rx=3, opacity=1):
    d = f' stroke-dasharray="{dash}"' if dash else ''
    op = f' opacity="{opacity}"' if opacity < 1 else ''
    o.append(f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" rx="{rx}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"{d}{op}/>')


def text(o, x, y, t, size=11.5, fill=INK, anchor='start', weight=None, halo=False):
    w = f' font-weight="{weight}"' if weight else ''
    h = f' paint-order="stroke" stroke="{PAPER}" stroke-width="5" stroke-linejoin="round"' if halo else ''
    o.append(f'<text x="{x:.1f}" y="{y:.1f}" font-size="{size}" fill="{fill}" text-anchor="{anchor}"{w}{h}>{esc(t)}</text>')


# Geometry shared with lookup.js: four columns, one per command; under the command headers
# the live page, the sealed page and the Base, each a band; a look is an arrow down a
# column that stops at the first layer with something to say.
H_LOOKUP = 362
def col_x(j): return 5 + j * 83
COL_W = 79
def col_cx(j): return col_x(j) + COL_W / 2
HEAD_Y, HEAD_H = 6, 34
LIVE = (64, 40); SEALED = (126, 40); BASEL = (194, 76)
TILE_DX, TILE_W, TILE_H = 14, 63, 30
def tile_x(j): return col_x(j) + TILE_DX
def tile_cx(j): return tile_x(j) + TILE_W / 2
TALLY_Y = 284
STRIP_Y, STRIP_BX, STRIP_BW = 326, 150, 150
OV_LAYERS = 129          # layerfs-overlay-stack.py --model: README.md at call 130
LOOKS = [('cat', 'README.md', '3 seeks', '7 pages'), ('stat', 'lib/big.txt', '6 seeks', '11 pages'),
         ('ls', 'build', '2 seeks', 'no page'), ('cat', 'notes.md', '3 seeks', 'no page')]
GREEN_TINT = '#e0eee6'   # 16 % green on white


def mix(c, p):
    a = [int(c[i:i + 2], 16) for i in (1, 3, 5)]
    return '#' + ''.join(f'{round(255 + (v - 255) * p / 100):02x}' for v in a)


def lookup_svg(fname):
    """the last step of lookup.js: all four looks, where each stops, the tallies and the
    overlayfs strip"""
    fig = Figure(W, H_LOOKUP, 'Four commands look down through the live page, the sealed page and the Base while the commit runs: cat README.md falls through to the Base (3 seeks, 7 page visits), stat lib/big.txt stops at a sealed row, ls build at a whiteout, cat notes.md at a live row; on overlayfs at call 130 the lookup of README.md checks 129 layers')
    o = fig.o
    halo = dict(halo=True)
    def tile(j, y, look, name, sub, hot=False, faded=False):
        fill, stroke, dash = {'live': (mix(ORANGE, 22), ORANGE, None), 'sealed': (mix(BLUE, 18), BLUE, None),
                              'white': (PAPER, MUTED, '4 3'), 'base': (PAPER, MUTED, None),
                              'ghost': ('none', RULE, '4 3')}[look]
        op = 0.4 if faded else 1
        o.append(f'<g opacity="{op}">')
        rect(o, tile_x(j), y, TILE_W, TILE_H, fill, INK if hot else stroke, 2.6 if hot else 1.4, dash=None if hot else dash, rx=4)
        grey = look in ('white', 'ghost')
        text(o, tile_cx(j), y + 12, name, 11.5, MUTED if grey else INK, 'middle', 600)
        text(o, tile_cx(j), y + 26, sub, 11, MUTED if look in ('base', 'ghost', 'white') else INK, 'middle')
        o.append('</g>')
    def down(x, y0, y1, width=2.2):
        o.append(f'<line x1="{x:.1f}" y1="{y0}" x2="{x:.1f}" y2="{y1 - 4}" stroke="{INK}" stroke-width="{width}"/>')
        o.append(f'<path d="M{x - 4.5:.1f} {y1 - 7} L{x:.1f} {y1} L{x + 4.5:.1f} {y1 - 7} Z" fill="{INK}"/>')
    # command headers
    for j, (verb, path, _, _) in enumerate(LOOKS):
        rect(o, col_x(j), HEAD_Y, COL_W, HEAD_H, PAPER, INK, 2, rx=5)
        o.append(f'<text x="{col_cx(j):.1f}" y="{HEAD_Y + 13}" font-size="11" fill="{INK}" text-anchor="middle" font-family="ui-monospace, Menlo, monospace">{verb}</text>')
        text(o, col_cx(j), HEAD_Y + 27, path, 11.5, INK, 'middle', 600)
    # the layers
    for (y, h), fill, stroke in ((LIVE, mix(ORANGE, 8), ORANGE), (SEALED, mix(BLUE, 8), BLUE), (BASEL, SURFACE, RULE)):
        rect(o, 3, y, W - 6, h, fill, stroke, 1.4, rx=6)
    tile(3, LIVE[0] + 5, 'live', 'notes.md', 'appended', hot=True)
    tile(1, SEALED[0] + 5, 'sealed', 'big.txt', 'edited', hot=True)
    tile(2, SEALED[0] + 5, 'white', '× build', 'deleted', hot=True)
    tile(3, SEALED[0] + 5, 'sealed', 'notes.md', 'created', faded=True)
    tile(1, BASEL[0] + 8, 'base', 'big.txt', '24 MiB')
    tile(2, BASEL[0] + 8, 'base', 'build/', 'hidden', faded=True)
    tile(3, BASEL[0] + 8, 'ghost', 'notes.md', 'not here')
    text(o, tile_cx(1), BASEL[0] + 54, 'its bytes stay here', 11, MUTED, 'middle')
    text(o, tile_cx(3), SEALED[0] + SEALED[1] + 10, 'older row', 11, MUTED, 'middle', **halo)
    # README.md's three short walks in the Base
    mx, my, ms, mg = 12, BASEL[0] + 9, 11, 14
    nx, ny, nw, nh = 35, BASEL[0] + 22, 45, 16
    for k in range(3):
        rect(o, mx, my + k * mg, ms, ms - 2, GREEN_TINT, INK, 1.8, rx=1.5)
        if k < 2: o.append(f'<line x1="{mx + ms / 2}" y1="{my + k * mg + ms - 2}" x2="{mx + ms / 2}" y2="{my + (k + 1) * mg}" stroke="{MUTED}" stroke-width="1"/>')
    rect(o, nx, ny, nw, nh, GREEN_TINT, INK, 1.8, rx=2)
    text(o, nx + nw / 2, ny + 12, '/ names', 11, INK, 'middle')
    o.append(f'<path d="M{mx + ms} {my + 2 * mg + 3} L{nx} {ny + nh - 3}" stroke="{INK}" stroke-width="1.6" fill="none"/>')
    o.append(f'<path d="M{nx} {ny + 4} L{mx + ms} {my + 3}" stroke="{INK}" stroke-width="1.4" stroke-dasharray="3 2" fill="none"/>')
    text(o, col_cx(0), BASEL[0] + 60, 'README.md', 11.5, INK, 'middle', 600)
    rect(o, col_x(0) + 3, BASEL[0] + 4, COL_W - 6, BASEL[1] - 8, 'none', INK, 2.6, rx=5)
    for r in (LIVE, SEALED):
        o.append(f'<text x="{col_cx(0) + 7:.1f}" y="{r[0] + r[1] / 2 + 4}" font-size="11" fill="{MUTED}" font-style="italic">no row</text>')
    # the looks
    y0 = HEAD_Y + HEAD_H
    down(col_cx(0), y0, BASEL[0] + 4)
    down(tile_cx(1), y0, SEALED[0] + 5)
    down(tile_cx(2), y0, SEALED[0] + 5)
    down(tile_cx(3), y0, LIVE[0] + 5)
    # the layers' names, over the looks
    text(o, 8, LIVE[0] - 5, 'Live page · writes since the seal', 11.5, ORANGE, weight=700, **halo)
    text(o, 8, SEALED[0] - 5, 'Sealed page · what the commit stores', 11.5, BLUE, weight=700, **halo)
    text(o, 8, BASEL[0] - 5, 'Base · the commit mounted · 70,000 files', 11.5, MUTED, weight=700, **halo)
    # tallies
    for j, (_, _, seeks, pages) in enumerate(LOOKS):
        text(o, col_cx(j), TALLY_Y, seeks, 11, INK, 'middle', 600)
        text(o, col_cx(j), TALLY_Y + 14, pages, 11, MUTED if pages == 'no page' else INK, 'middle')
    # the strip
    y, bx, bw = STRIP_Y, STRIP_BX, STRIP_BW
    o.append(f'<line x1="8" y1="{y - 24}" x2="{W - 8}" y2="{y - 24}" stroke="{RULE}" stroke-width="1"/>')
    text(o, 8, y - 9, 'Layers one look may check', 11.5, INK, weight=600)
    text(o, 8, y + 9, 'overlayfs, call 130', 11, RED, weight=600)
    u = bw / OV_LAYERS
    for k in range(OV_LAYERS):
        o.append(f'<rect x="{bx + k * u:.2f}" y="{y}" width="{max(0.6, u - 0.4):.2f}" height="11" fill="{RED}"/>')
    text(o, bx + bw + 5, y + 9, str(OV_LAYERS), 11, RED, weight=600)
    text(o, 8, y + 26, 'LayerFS, any commit', 11, TONE_INK, weight=600)
    for k, c in enumerate((ORANGE, BLUE, MUTED)):
        o.append(f'<rect x="{bx + k * 5}" y="{y + 17}" width="3.4" height="11" fill="{c}"/>')
    text(o, bx + 20, y + 26, '3 at most', 11, TONE_INK, weight=600)
    fig.save(fname)


def rows_svg(fname):
    """the two tables in key order, with where three seeks land"""
    entries = [('1', 'README.md', None, None, 'seek: no row in (0, 2] → ask the Base'),
               ('1', 'build', '1', '×', None), ('1', 'lib', '1', '2', 'seek: generation 1 row'),
               ('1', 'notes.md', '1', '70,002', None), ('1', 'src', '1', '×', None)]
    inodes = [('1', '1', 'dir'), ('9', '1', 'file'),
              ('70,002', '1', 'file'), ('70,002', '2', 'file')]
    RH = 19
    top1 = 40
    top2 = top1 + 22 + RH * len(entries) + 34
    Hh = top2 + 22 + RH * len(inodes) + 64
    fig = Figure(W, Hh, 'The Notebook’s two tables in key order during the Commit: a name’s rows, and an inode’s rows, sit side by side by generation, so each lookup is one seek that starts at the live generation and stops above the floor')
    o = fig.o
    text(o, 6, 16, 'Rows in key order (floor 0, view: gen 1 and 2)', 12, INK, weight=600)
    def table(top, title, heads, xs):
        text(o, 6, top - 8, title, 11.5, INK, weight=700)
        for h, x in zip(heads, xs): text(o, x, top + 10, h, 10.5, MUTED)
        o.append(f'<line x1="6" y1="{top + 15}" x2="{W - 6}" y2="{top + 15}" stroke="{RULE}" stroke-width="1"/>')
    xs1 = [10, 52, 128, 172]
    table(top1, 'fs_entry: key (parent, name, generation)', ['parent', 'name', 'gen', 'serial'], xs1)
    for k, (par, name, gen, ser, note) in enumerate(entries):
        y = top1 + 22 + RH * k
        if gen is None:
            rect(o, 6, y - 1, 210, RH - 3, PAPER, INK, 1.4, dash='2 2')
            text(o, xs1[0], y + 12, par, 11, INK); text(o, xs1[1], y + 12, name, 11, INK, weight=600)
            text(o, xs1[2], y + 12, '—', 11, MUTED); text(o, xs1[3], y + 12, '—', 11, MUTED)
        else:
            whiteout = ser == '×'
            rect(o, 6, y - 1, 210, RH - 3, BLUE_TINT, MUTED if whiteout else BLUE, 1, dash='3 2' if whiteout else None)
            for x, v in zip(xs1, (par, name, gen, ser)):
                text(o, x, y + 12, v, 11, MUTED if whiteout and v != name else INK, weight=700 if v == '×' else None)
        if note:
            o.append(f'<path d="M 222 {y + 8} L 230 {y + 8}" stroke="{TONE_INK}" stroke-width="1.4"/>')
            for j, line in enumerate(wrap(note, 18)):
                text(o, 234, y + 6 + 12 * j, line, 10.5, TONE_INK)
    xs2 = [10, 72, 128]
    table(top2, 'fs_inode: key (serial, generation)', ['serial', 'gen', 'kind'], xs2)
    for k, (ser, gen, kind) in enumerate(inodes):
        y = top2 + 22 + RH * k
        live = gen == '2'
        faded = ser == '70,002' and gen == '1'
        rect(o, 6, y - 1, 210, RH - 3, ORANGE_TINT if live else BLUE_TINT, ORANGE if live else BLUE,
             2.4 if live else 1, opacity=0.5 if faded else 1)
        for x, v in zip(xs2, (ser, gen, kind)):
            o.append(f'<text x="{x}" y="{y + 12}" font-size="11" fill="{INK}"{" opacity=\"0.5\"" if faded else ""}>{v}</text>')
    y70 = top2 + 22 + RH * 3
    o.append(f'<path d="M 222 {y70 + 8} L 230 {y70 + 8}" stroke="{TONE_INK}" stroke-width="1.4"/>')
    for j, line in enumerate(wrap('seek for 70,002 starts at gen 2: the live row wins', 18)):
        text(o, 234, y70 - 12 + 12 * j, line, 10.5, TONE_INK)
    yb = top2 + 22 + RH * len(inodes) + 14
    rect(o, 6, yb - 9, 12, 9, BLUE_TINT, BLUE, 1, rx=2); text(o, 22, yb, 'sealed (gen 1)', 10.5, MUTED)
    rect(o, 112, yb - 9, 12, 9, ORANGE_TINT, ORANGE, 1, rx=2); text(o, 128, yb, 'live (gen 2)', 10.5, MUTED)
    rect(o, 206, yb - 9, 12, 9, PAPER, MUTED, 1, dash='3 2', rx=2); text(o, 222, yb, 'whiteout', 10.5, MUTED)
    text(o, 6, yb + 18, 'Rows at or below the floor would sit just under each run', 10.5, MUTED)
    text(o, 6, yb + 31, 'of rows; no seek reaches them. Not drawn: the rows', 10.5, MUTED)
    text(o, 6, yb + 44, 'rm -r build left for its 100 files and for build/ itself.', 10.5, MUTED)
    fig.save(fname)


def wrap(t, width):
    lines = ['']
    for word in t.split(' '):
        if lines[-1] and len(lines[-1] + ' ' + word) > width: lines.append(word)
        else: lines[-1] = (lines[-1] + ' ' + word).strip()
    return lines


if __name__ == '__main__':
    out = next((a for a in sys.argv[1:] if not a.startswith('--')), '.')
    os.makedirs(out, exist_ok=True)
    lookup_svg(os.path.join(out, 'lookup.svg'))
    rows_svg(os.path.join(out, 'rows.svg'))
    if '--model' in sys.argv: model()
