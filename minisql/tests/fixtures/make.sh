#!/bin/sh
# Builds the test databases with the system's own sqlite3, under $TMPDIR/minisql/fixtures.
# Every database here is made by sqlite3, never by minisql, so it is the reference.
set -eu
WORK="${TMPDIR:-/tmp}"; WORK="${WORK%/}/minisql/fixtures"
mkdir -p "$WORK"
cd "$WORK"

make_db() { # name, SQL: built once, kept until make clean
    [ -e "$1" ] && return 0
    sqlite3 "$1.tmp" "$2" >/dev/null
    rm -f "$1.tmp-wal" "$1.tmp-shm"
    mv "$1.tmp" "$1"
}

make_db basic.db    "CREATE TABLE t(a, b); INSERT INTO t VALUES (1, 'one'), (2, 'two');"
make_db p512.db     "PRAGMA page_size = 512; CREATE TABLE t(a); INSERT INTO t VALUES (1);"
make_db p65536.db   "PRAGMA page_size = 65536; CREATE TABLE t(a); INSERT INTO t VALUES (1);"
make_db utf16.db    "PRAGMA encoding = 'UTF-16le'; CREATE TABLE t(a); INSERT INTO t VALUES ('x');"
make_db wal.db      "PRAGMA journal_mode = WAL; CREATE TABLE t(a); INSERT INTO t VALUES (1);"
rm -f wal.db-wal wal.db-shm # left by a reader of wal.db; not fixtures
make_db versions.db "PRAGMA user_version = 7; PRAGMA application_id = 42; CREATE TABLE t(a);"
make_db freelist.db "CREATE TABLE t(a); WITH RECURSIVE c(x) AS (SELECT 1 UNION ALL SELECT x + 1 FROM c WHERE x < 2000) INSERT INTO t SELECT randomblob(100) FROM c; DELETE FROM t WHERE rowid > 100;"

# Files that are not databases, each with the error sqlite3 gives for it.
[ -e empty.db ]    || : > empty.db
[ -e text.db ]     || printf 'hello\n' > text.db
[ -e short.db ]    || head -c 50 basic.db > short.db
[ -e badpage.db ]  || { cp basic.db badpage.db; printf '\003\350' | dd of=badpage.db bs=1 seek=16 conv=notrunc 2>/dev/null; }

# Lesson 2: tables that fit on one leaf page, page 2. values.db is the lesson's example.
make_db values.db   "CREATE TABLE t(a, b, c); INSERT INTO t VALUES (42, 'hello', NULL), (-32769, 'it''s', 1.5); INSERT INTO t(rowid, a, b, c) VALUES (300, 0, x'cafe', 1);"
# One value per row: every serial type, each integer width at its limits, reals, text and
# blobs, and rowids that need varints of 2, 6 and 9 bytes.
make_db kinds.db    "CREATE TABLE t(v); INSERT INTO t VALUES (NULL), (0), (1), (2), (127), (-1), (-128), (128), (-129), (32767), (-32768), (32768), (-32769), (8388607), (-8388608), (8388608), (-8388609), (2147483647), (-2147483648), (2147483648), (-2147483649), (140737488355327), (-140737488355328), (140737488355328), (-140737488355329), (9223372036854775807), (-9223372036854775808), (1.5), (-0.25), (2.0), (-0.0), (0.375), (6.103515625e-05), (1e15), (1e22), (1e999), (-1e999), (''), ('hello'), ('it''s'), ('héllo, π'), ('line one' || char(10) || 'line two'), (x''), (x'00'), (x'cafe'); INSERT INTO t(rowid, v) VALUES (300, 'rowid 300'), (34359738368, 'rowid 2^35'), (-1, 'rowid -1'), (9223372036854775807, 'the largest rowid');"
# 149 rows of four values fill page 2 to within a few bytes; a 150th row would split it.
make_db full.db     "CREATE TABLE t(a, b, c, d); WITH RECURSIVE c(x) AS (SELECT 1 UNION ALL SELECT x + 1 FROM c WHERE x < 149) INSERT INTO t SELECT x, x * x * x - 5000, 'row ' || x, x * 0.25 FROM c;"
# Refused in lesson 2: a row too big for one page (it spills onto overflow pages).
make_db overflow.db "CREATE TABLE t(a); INSERT INTO t VALUES (zeroblob(5000));"
# A one-value record whose serial type, the byte before the last of page 2's usable space,
# is changed from 1 to the reserved 10. sqlite3 reads it as NULL; minisql refuses it.
if [ ! -e reserved.db ]; then
    make_db reserved.tmp.db "CREATE TABLE t(a); INSERT INTO t VALUES (5);"
    R=$(od -An -tu1 -j20 -N1 reserved.tmp.db | tr -d ' ')
    at=$((4096 + 4096 - R - 2)) # page 2 starts at 4096; the cell is the last 5 bytes of U
    [ "$(od -An -tu1 -j$at -N1 reserved.tmp.db | tr -d ' ')" = 1 ] || { echo "reserved.db: serial type not found"; exit 1; }
    printf '\012' | dd of=reserved.tmp.db bs=1 seek=$at conv=notrunc 2>/dev/null
    mv reserved.tmp.db reserved.db
