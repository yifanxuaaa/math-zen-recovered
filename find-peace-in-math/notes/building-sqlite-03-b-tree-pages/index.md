---
id: "note-building-sqlite-03-b-tree-pages"
type: "note"
title: "B-Tree Pages: Cells, Leaves and Interior Pages"
primary_topic: "building-sqlite"
status: "draft"
origin: "new"
tags: []
---

# B-Tree Pages: Cells, Leaves and Interior Pages

> Building a SQLite, lesson 3 of 18 (Reading a database file): how a table bigger than a page is kept as a tree of pages, and how minisql walks that tree to print, count and draw the rows of a whole table.

## Prerequisites

- [Varints and the Record Format](../building-sqlite-02-varints-and-records/index.md)

## Writing

<!-- recovered:start -->
### Goal

In [Lesson 2](../building-sqlite-02-varints-and-records/index.md), pets.db held three pets and all of them fitted on page 2. Now give it 1,600 pets, and give one of them, rowid 700, a 10,000-byte photo. A page still holds 4,096 bytes. Where do the rows go, and how does a reader find all of them, in order?

The test script `tests/fixtures/make.sh` builds this pets.db with `sqlite3`: Lesson 2's Rex, Tom and Pip, then 1,597 generated pets, with a fourth column, photo, that is NULL except for row 700. `sqlite3 -cmd '.mode quote' pets.db 'SELECT rowid, * FROM pets'` prints its 1,600 rows, and `SELECT count(*)` says 1600.

The goal of this lesson is three commands that read the same file:

```text title=Terminal
$ ./minisql pets.db .count 2
1600
$ ./minisql pets.db .rows 2          # the same 1,600 lines as sqlite3, photo and all
$ ./minisql pets.db .tree 2
page 2: interior, 7 cells, children 3 4 5 6 9 10 11 12
  page 3: leaf, 222 cells
  page 4: leaf, 215 cells
  page 5: leaf, 216 cells
  page 6: leaf, 118 cells
  page 9: leaf, 215 cells
  page 10: leaf, 215 cells
  page 11: leaf, 215 cells
  page 12: leaf, 184 cells
```

The 2 is the table's root page, where its tree starts: the first table made in a file starts on page 2 (without auto-vacuum). ([Lesson 4](../building-sqlite-04-schema-table/index.md) finds it by name.) `.tree` shows the shape: one page on top that points to eight pages below, which hold the rows. The rest of this page is about that shape.

### The idea

<a id="find"></a>
**Try it yourself first:** pets.db has 12 pages. Before looking at SQLite's answer, try to find the row with rowid 300 the obvious ways, and count the page reads. Pick a way and a row, and Step:

![The 12 pages of pets.db in file order: page 1 holds the schema, page 2 the root of table pets, pages 3 to 6 and 9 to 12 its leaves, and pages 7 and 8 the overflow pages of row 700, extra pages that hold the part of its photo that does not fit in a leaf.](assets/find.svg)

Reading every page works, but can cost a read of every page of the table: on big.db, the 45 MB test file of [Lesson 1](../building-sqlite-01-file-and-pages/index.md), 11,140 reads to find one row. Working out the page fails twice: pages hold different numbers of rows (page 6 holds only 118, because the photo takes room), and pages are not in order in the file (pages 7 and 8, between two leaves, are **overflow pages**: they hold the rest of the photo, which does not fit in a leaf). A reader cannot compute where a row is. It has to be told.

<a id="directory"></a>
**A page of directions:** so SQLite keeps a page that tells. Page 2, the **root**, holds no rows. It holds the page numbers of the eight pages that do, and between each two, a rowid that separates them. To find row 300, read the root, see that 300 is at most 437, the largest rowid on page 4, and read page 4. Two reads, for any of the 1,600 rows.

