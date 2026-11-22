#!/bin/sh
# Lesson 4: the schema table. On every database the fixtures hold, .tables prints what
# sqlite3's .tables prints, byte for byte, and .schema [NAME] what its .schema prints (but for
# the comment sqlite3 adds after a view, below). .rows, .count and .tree take a table's name,
# in any case of its ASCII letters, and print what they print for its root page. The trace
# shows the schema's pages read once, one lookup, then the table's pages. Refusals use
# sqlite3's messages where it has one. Last, the four fixes carried over from Lesson 3.
set -u
M="${MINISQL:-./minisql}"
F="${TMPDIR:-/tmp}"; F="${F%/}/minisql/fixtures"
W="$F/../lesson-04.$$"; mkdir -p "$W"
trap 'rm -rf "$W" "$F/wal.db-wal" "$F/wal.db-shm"' EXIT
fail=0
bad() { echo "FAIL lesson 4: $*"; fail=1; }
same_files() { # what, theirs, ours
    cmp -s "$2" "$3" && return 0
    bad "$1 differs"
    diff "$2" "$3" | head -10
}
sql_name() { printf '"%s"' "$(printf '%s' "$1" | sed 's/"/""/g')"; }  # a name quoted for SQL
upper() { printf '%s' "$1" | tr 'a-z' 'A-Z'; }                      # ASCII letters only

# sqlite3's .schema adds a comment after each view and virtual table, with the names of its
# columns, which it works out by compiling the statement; minisql cannot compile SQL yet. The
# comment is taken out of sqlite3's output before comparing: "...\n/* v(a,b) */;" is "...;".
no_view_comments() { awk 'NR > 1 { if ($0 ~ /^\/\* .* \*\/;$/) { print prev ";"; prev = ""; skip = 1; next } if (!skip) print prev } { prev = $0; skip = 0 } END { if (NR && !skip) print prev }'; }

# The pages a run read, in order, as page numbers, after the 100-byte header.
pages_read() { # page size, then the minisql arguments
    P=$1; shift
    MINISQL_TRACE=1 "$M" "$@" 2>&1 >/dev/null |
        sed -n 's/.*"op":"read","offset":\([0-9]*\),"bytes":\([0-9]*\).*/\1 \2/p' |
        awk -v P="$P" 'NR == 1 { if ($1 != 0 || $2 != 100) print "not the header first"; next } { print $1 / P + 1 }'
}

# Every database made by sqlite3 whose schema sqlite3 can read, but utf16.db (refused below),
# and those of them whose tables are damaged.
DBS="basic p512 p65536 wal versions freelist values kinds full overflow reserved big pets
     spill512 spill4096 spill65536 index badchild badchain badcell emptyroot manycells
     vet many names shrunk nothing deep cycle shared"
DAMAGED="reserved badchild badchain badcell emptyroot manycells cycle shared"

for d in $DBS; do
    db="$F/$d.db"
    P=$(sqlite3 "$db" 'PRAGMA page_size')
    sqlite3 "$db" .tables > "$W/want" 2>&1
    "$M" "$db" .tables > "$W/got" 2>&1 || bad "$d.db: .tables failed"
    same_files "$d.db, .tables" "$W/want" "$W/got"
    sqlite3 "$db" .schema 2>&1 | no_view_comments > "$W/want"
    "$M" "$db" .schema > "$W/got" 2>&1 || bad "$d.db: .schema failed"
    same_files "$d.db, .schema" "$W/want" "$W/got"

    # The schema's pages, each read once: page 1, the pages below it, their overflow pages.
    sqlite3 "$db" "SELECT pageno FROM dbstat WHERE name = 'sqlite_schema' ORDER BY pageno" > "$W/schema"
    for cmd in .tables .schema; do
        pages_read "$P" "$db" "$cmd" | sort -n > "$W/got"
        same_files "$d.db, pages read by $cmd" "$W/schema" "$W/got"
    done

    # .schema NAME for each table name (a table's indexes and triggers come with it), in
    # upper case too, and for the schema table itself and a name that is not there.
    sqlite3 "$db" "SELECT DISTINCT tbl_name FROM sqlite_schema WHERE sql NOT NULL" > "$W/names"
    case $d in many) awk 'NR % 25 == 1 || /^(wide|ledger)$/' "$W/names" > "$W/n" && mv "$W/n" "$W/names" ;; esac
    { cat "$W/names"; echo sqlite_schema; echo SQLITE_MASTER; echo no_such_thing; } |
    while IFS= read -r n; do
        for name in "$n" "$(upper "$n")"; do
            sqlite3 "$db" ".schema '$name'" 2>&1 | no_view_comments > "$W/want"
            "$M" "$db" .schema "$name" > "$W/got" 2>&1 || bad "$d.db: .schema $name failed"
            same_files "$d.db, .schema $name" "$W/want" "$W/got"
        done
    done

    # Each rowid table by name, as typed and in upper case: .count as count(*), .rows as
    # SELECT rowid, *, and .tree as .tree of its root page. Then its pages read. (The damaged
    # files, whose tables cannot be read, are tested below.)
    case " $DAMAGED " in *" $d "*) continue ;; esac
    sqlite3 "$db" "SELECT l.name, coalesce(s.rootpage, 1) FROM pragma_table_list l LEFT JOIN sqlite_schema s ON s.name = l.name
                   WHERE l.schema = 'main' AND l.type = 'table' AND l.wr = 0" > "$W/tables" 2>/dev/null
    case $d in many) awk -F'|' 'NR % 50 == 1 || /^(wide|ledger)\|/' "$W/tables" > "$W/t" && mv "$W/t" "$W/tables" ;; esac
    while IFS='|' read -r t root; do
        q=$(sql_name "$t")
        for name in "$t" "$(upper "$t")"; do
            want=$(sqlite3 "$db" "SELECT count(*) FROM $q" 2>&1)
            got=$("$M" "$db" .count "$name" 2>&1)
            [ "$got" = "$want" ] || bad "$d.db: .count $name says '$got', sqlite3 says '$want'"
        done
        [ "$("$M" "$db" .tree "$t" 2>&1)" = "$("$M" "$db" .tree "$root" 2>&1)" ] || bad "$d.db: .tree $t differs from .tree $root"
        if [ "$d" != big ]; then
            # A column declared INTEGER PRIMARY KEY is the rowid itself: its record holds NULL
            # there, and sqlite3 shows the rowid. Knowing which column that is takes the
            # CREATE statement, parsed (Lesson 6); .rows prints the record as it is stored.
            lit=$(printf "'%s'" "$(printf '%s' "$t" | sed "s/'/''/g")")
            cols=$(sqlite3 "$db" "SELECT group_concat(CASE WHEN pk = 1 AND upper(type) = 'INTEGER'
                       AND (SELECT count(*) FROM pragma_table_info($lit) WHERE pk > 0) = 1 THEN 'NULL'
                       ELSE '\"' || replace(name, '\"', '\"\"') || '\"' END, ', ') FROM pragma_table_info($lit)")
            sqlite3 -cmd '.mode quote' "$db" "SELECT rowid, $cols FROM $q" > "$W/want" 2>&1
            "$M" "$db" .rows "$t" > "$W/got" 2>&1
            same_files "$d.db, .rows $t" "$W/want" "$W/got"
        fi
        # The reads of .count NAME: the schema's pages, each once, then the table's pages
        # in the order of the walk (no overflow page); between them, one lookup.
        [ "$t" = sqlite_schema ] && continue
        pages_read "$P" "$db" .count "$t" > "$W/reads"
        n=$(wc -l < "$W/schema")
        head -n "$n" "$W/reads" | sort -n > "$W/got"
        same_files "$d.db, schema pages read by .count $t" "$W/schema" "$W/got"
        sqlite3 "$db" "SELECT pageno FROM dbstat WHERE name = $(printf "'%s'" "$(printf '%s' "$t" | sed "s/'/''/g")") AND pagetype != 'overflow' ORDER BY path" > "$W/want"
        tail -n +"$((n + 1))" "$W/reads" > "$W/got"
        same_files "$d.db, table pages read by .count $t" "$W/want" "$W/got"
        MINISQL_TRACE=1 "$M" "$db" .count "$t" 2>&1 >/dev/null | awk -v n="$n" '
            /"op":"read"/ { reads++ } /"op":"find"/ { finds++; if (reads != n + 1) print "the lookup came after read " reads }
            END { if (finds != 1) print finds " lookups" }' > "$W/order"
        [ -s "$W/order" ] && bad "$d.db, .count $t: $(cat "$W/order")"
    done < "$W/tables"
done

# The lesson's example: page 1 holds the whole schema of vet.db, 7 rows, and pets starts on
# page 2. The trace's "entry" events are the rows, in rowid order, with their root pages.
[ "$(sqlite3 "$F/vet.db" "SELECT count(*) FROM dbstat WHERE name = 'sqlite_schema'")" = 1 ] || bad "vet.db: the schema is not one page"
MINISQL_TRACE=1 "$M" "$F/vet.db" .tables 2>&1 >/dev/null | sed -n 's/.*"op":"entry","rowid":\([0-9]*\),"rootpage":\([0-9]*\).*/\1|\2/p' > "$W/got"
sqlite3 "$F/vet.db" "SELECT rowid, rootpage FROM sqlite_schema ORDER BY rowid" > "$W/want"
same_files "vet.db, schema rows in the trace" "$W/want" "$W/got"
[ "$("$M" "$F/vet.db" .count pets)" = 1600 ] || bad "vet.db: pets does not have 1,600 rows"
# many.db: page 1 is an interior page, and the schema has pages below it and an overflow page.
[ "$(sqlite3 "$F/many.db" "SELECT pagetype FROM dbstat WHERE name = 'sqlite_schema' AND pageno = 1")" = internal ] || bad "many.db: page 1 is not an interior page"
[ "$(sqlite3 "$F/many.db" "SELECT count(*) FROM dbstat WHERE name = 'sqlite_schema' AND pagetype = 'overflow'")" -ge 1 ] || bad "many.db: no schema row on an overflow page"

# Refusals. A name that is not a table: sqlite3's message. A view and a WITHOUT ROWID table
# have no table b-tree to walk: minisql's own message, as sqlite3 reads both.
refuse() { # database, command, argument, the expected message
    out=$("$M" "$F/$1.db" "$2" "$3" 2>&1 >/dev/null) && bad "$1.db: minisql accepted $2 $3"
    [ "$out" = "error: $4" ] || bad "$1.db $2 $3: expected 'error: $4', got '$out'"
}
for cmd in .rows .count .tree; do
    for name in nope visits_pet forget_pet; do # nothing, an index, a trigger
        refuse vet "$cmd" "$name" "no such table: $name"
        theirs=$(sqlite3 "$F/vet.db" "SELECT count(*) FROM $name" 2>&1) && bad "vet.db: sqlite3 found $name"
        case "$theirs" in *"no such table: $name") ;; *) bad "vet.db: sqlite3 says '$theirs' for $name" ;; esac
    done
    refuse vet "$cmd" checkups 'checkups is a view: it has no b-tree in this file (its root page is 0)'
    refuse vet "$cmd" CheckUps 'checkups is a view: it has no b-tree in this file (its root page is 0)'
    refuse names "$cmd" notes 'notes is a virtual table: it has no b-tree in this file (its root page is 0)'
    refuse names "$cmd" kv 'kv is a WITHOUT ROWID table: its rows are in an index b-tree (page 12), and minisql reads table b-trees only'
    # Case folding is for ASCII letters only, in both programs: café is not CAFÉ.
    refuse names "$cmd" CAFÉ 'no such table: CAFÉ'
    refuse utf16 "$cmd" t 'this database stores text as UTF-16; minisql reads UTF-8 databases only'
