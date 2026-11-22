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

# For timing: about 45 MB.
make_db big.db "CREATE TABLE t(a, b); WITH RECURSIVE c(x) AS (SELECT 1 UNION ALL SELECT x + 1 FROM c WHERE x < 400000) INSERT INTO t SELECT x, hex(randomblob(50)) FROM c;"
