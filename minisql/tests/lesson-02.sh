#!/bin/sh
# Lesson 2: varints and records. minisql's .rows PAGE must print every row of a one-page
# table exactly as sqlite3 prints SELECT rowid, * in quote mode, refuse what it cannot read
# yet, and read only the header and that one page.
set -u
M="${MINISQL:-./minisql}"
F="${TMPDIR:-/tmp}"; F="${F%/}/minisql/fixtures"
fail=0
bad() { echo "FAIL lesson 2: $*"; fail=1; }
quote() { sqlite3 -cmd '.mode quote' "$1" "$2"; }
same() { # what, theirs, ours
    [ "$2" = "$3" ] && return 0
    bad "$1 differs"
    printf '%s\n' "$2" > "$F/../want.$$"; printf '%s\n' "$3" | diff "$F/../want.$$" - | head -20; rm -f "$F/../want.$$"
}

# Page 2 holds table t, the first table made in each file; page 1 holds the schema.
for db in values kinds full basic p512 p65536 versions; do
    page=$(sqlite3 "$F/$db.db" 'PRAGMA page_size')
    # The table is one leaf page: page 2 starts with the type byte 0x0d (13).
    [ "$(od -An -tu1 -j"$page" -N1 "$F/$db.db" | tr -d ' ')" = 13 ] || bad "$db.db: page 2 is not a table leaf page"
    [ "$(sqlite3 "$F/$db.db" "SELECT count(*) FROM dbstat WHERE name = 't'")" = 1 ] || bad "$db.db: table t is not one page"

    want=$(quote "$F/$db.db" 'SELECT rowid, * FROM t')
    got=$("$M" "$F/$db.db" .rows 2) || bad "$db.db: minisql .rows 2 failed"
    same "$db.db, page 2" "$want" "$got"
    want=$(quote "$F/$db.db" 'SELECT rowid, * FROM sqlite_schema')
    got=$("$M" "$F/$db.db" .rows 1) || bad "$db.db: minisql .rows 1 failed"
    same "$db.db, page 1" "$want" "$got"

    # Two reads: the 100-byte header, then all of page 2, which starts at P.
    trace=$(MINISQL_TRACE=1 "$M" "$F/$db.db" .rows 2 2>&1 >/dev/null)
    reads=$(printf '%s\n' "$trace" | grep '"op":"read"' | tr '\n' ' ')
    [ "$reads" = "{\"op\":\"read\",\"offset\":0,\"bytes\":100} {\"op\":\"read\",\"offset\":$page,\"bytes\":$page} " ] ||
        bad "$db.db: expected a read of 100 bytes and one of page 2, got: $reads"
    # One cell decoded per row.
    cells=$(printf '%s\n' "$trace" | grep -c '"op":"cell"')
    rows=$(sqlite3 "$F/$db.db" 'SELECT count(*) FROM t')
    [ "$cells" -eq "$rows" ] || bad "$db.db: $cells cells decoded for $rows rows"
done

# Refusals: what lesson 2 cannot read yet, or what no reader should accept. Each must fail
# with its own message and print nothing else.
refuse() { # database, page, start of the expected message
    out=$("$M" "$F/$1.db" .rows "$2" 2>&1) && bad "$1.db: minisql accepted .rows $2"
    case "$out" in "error: $3"*) ;; *) bad "$1.db: expected 'error: $3...', got '$out'" ;; esac
}
# Lesson 2 also refused big.db (page 2 is an interior page) and overflow.db (a row on
# overflow pages). Lesson 3 reads both: tests/lesson-03.sh compares them with sqlite3.
refuse utf16 2 'this database stores text as UTF-16'                       # UTF-8 only
refuse reserved 2 'serial types 10 and 11 are reserved'
refuse values 3 'no page 3: the file has pages 1 to 2'
# From Lesson 4 on, an argument that does not start with a digit is a table's name, and from
# Lesson 5 on, any argument that is not all digits: 3x is a name, as a table can be called.
refuse values 3x 'no such table: 3x'
refuse values x 'no such table: x'
# sqlite3 refuses reserved.db as well: its record no longer adds up.
sqlite3 "$F/reserved.db" 'SELECT * FROM t' >/dev/null 2>&1 && bad "reserved.db: sqlite3 accepted it"

[ $fail -eq 0 ] && echo "lesson 2: ok"
exit $fail