done
case "$(sqlite3 "$F/names.db" 'SELECT * FROM CAFÉ' 2>&1)" in *'no such table: CAFÉ') ;; *) bad "names.db: sqlite3 found CAFÉ" ;; esac
[ "$(sqlite3 "$F/names.db" 'SELECT count(*) FROM Café')" = 1 ] || bad "names.db: sqlite3 did not find Café"
out=$("$M" "$F/utf16.db" .tables 2>&1) && bad "utf16.db: minisql accepted .tables"
[ "$out" = 'error: this database stores text as UTF-16; minisql reads UTF-8 databases only' ] || bad "utf16.db .tables: '$out'"

# The four fixes carried over from Lesson 3.
# 1. An interior page with no cells is malformed unless it is page 1: sqlite3 agrees on both.
for cmd in .rows .count .tree; do
    refuse emptyroot "$cmd" 2 'database disk image is malformed'
    refuse emptyroot "$cmd" pets 'database disk image is malformed'
done
sqlite3 "$F/emptyroot.db" 'SELECT count(*) FROM pets' >/dev/null 2>&1 && bad "emptyroot.db: sqlite3 accepted it"
[ "$(sqlite3 "$F/shrunk.db" "SELECT ncell FROM dbstat WHERE name = 'sqlite_schema' AND pageno = 1")" = 0 ] || bad "shrunk.db: page 1 has cells"
[ "$("$M" "$F/shrunk.db" .count sqlite_schema)" = "$(sqlite3 "$F/shrunk.db" 'SELECT count(*) FROM sqlite_schema')" ] || bad "shrunk.db: schema counts differ"
"$M" "$F/shrunk.db" .tree 1 | head -1 | grep -q '^page 1: interior, 0 cells, children [0-9]*$' || bad "shrunk.db: .tree 1 is not one empty interior page above a leaf"
# 2. A cell count whose pointer array would run past the page: refused, by offsets.
for cmd in .rows .count .tree; do refuse manycells "$cmd" 2 'database disk image is malformed'; done
sqlite3 "$F/manycells.db" 'SELECT count(*) FROM pets' >/dev/null 2>&1 && bad "manycells.db: sqlite3 accepted it"
# 3. The two guards of the walk. A cycle (the root is its own child) is stopped by the depth
#    limit: 20 reads of page 2. Pages reached through many parents are stopped by the read
#    cap: exactly M reads. sqlite3 refuses the cycle; it counts the shared pages each time
#    they are reached (225,720 rows, not 4,000), and only PRAGMA integrity_check objects.
refuse cycle .count 2 'database disk image is malformed'
[ "$(pages_read 512 "$F/cycle.db" .count 2 | sort -u)" = 2 ] || bad "cycle.db: read pages other than page 2"
[ "$(pages_read 512 "$F/cycle.db" .count 2 | wc -l | tr -d ' ')" = 20 ] || bad "cycle.db: not stopped by the depth limit of 20"
sqlite3 "$F/cycle.db" 'SELECT count(*) FROM t' >/dev/null 2>&1 && bad "cycle.db: sqlite3 accepted it"
refuse shared .count 2 'database disk image is malformed'
[ "$(pages_read 512 "$F/shared.db" .count 2 | wc -l | tr -d ' ')" = "$(sqlite3 "$F/shared.db" 'PRAGMA page_count')" ] || bad "shared.db: not stopped by the read cap of M pages"
[ "$(sqlite3 "$F/shared.db" 'PRAGMA integrity_check' | head -1)" != ok ] || bad "shared.db: integrity_check says ok"
# 4. A header page count larger than the file: "malformed" for both programs, for any command.
for cmd in .dbinfo .tables .schema; do
    ours=$("$M" "$F/pagecount.db" "$cmd" 2>&1) && bad "pagecount.db: minisql accepted $cmd"
    theirs=$(sqlite3 "$F/pagecount.db" "$cmd" 2>&1)
    [ "${ours#error: }" = 'database disk image is malformed' ] || bad "pagecount.db $cmd: minisql says '$ours'"
    case "$theirs" in *'database disk image is malformed'*) ;; *) bad "pagecount.db $cmd: sqlite3 says '$theirs'" ;; esac
done
refuse pagecount .count pets 'database disk image is malformed'

[ $fail -eq 0 ] && echo "lesson 4: ok"
exit $fail