fi

# For timing: about 45 MB.
make_db big.db "CREATE TABLE t(a, b); WITH RECURSIVE c(x) AS (SELECT 1 UNION ALL SELECT x + 1 FROM c WHERE x < 400000) INSERT INTO t SELECT x, hex(randomblob(50)) FROM c;"

# Lesson 3: tables of many pages. pets.db is the lesson's example: Lesson 2's three pets and
# 1,597 more, and the pet with rowid 700 has a 10,000-byte photo, too big for a page. Its
# table is a tree of 9 pages, an interior root (page 2) above 8 leaves, and the photo spills
# onto 2 overflow pages. big.db, above, is a tree of 3 levels.
make_db pets.db "CREATE TABLE pets(name, kind, age, photo); INSERT INTO pets(name, kind, age) VALUES ('Rex', 'dog', 3), ('Tom', 'cat', NULL), ('Pip, Jr.', 'bird', 2); WITH RECURSIVE c(x) AS (SELECT 4 UNION ALL SELECT x + 1 FROM c WHERE x < 1600) INSERT INTO pets SELECT json_extract('[\"Max\",\"Bella\",\"Luna\",\"Coco\",\"Milo\",\"Kiki\",\"Oscar\",\"Daisy\",\"Nemo\",\"Ziggy\",\"Rex\",\"Tom\",\"Pip\"]', '\$[' || (x % 13) || ']'), json_extract('[\"dog\",\"cat\",\"bird\",\"fish\",\"rabbit\"]', '\$[' || (x % 5) || ']'), x % 17, CASE WHEN x = 700 THEN zeroblob(10000) END FROM c;"

# Overflow at three page sizes: rows (n, n bytes of blob or of text) with payloads just
# below, at and above X = U - 35, the most a leaf cell keeps, then n from 0 to 3P in steps,
# so the local part is sometimes K and sometimes M, and chains of 1 to 3 overflow pages.
# U is P less the reserved bytes, which sqlite3 chooses (byte 20 of the file).
for P in 512 4096 65536; do
    [ -e "spill$P.db" ] && continue
    sqlite3 "spill$P.tmp" "PRAGMA page_size = $P; CREATE TABLE t(n, v);"
    X=$((P - $(od -An -tu1 -j20 -N1 "spill$P.tmp" | tr -d ' ') - 35))
    sqlite3 "spill$P.tmp" "
        WITH RECURSIVE c(n) AS (SELECT $((X - 12)) UNION ALL SELECT n + 1 FROM c WHERE n < $((X + 2))) INSERT INTO t SELECT n, randomblob(n) FROM c;
        WITH RECURSIVE c(n) AS (SELECT 0 UNION ALL SELECT n + $((P / 5 + 7)) FROM c WHERE n < $((3 * P))) INSERT INTO t SELECT n, randomblob(n) FROM c;
        WITH RECURSIVE c(n) AS (SELECT 1 UNION ALL SELECT n + $((P / 3 + 11)) FROM c WHERE n < $((3 * P))) INSERT INTO t SELECT n, substr(hex(randomblob(n)), 1, n) FROM c;"
    mv "spill$P.tmp" "spill$P.db"
