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

By the end of this lesson minisql opens a database and prints what its header says, exactly as `sqlite3` does:

```text title=Terminal
$ ./minisql test.db .dbinfo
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
```

These are the first 16 lines of `sqlite3 test.db .dbinfo`, character for character. The lines after them count tables and indexes, which needs the schema (Lesson 4).

### The idea

<a id="pages"></a>
**Database file:** a sequence of N pages of P bytes each, numbered from 1. P is a power of two from 512 to 65,536. The last R bytes of every page are reserved, so a page can use U of its bytes. Page 1 begins with a 100-byte header that describes the whole file.

$$
\operatorname{start}(p) = (p-1)\,P, \qquad N = \frac{\text{file size}}{P}, \qquad U = P - R
$$

![A database file drawn as a row of six pages of 4,096 bytes. Page p starts at byte (p − 1) times 4,096. The first 100 bytes of page 1 are the header; the last 12 bytes of every page are reserved.](assets/pages.svg)

Everything later in the chapter stands on these three numbers. A B-tree page (Lesson 3) is found by its number p, read from byte start(p), and fills at most U of its bytes.

<a id="header"></a>
**Header:** the first 100 bytes of the file. Each field has a fixed offset and width, and numbers are big-endian: the most significant byte comes first. Choose a byte to see its field and how it decodes. The bytes are from a real database made by `sqlite3`.

![The 100 bytes of a header, 16 to a row, each coloured by the field it belongs to: the magic string, page size, formats, reserved bytes, change counter, page count and the rest.](assets/header.svg)

To see the same bytes in your own file: `xxd -l 100 test.db`. Three fields need a closer look.

**Page size, at offset 16.** Two bytes hold at most 65,535, so the largest page size, 65,536, is stored as 1. Every other size is stored as itself.

**The page count, at offset 28.** SQLite before version 3.7.0 (2010) did not keep it up to date. A program that does keep it also copies the change counter, at offset 24, to offset 92. So the count is trusted only when those two are equal; otherwise N is the file size divided by P.

**Reserved bytes, at offset 20.** Most descriptions of the format take R = 0. The `sqlite3` that comes with macOS writes R = 12, so a page of 4,096 bytes can use U = 4,084. From here on, the space in a page is always U, never P.

<a id="valid-header"></a>
**Valid header:** minisql trusts a header only if, as SQLite checks,

1. the file starts with the 16 bytes `SQLite format 3` and a zero byte;
2. the read format is at most 2;
3. the bytes at 21 to 23 are 64, 32 and 32;
4. P is a power of two and at least 512;
5. U is at least 480.

A file that fails gets the message `sqlite3` gives for it.

### The code

Two helpers read big-endian numbers. Every later lesson uses them.

```c file=src/bytes.h tag=minisql-01 lines=6-9
@6 The first byte is the high one: `p[0] << 8 | p[1]`.
```

Decoding is one line per field, at its offset:

```c file=src/file.c tag=minisql-01 lines=18-38
@20 1 means 65,536, the one page size that does not fit in two bytes.
@25 Kept as written; whether to trust it is decided when the file is opened.
```

Opening a file reads the header once, then checks it in the order `sqlite3` does, so a bad file gets the same message:

```c file=src/file.c tag=minisql-01 lines=40-71
@46 To `sqlite3` an empty file is an empty database, with no header to show.
@50 The only read: 100 bytes at offset 0, whatever the size of the file.
@52 It starts like a database but is cut short.
@58 The payload fractions, 64, 32 and 32, written in octal.
@60 U = P − R.
@65 The page count is trusted only when offset 92 matches the change counter.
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

Opening a database reads 100 bytes, once, at offset 0. That is O(1) time and memory, whatever the size of the file: the trace shows the same single read, `{"op":"read","offset":0,"bytes":100}`, for a file of 8 KB and one of 45 MB.

After that, N, U and start(p) are one arithmetic step each, so the position of any page is known without reading anything.

### How SQLite does it

SQLite reads the header in `lockBtree` in `btree.c`, the first time a database is used. It makes the same checks as minisql: the magic string, the payload fractions (`memcmp(&page1[21], "\100\040\040", 3)`), a power-of-two page size, and U ≥ 480. Two details are worth seeing:

- It decodes the page size in one expression, `(page1[16]<<8) | (page1[17]<<16)`. For a stored `10 00` that is 0x1000 = 4,096; for a stored `00 01` it is 1 << 16 = 65,536. The special case disappears into the arithmetic.
- A read format above 2 makes it refuse the file, but a write format above 2 only makes it read-only: a newer program may write in a way this one cannot, while still letting it read. minisql only reads so far, so it checks the read format alone.

The `.dbinfo` command is `shell_dbinfo_command` in the shell's source, `shell.c.in`. It reads the same 100 bytes and prints each field with `%-20s %u`, which is where the alignment of the output comes from.

Reading: "The Database Header" in the SQLite file format, sqlite.org/fileformat2.html.

### Checks

`tests/lesson-01.sh`, run by `make test`, compares minisql with `sqlite3` on files that `sqlite3` itself built:

- **Same output.** Eight databases: the default, page sizes 512 and 65,536, UTF-16 text, WAL mode, a set user version and application id, one with free pages, and the 45 MB timing file. The 16 lines must match exactly.
- **Same refusals.** An empty file, a text file, a database cut to 50 bytes, and one with an invalid page size. Both programs refuse each, with the same message.
- **One read.** The trace shows exactly one read, of 100 bytes at offset 0.
- **The page count.** minisql's N equals the file size divided by P.

The debug build adds undefined-behaviour checks. Address checks are off by default on this machine: the AddressSanitizer of Apple clang 16 does not start on macOS 26.

**Timing**, from `make bench` at tag `minisql-01`: the median of 51 runs, and the peak memory of one.

| Workload | minisql | sqlite3 | minisql reads |
| --- | --- | --- | --- |
| `.dbinfo`, 8 KB file | 3.53 ms, 1.4 MB | 5.95 ms, 2.8 MB | 1 read, 100 bytes |
| `.dbinfo`, 45 MB file | 3.33 ms, 1.4 MB | 6.28 ms, 2.8 MB | 1 read, 100 bytes |

Predicted: one read of 100 bytes for both files. Measured: the same. The times are mostly the cost of starting a process, and `sqlite3` also reads the schema to count tables, so this table says little about speed yet. It puts the measurement in place for the lessons where speed matters.

### Where it is used

- [B-Tree Pages](../building-sqlite-03-b-tree-pages/index.md): every page is read from start(p), and its cells fill at most U bytes.
- [The Pager and the Page Cache](../building-sqlite-09-pager-and-page-cache/index.md): the pager reads and writes whole pages at start(p).
<!-- recovered:end -->

## Items to Recheck

- Written by Claude from the SQLite file format and SQLite's own source, checked on 23 November 2026 against `lockBtree` in `btree.c` and `shell_dbinfo_command` in `shell.c.in`. Not reviewed by the author yet.
- Status set to draft; the author decides when it is complete.

## Topic

[Databases](../../topics/databases/index.md)
