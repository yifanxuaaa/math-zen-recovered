---
id: "note-building-sqlite-05-full-table-scan"
type: "note"
title: "A Full Table Scan"
primary_topic: "building-sqlite"
status: "draft"
origin: "new"
tags: []
---

# A Full Table Scan

> Building a SQLite, lesson 5 of 18 (Reading a database file): the first SQL statement, SELECT * FROM t, and the cursor that hands out a table's rows one at a time, in the order a caller asks for them.

## Prerequisites

- [The Schema Table](../building-sqlite-04-schema-table/index.md)

## Writing

<!-- recovered:start -->
### Goal

[Lesson 3](../building-sqlite-03-b-tree-pages/index.md) printed every row of a table, and [Lesson 4](../building-sqlite-04-schema-table/index.md) found the table by its name. So this should already work:

```text title=Terminal
$ sqlite3 vet.db 'SELECT * FROM owners' | head -2
1|Ana|555-0101
2|Ben|555-0102
$ ./minisql vet.db .rows owners | head -2        # Lesson 4
1,NULL,'Ana','555-0101'
2,NULL,'Ben','555-0102'
```

It does not. The goal of this lesson is the first SQL statement minisql reads, printing exactly the bytes `sqlite3` prints, for every table:

```text title=Terminal
$ ./minisql vet.db 'SELECT * FROM owners' | head -2
1|Ana|555-0101
2|Ben|555-0102
$ ./minisql vet.db 'SELECT * FROM pets' | head -3
Rex|dog|3|
Tom|cat||
Pip, Jr.|bird|2|
```

This is `sqlite3`'s default output, its **list mode**: values joined by `|`, NULL as nothing, one row per line, in rowid order. Until [Lesson 6](../building-sqlite-06-tokenizing-and-parsing/index.md) parses SQL, minisql reads only this one statement.

### The idea

<a id="missing"></a>
**Lesson 3 already printed every row. What is missing?** The naive fix is to keep Lesson 3's walk and change the punctuation: `|` for `,`, no quotes, nothing for NULL, no rowid in front. Try it on vet.db and the test file scan.db:

| Table | `sqlite3` prints | The walk, with the punctuation changed |
| --- | --- | --- |
| owners, row 1 | `1\|Ana\|555-0101` | `\|Ana\|555-0101` |
| reals, row 1 | `0.1\|100.0\|1.5` | `0.10000000000000000555\|100\|1.5` |
| stock, row 1 | `bone\|3\|2.0\|none\|ABC\|1\|-7\|0.25\|` | `bone\|3` |

Three rows, three misses, and a fourth no table shows: the walk cannot stop, so even a preview of 3 rows reads every page. Each miss is one beat below, the stopping first.

<a id="cursor"></a>
**The cursor, a bookmark:** Lesson 3's walk is like a friend reading you a whole book aloud: you hear every page, wanted or not. A **cursor** is a bookmark instead: it marks one row, and you move it when you are ready. A cursor can do four things:

- start: put the bookmark on the first row;
- next: move it to the next row;
- at the end? has it passed the last row?
- read: give the row it marks.

A table's rows live only on the leaves of its tree, in rowid order from the leftmost leaf to the rightmost, as in a [B+ tree](../b-trees/index.md#b-plus-tree); interior pages only point the way. To find the next row, the bookmark must remember where it is at every level of the tree: on the root, which child it went down; on the leaf, which cell it is on. So it is the same stack as Lesson 3's walk, one **frame** per level, each holding a page and a position in it, (page, cell). Moving to the next row usually just moves the top frame to the next cell. At the end of a leaf it pops the leaf (it **climbs**), moves its parent's frame to the next child, and reads that child (it **descends**). Step through a real scan of pets, 1,600 rows on 8 leaves:

![The table pets as a tree: the root, page 2, with 8 child page numbers, above the 8 leaves in two rows of four with their rowids; beside page 6, the overflow pages 7 and 8 of row 700's photo. Below, the cursor's stack, two frames of (page, cell), and the rows handed out so far.](assets/cursor.svg)

