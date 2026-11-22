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
