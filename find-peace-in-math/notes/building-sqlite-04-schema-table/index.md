---
id: "note-building-sqlite-04-schema-table"
type: "note"
title: "The Schema Table"
primary_topic: "building-sqlite"
status: "draft"
origin: "new"
tags: []
---

# The Schema Table

> Building a SQLite, lesson 4 of 18 (Reading a database file): how a database file lists its own tables, in a table of its own on page 1, and how minisql reads that list once and finds a table by its name.

## Prerequisites

- [B-Tree Pages: Cells, Leaves and Interior Pages](../building-sqlite-03-b-tree-pages/index.md)

## Writing

<!-- recovered:start -->
### Goal

[Lesson 3](../building-sqlite-03-b-tree-pages/index.md) ended with a file of 1,600 pets and a command that counted them: `.count 2`, where 2 was the page the table starts on. Nobody types page numbers. A database's **schema** is its list of contents: which tables it has, with their columns, and what is built on them. Now pets.db grows into a small vet clinic, vet.db: the same pets, plus a table of owners, a table of visits, an index (a sorted copy of one column of visits, for finding rows fast), a view and a trigger. `sqlite3` lists the tables and shows how each was made:

```text title=Terminal
$ sqlite3 vet.db .tables
checkups  owners    pets      visits
$ sqlite3 vet.db '.schema pets'
CREATE TABLE pets(name, kind, age, photo);
CREATE TRIGGER forget_pet AFTER DELETE ON pets BEGIN DELETE FROM visits WHERE pet = old.rowid; END;
```

The goal of this lesson is the same two commands in minisql, with the same output byte for byte, and the commands of Lesson 3 by name:

```text title=Terminal
$ ./minisql vet.db .tables
checkups  owners    pets      visits
$ ./minisql vet.db .count pets
1600
$ ./minisql vet.db .count PETS       # a name ignores the case of its ASCII letters
1600
$ ./minisql vet.db .count checkups
error: checkups is a view: it has no b-tree in this file (its root page is 0)
```

Names are typed bare, without SQL's quotes. An argument that starts with a digit is still a page number, as in Lesson 3, so a table called `2x` cannot be found by name. The test script `tests/fixtures/make.sh` builds vet.db with `sqlite3`, and the whole page follows this one file.

### The idea

<a id="where"></a>
**Lesson 3 needed a page number.** How does `sqlite3` know that pets starts at page 2? Try the obvious ideas first. Pick a way, and Step:

![The 16 pages of vet.db in file order, not yet read: page 1 starts with the 100-byte file header. Below, a panel for what the last page read holds.](assets/where.svg)

Reading the pages fails: a page holds rows, or page numbers, or part of a photo, but never the name of its table. Rows that look like pets prove nothing, and it costs a read of every page. The header fails too: it is 100 bytes, each with a job, and a list of tables has no fixed size. many.db, the test file with 502 tables, has 91,136 bytes of names and statements.

<a id="schema-table"></a>
**The answer: the list is a table.** SQLite keeps it in an ordinary table b-tree, called `sqlite_schema` (its older name, `sqlite_master`, still works). Its root is page 1, right after the file header. That is the one page number a reader must know in advance, and the file format fixes it. Every table, index, view and trigger is one row of five columns. vet.db has seven:

| rowid | type | name | tbl_name | rootpage | sql |
| --- | --- | --- | --- | --- | --- |
| 1 | table | pets | pets | 2 | `CREATE TABLE pets(name, kind, age, photo)` |
| 2 | table | owners | owners | 13 | `CREATE TABLE owners(id INTEGER PRIMARY KEY, …)` |
| 3 | table | visits | visits | 14 | `CREATE TABLE visits(id INTEGER PRIMARY KEY AUTOINCREMENT, …)` |
| 4 | table | sqlite_sequence | sqlite_sequence | 15 | `CREATE TABLE sqlite_sequence(name,seq)` |
| 5 | index | visits_pet | visits | 16 | `CREATE INDEX visits_pet ON visits(pet)` |
| 6 | view | checkups | checkups | 0 | `CREATE VIEW checkups AS SELECT pet, day FROM visits …` |
| 7 | trigger | forget_pet | pets | 0 | `CREATE TRIGGER forget_pet AFTER DELETE ON pets …` |

