#!/bin/sh
# Lesson 5: a full table scan. On every table of every database the fixtures hold,
# SELECT * FROM t prints what sqlite3 prints, byte for byte. The trace shows the schema's
# pages, then each page of the table read once, in the order of Lesson 3's walk. Then the
# statements minisql refuses, and the fixes carried over from Lesson 4. Last, damaged copies
# of the example files, each of which must end with output or a message, never a crash.
set -u
M="${MINISQL:-./minisql}"
F="${TMPDIR:-/tmp}"; F="${F%/}/minisql/fixtures"
W="$F/../lesson-05.$$"; mkdir -p "$W"
trap 'rm -rf "$W" "$F/wal.db-wal" "$F/wal.db-shm"' EXIT
fail=0
bad() { echo "FAIL lesson 5: $*"; fail=1; }
same_files() { # what, theirs, ours
    cmp -s "$2" "$3" && return 0
    bad "$1 differs"
    diff "$2" "$3" | head -6
}
sql_name() { printf '"%s"' "$(printf '%s' "$1" | sed 's/"/""/g')"; }  # a name quoted for SQL

# The pages a run read, in order, as page numbers, after the 100-byte header.
pages_read() { # page size, then the minisql arguments
    P=$1; shift
    MINISQL_TRACE=1 "$M" "$@" 2>&1 >/dev/null |
        sed -n 's/.*"op":"read","offset":\([0-9]*\),"bytes":\([0-9]*\).*/\1 \2/p' |
        awk -v P="$P" 'NR == 1 { if ($1 != 0 || $2 != 100) print "not the header first"; next } { print $1 / P + 1 }'
}

# Every database made by sqlite3 that sqlite3 reads whole, and those whose tables are damaged
# (sqlite3 prints some rows, then fails; minisql must print the same rows and fail too).
DBS="basic p512 p65536 wal versions freelist values kinds full overflow big pets spill512
     spill4096 spill65536 index vet many names shrunk nothing deep scan reals nan blobsql tblidx"
# shared.db is left out: sqlite3 reads its shared pages again each time and prints 225,720
# rows; minisql stops at M page reads (Lesson 4), and fails, as checked below.
DAMAGED="reserved badchild badchain badcell emptyroot manycells cycle"

for d in $DBS $DAMAGED; do
    db="$F/$d.db"
    P=$(sqlite3 "$db" 'PRAGMA page_size')
    sqlite3 "$db" "SELECT pageno FROM dbstat WHERE name = 'sqlite_schema' ORDER BY pageno" > "$W/schema"
    S=$(wc -l < "$W/schema")
    # The rowid tables (wr = 0), and the schema table itself.
    { echo sqlite_schema; sqlite3 "$db" "SELECT name FROM pragma_table_list WHERE schema = 'main' AND type = 'table' AND wr = 0 AND name NOT LIKE 'sqlite_%schema'"; } > "$W/tables"
    while IFS= read -r t; do
        q=$(sql_name "$t")
        sqlite3 "$db" "SELECT * FROM $q" > "$W/want" 2>/dev/null; theirs=$?
        "$M" "$db" "SELECT * FROM $q" > "$W/got" 2>/dev/null; ours=$?
        same_files "$d.db, SELECT * FROM $q" "$W/want" "$W/got"
        [ "$(( ours == 0 ))" = "$(( theirs == 0 ))" ] || bad "$d.db, $t: sqlite3 exits $theirs, minisql $ours"
        # (In tblidx.db an index shares the name t, so dbstat cannot tell their pages apart.)
        case " $DAMAGED tblidx " in *" $d "*) continue ;; esac
        # The reads: the schema's pages, each once; then every page of the table, each once,
        # its tree pages in the order of Lesson 3's walk (dbstat's path order).
        [ "$t" = sqlite_schema ] && continue
        pages_read "$P" "$db" "SELECT * FROM $q" > "$W/reads"
        head -n "$S" "$W/reads" | sort -n > "$W/got"
        same_files "$d.db, schema pages read by SELECT * FROM $q" "$W/schema" "$W/got"
        lit=$(printf "'%s'" "$(printf '%s' "$t" | sed "s/'/''/g")")
        sqlite3 "$db" "SELECT pageno FROM dbstat WHERE name = $lit ORDER BY pageno" > "$W/want"
        tail -n +"$((S + 1))" "$W/reads" | sort -n > "$W/got"
        same_files "$d.db, pages of $t read by SELECT *, each once" "$W/want" "$W/got"
        sqlite3 "$db" "SELECT pageno FROM dbstat WHERE name = $lit AND pagetype != 'overflow' ORDER BY path" > "$W/want"
        { echo overflow:; sqlite3 "$db" "SELECT pageno FROM dbstat WHERE name = $lit AND pagetype = 'overflow'"; } > "$W/overflow"
        tail -n +"$((S + 1))" "$W/reads" | awk 'NR == FNR { skip[$1] = 1; next } !($1 in skip)' "$W/overflow" - > "$W/got"
        same_files "$d.db, tree pages of $t in the order of the walk" "$W/want" "$W/got"
    done < "$W/tables"
done

# The lesson's example. owners' id is an INTEGER PRIMARY KEY: the record holds NULL there,
# and SELECT * prints the rowid. pets has 1,600 rows; its scan reads page 1, then the 9 pages
# of its tree and the 2 overflow pages of row 700's photo: 12 page reads.
[ "$("$M" "$F/vet.db" 'SELECT * FROM owners' | head -1)" = '1|Ana|555-0101' ] || bad "vet.db: owners' first row"
[ "$("$M" "$F/vet.db" .rows owners | head -1)" = "1,NULL,'Ana','555-0101'" ] || bad "vet.db: owners' first record"
[ "$("$M" "$F/vet.db" 'SELECT * FROM pets' | wc -l | tr -d ' ')" = 1600 ] || bad "vet.db: pets does not print 1,600 rows"
[ "$(pages_read 4096 "$F/vet.db" 'SELECT * FROM pets' | tr '\n' ' ')" = '1 2 3 4 5 6 7 8 9 10 11 12 ' ] || bad "vet.db: the pages read by SELECT * FROM pets"
# Push and pull read the same pages in the same order: Lesson 3's walk (.rows) and the cursor.
[ "$(pages_read 4096 "$F/big.db" .rows t | md5)" = "$(pages_read 4096 "$F/big.db" 'SELECT * FROM t' | md5)" ] || bad "big.db: .rows and SELECT * read different pages"
[ "$(pages_read 4096 "$F/big.db" 'SELECT * FROM t' | wc -l | tr -d ' ')" = 11141 ] || bad "big.db: SELECT * is not 1 + 11,140 page reads"

# The statement: keywords in any case, the name bare or in any of SQLite's quotes, and ; or
# white space after it. Each prints what sqlite3 prints.
for sql in 'SELECT * FROM owners' 'select * from OWNERS;' "  Select*From\"owners\" ;; " 'SELECT * FROM [owners]' \
           'SELECT * FROM `owners`' "SELECT * FROM 'owners'" 'SELECT * -- every column
FROM /* the table */ owners'; do
    [ "$("$M" "$F/vet.db" "$sql" 2>&1)" = "$(sqlite3 "$F/vet.db" "$sql" 2>&1)" ] || bad "vet.db: $sql"
done
for sql in 'SELECT * FROM "2x"' 'SELECT * FROM [order]' 'SELECT * FROM "odd """"name"""""' 'SELECT * FROM `odd ""name""`'; do
    [ "$("$M" "$F/scan.db" "$sql" 2>&1)" = "$(sqlite3 "$F/scan.db" "$sql" 2>&1)" ] || bad "scan.db: $sql"
done

# Refusals.
refuse() { # database, SQL, the expected message
    out=$("$M" "$F/$1.db" "$2" 2>&1 >/dev/null) && bad "$1.db: minisql accepted $2"
    [ "$out" = "error: $3" ] || bad "$1.db, $2: expected 'error: $3', got '$out'"
}
L6='minisql reads only SELECT * FROM table until Lesson 6'
for sql in 'SELECT name FROM pets' 'SELECT * FROM pets WHERE age = 3' 'SELECT * FROM pets LIMIT 3' 'SELECT * FROM main.pets' \
            'SELECT * FROM pets, owners' 'DELETE FROM pets' 'SELECT *' 'SELECT * FROM "pets' 'SELECT * FROM 2x' ''; do
    refuse vet "$sql" "$L6"
done
refuse vet 'SELECT * FROM nope' 'no such table: nope'
refuse vet 'SELECT * FROM visits_pet' 'no such table: visits_pet'           # an index
refuse vet 'SELECT * FROM checkups' 'checkups is a view: it has no b-tree in this file (its root page is 0)'
refuse names 'SELECT * FROM notes' 'notes is a virtual table: it has no b-tree in this file (its root page is 0)'
refuse names 'SELECT * FROM kv' 'kv is a WITHOUT ROWID table: its rows are in an index b-tree (page 12), and minisql reads table b-trees only'
refuse shared 'SELECT * FROM t' 'database disk image is malformed'
refuse utf16 'SELECT * FROM t' 'this database stores text as UTF-16; minisql reads UTF-8 databases only'
refuse hexdefault 'SELECT * FROM t' 'minisql cannot read the DEFAULT of column b, which a row needs'
refuse generated 'SELECT * FROM t' 'minisql cannot compute the generated column b'
for d in hexdefault generated; do sqlite3 "$F/$d.db" 'SELECT * FROM t' > /dev/null 2>&1 || bad "$d.db: sqlite3 refused it"; done
[ "$("$M" "$F/vet.db" 'SELECT * FROM pets' extra 2>&1)" = 'usage: minisql FILE COMMAND [ARGUMENT], or minisql FILE SQL' ] || bad "an argument after SQL"

# The fixes carried over from Lesson 4.
# 1. A name that starts with a digit is a name: .count 2x finds table 2x; .count 2 is page 2.
[ "$("$M" "$F/scan.db" .count 2x)" = 1 ] || bad "scan.db: .count 2x"
[ "$("$M" "$F/scan.db" .rows 2x)" = '1,2' ] || bad "scan.db: .rows 2x"
# 2. The schema checks of sqlite3InitCallback, with its messages: a root page past the end of
#    the file or negative, a name used twice in different case, a table named like an index,
#    a NULL name, a statement that is not CREATE. An index named like a table, and a schema
#    whose statements are blobs, are read by both.
for d in badroot negroot dupname idxname nullname notsql; do
    theirs=$(sqlite3 "$F/$d.db" 'SELECT * FROM t' 2>&1) && bad "$d.db: sqlite3 accepted it"
    theirs=$(printf '%s' "$theirs" | sed -n 's/^Error: in prepare, \(.*\) (11)$/\1/p')
    for cmd in 'SELECT * FROM t' .tables; do
        ours=$("$M" "$F/$d.db" "$cmd" 2>&1) && bad "$d.db: minisql accepted $cmd"
        [ "$ours" = "error: $theirs" ] && [ -n "$theirs" ] || bad "$d.db, $cmd: sqlite3 says '$theirs', minisql '$ours'"
    done
done
[ "$("$M" "$F/badroot.db" .tables 2>&1)" = 'error: malformed database schema (u) - invalid rootpage' ] || bad "badroot.db: the message"
[ "$("$M" "$F/dupname.db" .tables 2>&1)" = 'error: malformed database schema (T) - table T already exists' ] || bad "dupname.db: the message"
# 3. (A comment in btree.c.) 4. A failed copy of a schema statement is out of memory, not an
#    automatic index: malloc made to fail for the 42 bytes of pets' 41-byte statement.
cat > "$W/failmalloc.c" <<'EOF'
#include <stdlib.h>
static void *fail_malloc(size_t n) {
    const char *size = getenv("FAIL_MALLOC_SIZE");
    return size && n == (size_t)atol(size) ? NULL : malloc(n);
}
__attribute__((used)) static const struct { const void *with, *instead; } interpose[]
    __attribute__((section("__DATA,__interpose"))) = {{(const void *)fail_malloc, (const void *)malloc}};
EOF
if [ "$(uname)" = Darwin ] && cc -dynamiclib -o "$W/failmalloc.dylib" "$W/failmalloc.c" 2>/dev/null; then
    out=$(DYLD_INSERT_LIBRARIES="$W/failmalloc.dylib" FAIL_MALLOC_SIZE=42 "$M" "$F/vet.db" .schema 2>&1)
    [ "$out" = 'error: out of memory' ] || bad "vet.db: a failed copy gave '$(printf '%s' "$out" | head -1)'"
fi

# Damaged copies: random bytes changed in vet.db and scan.db, mostly in the pages of the
# tables. Each run must end with rows or a message: never a crash, a sanitizer report or a hang.
i=0
while [ $i -lt 120 ]; do
    for base in vet scan; do
        cp "$F/$base.db" "$W/fuzz.db"
        size=$(wc -c < "$W/fuzz.db")
        sqlite3 :memory: "WITH RECURSIVE c(x) AS (SELECT 1 UNION ALL SELECT x + 1 FROM c WHERE x < 8)
                          SELECT abs(random()) % ($size - 100) + 100, abs(random()) % 256 FROM c" |
        while IFS='|' read -r at byte; do
            printf "\\$(printf '%03o' "$byte")" | dd of="$W/fuzz.db" bs=1 seek="$at" conv=notrunc 2>/dev/null
        done
        for t in pets owners stock reals texts blobs; do
            "$M" "$W/fuzz.db" "SELECT * FROM $t" > /dev/null 2> "$W/err"; rc=$?
            if [ $rc -gt 1 ] || grep -q 'runtime error' "$W/err"; then
                bad "a damaged $base.db crashed SELECT * FROM $t (exit $rc)"; cp "$W/fuzz.db" "$F/../crash-$base-$i.db"
            fi
        done
    done
    i=$((i + 1))
done

[ $fail -eq 0 ] && echo "lesson 5: ok"
exit $fail