The cursor reads each tree page once, when it first steps onto it: 9 reads for 1,600 rows. Most moves read nothing, and a move onto a new leaf reads one or a few pages, so the cost per row is **amortized** O(1), a small constant on average ([Big-O and Cost, the B-tree cursor](../big-o-and-cost/index.md#the-b-tree-cursor)).

<a id="push-pull"></a>
**Push against pull:** the walk **pushes** rows at you: its loop runs, and your code is a function it calls. The cursor lets you **pull** them: your loop runs, and asks the cursor for each row. Only a cursor can pause, come back later, and take turns with another. Suppose you want only the first 3 rows of pets:

![Two panels, the walk on the left and the cursor on the right, each with the 9 pages of pets' tree. To take the first 3 rows, the walk reads all 9; the cursor reads 2, the root and the first leaf.](assets/pushpull.svg)

- **Stopping early.** A program that shows one screen of rows just stops asking.
- **Reading two tables side by side.** A row from one, then rows from the other, then the next row from the first: with two cursors that is a plain loop; two walks would each run to their end.

The price is small: the same reads in the same order, and two function calls per row. Without printing, a scan of big.db took 11.28 ms through the walk and 12.82 ms through the cursor ([Cost](#cost)).

<a id="rowid"></a>
**Where the id went:** owners was made by `CREATE TABLE owners(id INTEGER PRIMARY KEY, name TEXT, phone TEXT)`. A column declared `INTEGER PRIMARY KEY` is the **rowid** itself, the number that orders the tree. SQLite keeps it once, as the cell's key, and stores NULL in its place in the [record](../building-sqlite-02-varints-and-records/index.md), so `SELECT *` must print the rowid there:

![The cell of row 1 of owners on page 13, 17 bytes: payload size 15, rowid 1, a record header of 4 bytes with serial types 0, 19 and 29, then Ana and 555-0101. Below, the three printed columns, id, name and phone.](assets/rowid.svg)

Which column that is, only the `CREATE` statement says, so minisql now reads its column list. The type must be the one word `INTEGER`: `id INT PRIMARY KEY` is an ordinary column.

<details>
<summary>Which declarations make the rowid</summary>

| Declaration | The rowid? |
| --- | --- |
| `id INTEGER PRIMARY KEY`, or `id integer primary key ASC` | yes |
| `id INTEGER, …, PRIMARY KEY(id)`, even `PRIMARY KEY(id DESC)` | yes |
| `id INT PRIMARY KEY`, `id BIGINT PRIMARY KEY`, `id INTEGER(5) PRIMARY KEY` | no: an ordinary column |
| `id INTEGER PRIMARY KEY DESC` | no: a quirk SQLite keeps for old files |
| `PRIMARY KEY(id, v)` | no: two columns |

</details>

<a id="short-rows"></a>
**Short rows:** `ALTER TABLE stock ADD COLUMN price REAL DEFAULT 2` changes only the `CREATE` statement, not the rows, which could take minutes to rewrite. So an older row has a shorter record, and a reader fills each missing column with its `DEFAULT`, or NULL:

![Table stock: 9 columns, item, qty, price, note, code, flag, delta, ratio and later, with their DEFAULTs 2, 'none', x'414243', TRUE, -7 and 0.25. Rows 1 and 2 have records of 2 values; the 7 other columns come from the DEFAULTs. Row 3 has 9 values.](assets/short.svg)

ALTER TABLE accepts only a constant `DEFAULT`. minisql reads NULL, TRUE, FALSE, plain numbers, strings and blobs; it refuses a constant in parentheses, `DEFAULT (5)`, or a hex number, `0x10`, when a row needs it, and it misreads a number with digit separators: `DEFAULT 1_000` prints 1 where `sqlite3` prints 1000 (recorded for Lesson 6's tokenizer).

<a id="real"></a>
**Printing a real:** list mode prints a real with 15 significant digits, a tie rounded up, and always a point: `100.0`, `1.0e+100`, where C's `printf` gives `100` and `1e+100`. A whole number stored in a REAL column prints as a real too.

<details>
<summary>A side trip: SQLite's own digits</summary>

SQLite does not use C's `printf` for these digits but its own, which rounds a tie up, and minisql copies it: on 320,000 random doubles it printed exactly what `sqlite3` printed. [Floating-Point Numbers](../floating-point-numbers/index.md#sqlite-printing) explains the method. Pick a value and Step from its bytes to the screen:

![A real from table reals: its 8 bytes, its exact value, its first 15 significant digits, and what sqlite3 prints in list mode (%!.15g) and quote mode (%!.20g), beside C's %.15g.](assets/real.svg)

</details>

<a id="text"></a>
**Text and blobs, as they are:** byte for byte, newlines and `|` included, except that a value stops at its first zero byte, and a control character other than a tab, a newline, or a carriage return before a newline shows as `^` and a letter or symbol (escape, 0x1b, is `^[`).

Builds on: [B-Trees, the B+ tree](../b-trees/index.md#b-plus-tree), [Big-O and Cost](../big-o-and-cost/index.md), [The External-Memory Model](../external-memory-model/index.md#scan).

### The code

What the lesson adds, in lines of code without comments or blank lines (from `git diff minisql-04 minisql-05`):

| Part | Files | Lines |
| --- | --- | --- |
| The cursor | `btree.c`, `btree.h` (the four functions alone: 31) | 62 |
| The `SELECT` loop and printing | `exec.c`, `exec.h`, `main.c`, `record_values` | 121 |
| The column-list reader, to be replaced by Lesson 6's parser | `schema.c`, `schema.h` | 217 |
| SQLite's digits for a real | `record.c` | 66 |
| The fixes from Lesson 4's review | `schema.c` | 91 |

The cursor first:

```c file=src/btree.c tag=minisql-05 lines=98-127
@103 Down the leftmost path: read the child the frame points at, push it, and repeat until the top of the stack is a leaf. One page read per level.
@110 `cursor_first`: the root (`push_root`, Lesson 3's `push` with its guards), then down to the first leaf. h page reads.
@113 An empty table is a root leaf with no cells: the cursor starts past the end.
@120 The usual case: the next cell of the same leaf. No page read; only the top frame changes.
@121 The leaf is done: pop it, and move the parent's frame to its next child, until a page has a child left. Child number `cells` is the right-most one, so `> cells` means none is left.
@122 Popped past the root: there are no more rows, and `cursor_eof` is true.
@125 Read the next child and go down its leftmost path. A page is read only here and in `cursor_first`, so each page of the tree is read once per scan.
```

`SELECT *` is then a loop that the caller holds, the pull of [Push against pull](#push-pull):

```c file=src/exec.c tag=minisql-05 lines=61-85
@65 One array of k values, reused for every row.
@69 `record_values` reads the record's header once, so any column is then one lookup, as SQLite's `aType` and `aOffset` arrays allow.
@67 The loop of the whole lesson: first, then next until eof.
@70 A record with fewer values than the table has columns: a row older than an `ALTER TABLE ADD COLUMN`. Each missing column gets its `DEFAULT`.
@77 The `INTEGER PRIMARY KEY` column prints the rowid, whatever the record holds there.
@78 Everything else goes through `put_value`: NULL as nothing, a real with `real_text(…, 15)`, and a whole number in a REAL column as a real, as SQLite's `OP_RealAffinity` does.
```

Which column is the rowid comes from the `CREATE` statement, read token by token:

```c file=src/schema.c tag=minisql-05 lines=372-386
@373 The type is the words after the name, up to the first constraint keyword (`PRIMARY`, `NOT`, `DEFAULT`…).
@375 Exactly one word, `INTEGER`, in any case and maybe quoted: only that type can make the rowid.
@377 The column's **affinity**, the kind of value it prefers, by SQLite's rules: INT anywhere makes it integer (so `FLOATING POINT` is integer!), then CHAR, CLOB or TEXT text, BLOB blob, REAL, FLOA or DOUB real, any other type numeric, and no type blob. Here it decides only whether a whole number prints as a real.
@380 `INTEGER(5)` has a size after it: not the rowid.
@385 `PRIMARY KEY` on an `INTEGER` column, unless `DESC`. A table constraint, `PRIMARY KEY(id)`, is read at lines 356–359 and matched to its column at lines 399–401, `DESC` or not.
```

<details>
<summary>A real, rounded as SQLite rounds it</summary>

```c file=src/record.c tag=minisql-05 lines=169-188
@172 A sign first. −0.0 is not below 0, so it prints `0.0`; an infinity prints `Inf`.
@175 The digits as `sqlite3FpDecode` computes them: the double is multiplied by powers of ten in double-double arithmetic (two doubles per number, about 32 digits) until it is a whole number of 18 or 19 digits. `real_digits` and `mul2` above copy SQLite's code.
@179 Round at the 15th digit by looking at the 16th alone (`digits` is 15 here): 5 or more rounds up, so a tie goes up. C's `printf` rounds the exact value, and a tie to even.
@186 The `e` form when the power of ten is below −4 or at least 15, as C's `%g` does, but always with a point: `1.0e+100`.
```

Lesson 2's quote mode, `.rows`, still prints reals with C's `%.20g`. It agrees with `sqlite3` on Lesson 2's test values, but not on every real: `0.1` is `0.10000000000000000555` there and `0.1000000000000000055` in `sqlite3`'s quote mode, `%!.20g`.

</details>

<details>
<summary>The fixes carried over from Lesson 4's review</summary>

- **A name that starts with a digit is a name.** A table can be called `2x`. In SQL it is quoted, `SELECT * FROM "2x"`; in the dot commands an argument is a page number only if it is all digits, so `.count 2x` now finds the table.
- **`sqlite3`'s schema checks and messages** (`sqlite3InitCallback` in `prepare.c`), in its order: a row without a root page, a name that is not text, or a statement that does not start with "CREATE"; then a root page past the end of the file, negative or not a whole number; then names:

```c file=src/schema.c tag=minisql-05 lines=93-107
@99 Tables and views in one hash table, indexes in another, as in SQLite. `put` returns the row already there under the same name, in any case of its ASCII letters.
@102 `malformed database schema (T) - table T already exists`, or `view T already exists` when the first one is a view.
@105 A table may not take an index's name; an index may take a table's, and `sqlite3` reads that file.
```

- **A statement stored as a blob** is read as text, as `sqlite3` reads it.
- **The comment on an empty page 1** in `btree.c` now says that `sqlite3` leaves page 1 an interior page with no cells as the schema grows (many.db at 43 tables) as well as when it shrinks.
- **A failed copy of a statement** (out of memory) is "out of memory", not a row with no statement, which `.schema` took for an automatic index and skipped.

</details>

Everything else (the tokens, the `DEFAULT` reader, the escaping of control characters) is in the tag `minisql-05`:

```sh title=Terminal
git checkout minisql-05
cd minisql && make && make test
./minisql "$TMPDIR/minisql/fixtures/vet.db" 'SELECT * FROM owners'
```

### Cost

In the table, "exact" means the count itself, not a bound ([Big-O and Cost, exact counts](../big-o-and-cost/index.md#exact)). With the chapter's N rows, k columns, L bytes in a row's payload, r rows per leaf, f children per interior page, h levels and P bytes per page:

| Operation · case | Page reads | Page writes | CPU time | RAM |
| --- | --- | --- | --- | --- |
| `cursor_first` · exact | h: 2 on pets, 3 on big.db | 0 | O(h) | O(h·P) |
| `cursor_next` · worst | up to h − 1: climb, then down to the next leaf | 0 | O(h) | O(h·P) |
| `cursor_next` · [amortized](../big-o-and-cost/index.md#amortized) | about (1 + 1/(f − 1))/r: 9/1,600 on pets | 0 | O(1) | O(h·P) |
| scan all N rows · exact | every leaf and interior page once, and each overflow page once: 8 + 1 + 2 on pets; 11,111 + 29 on big.db. The measured reads add the 100-byte header and the schema page | 0 | O(N + total payload bytes) | O(h·P + L): 3 × 4,096 bytes of pages on big.db |
| decode a row of k columns · exact | 0 (the page is in memory) | 0 | O(k) to read the header once, then O(1) a column | O(k) |
| print a row · exact | 0 | 0 | O(bytes printed) | O(1) beyond the output buffer |

On a cold disk the page reads dominate: every page once, close to file order, the cost of a [scan](../external-memory-model/index.md#scan). With the file cached, as below, printing dominates.

**Measured**, from `make bench`:

| Workload | minisql: time, peak RAM | sqlite3: time, peak RAM | reads predicted → measured |
| --- | --- | --- | --- |
| process start only | 3.17 ms, 1,424 KiB | 5.14 ms, 1,840 KiB | 0 → 0 |
| `SELECT * FROM owners`, vet.db: 12 rows | 3.24 ms, 1,488 KiB | 5.91 ms, 2,784 KiB | 3 (100 B + page 1 + page 13) → 3, 8,292 B |
| `SELECT * FROM pets`, vet.db: 1,600 rows | 3.53 ms, 1,536 KiB | 6.71 ms, 2,912 KiB | 13 (100 B + page 1 + 9 tree + 2 overflow pages) → 13, 49,252 B |
| `SELECT * FROM t`, big.db: 400,000 rows, 45,633,536 bytes | 83.30 ms, 1,536 KiB | 142.87 ms, 11,536 KiB | 11,142 (100 B + page 1 + 11,140) → 11,142, 45,633,636 B |
| `.rows t`, big.db: Lesson 3's walk, quote mode | 148.30 ms, 1,520 KiB | 195.81 ms, 11,568 KiB | 11,142 → 11,142 |
| the scan of big.db in one process, no printing: the walk (push) | 11.28 ms | | 11,141 (100 B + 11,140) → 11,141 |
| the same scan: the cursor (pull) | 12.82 ms | | 11,141 → 11,141 |

Apple M3 Max, 36 GiB, macOS 26.4.1, Apple clang 16.0.0 with -O2, sqlite3 3.51.0 (Apple build), tag `minisql-05`. Median of 51 runs, wall time including process start; the last two rows are the median of 11 rounds inside one process. Peak RSS of one run (`/usr/bin/time -l`); warm OS cache; both programs wrote to /dev/null. The machine was shared with other work, at a load average of 2.7 to 3.0 on 14 cores, so differences under about a millisecond are noise, which covers every vet.db row. Every page read was predicted exactly.

- **The cursor costs little, perhaps nothing.** Without printing it took 1.5 ms more than the walk on big.db: 14% of the bare scan, 2% of `SELECT *`, between medians of 11 rounds on a loaded machine, so possibly noise.
- **Printing is the cost.** `SELECT *` on big.db takes 80 ms beyond process start, the scan alone 11 to 13: the rest is writing 43,088,895 bytes. `.rows` takes 65 ms more for 8% more text, so that pair compares printers, not iterators. A 64 KiB output buffer made no difference beyond the noise.
- **Memory.** minisql's 1,424 KiB is mostly process start; a scan adds about 100 KiB. `sqlite3` keeps pages it has read in a cache of 2,000 pages, about 8 MB at 4,096 bytes a page: with `PRAGMA cache_size=10` its peak on big.db falls from 11.8 MB to 2.9 MB.

### How SQLite does it

From SQLite's source, version 3.51.0. `EXPLAIN` shows the program `sqlite3` compiles for `SELECT * FROM owners`, a loop of **opcodes**, the instructions of its virtual machine:

```text title=Terminal
$ sqlite3 vet.db 'EXPLAIN SELECT * FROM owners'
addr  opcode         p1    p2    p3    p4             p5  comment
----  -------------  ----  ----  ----  -------------  --  -------------
0     Init           0     9     0                    0   Start at 9
1     OpenRead       0     13    0     3              0   root=13 iDb=0; owners
2     Rewind         0     8     0                    0
3       Rowid          0     1     0                    0   r[1]=owners.rowid
4       Column         0     1     2                    0   r[2]= cursor 0 column 1
5       Column         0     2     3                    0   r[3]= cursor 0 column 2
6       ResultRow      1     3     0                    0   output=r[1..3]
7     Next           0     3     0                    1
8     Halt           0     0     0                    0
9     Transaction    0     0     6     0              1   usesStmtJournal=0
10    Goto           0     1     0                    0
```

- **The loop is the program's** (`vdbe.c`). `OP_OpenRead` opens a cursor on page 13, owners' root; `OP_Rewind` calls `sqlite3BtreeFirst`; `OP_Next` calls `sqlite3BtreeNext` and jumps back to 3 while there is a row; `OP_ResultRow` returns the row from `sqlite3_step`, whose caller asks for the next. Pull all the way down.
- **The cursor** (`btree.c`). `sqlite3BtreeFirst` is `moveToRoot` and `moveToLeftmost`. `sqlite3BtreeNext` increments `pCur->ix`, the cell index, and returns at once while it is below `nCell`; otherwise `btreeNext` calls `moveToParent` until a page has a child left, then `moveToLeftmost`. Its stack is `apPage[]` and `aiIdx[]`, the same frames as minisql's.
- **The id column** (`expr.c`, `build.c`). `sqlite3ExprCodeGetColumnOfTable` emits `OP_Rowid` instead of `OP_Column` for the column `pTab->iPKey`, instruction 3 above. `sqlite3AddPrimaryKey` sets `iPKey` only for a column whose type is the standard name `INTEGER` (`COLTYPE_INTEGER`) and, in a column constraint, not `DESC`.
- **List mode** (`shell.c.in`). The shell asks for each value as text, `sqlite3_column_text`, which renders a real with `"%!.15g"` (`vdbeMemRenderNum`), and prints it through `escapeOutput`. In `printf.c` the `!` flag keeps the point and allows up to 26 digits.

Reading: "The Virtual Database Engine" and "The SQLite Bytecode Engine" (opcode list), sqlite.org.

<details>
<summary>More: the column cache, DEFAULTs, and REAL columns</summary>

- **Reading a column** (`OP_Column` in `vdbe.c`). A `VdbeCursor` keeps `aType[]` and `aOffset[]`, the serial type and the start of each value of the current row, and `nHdrParsed`, how far the header has been read. It reads the header lazily, only as far as the column asked for, and keeps it until the cursor moves (`cacheStatus`). minisql reads it all at once, since `SELECT *` asks for every column.
- **Short rows.** `sqlite3ColumnDefault` (`update.c`) puts a column's `DEFAULT` into the `OP_Column` instruction itself, as its P4 operand: `EXPLAIN SELECT * FROM stock` shows `2`, `none`, `(blob)`, `1`, `-7` and `0.25` there. When `nHdrParsed` shows the record has fewer values than the column number, `OP_Column` copies that value, or NULL. `sqlite3ValueFromExpr` (`vdbemem.c`) made it from the literal, with the column's affinity applied: in a TEXT column `DEFAULT 5.00` stays the text `5.00`; in an INTEGER column it becomes 5. minisql reads the literals whose value the affinity does not change, and refuses the rest when a row needs them.
- **REAL columns.** A whole real stored in a REAL column is written as an integer, which takes 1 to 8 bytes instead of 8, and `OP_RealAffinity` after `OP_Column` turns it back into a real.
- **The digits.** `sqlite3FpDecode` (`util.c`) scales the double with `dekkerMul2` into an unsigned 64-bit integer and rounds its decimal digits half up. Those 18 or 19 digits are close to the exact value's but not always equal to them, beyond about 1e±22 especially; with the rounding of ties, that is why its last printed digit can differ from C's.

</details>

### Checks

`tests/lesson-05.sh`, run by `make test`, compares minisql with `sqlite3` on databases that `sqlite3` built (`tests/fixtures/make.sh`). It passes at tag `minisql-05`, and so do the tests of Lessons 1 to 4.

- **Same bytes.** 618 statements, `SELECT * FROM` every rowid table of 34 files: minisql prints what `sqlite3` prints, byte for byte, and fails when it fails.
- **Each page once, the schema first**, in the walk's order: so on every table, by the trace, up to big.db's 11,140 pages.
- **Reals.** 40,000 random reals (half of them from 1e-300 to 1e300, half from 1e-20 to 1e20), and the whole numbers 1 to 1,000 in a REAL column, print as `sqlite3` prints them. Outside the tests, two runs of 160,000 random doubles differed nowhere; the tie 1234567890123445.0 is in scan.db.
- **Refusals.** Other statements, a view, a virtual table, a WITHOUT ROWID table, a missing table, a `DEFAULT` minisql cannot read when a row needs it, and a generated column (one computed from others) each get their own message.
- **The fixes from Lesson 4**, each against `sqlite3`'s own message.

<details>
<summary>The databases and tests in detail</summary>

- **vet.db**, the lesson's example: pets (1,600 rows, a photo on 2 overflow pages) and owners, whose `id INTEGER PRIMARY KEY` prints as the rowid.
- **scan.db**: six tables of rowid aliases and look-alikes (the table above), stock (seven columns added by ALTER TABLE with `DEFAULT`s 2, 'none', x'414243', TRUE, −7 and 0.25, and one without), reals (0.1, 1e100, 100.0, −0.0, ±infinity, 1e14 and 1e15, a tie, the smallest and largest doubles, whole numbers in REAL and `FLOATING POINT` columns), texts (a newline, `|`, UTF-8, tab, a carriage return alone and before a newline, escape, bell, a zero byte, DEL), blobs (one starting with a zero byte, control bytes, UTF-8, an invalid byte), an empty table, and the names `2x`, `[order]` and `` `odd ""name""` ``.
- **reals.db** (the random reals), **nan.db** (a real whose bytes were made a NaN, which `sqlite3` reads as NULL, and so does minisql now, in `.rows` too), **hexdefault.db** and **generated.db** (the two refusals that `sqlite3` reads).
- **The fixes:** badroot.db and negroot.db (a root page of 99 and −2: `malformed database schema (u) - invalid rootpage`), dupname.db (`table T already exists`), idxname.db (`there is already an index named ix`), nullname.db (`malformed database schema (?)`), notsql.db (a statement that is not CREATE), tblidx.db (an index named like a table: read by both) and blobsql.db (every statement a blob: read by both), all made with `PRAGMA writable_schema`; `.count 2x` and `.rows 2x`; and a failed `malloc` of pets' statement, made by a small library loaded into minisql, which now says "out of memory".
- `tests/lesson-02.sh` expected "no page 3x" for `.rows 3x`; from this tag 3x is a name, "no such table: 3x".
- Damaged copies of vet.db and scan.db, 240 in the test and 1,500 more outside it (4,896 runs on the debug build): every run ended with rows or a message, never a crash or a hang.
- shared.db (Lesson 4) is the one difference left: `sqlite3` prints 225,720 rows by reading its shared pages again and again; minisql stops after M page reads and calls it malformed.

</details>

### Where it is used

- [Tokenizing and Parsing](../building-sqlite-06-tokenizing-and-parsing/index.md): a real parser replaces the one-statement reader and the column-list reader.
- [Filtering and Counting](../building-sqlite-07-filtering-and-counting/index.md): a `WHERE` test runs inside the cursor's loop, on columns read through the record header.
- [Looking Up Rows with an Index](../building-sqlite-08-index-lookup/index.md): a cursor that starts at a given key instead of the first row.
- [The Pager and the Page Cache](../building-sqlite-09-pager-and-page-cache/index.md): pages kept in a cache that the cursors share, instead of each frame's own buffer.
<!-- recovered:end -->

## Items to Recheck

- Written by Claude from SQLite's source, checked on 23 November 2026 against `OP_Rewind`, `OP_Next`, `OP_Column`, `OP_Rowid`, `OP_RealAffinity` in `vdbe.c`, `sqlite3BtreeFirst`, `sqlite3BtreeNext`, `btreeNext`, `moveToLeftmost` and `moveToParent` in `btree.c`, `VdbeCursor` in `vdbeInt.h`, `sqlite3ExprCodeGetColumnOfTable` in `expr.c`, `sqlite3AddPrimaryKey`, `sqlite3AddColumn`, `sqlite3StartTable` and `sqlite3CreateIndex` in `build.c`, `sqlite3ColumnDefault` in `update.c`, `valueFromExpr` and `vdbeMemRenderNum` in `vdbemem.c`, `sqlite3FpDecode` and `dekkerMul2` in `util.c`, the `!` flag in `printf.c`, `sqlite3InitCallback` and `corruptSchema` in `prepare.c`, and the list mode and `escapeOutput` in `shell.c.in`, at version 3.51.0; every behaviour was also tried on `/usr/bin/sqlite3` 3.51.0. Not reviewed by the author yet.
- The pictures are drawn by `math-zen/tools/figures/building-sqlite-05-full-table-scan.py`. It builds minisql and the test databases from the tag `minisql-05` in a temporary folder, checks every printed line against `sqlite3`, and takes every byte, page read and row shown from those files and traces.
- One running example, vet.db, from the question to the cost; scan.db for the reals and the short rows.
- The code adds more lines than the chapter's guide of about 300: 557 without comments or blank lines (the table in The code), against Lesson 4's 324. The column-list reader and SQLite's digits for reals are each needed for `SELECT *` to match `sqlite3`; a future split would put the 91 lines of Lesson 4 fixes in their own tag. For the author to decide.
- Known limits of the `DEFAULT` reader, recorded for Lesson 6's tokenizer and parser: `DEFAULT 1_000` (digit separators) reads as 1, where `sqlite3` prints 1000; `DEFAULT (5)` and hex numbers are refused when a row needs them.
- Lesson 2's quote mode (`.rows`) still prints reals with C's `%.20g`, which differs from `sqlite3`'s `%!.20g` for values like 0.1 (above, in The code). Left as tagged at `minisql-02`; a later lesson could switch it to `real_text(…, 20)`.
- Status set to draft; the author decides when it is complete.
- Carried over from the Lesson 4 review (the code at `minisql-04` stays as tagged); all four fixed at `minisql-05` and tested in `tests/lesson-05.sh`:
  - Fixed: a table whose name starts with a digit (`2x`) could not be looked up: a digit-first argument was always a page number. `sqlite3` finds it. Names are now looked up as names; an all-digit argument is still a page number.
  - Fixed: match `sqlite3`'s schema checks and messages: "malformed database schema (X) - …"; a rootpage beyond the file ("invalid rootpage"); a table named like an index ("there is already an index named X"; an index named like a table is accepted by `sqlite3` too, so the outline's "index named like a table" was the other way round); duplicate names in different case ("table X already exists"); a BLOB `sql` is now accepted.
  - Fixed: the `btree.c` comment on an empty interior page 1 named only a shrinking schema; it also happens as the schema grows (many.db at 43 tables).
  - Fixed: a failed `copy()` of `sql` (out of memory only) turned the row into an "automatic index"; it is now reported as "out of memory".

## Topic

[Databases](../../topics/databases/index.md)