done

# An index: page 3 is the root of an index b-tree, which Lesson 3 does not read.
make_db index.db "CREATE TABLE t(a); CREATE INDEX t_a ON t(a); INSERT INTO t VALUES (3), (1), (2);"

# pets.db with one page number changed by hand, each one a malformed file for sqlite3 too:
# the right-most child of the root (page 2, bytes 8-11), and the next-page number of the
# first overflow page (page 7, bytes 0-3), both made 65,535, a page the file does not have.
patch() { # name, offset, 4 bytes as octal escapes
    [ -e "$1" ] && return 0
    cp pets.db "$1.tmp"
    printf "$3" | dd of="$1.tmp" bs=1 seek="$2" conv=notrunc 2>/dev/null
    mv "$1.tmp" "$1"
}
patch badchild.db $((4096 + 8)) '\000\000\377\377'
patch badchain.db $((6 * 4096)) '\000\000\377\377'
# A cell pointer past the end of the page: cell pointer 0 of page 3 (bytes 8-9) made 65,535.
patch badcell.db $((2 * 4096 + 8)) '\377\377'

# Lesson 4: the schema table. vet.db is the lesson's example: pets.db, and a small vet clinic
# around it: owners, visits (AUTOINCREMENT, so sqlite3 adds sqlite_sequence), an index, a view
# and a trigger. Its schema fits on page 1.
if [ ! -e vet.db ]; then
    cp pets.db vet.tmp
    sqlite3 vet.tmp "
        CREATE TABLE owners(id INTEGER PRIMARY KEY, name TEXT, phone TEXT);
        CREATE TABLE visits(id INTEGER PRIMARY KEY AUTOINCREMENT, pet INTEGER, owner INTEGER, day TEXT, reason TEXT);
        CREATE INDEX visits_pet ON visits(pet);
        CREATE VIEW checkups AS SELECT pet, day FROM visits WHERE reason = 'checkup';
        CREATE TRIGGER forget_pet AFTER DELETE ON pets BEGIN DELETE FROM visits WHERE pet = old.rowid; END;
        WITH RECURSIVE c(x) AS (SELECT 1 UNION ALL SELECT x + 1 FROM c WHERE x < 12)
            INSERT INTO owners(name, phone) SELECT json_extract('[\"Ana\",\"Ben\",\"Chloe\",\"Dev\",\"Emma\",\"Femi\",\"Gus\",\"Hana\",\"Ivan\",\"Jade\",\"Kofi\",\"Lena\"]', '\$[' || (x - 1) || ']'), printf('555-01%02d', x) FROM c;
        WITH RECURSIVE c(x) AS (SELECT 1 UNION ALL SELECT x + 1 FROM c WHERE x < 60)
            INSERT INTO visits(pet, owner, day, reason) SELECT x * 37 % 1600 + 1, x % 12 + 1, date('2026-01-05', '+' || (x * 3) || ' days'), json_extract('[\"checkup\",\"vaccine\",\"dental\",\"injury\"]', '\$[' || (x % 4) || ']') FROM c;" >/dev/null
    mv vet.tmp vet.db
fi

