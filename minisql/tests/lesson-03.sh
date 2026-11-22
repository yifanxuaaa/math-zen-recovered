#!/bin/sh
# Lesson 3: b-tree pages. On tables of one page, of many pages and of three levels, with rows
# on overflow pages: .rows ROOT prints what sqlite3 prints for SELECT rowid, * in quote mode,
# .count ROOT what it prints for count(*), and .tree ROOT the pages that sqlite3's dbstat
# lists. The trace shows every page of the tree read once, overflow pages only for .rows, and
# no cell decoded by .count.
set -u
M="${MINISQL:-./minisql}"
F="${TMPDIR:-/tmp}"; F="${F%/}/minisql/fixtures"
W="$F/../lesson-03.$$"; mkdir -p "$W"
trap 'rm -rf "$W"' EXIT
fail=0
bad() { echo "FAIL lesson 3: $*"; fail=1; }
same_files() { # what, theirs, ours
    cmp -s "$2" "$3" && return 0
    bad "$1 differs"
    diff "$2" "$3" | head -10
}

# dbstat lists the pages of a table, one row each, in the order of a depth-first walk; its
# path says where a page is ('/', '/000/', '/000/001/' ...; '+' marks an overflow page). This
# turns it into the lines .tree prints: depth from the path, children from their paths.
tree_sql() { # table
    echo "CREATE TEMP TABLE s AS SELECT path, pageno, pagetype, ncell,
              length(path) - length(replace(path, '/', '')) - 1 AS depth,
              substr(path, 1, length(path) - 4) AS parent
          FROM dbstat WHERE name = '$1' AND pagetype != 'overflow';
          CREATE INDEX temp.s_parent ON s(parent, path);
          SELECT printf('%*spage %d: %s, %d cell%s', 2 * p.depth, '', p.pageno,
                        iif(p.pagetype = 'leaf', 'leaf', 'interior'), p.ncell, iif(p.ncell = 1, '', 's'))
              || coalesce((SELECT ', children ' || group_concat(c.pageno, ' ' ORDER BY c.path)
                           FROM s c WHERE c.parent = p.path), '')
          FROM s p ORDER BY p.path;"
}

# The pages a run read, in order, as page numbers. The first read must be the 100-byte header.
pages_read() { # page size, then the minisql arguments
    P=$1; shift
    MINISQL_TRACE=1 "$M" "$@" 2>&1 >/dev/null |
        sed -n 's/.*"op":"read","offset":\([0-9]*\),"bytes":\([0-9]*\).*/\1 \2/p' |
        awk -v P="$P" 'NR == 1 { if ($1 != 0 || $2 != 100) print "not the header first"; next }
                       { if ($2 != P) print "a read of " $2 " bytes"; print $1 / P + 1 }'
}

check() { # database, table, root
    db="$F/$1.db"; t=$2; root=$3
    P=$(sqlite3 "$db" 'PRAGMA page_size')

    # Same output as sqlite3.
    sqlite3 -cmd '.mode quote' "$db" "SELECT rowid, * FROM $t" > "$W/want" 2>&1
    "$M" "$db" .rows "$root" > "$W/got" 2>&1 || bad "$1.db: .rows $root failed"
    same_files "$1.db, .rows $root" "$W/want" "$W/got"
    rows=$(sqlite3 "$db" "SELECT count(*) FROM $t")
    got=$("$M" "$db" .count "$root" 2>&1) || bad "$1.db: .count $root failed"
    [ "$got" = "$rows" ] || bad "$1.db: .count $root says $got, sqlite3 says $rows"
    sqlite3 "$db" "$(tree_sql "$t")" > "$W/want"
    "$M" "$db" .tree "$root" > "$W/got" 2>&1 || bad "$1.db: .tree $root failed"
    same_files "$1.db, .tree $root" "$W/want" "$W/got"

    # Page reads: .count and .tree read each page of the tree once, in the order of the walk
    # (dbstat's order), and no overflow page; .rows reads the overflow pages as well, once each.
    sqlite3 "$db" "SELECT pageno FROM dbstat WHERE name = '$t' AND pagetype != 'overflow' ORDER BY path" > "$W/want"
    for cmd in .count .tree; do
        pages_read "$P" "$db" "$cmd" "$root" > "$W/got"
        same_files "$1.db, pages read by $cmd" "$W/want" "$W/got"
    done
    sqlite3 "$db" "SELECT pageno FROM dbstat WHERE name = '$t' ORDER BY pageno" > "$W/want"
    pages_read "$P" "$db" .rows "$root" | sort -n > "$W/got"
    same_files "$1.db, pages read by .rows" "$W/want" "$W/got"

    # Cells decoded: one per row for .rows, none for .count.
    cells=$(MINISQL_TRACE=1 "$M" "$db" .rows "$root" 2>&1 >/dev/null | grep -c '"op":"cell"')
    [ "$cells" -eq "$rows" ] || bad "$1.db: .rows decoded $cells cells for $rows rows"
    cells=$(MINISQL_TRACE=1 "$M" "$db" .count "$root" 2>&1 >/dev/null | grep -c '"op":"cell"')
    [ "$cells" -eq 0 ] || bad "$1.db: .count decoded $cells cells"
}

