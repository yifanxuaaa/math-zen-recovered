---
id: "note-building-sqlite-01-file-and-pages"
type: "note"
title: "The Database File: Header and Pages"
primary_topic: "building-sqlite"
status: "draft"
origin: "new"
tags: []
---

# The Database File: Header and Pages

> Building a SQLite, lesson 1 of 18 (Reading a database file): what a SQLite file is made of, and the 100 bytes that describe it.

## Prerequisites

- Reading C, and a terminal with `sqlite3` (it comes with macOS).

## Writing

<!-- recovered:start -->
### Goal

A `.db` file is just bytes. How does a program find anything in it?

This lesson answers the first half of that question: how the file is cut into pages, and how its first 100 bytes, the header, say how to read the rest. By the end, minisql opens a real SQLite file and prints what its header says, exactly as SQLite's own tool does.

That tool is `sqlite3`, SQLite's command-line program. It comes with macOS (`/usr/bin/sqlite3`). Given a file and some SQL, it runs the SQL on that file and creates the file if it does not exist yet. Commands that start with a dot belong to the program rather than to SQL, and `.dbinfo` is one of them: it prints what the file's header says. Make a small database and look at it:

```text title=Terminal
$ sqlite3 test.db "create table t(a,b); insert into t values(1,'hello')"
$ wc -c < test.db
    8192
$ sqlite3 test.db .dbinfo
database page size:  4096
write format:        1
read format:         1
reserved bytes:      12
file change counter: 2
database page count: 2
freelist page count: 0
schema cookie:       1
schema format:       4
default cache size:  0
autovacuum top root: 0
incremental vacuum:  0
text encoding:       1 (utf8)
user version:        0
application id:      0
software version:    3051000
number of tables:    1
number of indexes:   0
number of triggers:  0
number of views:     0
schema size:         19
data version         2
```

One table with one row made a file of 8,192 bytes. The goal of this lesson is for `./minisql test.db .dbinfo` to print the first 16 of these lines, character for character. Those 16 are read straight from the header. The last six count the tables, indexes, triggers and views and give the size of the schema and a data version. They need the schema, the list of tables, which comes in Lesson 4.

The output above is from the `sqlite3` that comes with macOS 26 (version 3.51.0). A `sqlite3` from sqlite.org, Homebrew or a Linux distribution makes the same file with `reserved bytes: 0`, for a reason explained below. minisql prints whatever the file says, so it matches either one.

Symbols used across the chapter: N rows, M pages in the file, P the page size, U the usable bytes of a page. R, the reserved bytes, is needed only in this lesson.

### The idea

<a id="bytes"></a>
**The bytes:** `xxd` prints a file in hexadecimal. Each byte is two hex digits, `00` to `ff`, so `10` is 16 and `0c` is 12 ([Numbers in Bytes](../numbers-in-bytes/index.md) has the details). The left column is the offset of the line's first byte, also in hex: `00000010` is byte 16. The middle holds 16 bytes, and the right shows the same bytes as text, with a dot for any byte that is not a printable character.

```text title=Terminal
$ xxd -g 1 -l 100 test.db
00000000: 53 51 4c 69 74 65 20 66 6f 72 6d 61 74 20 33 00  SQLite format 3.
00000010: 10 00 01 01 0c 40 20 20 00 00 00 02 00 00 00 02  .....@  ........
00000020: 00 00 00 00 00 00 00 00 00 00 00 01 00 00 00 04  ................
00000030: 00 00 00 00 00 00 00 00 00 00 00 01 00 00 00 00  ................
00000040: 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00  ................
00000050: 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 02  ................
00000060: 00 2e 8d f8                                      ....
```

The first 16 bytes spell `SQLite format 3` and end in a zero byte. The rest are numbers: `10 00` at byte 16 is 4,096, the page size, and `0c` at byte 20 is 12, the reserved bytes. These 100 bytes are the header. Before reading it field by field, here is why the file needs one.

<a id="pages"></a>
**Why pages:** a program can read any range of bytes in a file, but first it has to know where the thing it wants starts. Suppose a table's rows were stored one after another. Rows have different lengths, so nothing says where row 37 starts: you read row 1 to learn where row 2 begins, then row 2, and so on. SQLite instead cuts the file into **pages**, all of the same size P. Pages are numbered from 1, and page p starts at byte