# many.db: 500 tables, so the schema spans many pages and page 1 becomes an interior page.
# Every 50th table has 60 long column definitions (about 3 KB of SQL), and one table, wide,
# has 120 (about 7 KB), more than a page: its schema row spills onto an overflow page. The
# last table, ledger, holds 5,000 rows.
if [ ! -e many.db ]; then
    sqlite3 :memory: "
        WITH RECURSIVE c(x) AS (SELECT 1 UNION ALL SELECT x + 1 FROM c WHERE x < 500),
             w(i, word) AS (SELECT key, value FROM json_each('[\"orders\",\"invoices\",\"stock\",\"staff\",\"rooms\",\"suppliers\",\"payments\",\"shifts\",\"audit_log\",\"refunds\"]')),
             cols(n, list) AS (SELECT 1, 'column_with_a_rather_long_name_1 INTEGER NOT NULL DEFAULT 0'
                               UNION ALL SELECT n + 1, list || ', column_with_a_rather_long_name_' || (n + 1) || ' INTEGER NOT NULL DEFAULT 0' FROM cols WHERE n < 120)
        SELECT printf('CREATE TABLE %s_%d(id INTEGER PRIMARY KEY, %s);', w.word, x,
                      CASE WHEN x % 50 = 0 THEN (SELECT list FROM cols WHERE n = 60) ELSE 'a, b TEXT' END)
            FROM c JOIN w ON w.i = x % 10
        UNION ALL SELECT 'CREATE TABLE wide(' || list || ');' FROM cols WHERE n = 120
        UNION ALL SELECT 'CREATE TABLE ledger(day, amount);'
        UNION ALL SELECT 'WITH RECURSIVE c(x) AS (SELECT 1 UNION ALL SELECT x + 1 FROM c WHERE x < 5000) INSERT INTO ledger SELECT date(''2026-01-01'', ''+'' || (x % 365) || '' days''), x * 7 % 1000 FROM c;';" |
        sqlite3 many.tmp
    mv many.tmp many.db
fi

