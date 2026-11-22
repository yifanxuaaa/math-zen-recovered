#!/bin/sh
# Lesson 1: the header. minisql's .dbinfo must print the first 16 lines of sqlite3's,
# refuse the same files with the same error, and read only the 100-byte header.
set -u
M="${MINISQL:-./minisql}"
F="${TMPDIR:-/tmp}"; F="${F%/}/minisql/fixtures"
fail=0
bad() { echo "FAIL lesson 1: $*"; fail=1; }
# Opening wal.db leaves wal.db-wal and wal.db-shm beside it (sqlite3's own files for WAL
# mode); they are not fixtures, so remove them when the test ends.
trap 'rm -f "$F/wal.db-wal" "$F/wal.db-shm"' EXIT

for db in basic p512 p65536 utf16 wal versions freelist big; do
    want=$(sqlite3 "$F/$db.db" .dbinfo | head -16)
    got=$("$M" "$F/$db.db" .dbinfo) || bad "$db.db: minisql failed"
    [ "$got" = "$want" ] || { bad "$db.db: .dbinfo differs"; printf '%s\n' "$want" > "$F/../want.$$"; printf '%s\n' "$got" | diff "$F/../want.$$" - ; rm -f "$F/../want.$$"; }

    # One read, of the header only, whatever the size of the file.
    trace=$(MINISQL_TRACE=1 "$M" "$F/$db.db" .dbinfo 2>&1 >/dev/null | grep '"op":"read"')
    [ "$trace" = '{"op":"read","offset":0,"bytes":100}' ] || bad "$db.db: expected one read of 100 bytes, got: $trace"

    # N, the number of pages, is the file size divided by the page size.
    size=$(wc -c < "$F/$db.db"); page=$(printf '%s\n' "$want" | awk '/page size/ {print $4}')
    pages=$(MINISQL_TRACE=1 "$M" "$F/$db.db" .dbinfo 2>&1 >/dev/null | sed -n 's/.*"page_count":\([0-9]*\).*/\1/p')
    [ "$pages" -eq $((size / page)) ] || bad "$db.db: page count $pages, file has $((size / page)) pages"
done

# Files that are not databases: both programs exit with a failure and print the same
# message. sqlite3 starts most messages with "error: " (not the one for an empty file), so
# a leading "error: " is removed from both; the rest must be equal, character for character.
for db in empty text short badpage; do
    theirs=$(sqlite3 "$F/$db.db" .dbinfo 2>&1) && bad "$db.db: sqlite3 accepted it"
    ours=$("$M" "$F/$db.db" .dbinfo 2>&1) && bad "$db.db: minisql accepted it"
    [ "${ours#error: }" = "${theirs#error: }" ] || bad "$db.db: minisql says '$ours', sqlite3 says '$theirs'"
done

[ $fail -eq 0 ] && echo "lesson 1: ok"
exit $fail