A page that points to other pages is an **interior page**; a page that holds rows is a **leaf**. Together they make a tree of pages, a **B+ tree**: every row is in a leaf, interior pages only direct the search ([B-Trees](../b-trees/index.md#b-plus-tree)). A page can point to hundreds of pages, so the tree is wide and shallow: each of big.db's 400,000 rows is on a path of three pages, root included ([how tall it gets](../b-trees/index.md#height-bound)). One search costs one page read per level, and pages are what a disk reads ([The External-Memory Model, search](../external-memory-model/index.md#search)).

<a id="anatomy"></a>
**Inside a page:** both kinds of page are laid out the same way. A small **header** at the front says what kind of page it is and how many cells it holds (a **cell** is one entry: a row on a leaf, a page number and a rowid on an interior page). Right after the header comes the **cell pointer array**, one 2-byte offset per cell, in rowid order. The cells themselves are written from the end of the page backwards. The free space is the gap in the middle, and it shrinks from both sides. Step through three real pages of pets.db:

![Page 3 of pets.db drawn as 8 rows of 512 bytes: an 8-byte header, 222 cell pointers (444 bytes) right after it, 12 free bytes, then 222 cells from byte 464 to the end of the usable space, and 12 reserved bytes.](assets/anatomy.svg)

Why the indirection? The pointers can be kept in rowid order while the cells sit wherever there was room. Inserting a row in the middle moves a few 2-byte pointers, not the rows. And the reader still gets cell i in one step: read pointer i, jump.

<details>
<summary>The header, byte by byte</summary>

| Bytes | The page header | Page 3 (a leaf) | Page 2 (the root) |
| --- | --- | --- | --- |
| 0 | the page type: `0d` table leaf, `05` table interior | `0d` | `05` |
| 1–2 | the first free block, left when rows are deleted (0: none) | `00 00` | `00 00` |
| 3–4 | the number of cells | `00 de` = 222 | `00 07` = 7 |
| 5–6 | where the cell content starts | `01 d0` = 464 | `0f ca` = 4,042 |
| 7 | free bytes too small to reuse, "fragments" | `00` | `00` |
| 8–11 | interior pages only: the **right-most child** | | `00 00 00 0c` = page 12 |

Two more types, `02` and `0a`, are the interior and leaf pages of an **index**, a second tree kept for lookups by value. This lesson reads tables only; [Lesson 8](../building-sqlite-08-index-lookup/index.md) reads indexes.

</details>

<a id="cells"></a>
**Leaf cells and interior cells:** a leaf cell is Lesson 2's: the payload size and the rowid as varints ([Variable-Length Codes](../variable-length-codes/index.md#sqlite-varint)), then the record. An interior cell is shorter: a 4-byte **left child** page number, then a rowid as a varint, the **divider**. The root's first cell is the 6 bytes `00 00 00 03 81 5e`: child page 3, rowid 222. Every row in the left child has a rowid at most its divider; rows beyond the last divider are in the right-most child, page 12. So an interior page with c cells has c + 1 children.

<a id="walk"></a>
**Walking the whole tree:** to print every row, a reader must visit every leaf, left to right. minisql walks the tree with a **cursor**: a stack with one frame per level, each holding a page and which of its children to visit next. Push the root. Then, again and again: if the page on top has a child left, read that child and push it; if not, pop it. A leaf has no children, so it is popped as soon as its rows are printed. Play the real run of `.rows 2`:

![The table pets as a tree: the root, page 2, with 8 child page numbers, above the 8 leaves in two rows of four with their rowids; beside page 6, the two overflow pages of row 700's photo. Below, the cursor's stack and the rows printed so far.](assets/walk.svg)

Each page of the tree is read exactly once, so the trace has 9 tree-page reads, plus the 2 overflow pages of the photo. Because children are visited left to right and every row of a left child has a smaller rowid, the rows come out in rowid order without any sorting. The stack never holds more than h pages, where h is the height: 2 here, 3 on big.db.

<a id="count"></a>
**Counting without reading rows:** `SELECT count(*)` does not need the rows, only how many there are. A leaf's header already says that, in bytes 3–4. So `.count` walks the same tree, reads each page once, and adds up two bytes per leaf; it decodes no cell and never touches an overflow page:

![For each of the 8 leaves of pets.db, its cell count in bytes 3–4 (00 de, 00 d7, ...) that .count adds up, beside a bar of the cells .rows decodes. Below, the totals: page reads, cells decoded, rows.](assets/count.svg)

It still reads every page of the tree: the count of a leaf is written nowhere but in that leaf. `sqlite3` counts the same way (see [How SQLite does it](#how-sqlite-does-it)).

<a id="overflow"></a>
**A row too big for its page:** the photo row has a payload of 10,014 bytes, more than a page. Its cell keeps the first part on the leaf and ends with the number of an **overflow page**; each overflow page starts with the number of the next one (0 on the last) and holds U − 4 payload bytes, where U = 4,084 is the page's usable size (4,096 less 12 reserved bytes; [Lesson 1](../building-sqlite-01-file-and-pages/index.md)). How much stays on the leaf is fixed by the file format: just enough that the rest fills whole overflow pages, when that fits. Move L, or pick a preset, and Step:

![Row 700 of pets.db, payload L = 10,014 bytes: X = U − 35 = 4,049, M = 487, K = M + (L − M) mod (U − 4) = 1,854. So 1,854 bytes stay in the cell on page 6, which ends with page number 7; page 7 holds 4,080 bytes and points to page 8, which holds the last 4,080 and points to 0.](assets/overflow.svg)

<details>
<summary>The three numbers: X, M and K</summary>

- **X = U − 35** is the most a leaf cell keeps: nearly the whole page, less a few bytes for the page header, the cell pointer and the cell's own numbers. A payload of X bytes or less stays whole.
- **M = (U − 12) · 32 / 255 − 23** (integer division) is the least a spilling cell keeps, about an eighth of the page: 487 bytes here.
- **K = M + (L − M) mod (U − 4)** is the amount that makes the spilled part a whole number of overflow pages. If K ≤ X the cell keeps K, else M.

</details>

For the photo, the leaf keeps 1,854 bytes and the other 8,160 fill pages 7 and 8 exactly. Reading the row costs two more page reads, one after another: page 8's number is in page 7.

### The code

The lesson adds `src/btree.c` (128 lines) and its header, and the commands `.rows`, `.count` and `.tree` in `src/main.c`, all three walking the tree with the same function. Its loop is the cursor from [The idea](#walk):

```c file=src/btree.c tag=minisql-03 lines=62-71
@62 Visit the root, already read and pushed by `push` (below). The visitor is what differs between the commands: print the rows, add up the counts, or print the shape.
@64 The frame on top of the stack: a page, its type and cell count from the header, and `next`, the child to visit next.
@65 A leaf has no children, and an interior page whose `next` has passed the right-most child has no more: either way it is done.
@66 Pop it. The frame below is its parent, whose `next` already points past it.
@69 Otherwise read the next child and push it. `btree_child` returns the left child of cell `next`, or the right-most child (header bytes 8–11) when `next` equals the cell count.
@70 Visit the child as soon as it is pushed, before its own children: so pages are visited top down and left to right, and the leaves in rowid order.
```

`push` reads one page into the frame above the top, and checks everything a damaged file could get wrong before the page is used:

```c file=src/btree.c tag=minisql-03 lines=29-48
@31 The guards, together. A page that points back up the tree makes the stack grow at every turn, so the depth limit of 20, SQLite's too, is what stops a cycle. A page number outside 1 to M does not exist. And a walk never reads more pages than the file has: that stops a damaged tree that reaches the same pages through two parents, which could otherwise cost up to f²⁰ reads. (The comment in the code still says "a cycle" for this line; Lesson 4 corrects it.)
@34 Each level keeps its own page buffer, allocated once: memory is at most h pages.
@35 One read per page pushed, the whole page (Lesson 1's `page_read`).
@39 Page 1 starts with the 100-byte file header, so its b-tree header starts at byte 100.
@41 Bytes 3–4, the cell count: all that `.count` will need.
@43 The trace line `{"op":"page",...}` that the pictures replay.
@45 The pointer array must fit in the page: then every pointer read later is inside the buffer. A failed check is "database disk image is malformed", as in `sqlite3`.
@46 SQLite refuses an empty page below the root too (`moveToChild`).
```

`.count` is the visitor that adds up bytes 3–4 of the leaves, which `push` has already read:

```c file=src/main.c tag=minisql-03 lines=49-54
@52 One addition per leaf. No cell pointer is followed, and no varint is decoded.
```

`.rows` instead decodes each cell of a leaf (`btree_row`, lines 112–128) and prints it with Lesson 2's `record_print`.

<details>
<summary>Finding cell i, and reading a payload that overflows</summary>

Cell i is one lookup in the pointer array, checked against the page before it is used:

```c file=src/btree.c tag=minisql-03 lines=13-26
@15 The pointer array starts right after the header: 8 bytes on a leaf, 12 on an interior page.
@17 A cell must start after the pointer array and before U: a pointer that says otherwise is malformed.
@22 Child number `cells` is the right-most child, from header bytes 8–11.
@25 An interior cell starts with its 4-byte left child. The divider after it is not needed to walk the whole tree; Lesson 8 uses it to find one row.
```

When a payload overflows, the bytes kept on the page come from the file format's rule:

```c file=src/btree.c tag=minisql-03 lines=78-84
@79 X = U − 35: 4,049 on pets.db. Anything at most that stays whole.
@81 M = 487 on pets.db. The multiplication is done before the division, in whole numbers, exactly as the format writes it.
@82 K = 1,854 for the photo.
```

and the rest is copied from the chain, one overflow page at a time, into a buffer the cursor keeps for that:

```c file=src/btree.c tag=minisql-03 lines=100-107
@100 The payload size says when to stop, not the chain. A damaged chain that loops back to an earlier page cannot make this loop run forever.
@101 The next page must exist: page 0 before the payload is complete, or a page past the end of the file, is malformed.
@103 A full page holds U − 4 bytes after its 4-byte next-page number; the last one may hold less.
@106 The next page's number is in this page, so the chain is read one page after another.
```

</details>

Everything else (the guards on a root that is not a table, `.tree`'s printing, the cursor structures in `src/btree.h`) is in the tag `minisql-03`:

```sh title=Terminal
git checkout minisql-03
cd minisql && make && make test
./minisql "$TMPDIR/minisql/fixtures/pets.db" .tree 2
```

### Cost

In the table, "exact" means the count is the true number, not a bound ([Big-O and Cost, exact counts](../big-o-and-cost/index.md#exact)). With N rows, M pages in the file, page size P, usable size U, r rows per leaf, fan-out f (children per interior page), height h (pages on a path from the root to a leaf), c cells on a page and L payload bytes:

| Operation · case | Page reads | Page writes | CPU time | RAM |
| --- | --- | --- | --- | --- |
| find cell i in a page · exact | 0 (the page is in memory) | 0 | O(1): one 2-byte pointer | O(1) beyond the page |
| walk all rows (`.rows`) · exact | every tree page once, about (N/r)(1 + 1/(f − 1)), plus each overflow page once: 9 + 2 on pets.db, 11,140 on big.db | 0 | O(N + total payload bytes) | O(h·P + L): h page buffers, one overflow buffer, the largest payload |
| count rows from headers (`.count`) · exact | every tree page once, no overflow page: 9 on pets.db, 11,140 on big.db | 0 | O(N/r): two bytes per leaf, one child pointer per leaf in the pages above, plus (N/r)·P bytes copied by the reads | O(h·P): h page buffers |
| read a payload of L bytes with overflow · exact | ⌈(L − local)/(U − 4)⌉ more, one after another, where local is K or M: 2 for the photo | 0 | O(L) | O(L + P) |

Both walks read each page of the tree once, in tree order, which is close to file order in a file `sqlite3` has just built (pets.db's leaves are pages 3 to 6 and 9 to 12, with the photo's pages 7 and 8 between them). So they cost about a scan of the table's pages ([The External-Memory Model, scan](../external-memory-model/index.md#scan)): on a cold disk the page reads dominate. With the file in the operating system's cache, as below, what dominates is the work per row, which `.count` does not do ([Big-O and Cost](../big-o-and-cost/index.md)).

![big.db as a tree: the root, page 2, with 28 children; 28 interior pages with 11,111 children in all; 11,111 leaves holding 400,000 rows, about 36 each. 11,140 tree pages in all.](assets/bigtree.svg)

**Measured**, from `make bench`:

| Workload | minisql: time, peak RAM | sqlite3: time, peak RAM | reads predicted → measured |
| --- | --- | --- | --- |
| process start only | 3.34 ms, 1,408 KiB | 4.72 ms, 1,840 KiB | 0 → 0 |
| `.count 2`, pets.db: 1,600 rows, 49,152 bytes | 2.71 ms, 1,456 KiB | 4.35 ms, 2,784 KiB | 10 (100 B + 9 pages) → 10, 36,964 B |
| `.rows 2`, pets.db | 3.78 ms, 1,536 KiB | 6.15 ms, 2,976 KiB | 12 (100 B + 9 + 2 overflow pages) → 12, 45,156 B |
| `.count 2`, big.db: 400,000 rows, 45,633,536 bytes | 9.55 ms, 1,440 KiB | 15.61 ms, 11,488 KiB | 11,141 (100 B + 11,140 pages) → 11,141, 45,629,540 B |
| `.rows 2`, big.db | 106.63 ms, 1,504 KiB | 145.10 ms, 11,568 KiB | 11,141 → 11,141, 45,629,540 B |

Apple M3 Max, 36 GiB, macOS 26.4.1, Apple clang 16.0.0 with -O2, sqlite3 3.51.0 (Apple build), tag `minisql-03`. Median of 51 runs, wall time including process start; peak RSS of one run (`/usr/bin/time -l`); warm OS cache. `sqlite3` ran `SELECT count(*) FROM t` and the quote-mode `SELECT rowid, * FROM t`; both programs wrote to /dev/null.

What the numbers say:

- **Counting is cheap, but not free.** On big.db, `.count` reads 45 MB and takes 6 to 7 ms more than the process-start row: the cost of copying 11,140 pages out of the operating system's cache. It is ten times faster than `.rows`, which reads the very same pages, because it neither decodes nor prints a row. pets.db is too small to show anything: its times are within a millisecond of the process-start row.
- **minisql keeps less in memory.** It holds h + 1 pages at most, so its peak stays at 1.4 MiB. `sqlite3` keeps the pages it reads in its page cache, 2,000 pages in this build (`PRAGMA cache_size`), and grows to 11 MiB ([Lesson 9](../building-sqlite-09-pager-and-page-cache/index.md)).

<details>
<summary>Where the time of .rows goes, and the one change made for speed</summary>

`.rows` on big.db spends about 100 ms printing 400,000 rows, 46 MB of text. The first version printed each character with `putchar`, and a profile (macOS `sample`) showed most of the time spent locking and unlocking standard output, once per character. minisql has one thread, so `print_value` in `record.c` now uses `putchar_unlocked`, which made `.rows` several times faster. `sqlite3` also parses and plans the SQL, which minisql has no need to do yet.

</details>

### How SQLite does it

All in `btree.c`, version 3.51.0:

- **The cursor.** A `BtCursor` keeps the same stack as minisql: `apPage[]` and `aiIdx[]`, a page and a cell index per level, at most `BTCURSOR_MAX_DEPTH` = 20 levels. `moveToRoot` loads the root; `moveToChild` pushes a child, and refuses one too deep, with no cells, or of the other kind of tree (table or index) as corrupt.
- **The next row.** `sqlite3BtreeNext` is an iterator: it hands out one row per call. It moves to the next cell of the leaf; past the last, it calls `moveToParent` until a parent has a child left, then `moveToLeftmost` goes down it. The order of pages is the same as minisql's walk; [Lesson 5](../building-sqlite-05-full-table-scan/index.md) turns the walk into such an iterator.
- **count(\*).** The counting is one opcode, `OP_Count` in `vdbe.c` (`EXPLAIN` shows it between `OpenRead` and `ResultRow`), which calls `sqlite3BtreeCount`: a loop that runs once per page of the tree, "not including overflow pages", and adds `nCell` on each leaf. Like `.count`, it reads every page and decodes no cell.

Reading: "B-tree Pages" and "Cell Payload Overflow Pages" in the SQLite file format, sqlite.org/fileformat2.html.

<details>
<summary>More: cells, overflow, faster counts and damaged pages</summary>

- **Cells.** `btreeParseCellPtr` reads the payload size and the rowid with the varint code written out inline, and `btreePayloadToLocal` gives the local size with `maxLocal` (X), `minLocal` (M) and `surplus` (K). `lockBtree` sets `maxLeaf = usableSize - 35` and `minLeaf = (usableSize-12)*32/255 - 23` when it opens the file.
- **Overflow.** `accessPayload` follows the chain and calls a page number past the end of the file corrupt, as minisql does.
- `isSimpleCount` in `select.c` recognizes `SELECT count(*) FROM t` with nothing else in it. If the table has an index whose entries are smaller than its rows, `OP_Count` counts that index instead: the same number of entries on fewer pages.
- `accessPayload` remembers the page numbers of a row's overflow chain in `aOverflow[]`, so reading the same row again, or a column further in, can jump to the right page. With `SQLITE_DIRECT_OVERFLOW_READ`, it reads overflow pages straight into the caller's buffer, skipping the page cache.
- `getAndInitPage` refuses a page number larger than the file; `btreeInitPage` refuses a cell count above `MX_CELL`, (P − 8)/6, the most cells a page can hold.
- SQLite does not check every cell pointer by default: `findCell` masks the offset with `maskPage`, so it always lands inside the page buffer, and a bad pointer gives a bad cell that later checks catch. `PRAGMA cell_size_check = ON` makes it check each pointer when it loads a page, as minisql always does. The test file badcell.db shows the difference.
- An interior root page with no cells is allowed only on page 1 (`moveToRoot`): on any other page `sqlite3` calls it malformed. minisql at `minisql-03` does not refuse it yet (it walks the right-most child and counts its rows); Lesson 4 adds the check.

</details>

### Checks

`tests/lesson-03.sh`, run by `make test`, compares minisql with `sqlite3` on databases that `sqlite3` built (`tests/fixtures/make.sh`). It passes at tag `minisql-03`, and so do the tests of Lessons 1 and 2.

- **Same output.** On 15 tables, `.rows` prints what `sqlite3 -cmd '.mode quote'` prints for `SELECT rowid, * FROM t`, `.count` what `SELECT count(*)` prints, and `.tree` the pages that `dbstat` lists (`sqlite3`'s table that lists every page of the file), with the same depths, cell counts and children.
- **Each page once.** Predicted: `.count` and `.tree` read the header and every tree page once, in the order of the walk, and no overflow page; `.rows` reads every overflow page once as well. Measured by the trace: exactly so on all 15, from 1 page to big.db's 11,140, and `.count` decodes no cell.
- **Overflow at the edges.** At page sizes 512, 4,096 and 65,536, a payload of exactly X stays on its page, one of X + 1 spills onto one overflow page, and chains of 2 and 3 pages read back byte for byte.
- **Refusals.** An index root, a page that is not a b-tree page, a page number past the end, and three damaged copies of pets.db each fail with their own message; for the damaged ones `sqlite3` fails too, after printing the same rows.

<details>
<summary>The databases and refusals in detail</summary>

- **pets.db**, the lesson's example (above), and its schema table, `.rows 1` on page 1.
- **big.db**: 400,000 rows of (x, 100 hex digits), 3 levels, 11,140 tree pages.
- **spill512.db, spill4096.db, spill65536.db**: rows (n, n random bytes or n hex digits), with n from X − 12 to X + 2 and then in steps up to 3P, so the local part is sometimes K and sometimes M. Random bytes make a misplaced byte show in the output.
- **overflow.db** (Lesson 2's refusal, a 5,003-byte row on two overflow pages) and **freelist.db** (a table in a file with free pages, which the walk never reads).
- Lesson 2's seven one-page tables, whose output and two reads are unchanged.
- **Refusals**: index.db, whose page 3 is an index (`page 3 is an index b-tree page (type 0x0a): minisql reads table b-trees only`); page 7 of pets.db, an overflow page (`page 7 is not a b-tree page: its type byte is 0x00`); page 13 of pets.db (`no page 13: the file has pages 1 to 12`).
- **dbstat**, `sqlite3`'s table that lists every page with its tree, path, type and cell count, gives the expected `.tree` output and the pages each command must read.
- **Damaged copies of pets.db**, each "database disk image is malformed" for both programs: badchild.db, the root's right-most child changed to page 65,535; badchain.db, page 7's next-page number changed to 65,535, so both print rows 1 to 699 and stop at the photo; badcell.db, a cell pointer of page 3 changed to 65,535, which `sqlite3` catches with `PRAGMA cell_size_check = ON`. `.count` still counts 1,600 on the last two, as `sqlite3` does: it reads neither the chain nor the cells.
- Lesson 2's test had refused big.db and overflow.db; those two refusals were removed from `tests/lesson-02.sh` at this tag, since Lesson 3 reads both.
- Outside the tests, 1,500 copies of pets.db with random bytes changed ran through all three commands on the debug build: each finished with rows or a message, never a crash or a hang.

</details>

### Where it is used

- [The Schema Table](../building-sqlite-04-schema-table/index.md): the root page of each table is written in the schema, itself a table on page 1 walked the same way.
- [A Full Table Scan](../building-sqlite-05-full-table-scan/index.md): the walk becomes a cursor that hands out one row at a time.
- [Looking Up Rows with an Index](../building-sqlite-08-index-lookup/index.md): following the dividers from the root to one leaf, and index pages.
- [Splitting Pages](../building-sqlite-11-splitting-pages/index.md): how the tree gets its second level when a leaf fills up.
<!-- recovered:end -->

## Items to Recheck

- Written by Claude from the SQLite file format and SQLite's own source, checked on 23 November 2026 against `btreeParseCellPtr`, `btreePayloadToLocal`, `lockBtree`, `getAndInitPage`, `btreeInitPage`, `moveToRoot`, `moveToChild`, `moveToParent`, `sqlite3BtreeNext`, `sqlite3BtreeCount`, `accessPayload` and `findCell` in `btree.c`, `BTCURSOR_MAX_DEPTH` and `MX_CELL` in `btreeInt.h`, `OP_Count` in `vdbe.c` and `isSimpleCount` in `select.c` at version 3.51.0. Not reviewed by the author yet.
- The pictures are drawn by `math-zen/tools/figures/building-sqlite-03-b-tree-pages.py`. It builds minisql and the test databases from the tag `minisql-03` in a temporary folder, checks that minisql prints the same rows and count as `sqlite3`, and takes every byte, page read and printed line shown from those files and runs.
- One running example, pets.db of Lesson 2 grown to 1,600 rows with one photo, from the question to the cost.
- Status set to draft; the author decides when it is complete.

## Topic

[Databases](../../topics/databases/index.md)