- **type** and **name** say what it is. An **index** has a b-tree of its own, kept in order of the indexed column; a **view** is a stored `SELECT` that reads like a table; a **trigger** is stored SQL that runs when a table changes.
- **tbl_name** is the table the row belongs to: itself for a table or view, the indexed table for an index, the watched table for a trigger.
- **rootpage** is where its b-tree starts, the number Lesson 3 needed. Views and triggers have no rows of their own, so no b-tree: 0.
- **sql** is the `CREATE` statement as it was typed. It is the only place the file keeps a table's columns.

`sqlite_sequence` is a table `sqlite3` made itself, for visits' AUTOINCREMENT.

<a id="page1"></a>
**Page 1 again:** page 1 is two things at once: bytes 0 to 99 are the file header of [Lesson 1](../building-sqlite-01-file-and-pages/index.md), and from byte 100 on, it is an ordinary b-tree page, laid out as in Lesson 3. Its page header starts at byte 100, not 0. Each cell is a row, stored with [Lesson 2's record format](../building-sqlite-02-varints-and-records/index.md). Pick a row and Step through its bytes:

![Page 1 of vet.db drawn as 8 rows of 512 bytes: the 100-byte file header, the page header at byte 100, 7 cell pointers, 3,287 free bytes, then 7 cells, one per schema row, from byte 3,409 to the end of the usable space, and 12 reserved bytes.](assets/page1.svg)

Nothing here is new: a leaf, a cell pointer, a payload size and a rowid, a record of five values. The schema is read with the code of Lessons 2 and 3.

<a id="roots"></a>
**Root pages are arrows:** each row with a root page points to a tree elsewhere in the file. Step through them:

![Left, the 7 rows of vet.db's schema, with their root pages. Right, the trees they point to: pets (page 2, above 8 leaves), owners (13), visits (14), sqlite_sequence (15) and the index visits_pet (16). The view and the trigger have root page 0.](assets/roots.svg)

So `.count pets` reads page 1, finds the row called pets, and walks the tree from page 2, as Lesson 3 did.

<a id="lookup"></a>
**Finding a name:** minisql reads the whole schema once per run into an array of rows. With E schema entries, the plain way to find pets is a **linear search**: compare the name with each row's in turn, up to E comparisons, E/2 on average for a name that is there. minisql uses a **hash table** instead ([Hash Tables](../hash-tables-and-universal-hashing/index.md)): it turns the name into a number, the hash, and the hash picks a slot in an array of 16 or more. A name is looked for only in its slot, and when another name took that slot, in the next one along (**linear probing**, [open addressing](../hash-tables-and-universal-hashing/index.md#open-addressing)). The table is kept at most half full. If the hash spreads names as a random function would, that predicts about 1.5 names compared for a name that is there and 2.5 for one that is not, whatever E is; minisql measured 1.05 to 1.18. Pick a name and a way, and Step; then move E, the number of tables:

![Left, the 7 rows of vet.db's schema in rowid order. Right, the 16 slots of minisql's hash table, with pets in slot 12, owners in 14, visits in 2, sqlite_sequence in 10 and checkups in 6. Below, the names compared so far, and bars for E tables from 10 to 10,000.](assets/lookup.svg)

<a id="case"></a>
**PETS is pets:** SQL names ignore case, so both ways compare names with each upper-case ASCII letter made lower-case first. The hash must agree: a lower-case ASCII letter differs from its capital only in bit 0x20 (`p` is 0x70, `P` is 0x50), so the hash drops that bit from every byte ([string keys](../hash-tables-and-universal-hashing/index.md#string-keys)). Only ASCII letters fold: `café` and `CAFÉ` are two names, in `sqlite3` as in minisql.

Only tables and views go into the hash table, as in SQLite. An index or a trigger name gives `sqlite3`'s own message: `no such table: visits_pet`.

<a id="grow"></a>
**When the schema outgrows page 1:** with many tables, the schema needs more pages, and it becomes a tree like any other: page 1 turns into an interior page above leaves of schema rows. Play the real growth of many.db, one batch of `CREATE TABLE` at a time:

![The schema of many.db with one table: page 1 is a leaf holding one row.](assets/grow.svg)

Note the step at 43 tables: page 1 is an interior page with **no cells**, one child and nothing else. It happens as a schema grows, as here, and as one shrinks (shrunk.db in the tests). Lesson 3's walk refused an empty interior page only below the root, so it accepted an empty root on any page; now, as in `sqlite3`, only page 1 may be one.

### The code

The lesson adds `src/schema.c` (145 lines) and its header, the commands `.tables` and `.schema` in `src/main.c`, and lets `.rows`, `.count` and `.tree` take a name. Reading the schema is a visitor for Lesson 3's walk, started at page 1:

```c file=src/schema.c tag=minisql-04 lines=113-139
@115 Interior pages of the schema only point to other pages; the rows are on the leaves.
@121 Lesson 3's `btree_row`: the payload of cell i, put together from its overflow pages when a long `CREATE` statement spills.
@123 Lesson 2's record, now read one value at a time (`record_next`) instead of printed. The schema table has five columns.
@125 Each column must have the right kind of value: text, text, text, a whole number, and text or NULL. minisql refuses anything else as "database disk image is malformed"; `sqlite3` is more lenient here: it reads an `sql` stored as a BLOB, and says "malformed database schema (X)" for a bad root page.
@130 The row is appended to an array in memory, and a table or view also goes in the hash table.
@131 The trace line `{"op":"entry","rowid":1,"rootpage":2}` that the pictures replay.
@138 The schema's root is page 1. The schema is read once per run, by the commands that need it; `.count 2` still reads none of it.
```

Finding a name is the hash, a slot, and a short walk along the slots:

```c file=src/schema.c tag=minisql-04 lines=17-41
@22 SQLite's own string hash (`strHash` in `hash.c`): add each byte with bit 0x20 cleared, multiply by 2,654,435,761, about 2³² divided by the golden ratio. Every byte changes all the bits above it.
@27 The number of slots is a power of two, so "h modulo slots" keeps the low bits of h: one AND.
@33 An empty slot ends the search: the name would have been put there or before it.
@36 `same_name` compares with ASCII case folded, so the slot of "PETS" holds "pets" and they match.
@37 A slot taken by another name: try the next one, wrapping round at the end.
@39 The trace line `{"op":"find","slot":12,"compared":1,"row":0}`: where the search started and how many names it compared.
@41 Putting a name in (`put`, lines 43–64) walks the slots the same way. Before the table would pass half full, it doubles and every name moves to its new slot: O(E) work, but only when E doubles, so O(1) per name added ([amortized](../hash-tables-and-universal-hashing/index.md#amortized-resize)). A second table of the same name makes the schema malformed, as in `sqlite3`.
```

<details>
<summary>.tables and .schema, and what minisql does not do yet</summary>

`.tables` keeps the rows that are tables or views and whose names do not start with `sqlite_`, sorts them byte by byte (so `Zeta` comes before `alpha`), and prints them in columns, as `sqlite3`'s shell does:

```c file=src/main.c tag=minisql-04 lines=75-97
@84 Hidden: the names SQLite gives its own tables, `sqlite_sequence` and `sqlite_stat1`, in any case, as `sqlite3`'s `NOT LIKE 'sqlite__%' ESCAPE '_'` does.
@88 Sorting E names: O(E log E) comparisons.
@89 As many columns of the widest name, plus two spaces, as fit in 80 characters; at least one.
@92 Filled top to bottom, then left to right. Every name is padded to the full width, even the last on a line: `sqlite3` prints those trailing spaces too.
```

- `.schema` prints each row's `sql` with a `;` after it, in rowid order, skipping automatic indexes (the ones `sqlite3` makes for UNIQUE and PRIMARY KEY columns), which have none. `.schema NAME` prints the rows whose `tbl_name` is NAME, in any case: a table with its indexes and triggers. Like `sqlite3`, minisql writes `CREATE TABLE IF NOT EXISTS` for a table whose stored name starts with a quote (`printSchemaLine` in the shell).
- `sqlite3`'s own query is larger. It is a `UNION ALL` over the main file and every attached one, `ORDER BY snum, rowid`, where snum numbers the files. NAME is a `LIKE` pattern with `ESCAPE '\'` (`.schema pet%`), or a `GLOB` when it holds `*`, `?` or `[`. And with a NAME it also lists SQLite's built-in table-valued functions, so `.schema json_each` prints a made-up `CREATE TABLE` where minisql prints nothing. minisql takes one name, in one file.
- After a view (or a virtual table), `sqlite3` adds a comment with its column names, such as `/* checkups(pet,day) */`. It finds them by compiling the view's `SELECT`. minisql cannot compile SQL until [Lesson 6](../building-sqlite-06-tokenizing-and-parsing/index.md); the tests take that comment out before comparing.
- A column declared `INTEGER PRIMARY KEY`, such as owners' id, is the rowid itself: its record holds NULL, and `sqlite3` shows the rowid there. `.rows owners` prints the record as stored. Knowing which column it is takes the `CREATE` statement, parsed (Lesson 6).

</details>

<details>
<summary>Four fixes carried over from Lesson 3's review</summary>

All four are tested in `tests/lesson-04.sh`, each on a damaged copy of a file made by `sqlite3`.

```c file=src/btree.c tag=minisql-04 lines=13-19
@16 Offsets are plain numbers now. At `minisql-03`, `f->page + at` formed a pointer up to 64 KB past the page buffer before it was checked, which C does not allow even when the pointer is never used.
```

```c file=src/btree.c tag=minisql-04 lines=31-53
@31 The comment now gives the right reason for each guard. A cycle makes the stack grow, and the depth limit of 20 stops it: cycle.db, whose root is its own child, stops after 20 reads. Pages reached through many parents make a walk read them again and again, and the read cap stops that: shared.db stops after exactly M reads.
@48 The same check as before, on offsets.
@53 An interior page with no cells is malformed unless it is page 1, as in `sqlite3` (`moveToRoot` in `btree.c`). At `minisql-03` only a page below the root was refused, so an empty root passed on any page: emptyroot.db, page 2 of pets.db with its cell count made 0, was counted as 184 rows. Both programs now refuse it. The comment names only the schema shrinking back; page 1 is left so as the schema grows, too (many.db at 43 tables, above).
```

```c file=src/file.c tag=minisql-04 lines=66-75
@70 A header page count larger than the file is malformed, as `lockBtree` in `sqlite3` says (unless `PRAGMA writable_schema` is on, which minisql has no use for). A last, partial page counts, as `sqlite3` rounds up. pagecount.db, pets.db with its count made 13, is refused for every command, `.dbinfo` too, by both programs.
```

</details>

Everything else (the `.schema` printing, the refusals, the record reader in `src/record.c`) is in the tag `minisql-04`:

```sh title=Terminal
git checkout minisql-04
cd minisql && make && make test
./minisql "$TMPDIR/minisql/fixtures/vet.db" .tables
```

### Cost

With E schema entries (tables, indexes, views and triggers), S schema pages (page 1, the pages below it and their overflow pages), L payload bytes of schema rows in all, n bytes in a name, and the chapter's N rows of a table, r rows per leaf, f fan-out, h height and P page size:

| Operation · case | Page reads | Page writes | CPU time | RAM |
| --- | --- | --- | --- | --- |
| read the schema · exact | S, each once: 1 on vet.db, 33 on many.db | 0 | O(L + E) | O(L + E), kept for the run, plus O(h·P) while walking |
| find a table, linear search (for comparison; minisql does not use it) · [worst](../big-o-and-cost/index.md#worst) | 0 | 0 | O(E·n): up to E names compared | O(1) |
| find a table, hash table · [expected](../big-o-and-cost/index.md#expected), if the hash spreads names like a random function | 0 | 0 | O(n): about 1.5 names compared at half full (2.5 for a missing name) | O(E) slots, at most half full |
| add a name to the hash table · [amortized](../big-o-and-cost/index.md#amortized) | 0 | 0 | O(n) | O(E) |
| `.tables` · exact | S | 0 | O(L + n·E log E): read, then sort | O(L + E) |
| `.count NAME`, a table of N rows · exact | S + the table's tree pages, about (N/r)(1 + 1/(f − 1)): 1 + 9 on vet.db | 0 | O(L + N/r) | O(L + E + h·P) |

The page reads dominate: S for the schema, then the table's own pages. Finding the name costs no read at all, and nanoseconds of CPU.

**Measured**, from `make bench`:

| Workload | minisql: time, peak RAM | sqlite3: time, peak RAM | reads predicted → measured |
| --- | --- | --- | --- |
| process start only | 3.94 ms, 1,408 KiB | 5.96 ms, 1,840 KiB | 0 → 0 |
| `.tables`, vet.db: 7 schema rows | 3.52 ms, 1,424 KiB | 7.51 ms, 2,848 KiB | 2 (100 B + page 1) → 2, 4,196 B |
| `.count pets`, vet.db | 3.85 ms, 1,456 KiB | 6.94 ms, 2,832 KiB | 11 (100 B + 1 + 9 tree pages) → 11, 41,060 B |
| `.tables`, many.db: 502 schema rows | 4.58 ms, 1,712 KiB | 8.23 ms, 3,568 KiB | 34 (100 B + S = 33) → 34, 135,268 B |
| `.count ledger`, many.db: its last row | 3.70 ms, 1,696 KiB | 8.13 ms, 3,712 KiB | 60 (100 B + 33 + 26 tree pages) → 60, 241,764 B |
| `.tables`, big.db | 3.75 ms, 1,424 KiB | 6.26 ms, 2,784 KiB | 2 (100 B + page 1) → 2, 4,196 B |
| `.count t`, big.db: 400,000 rows | 12.23 ms, 1,456 KiB | 21.84 ms, 11,520 KiB | 11,142 (100 B + 1 + 11,140) → 11,142, 45,633,636 B |

Apple M3 Max, 36 GiB, macOS 26.4.1, Apple clang 16.0.0 with -O2, sqlite3 3.51.0 (Apple build), tag `minisql-04`. Median of 51 runs, wall time including process start; peak RSS of one run (`/usr/bin/time -l`); warm OS cache. `sqlite3` ran its own `.tables` and `SELECT count(*) FROM` the table; both programs wrote to /dev/null.

What the numbers say:

- **Every page read was predicted exactly.** The times are rougher: the machine was busy during the run, and differences under about 1 ms are noise. Process start alone (3.94 ms) came out slower than `.tables` on vet.db (3.52 ms), and `.count t` (12.23 ms) faster than the same walk by page number, `.count 2`, in the same run (13.31 ms). Reading many.db's 33 schema pages added about a millisecond at most, and minisql's peak memory grew from 1.4 to 1.7 MiB to keep its 502 rows.
- **At this scale a linear search would do.** In one process, with no file, `bench/bench.py` timed 10,000 lookups among E tables: at E = 10, 0.24 ms by linear search (5.5 names compared each) against 0.07 ms by the hash table (1.1); at E = 10,000, 126 ms (4,979 compared) against 0.20 ms (1.13). The lookup picture's slider shows all four sizes. The hash table matters when a schema is large and names are looked up often, which is why SQLite keeps one (below).

### How SQLite does it

From SQLite's source, version 3.51.0:

- **Reading the schema** (`prepare.c`). `sqlite3InitOne` first makes the schema table's own entry from a fixed statement, `CREATE TABLE x(type text,name text,tbl_name text,rootpage int,sql text)`, with root page 1. It reads the header's numbers, then runs `SELECT*FROM"main".sqlite_master ORDER BY rowid` and calls `sqlite3InitCallback` on each row. The callback hands the row's `CREATE` statement to the parser, in a mode that builds the table's description in memory and generates no code. So SQLite parses every `CREATE` statement when it opens a file; minisql keeps the text.
- **The schema cookie**, header bytes 40–43. It changes whenever the schema does. A compiled statement remembers the cookie it was compiled with; `OP_Transaction` in `vdbe.c` compares it with the file's, and if another connection changed the schema in the meantime, the statement fails with "database schema has changed", and `sqlite3_step` compiles it again and retries (`vdbeapi.c`). This is why SQLite can keep the schema in memory: the cookie tells it when to read page 1 again.
- **Finding a table** (`build.c`). `sqlite3FindTable` looks in the TEMP schema, then in main, then in attached files, each with `sqlite3HashFind` in `Schema.tblHash`; `sqlite3LocateTable` turns a miss into "no such table: X". Names are compared with `sqlite3StrICmp`, which folds ASCII letters only; the SQLite FAQ says full Unicode folding would nearly double the library's size. Tables and views share `tblHash`; indexes and triggers have hash tables of their own, `idxHash` and `trigHash`.
- **The hash table** (`hash.c`). `strHash` is the function minisql copied. SQLite chains the names of a bucket in a list instead of probing, and with fewer than 5 names it has no buckets at all: one list, searched in order, a linear search. When the names outnumber twice the buckets, it rehashes into three buckets per name.

Reading: "Storage Of The SQL Database Schema" in the SQLite file format, sqlite.org/fileformat2.html.

<details>
<summary>More: the schema format, the shell's queries, and page 1 with no cells</summary>

- **Schema format**, header bytes 44–47: 1 to 4, the newest features of the schema language the file uses (4: descending indexes, since 3.3.0). `sqlite3InitOne` refuses a larger number with "unsupported file format". vet.db says 4.
- **Automatic indexes.** A row with no `sql` is an index that `sqlite3` made for a UNIQUE or PRIMARY KEY constraint; `sqlite3InitCallback` only records its root page, since parsing the table already described it.
- **`.tables`** in the shell (`shell.c.in`) runs `SELECT name FROM sqlite_schema WHERE type IN ('table','view') AND name NOT LIKE 'sqlite__%' ESCAPE '_' AND name LIKE ?1 ORDER BY 1`, then prints `80/(width + 2)` columns, at least one, filled top to bottom. `ORDER BY 1` compares bytes, so capitals sort first; `LIKE` ignores ASCII case, so `SQLITE_x` is hidden too.
- **`.schema`**'s query (above) passes each `sql` through `shell_add_schema`, which appends the view comment (`shellFakeSchema`, which runs `PRAGMA table_info`).
- **Page 1 with no cells.** When page 1 overflows, `balance_deeper` moves its cells to a new child and leaves page 1 an interior page with no cells. Balancing the child would normally copy it back into its parent when it fits ("balance-shallower", `balance_nonroot`), but only if the child has as many free bytes as the parent's header offset, 100 on page 1. So page 1, and only page 1, can stay an interior page with no cells, which `moveToRoot` allows. shrunk.db, a test file, shows the other way in: 60 tables, then 36 dropped.

</details>

### Checks

`tests/lesson-04.sh`, run by `make test`, compares minisql with `sqlite3` on databases that `sqlite3` built (`tests/fixtures/make.sh`). It passes at tag `minisql-04`, and so do the tests of Lessons 1 to 3.

- **Same output.** On all 30 database files of the tests, `.tables` prints what `sqlite3`'s `.tables` prints, byte for byte, and `.schema` and `.schema NAME` what `sqlite3`'s print, but for the comment after a view.
- **By name.** For every rowid table, in its own case and in capitals, `.count NAME` prints `count(*)`, `.rows NAME` the rows, and `.tree NAME` what `.tree` of its root page prints.
- **Each page once, the schema first.** Predicted: the schema's S pages, each read once, then one lookup, then the table's pages in the order of the walk. Measured by the trace: exactly so, from 1 schema page to many.db's 33.
- **Refusals.** A missing name, an index and a trigger give `sqlite3`'s "no such table: X"; a view, and tables whose rows minisql cannot read, get messages of their own (below).
- **The four fixes**, each on a damaged file that `sqlite3` refuses too, or, for shared.db, that its `PRAGMA integrity_check` rejects.

<details>
<summary>The databases and tests in detail</summary>

- **vet.db**, the lesson's example (above): its schema is page 1, 7 rows, and the trace's "entry" events list them in rowid order with their root pages.
- **many.db**: 500 tables and two more, wide and ledger. Every 50th table has 60 long column definitions; wide has 120, a 7 KB statement that spills onto an overflow page. Page 1 is an interior page with 30 cells above 31 leaves.
- **names.db**: names in mixed case, in double quotes, single quotes, square brackets and backticks, with a space, with a `"` inside (`say "hi"`), a non-ASCII name (café, not found as CAFÉ by either program), a name of 85 characters (one column in `.tables`), a WITHOUT ROWID table, an AUTOINCREMENT table, `ANALYZE`'s sqlite_stat1, a view, an index, a trigger and a full-text search table (FTS5), a virtual table with root page 0 whose data is in five ordinary tables.
- **shrunk.db** (page 1 an interior page with no cells, made by `sqlite3`) and **nothing.db** (no table at all: page 1 an empty leaf, and a text encoding of 0 in the header, which means UTF-8).
- The databases of Lessons 1 to 3, including their damaged copies, whose schema on page 1 is intact. utf16.db is refused: minisql reads UTF-8 names only.
- **The fixes:** emptyroot.db (page 2 of pets.db with 0 cells), manycells.db (page 3 with 65,535 cells, a pointer array far past the page), cycle.db and shared.db (a 3-level table on 512-byte pages, deep.db, with the root made its own child, or with every child of the root made its first child X and every child of X the root's second child: 225,720 rows by `sqlite3`'s count, which reads the shared pages each time, instead of 4,000), and pagecount.db (header page count 13 for 12 pages).
- **Refusals in detail:** a view or a virtual table (a table whose rows a module computes, such as full-text search) has root page 0 and gets "X is a view: it has no b-tree in this file"; a WITHOUT ROWID table, stored as an index b-tree keyed by its primary key, gets its own message, since minisql reads table b-trees only.
- At this tag `tests/lesson-02.sh` expects "no such table: x" for `.rows x`, which Lesson 2 refused as "no page x": an argument that is not a number is now a name.
- Outside the tests, 750 copies of vet.db, many.db and names.db with random bytes changed, mostly on page 1, ran through `.tables`, `.schema`, `.count`, `.rows` and `.tree` on the debug build: each finished with output or a message, never a crash or a hang.

</details>

### Where it is used

- [A Full Table Scan](../building-sqlite-05-full-table-scan/index.md): `SELECT * FROM t` finds t in the schema, then walks its tree with a cursor.
- [Tokenizing and Parsing](../building-sqlite-06-tokenizing-and-parsing/index.md): the `sql` column is parsed to learn a table's columns, and which one is its INTEGER PRIMARY KEY.
- [Looking Up Rows with an Index](../building-sqlite-08-index-lookup/index.md): an index's row in the schema gives its root page and its table.
- [Creating Tables](../building-sqlite-13-creating-tables/index.md): `CREATE TABLE` writes a new row to page 1's tree and changes the schema cookie.
<!-- recovered:end -->

## Items to Recheck

- Written by Claude from the SQLite file format and SQLite's own source, checked on 23 November 2026 against `sqlite3InitOne` and `sqlite3InitCallback` in `prepare.c`, `sqlite3FindTable` and `sqlite3LocateTable` in `build.c`, `strHash`, `findElementWithHash` and `sqlite3HashInsert` in `hash.c`, `struct Schema` in `sqliteInt.h`, `OP_Transaction` in `vdbe.c`, the retry loop in `vdbeapi.c`, `lockBtree`, `moveToRoot` and `balance_nonroot` in `btree.c`, and the `.tables` and `.schema` commands with `printSchemaLine`, `shellAddSchemaName` and `shellFakeSchema` in `shell.c.in`, at version 3.51.0. Not reviewed by the author yet.
- The pictures are drawn by `math-zen/tools/figures/building-sqlite-04-schema-table.py`. It builds minisql and the test databases from the tag `minisql-04` in a temporary folder, checks minisql's output and traces against `sqlite3`, replays many.db's `CREATE` statements with `sqlite3` for the growth picture, and copies the lookup counts from `minisql/bench/results.csv`.
- One running example, vet.db (pets.db of Lessons 2 and 3 grown into a vet clinic), from the question to the cost.
- The comment on `btree.c` line 50 at `minisql-04` gives only the shrinking case for an empty page 1; the page says both. The tag stays as it is.
- Status set to draft; the author decides when it is complete.

## Topic

[Databases](../../topics/databases/index.md)