# names.db: names that test the rules for names. Mixed case, quotes of three kinds, a space,
# a double quote inside a name, a non-ASCII name (folding is for ASCII letters only), a name
# longer than 80 characters (one column in .tables), a WITHOUT ROWID table (its root is an
# index b-tree), AUTOINCREMENT (sqlite_sequence) and ANALYZE (sqlite_stat1), a view, an index,
# a trigger, and a virtual table (full-text search, FTS5), which has no b-tree of its own but
# keeps its data in five ordinary tables.
make_db names.db "
    CREATE TABLE \"Pet Owners\"(id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT UNIQUE);
    CREATE TABLE VetVisits(pet, day);
    CREATE TABLE 'single quoted'(a);
    CREATE TABLE [square brackets](a);
    CREATE TABLE \`back ticks\`(a);
    CREATE TABLE \"say \"\"hi\"\"\"(a);
    CREATE TABLE café(a);
    CREATE TABLE a_table_name_that_goes_on_and_on_for_more_than_eighty_characters_from_start_to_finish(a);
    CREATE TABLE kv(k PRIMARY KEY, v) WITHOUT ROWID;
    CREATE INDEX visits_day ON VetVisits(day);
    CREATE VIEW \"Recent Visits\" AS SELECT * FROM VetVisits WHERE day > '2026-06-01';
    CREATE TRIGGER no_empty_names BEFORE INSERT ON \"Pet Owners\" WHEN new.name = '' BEGIN SELECT raise(ABORT, 'empty name'); END;
    CREATE VIRTUAL TABLE notes USING fts5(body);
    INSERT INTO notes VALUES ('Rex is due for a checkup');
    INSERT INTO \"Pet Owners\"(name) VALUES ('Ana'), ('Ben');
    INSERT INTO VetVisits VALUES (1, '2026-05-01'), (2, '2026-07-01'), (2, '2026-08-01');
    INSERT INTO café VALUES (1);
    INSERT INTO kv VALUES ('x', 1), ('y', 2);
    ANALYZE;"

# shrunk.db: page 1 an interior page with no cells, made by sqlite3 itself. 60 tables make
# page 1 an interior page; dropping 36 of them leaves a schema that fits one page, but not
# page 1, which has 100 bytes less room, so page 1 keeps one child and no cells.
if [ ! -e shrunk.db ]; then
    sqlite3 :memory: "WITH RECURSIVE c(x) AS (SELECT 0 UNION ALL SELECT x + 1 FROM c WHERE x < 59)
        SELECT printf('CREATE TABLE t%03d(a, column_1 TEXT, column_2 TEXT, column_3 TEXT, column_4 TEXT, column_5 TEXT, column_6 TEXT, column_7 TEXT, column_8 TEXT);', x) FROM c" | sqlite3 shrunk.tmp
    x=59; while [ $x -ge 24 ]; do sqlite3 shrunk.tmp "DROP TABLE t0$x;"; x=$((x - 1)); done
    [ "$(od -An -tx1 -j100 -N5 shrunk.tmp | tr -d ' ')" = 0500000000 ] || { echo "shrunk.db: page 1 is not an empty interior page"; exit 1; }
    mv shrunk.tmp shrunk.db
fi

# nothing.db: a database with no table yet: page 1 is an empty leaf, and the text encoding
# in the header (byte 56) is still 0, which means UTF-8.
make_db nothing.db "PRAGMA user_version = 1;"

# deep.db: a table of 3 levels on 512-byte pages, small enough to damage by hand.
make_db deep.db "PRAGMA page_size = 512; CREATE TABLE t(a, b); WITH RECURSIVE c(x) AS (SELECT 1 UNION ALL SELECT x + 1 FROM c WHERE x < 4000) INSERT INTO t SELECT x, printf('%016x', x * 2654435761) FROM c;"

# Damaged copies for the four fixes carried over from Lesson 3, each malformed for sqlite3 too.
copy_patch() { # base, name, offset, bytes as octal escapes
    [ -e "$2" ] && return 0
    cp "$1" "$2.tmp"
    printf "$4" | dd of="$2.tmp" bs=1 seek="$3" conv=notrunc 2>/dev/null
    mv "$2.tmp" "$2"
}
# 1. The root of pets, page 2, an interior page with its cell count (bytes 3-4) made 0.
copy_patch pets.db emptyroot.db $((4096 + 3)) '\000\000'
# 2. Page 3, a leaf, with 65,535 cells: its pointer array would run far past the page.
copy_patch pets.db manycells.db $((2 * 4096 + 3)) '\377\377'
# 3. Two damaged copies of deep.db, whose root, page 2, is above 4 interior pages. In
#    cycle.db, the root's first child is the root itself. In shared.db, every child of the
#    root is its first child, page X, and every child of X is the root's second child, Y:
#    the pages below Y are reached through 4 x 55 paths, and a walk would read them all.
if [ ! -e cycle.db ] || [ ! -e shared.db ]; then
    u8() { od -An -tu1 -j"$2" -N1 "$1" | tr -d ' \n'; }          # file, offset: one byte
    u16() { echo $((256 * $(u8 "$1" "$2") + $(u8 "$1" $(($2 + 1))))); }
    u32() { echo $((65536 * $(u16 "$1" "$2") + $(u16 "$1" $(($2 + 2))))); }
    oct4() { printf '\\%03o' $(($1 >> 24 & 255)) $(($1 >> 16 & 255)) $(($1 >> 8 & 255)) $(($1 & 255)); }
    child() { u32 "$1" $((512 * ($2 - 1) + $(u16 "$1" $((512 * ($2 - 1) + 12 + 2 * $3))))); } # file, page, i
    retarget() { # file, interior page: every child pointer of it made the page given third
        at=$((512 * ($2 - 1))); i=0
        while [ $i -lt "$(u16 "$1" $((at + 3)))" ]; do
            printf "$(oct4 "$3")" | dd of="$1" bs=1 seek=$((at + $(u16 "$1" $((at + 12 + 2 * i))))) conv=notrunc 2>/dev/null
            i=$((i + 1))
        done
        printf "$(oct4 "$3")" | dd of="$1" bs=1 seek=$((at + 8)) conv=notrunc 2>/dev/null
    }
    X=$(child deep.db 2 0); Y=$(child deep.db 2 1)
    copy_patch deep.db cycle.db $((512 + $(u16 deep.db $((512 + 12))))) "$(oct4 2)"
    cp deep.db shared.tmp
    retarget shared.tmp 2 "$X"
    retarget shared.tmp "$X" "$Y"
    mv shared.tmp shared.db
fi
# 4. pets.db with its header page count (bytes 28-31) made 13, one more than the file has.
copy_patch pets.db pagecount.db 28 '\000\000\000\015'
