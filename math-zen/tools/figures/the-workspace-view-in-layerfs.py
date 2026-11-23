# Figures and numbers for "The Workspace View: Base and Overlay in LayerFS".
#
#   python3 tools/figures/the-workspace-view-in-layerfs.py \
#       ../find-peace-in-math/notes/the-workspace-view-in-layerfs/assets [--model]
#
# lookup.svg  the plain version of lookup.js: its last step for `cat README.md`, a
#             name the Notebook has no row for, found in the Base.
# rows.svg    the Notebook's name table in key order: the rows of one name sit side by
#             side, newest generation last, and a lookup is one seek into the window
#             (installed, active].
# depth.svg   layers one lookup may ask after H commits: LayerFS stays at three, an
#             overlayfs stack that keeps each snapshot as a lower layer grows by one.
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


# Geometry shared with lookup.js.
H_LOOKUP = 408
ACTORS = ['Kernel', 'Lookup', 'Notebook', 'Base']
PILL_X0, PILL_Y, PILL_H, PILL_GAP = 6, 6, 24, 6
PILL_W = (W - 2 * PILL_X0 - PILL_GAP * 3) / 4
def pill_x(j): return PILL_X0 + j * (PILL_W + PILL_GAP) + PILL_W / 2
LANE_X, LABEL_W = 4, 52
COL = [LANE_X + LABEL_W + 4, LANE_X + LABEL_W + 4 + 136]
CHIP_W, CHIP_H, CHIP_GAP = 132, 15, 3
LIVE = (112, 60); SEALED = (178, 112); FLOOR_Y = 298; BASEL = (306, 98)
def chip_y(lane, k): return lane[0] + 20 + k * (CHIP_H + CHIP_GAP)
CHIPS = [(LIVE, 1, 0, '70,002 · file · 2', False),
         (SEALED, 0, 0, '1 · build', True), (SEALED, 0, 1, '1 · lib → 2', False),
         (SEALED, 0, 2, '1 · notes.md → 70,002', False), (SEALED, 0, 3, '1 · src', True),
         (SEALED, 1, 0, '1 · dir · born 0', False),
         (SEALED, 1, 1, '9 · file · born 0', False), (SEALED, 1, 2, '70,002 · file · born 1', False)]
PAGES = [('root', 62, 22, 70), ('branch', 62, 46, 70), ('leaf', 62, 70, 70),
         ('dir 1 (/): 20 names', 196, 34, 136), ('dir 2 (src): 1,000 names', 196, 64, 136)]


def lookup_svg(fname):
    """the path of `cat README.md`: no row in either page, the Base answers serial 7"""
    fig = Figure(W, H_LOOKUP, 'The lookup of README.md in the agent’s Workspace during its Commit: one seek finds no row for the name in the live or the sealed page, so the Base answers, reading three inode-table pages and one directory page: README.md is serial 7')
    o = fig.o
    for j, name in enumerate(ACTORS):
        speaking, spoken = name == 'Base', name == 'Lookup'
        rect(o, pill_x(j) - PILL_W / 2, PILL_Y, PILL_W, PILL_H, TONE_SOFT if speaking else PAPER,
             TONE_INK if speaking else INK if spoken else RULE, 1.6 if speaking or spoken else 1,
             dash='4 3' if spoken else None, rx=12)
        text(o, pill_x(j), PILL_Y + 16, name, 12, TONE_INK if speaking else INK, 'middle', 600)
    xa, xb = pill_x(3) - 8, pill_x(1) + 10
    o.append(f'<line x1="{xa:.1f}" y1="37" x2="{xb:.1f}" y2="37" stroke="{TONE_INK}" stroke-width="1.5"/>')
    o.append(f'<path d="M {xb + 5:.1f} 33.5 L {xb:.1f} 37 L {xb + 5:.1f} 40.5" fill="none" stroke="{TONE_INK}" stroke-width="1.5"/>')
    o.append(f'<text x="4" y="60" font-size="11.5" fill="{INK}"><tspan font-weight="700" fill="{TONE_INK}">Base → Lookup:</tspan> directory 1 binds README.md to serial 7</text>')
    text(o, 4, 74, 'Neither page had a row for (1, README.md): one seek, no row.', 11.5, MUTED)
    for lane, title, sub, tint, edge in ((LIVE, 'live', ['gen 2'], ORANGE_TINT, ORANGE),
                                          (SEALED, 'sealed', ['gen 1'], BLUE_TINT, BLUE),
                                          (BASEL, 'Base', ['snapshot', 'read-only'], SURFACE, RULE)):
        rect(o, LANE_X, lane[0], W - 2 * LANE_X, lane[1], tint, edge, 1.2, rx=5)
        text(o, LANE_X + 6, lane[0] + 15, title, 11.5, MUTED if edge == RULE else edge, weight=700)
        for k, line in enumerate(sub): text(o, LANE_X + 6, lane[0] + 29 + 12 * k, line, 10.5, MUTED)
    for lane in (LIVE, SEALED):
        text(o, COL[0], lane[0] + 13, 'names (fs_entry)', 10.5, MUTED)
        text(o, COL[1], lane[0] + 13, 'inodes (fs_inode)', 10.5, MUTED)
    text(o, COL[0], chip_y(LIVE, 0) + 11, 'none since the seal', 10.5, MUTED)
    o.append(f'<line x1="{LANE_X}" y1="{FLOOR_Y}" x2="{W - LANE_X}" y2="{FLOOR_Y}" stroke="{MUTED}" stroke-width="1" stroke-dasharray="6 4"/>')
    text(o, W / 2, FLOOR_Y + 4, 'floor: installed 0 (rows at or below it are never read)', 10.5, MUTED, 'middle', halo=True)
    for lane, c, k, label, whiteout in CHIPS:
        x, y = COL[c], chip_y(lane, k)
        read = label.startswith('1 · dir')
        rect(o, x, y, CHIP_W, CHIP_H, PAPER, INK if read else MUTED if whiteout else (ORANGE if lane is LIVE else BLUE),
             2.4 if read else 1, dash='3 2' if whiteout else None)
        text(o, x + 5, y + 11, label, 10.5, MUTED if whiteout else INK)
        if whiteout: text(o, x + CHIP_W - 8, y + 11.5, '×', 12, MUTED, 'middle', 700)
    for lane, y in ((LIVE, chip_y(LIVE, 1)), (SEALED, chip_y(SEALED, 4))):
        rect(o, COL[0], y, CHIP_W, CHIP_H, PAPER, INK, 1.4, dash='2 2')
        text(o, COL[0] + 5, y + 11, '1 · README.md: no row', 10.5, INK, weight=600)
    by = BASEL[0]
    text(o, 62, by + 14, 'inode table · 70,001', 10.5, MUTED)
    text(o, 196, by + 14, 'directory trees', 10.5, MUTED)
    for a in (0, 1):
        _, x, y, w = PAGES[a]
        o.append(f'<line x1="{x + w / 2}" y1="{by + y + 16}" x2="{x + w / 2}" y2="{by + y + 24}" stroke="{MUTED}" stroke-width="1"/>')
    for j, (label, x, y, w) in enumerate(PAGES):
        read = j in (0, 1, 2, 3)
        rect(o, x, by + y, w, 16, PAPER, INK if read else RULE, 2.4 if read else 1)
        text(o, x + w / 2, by + y + 12, label, 10.5, INK if read else MUTED, 'middle')
    _, lx, ly, lw = PAGES[2]; _, dx, dy, _ = PAGES[3]
    o.append(f'<path d="M {lx + lw} {by + ly + 8} C {lx + lw + 30} {by + ly + 8}, {dx - 30} {by + dy + 8}, {dx} {by + dy + 8}" fill="none" stroke="{INK}" stroke-width="1.4"/>')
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
    text(o, 6, yb + 44, 'rm -rf build left for its 100 files and for build/ itself.', 10.5, MUTED)
    fig.save(fname)