$$
\operatorname{start}(p) = (p - 1)\,P.
$$

Getting there is arithmetic, not a search. The picture uses a second database, `rows.db`, so that there are several pages to jump between. It has one table of 40 rows whose lengths differ, from 100 to 499 bytes; the command that makes it is under [Checks](#checks).

![Top: the 40 rows of table t in rows.db laid end to end, with row 37 marked. Bottom: rows.db as six pages of 4,096 bytes. Page 1 holds the header and the schema, page 2 is the interior page of table t, and pages 3 to 6 are its leaves, each with the rows it holds.](assets/pages.svg)

The pages of a real file have roles, which the picture names from SQLite's own `dbstat` table. Page 1 starts with the header and then holds the schema. The rows of table t sit in leaf pages, and an interior page (page 2) says which leaf holds which rows. Lesson 3 reads these B-tree pages. In this lesson only their position matters.

Three choices make the arithmetic work:

- **All pages are the same size.** If sizes varied, you would need a list of where each page starts, and you would have to read that list first.
- **A page is what gets read, written and cached.** Disks and the operating system already move data in fixed-size blocks, so reading a whole page costs about the same as reading a few bytes of it ([The External-Memory Model](../external-memory-model/index.md#blocks)). P is a power of two from 512 to 65,536 bytes (4,096 by default), and every later lesson counts its cost in pages.
- **Numbering starts at 1.** A page that refers to another page stores its number, and 0 is kept to mean "no page".

The file then holds a whole number of pages, so M = file size / P. test.db is 8,192 / 4,096 = 2 pages, and rows.db is 24,576 / 4,096 = 6.

<a id="reserved"></a>
**Reserved bytes:** the last step of the picture shows that every page ends in R **reserved bytes**. SQLite leaves them alone, so that a build of SQLite can keep its own data on every page, for example a checksum or encryption data. The `sqlite3` that comes with macOS reserves R = 12, and Apple does not say what for. Builds from sqlite.org reserve none. What is left is the **usable size** U = P − R, here 4,096 − 12 = 4,084. From here on the space in a page is always U, never P. Pages still start at (p − 1) · P.

<a id="header"></a>
**Why a header:** to find page 2 a program needs P, and P is written in the file itself. So the file starts with a **header**: 100 bytes at the start of page 1 that describe the whole file. Its first 16 bytes, the magic string, answer an earlier question: is this a SQLite file at all? After them, every field has a fixed offset and width, so a program reads the header once and knows how to read everything else.

<a id="byte-order"></a>
**Byte order:** a number wider than one byte can be stored with its most significant byte first (**big-endian**) or last (**little-endian**). SQLite always stores big-endian ([Numbers in Bytes](../numbers-in-bytes/index.md) explains both orders). A Mac stores its own numbers little-endian, Apple silicon and Intel alike. So copying the four bytes at offset 96 into a `uint32_t` with `memcpy` gives the wrong number. minisql builds each number from its bytes with shifts, which gives the same answer on any machine:

![The four bytes 00 2e 8d f8 at offsets 96 to 99, shifted one at a time into a 32-bit number, read big-endian as 3,051,000 or little-endian as 4,170,001,920.](assets/endian.svg)

The page size has two bytes, so it can hold 0 to 65,535 ([Numbers in Bytes](../numbers-in-bytes/index.md)). The largest page size, 65,536, needs a third byte, so the file stores it as 1 (`00 01`). Every other size is stored as itself.

<a id="fields"></a>
**The fields:** the header has 22 fields. The tables below sort them by what they are for and give the values in test.db. Choose a byte in the decode picture under [The code](#the-code) to see the same thing in the bytes.

*How to read the file.*

| Offset (bytes) | Field | In plain words | test.db |
| --- | --- | --- | --- |
| 0 (16) | Magic string | the 15 characters `SQLite format 3` and a zero byte | ✓ |
| 16 (2) | Page size | P, the size of every page; 1 means 65,536 | 4,096 |
| 18 (1) | Write format | how changes are saved: 1 with a rollback journal (Lesson 14), 2 with a write-ahead log (Lesson 16) | 1 |
| 19 (1) | Read format | the same two choices; a program that does not know this value must refuse the file | 1 |
| 20 (1) | Reserved bytes | R, unused space at the end of every page | 12 |
| 21 (3) | Payload fractions | how much of one row may stay on its page before the rest spills onto overflow pages (Lesson 3); always 64, 32, 32 | 64, 32, 32 |
| 56 (4) | Text encoding | how text is stored: 1 UTF-8, 2 UTF-16 little-endian, 3 UTF-16 big-endian | 1 |

*Size and changes.*

| Offset (bytes) | Field | In plain words | test.db |
| --- | --- | --- | --- |
| 24 (4) | File change counter | goes up by one each time a program commits a change to the file | 2 |
| 28 (4) | Page count | the number of pages, as the last writer saw it; trusted only by the rule below | 2 |
| 92 (4) | Version-valid-for | the change counter when the page count and the version were last written | 2 |
| 96 (4) | SQLite version | the SQLite that last wrote the file: 3051000 is 3.51.0 | 3051000 |

*Things later lessons need.*

| Offset (bytes) | Field | In plain words | test.db |
| --- | --- | --- | --- |
| 32 (4) | First freelist page | free pages are pages the file owns but no longer uses, kept for reuse (Lesson 10); this is the first of their list, 0 for none | 0 |
| 36 (4) | Freelist page count | how many free pages there are | 0 |
| 40 (4) | Schema cookie | the schema is the list of tables and indexes (Lesson 4); this number goes up each time it changes, so a program knows to read it again (Lesson 13) | 1 |
| 44 (4) | Schema format | which schema features the file may use, 1 to 4. Format 4 has existed since SQLite 3.3.0 (2006), but new files were made with 1 until 3.7.10 (2012) | 4 |
| 48 (4) | Default cache size | a suggested number of pages to keep in memory; 0 means the default | 0 |
| 52 (4) | Autovacuum top root | not 0 when the file shrinks itself after rows are deleted (autovacuum) | 0 |
| 64 (4) | Incremental vacuum | not 0 when that shrinking happens only on request | 0 |

*Free for applications.*

| Offset (bytes) | Field | In plain words | test.db |
| --- | --- | --- | --- |
| 60 (4) | User version | any number the application wants, for example the version of its own data | 0 |
| 68 (4) | Application id | a number an application may set to mark files as its own | 0 |
| 72 (20) | Reserved for expansion | kept zero for future versions | 0 |

<a id="page-count"></a>
**When to trust the page count:** the page count at offset 28 is only a copy of something the file already tells you: M = file size / P. SQLite before version 3.7.0 (2010) did not keep it up to date. Writers since then keep it, and to show that they did, they copy the change counter at 24 into offset 92. So a reader uses a rule:

<a id="page-count-rule"></a>
**Page count rule:** M is the page count at offset 28 if that count is not zero and offset 92 equals offset 24. Otherwise M = file size / P.

The picture replays five writes to one database, four by today's `sqlite3`. The fifth repeats the last write as an old writer would leave it: the counter at 24 goes up, but 28 and 92 keep their old values. No old SQLite was run for this. The two numbers were copied back by hand.

![A timeline of five writes to a database, with the change counter at offset 24, the page count at offset 28 and version-valid-for at offset 92 after each, and the file's pages below.](assets/trust.svg)

`.dbinfo` prints the raw number at offset 28, not the M that minisql trusts. On every file a current SQLite wrote they agree, so the Goal's 16 lines are unaffected.

<a id="valid-header"></a>
**A valid header:** before minisql trusts a header, it makes the checks SQLite makes, in this order:

1. the file is not empty (an empty file gets "unable to read database header");
2. it starts with the 15 characters `SQLite format 3` and a zero byte, 16 bytes in all;
3. all 100 header bytes are there;
4. the read format is at most 2;
5. the bytes at 21 to 23 are 64, 32 and 32;
6. P is a power of two and at least 512 (the test `(x & (x - 1)) == 0` is in [Numbers in Bytes](../numbers-in-bytes/index.md));
7. U is at least 480.

A file that fails a check gets the message `sqlite3` gives for it. The picture sends six of minisql's test files through the checks, with the messages both programs printed. It also shows the two steps before the first check, opening the file and reading it, so its numbers run to 9:

![The checks db_open makes, in order, with a test file stopped at the first check it fails and the message sqlite3 gives for it.](assets/checks.svg)

### The code

Two helpers read big-endian numbers. Every later lesson uses them.

```c file=src/bytes.h tag=minisql-01 lines=6-9
@6 The first byte is the high one. `p[0] << 8` is an `int`, which holds any 16-bit value, so no cast is needed.
@8 Without the cast, `p[0]` becomes an `int` before the shift, and shifting a byte of 0x80 or more left by 24 does not fit in an `int`: undefined behaviour in C. As a `uint32_t` it is fine.
```

Decoding is one line per field, at its offset:

```c file=src/file.c tag=minisql-01 lines=18-38
@20 1 means 65,536, the one page size that does not fit in two bytes.
@25 Kept as written; whether to trust it is decided when the file is opened.
@36 Not printed by `.dbinfo`; only used for the page count rule.
```

The picture runs `decode` on test.db. Step through it to see each line read its bytes and fill a line of `.dbinfo`, or choose a byte to see its field:

![The 100 bytes of test.db's header, 16 to a row, each coloured by the field it belongs to.](assets/header.svg)

Opening a file reads the header once, then checks it in the order `sqlite3` does:

```c file=src/file.c tag=minisql-01 lines=40-71
@46 To `sqlite3` an empty file is an empty database, with no header to show.
@50 The only read: up to 100 bytes at offset 0, whatever the size of the file.
@52 It starts like a database but is cut short.
@58 The payload fractions, 64, 32 and 32, written in octal.
@60 U = P − R.
@65 The page count rule: trusted only when it is not zero and offset 92 matches the change counter.
```

`main` opens the file and runs the command. The lines new in this lesson are marked; the rest was already in the empty project, `minisql-00`:

```c file=src/main.c tag=minisql-01 lines=28-49
```

`dbinfo` in the same file prints each field with `%-20s %u`, the format `sqlite3` uses, and `src/trace.c` writes a line for each read when `MINISQL_TRACE` is set. The whole lesson is the tag `minisql-01`:

```sh title=Terminal
git checkout minisql-01
cd minisql && make && make test
```

### Cost

| Operation · case | Page reads | Page writes | CPU time | RAM |
| --- | --- | --- | --- | --- |
| open (read and check the header) · exact | 1 read of 100 B, no page read | 0 | O(1) | O(1), a 100-byte buffer |
| M, U and start(p) · exact | 0 | 0 | O(1) | O(1) |
| `.dbinfo` output · exact | 0 | 0 | O(1) | O(1) |

None of these depends on the size of the file ([Big-O and Cost](../big-o-and-cost/index.md)). What dominates in practice is starting the process. The one read comes from the operating system's file cache when the file was used recently, not from the disk.

The trace shows it: `MINISQL_TRACE=1` prints a line for every read of the file, and opening a file of 8 KB or one of 45 MB reads the same 100 bytes.

![Two files drawn as bars of the same width, 8,192 bytes and 45,633,536 bytes, each opened with one read of its first 100 bytes.](assets/oneread.svg)

**Measured**, from `make bench`:

| Workload | minisql: time, peak RAM | sqlite3: time, peak RAM | reads predicted → measured |
| --- | --- | --- | --- |
| process start only | 3.55 ms, 1,408 KiB | 6.42 ms, 1,840 KiB | 0 → 0 |
| `.dbinfo`, basic.db: 8,192 bytes (2 pages) | 3.87 ms, 1,424 KiB | 7.80 ms, 2,816 KiB | 1 read of 100 B → 1 read of 100 B |
| `.dbinfo`, big.db: 45,633,536 bytes (11,141 pages) | 4.08 ms, 1,424 KiB | 6.79 ms, 2,848 KiB | 1 read of 100 B → 1 read of 100 B |

Apple M3 Max, 36 GiB, macOS 26.4.1, Apple clang 16.0.0 with -O2, sqlite3 3.51.0 (Apple build), tag `minisql-01`. Median of 51 runs, wall time including process start; peak RSS of one run (`/usr/bin/time -l`); warm OS cache. The first row only starts each program (`minisql` with no arguments, which prints its usage, and `sqlite3 -version`): it is the cost to subtract from the rows below it. `sqlite3` also reads the schema to count tables, so these times say little about speed yet. They put the measurement in place for the lessons where speed matters.

### How SQLite does it

SQLite reads the header in `lockBtree` in `btree.c`, the first time a database is used. It makes the same checks as minisql: the magic string, the payload fractions (`memcmp(&page1[21], "\100\040\040", 3)`), a power-of-two page size, and U ≥ 480. Three details are worth seeing:

- It decodes the page size in one expression, `(page1[16]<<8) | (page1[17]<<16)`. For a stored `10 00` that is 0x1000 = 4,096; for a stored `00 01` it is 1 << 16 = 65,536. The special case disappears into the arithmetic. The [byte order picture](#byte-order) steps through it.
- It applies the [page count rule](#page-count-rule) in the same function: when the count at 28 is zero, or bytes 24 and 92 differ, it takes the size of the file instead.
- A read format above 2 makes it refuse the file, but a write format above 2 only makes it read-only: a newer program may write in a way this one cannot, while still letting it read. minisql only reads so far, so it checks the read format alone.

The `.dbinfo` command is `shell_dbinfo_command` in the shell's source, `shell.c.in`. It reads the same 100 bytes and prints each field as stored, with `%-20s %u`, which is where the alignment of the output comes from, and why it shows the raw page count.

Reading: "The Database Header" in the SQLite file format, sqlite.org/fileformat2.html.

### Checks

`tests/lesson-01.sh`, run by `make test`, compares minisql with `sqlite3` on files that `sqlite3` itself built (`tests/fixtures/make.sh`). It passes at tag `minisql-01`.

- **Same output.** Eight databases: the default, page sizes 512 and 65,536, UTF-16 text, WAL mode, a set user version and application id, one with free pages, and big.db, the 45 MB file of 400,000 rows used for timing. minisql's output must equal the first 16 lines of `sqlite3`'s, exactly.
- **Same refusals.** An empty file, a text file, a database cut to 50 bytes, and one with an invalid page size. Both programs must exit with a failure. Their messages must be equal once a leading "error: " is removed from each: `sqlite3` writes "error: " before three of the four messages, but not before "unable to read database header" for the empty file.
- **One read.** The trace must show exactly one read, of 100 bytes at offset 0, on all eight databases. Predicted: one read of 100 bytes. Measured: the same, here and in `make bench`.
- **The page count.** minisql's M must equal the file size divided by P. All eight files were written by a current `sqlite3`, so the header's count agrees too.

The picture of pages uses rows.db, made by the same `sqlite3` with rows of 100 to 499 bytes:

```sh title=Terminal
sqlite3 rows.db "CREATE TABLE t(a, b); WITH RECURSIVE c(x) AS (SELECT 1 UNION ALL SELECT x + 1 FROM c WHERE x < 40) INSERT INTO t SELECT x, zeroblob(100 + (x * 73) % 400) FROM c;"
```

`WITH RECURSIVE` counts x from 1 to 40, and `zeroblob(n)` is a value of n zero bytes. The pictures are drawn by `math-zen/tools/figures/building-sqlite-01-file-and-pages.py`, which makes test.db and rows.db with `sqlite3` and replays real minisql traces.

The debug build adds undefined-behaviour checks. Address checks are off by default on this machine: the AddressSanitizer of Apple clang 16 does not start on macOS 26.

### Where it is used

- [B-Tree Pages](../building-sqlite-03-b-tree-pages/index.md): every page is read from start(p), and its cells fill at most U bytes.
- [The Pager and the Page Cache](../building-sqlite-09-pager-and-page-cache/index.md): the pager reads and writes whole pages at start(p).
<!-- recovered:end -->

## Items to Recheck

- Written by Claude from the SQLite file format and SQLite's own source, checked on 23 November 2026 against `lockBtree` in `btree.c` and `shell_dbinfo_command` in `shell.c.in`, and rewritten the same day after the author's feedback (more educational, more animation, cost as tables). Not reviewed by the author yet.
- Status set to draft; the author decides when it is complete.

## Topic

[Databases](../../topics/databases/index.md)