check pets pets 2                       # the lesson's example: a root above 8 leaves, 2 overflow pages
check pets sqlite_schema 1              # the schema table on page 1, after the file header
check big t 2                           # 400,000 rows: 3 levels, 11,140 pages
check spill512 t 2                      # overflow at three page sizes
check spill4096 t 2
check spill65536 t 2
check overflow t 2                      # Lesson 2's refusal: a 5,003-byte row on 2 overflow pages
check freelist t 2                      # a table in a file with free pages, which are not read
for db in values kinds full basic p512 p65536 versions; do check "$db" t 2; done # one page

# The shapes the page describes.
[ "$("$M" "$F/pets.db" .tree 2 | head -1)" = 'page 2: interior, 7 cells, children 3 4 5 6 9 10 11 12' ] || bad "pets.db: the root is not as the lesson says"
[ "$(sqlite3 "$F/big.db" "SELECT max(length(path) - length(replace(path, '/', ''))) FROM dbstat WHERE name = 't'")" = 3 ] || bad "big.db: not 3 levels"

# Overflow arithmetic at the edges, for U = 512, 4096 and 65536: a payload of X = U - 35 bytes
# stays on the page, one of X + 1 spills, and some chains are 2 and 3 pages long. In the
# trace, a cell whose payload spills is followed by the reads of its overflow pages; a tree
# page's read is followed by a "page" event.
for P in 512 4096 65536; do
    X=$((P - $(od -An -tu1 -j20 -N1 "$F/spill$P.db" | tr -d ' ') - 35)) # U - 35; U is P less byte 20
    MINISQL_TRACE=1 "$M" "$F/spill$P.db" .rows 2 2>&1 >/dev/null | awk -v X="$X" '
        /"op":"cell"/ { if (last != "") print last, spilled; match($0, /"payload":[0-9]+/); last = substr($0, RSTART + 10, RLENGTH - 10); spilled = 0; next }
        /"op":"read"/ { spilled++ }
        /"op":"page"/ { spilled-- } # that read was of the next tree page
        END { print last, spilled }' > "$W/spills"
    grep -qx "$X 0" "$W/spills" || bad "spill$P.db: no payload of exactly X = $X kept on the page"
    grep -qx "$((X + 1)) 1" "$W/spills" || bad "spill$P.db: no payload of X + 1 = $((X + 1)) on 1 overflow page"
    [ "$(sqlite3 "$F/spill$P.db" "SELECT count(*) FROM dbstat WHERE path LIKE '%+000002'")" -gt 0 ] || bad "spill$P.db: no chain of 3 overflow pages"
done

# Refusals and damaged files. Each fails with its own message; for the damaged ones, sqlite3
# fails too, after printing the same rows.
refuse() { # database, command, root, start of the expected message
    out=$("$M" "$F/$1.db" "$2" "$3" 2>&1 >/dev/null) && bad "$1.db: minisql accepted $2 $3"
    case "$out" in "error: $4"*) ;; *) bad "$1.db $2 $3: expected 'error: $4...', got '$out'" ;; esac
}
for cmd in .rows .count .tree; do
    refuse index "$cmd" 3 'page 3 is an index b-tree page (type 0x0a): minisql reads table b-trees only'
    refuse pets "$cmd" 7 'page 7 is not a b-tree page: its type byte is 0x00'  # an overflow page
    refuse pets "$cmd" 13 'no page 13: the file has pages 1 to 12'
    refuse badchild "$cmd" 2 'database disk image is malformed'
done
refuse badchain .rows 2 'database disk image is malformed'
refuse badcell .rows 2 'database disk image is malformed'
sqlite3 "$F/badchild.db" 'SELECT count(*) FROM pets' >/dev/null 2>&1 && bad "badchild.db: sqlite3 accepted it"
# The broken chain and cell pointer do not stop a count: it reads neither. sqlite3 agrees.
[ "$("$M" "$F/badchain.db" .count 2)" = "$(sqlite3 "$F/badchain.db" 'SELECT count(*) FROM pets')" ] || bad "badchain.db: counts differ"
[ "$("$M" "$F/badcell.db" .count 2)" = "$(sqlite3 "$F/badcell.db" 'SELECT count(*) FROM pets')" ] || bad "badcell.db: counts differ"
# Both programs print the rows before the damage, then fail: 699 rows for the broken chain of
# row 700, none for the bad pointer in the first leaf. sqlite3 checks cell pointers only with
# cell_size_check on.
for db in badchain badcell; do
    sqlite3 -cmd 'PRAGMA cell_size_check = ON' -cmd '.mode quote' "$F/$db.db" 'SELECT rowid, * FROM pets' > "$W/want" 2>"$W/err" && bad "$db.db: sqlite3 accepted it"
    grep -q 'database disk image is malformed' "$W/err" || bad "$db.db: sqlite3 says $(cat "$W/err")"
    "$M" "$F/$db.db" .rows 2 > "$W/got" 2>/dev/null
    same_files "$db.db, rows before the damage" "$W/want" "$W/got"
done

[ $fail -eq 0 ] && echo "lesson 3: ok"
exit $fail