def wrap(t, width):
    lines = ['']
    for word in t.split(' '):
        if lines[-1] and len(lines[-1] + ' ' + word) > width: lines.append(word)
        else: lines[-1] = (lines[-1] + ' ' + word).strip()
    return lines


def depth(commits, during):
    """layers one lookup may ask after `commits` Commits, while one is running or not"""
    layerfs = 3 if during else 2       # live (+ sealed) + Base
    overlayfs = 1 + 1 + commits        # upper + the base image + one lower per snapshot
    return layerfs, overlayfs


def depth_svg(fname):
    hs = [0, 1, 2, 4, 8, 16]
    RH = 34
    Hh = 62 + RH * len(hs) + 22
    fig = Figure(W, Hh, 'Layers one lookup may have to ask after H Commits: LayerFS three at most (live, sealed, Base), whatever H; an overlayfs stack that keeps each snapshot as a lower layer asks H + 2')
    o = fig.o
    text(o, 6, 16, 'Layers one lookup may ask after H snapshots', 12, INK, weight=600)
    rect(o, 6, 25, 14, 9, TONE_SOFT, TONE_INK, 1.2, rx=2); text(o, 24, 34, 'LayerFS: live + sealed + Base', 10.5, MUTED)
    rect(o, 190, 25, 14, 9, RED, RED, 1, rx=2); text(o, 208, 34, 'overlayfs stack', 10.5, MUTED)
    x0, x1, top = 54, 318, 20
    X = lambda v: x0 + (x1 - x0) * v / top
    y_axis = 46 + RH * len(hs)
    for v in (0, 5, 10, 15, 20):
        o.append(f'<line x1="{X(v):.1f}" y1="44" x2="{X(v):.1f}" y2="{y_axis}" stroke="{RULE}" stroke-width="1"/>')
        text(o, X(v), y_axis + 14, str(v), 10.5, MUTED, 'middle')
    for j, h in enumerate(hs):
        y = 48 + RH * j
        lf, ov = depth(h, True)
        text(o, 6, y + 17, f'H = {h}', 11.5, INK, weight=600)
        rect(o, x0, y, X(lf) - x0, 12, TONE_SOFT, TONE_INK, 1.2, rx=2)
        text(o, X(lf) + 4, y + 10, str(lf), 10.5, INK)
        rect(o, x0, y + 15, X(ov) - x0, 12, RED, RED, 1, rx=2)
        text(o, X(ov) + 4, y + 25, str(ov), 10.5, INK)
    fig.save(fname)


if __name__ == '__main__':
    out = sys.argv[1]
    os.makedirs(out, exist_ok=True)
    lookup_svg(os.path.join(out, 'lookup.svg'))
    rows_svg(os.path.join(out, 'rows.svg'))
    depth_svg(os.path.join(out, 'depth.svg'))
    if '--model' in sys.argv: model()
