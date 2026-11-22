---
id: "note-building-sqlite-02-varints-and-records"
type: "note"
title: "Varints and the Record Format"
primary_topic: "building-sqlite"
status: "draft"
origin: "new"
tags: []
---

# Varints and the Record Format

> Building a SQLite, lesson 2 of 18 (Reading a database file): how a row is stored as bytes, and how minisql reads the rows of a table that fits on one page.

## Prerequisites

- [The Database File: Header and Pages](../building-sqlite-01-file-and-pages/index.md)

## Writing

<!-- recovered:start -->
### Goal

A row like (42, 'hello', NULL) is three values of different types and sizes. How do you store it in bytes so that a reader can find each value again?

Make a table with three rows and ask `sqlite3` for them:

```text title=Terminal
$ sqlite3 values.db "CREATE TABLE t(a, b, c); INSERT INTO t VALUES (42, 'hello', NULL), (-32769, 'it''s', 1.5); INSERT INTO t(rowid, a, b, c) VALUES (300, 0, x'cafe', 1);"
$ sqlite3 -cmd '.mode quote' values.db 'SELECT rowid, * FROM t'
1,42,'hello',NULL
2,-32769,'it''s',1.5
300,0,X'cafe',1
```

Every row of a table has a whole-number key, its **rowid**: 1, 2, 3 and so on, unless the row is given one, as the third row was. `.mode quote` prints each value the way SQL would write it: text in single quotes with a quote inside doubled, a blob (raw bytes) as `X'…'` in hex, and NULL as `NULL`. Between them, these three rows hold every kind of value SQLite stores.

The goal of this lesson is for `./minisql values.db .rows 2` to print the same three lines, character for character.

Why page 2? A table's rows live in pages arranged as a B-tree. A small table fits on a single page, a **leaf**, and the first table made in a database starts on page 2, because page 1 holds the schema. So this lesson reads tables that fit on one leaf page, and reads only the few bytes of the page it needs to reach each row. [Lesson 3](../building-sqlite-03-b-tree-pages/index.md) explains the page layout properly and reads tables of any size; [Lesson 4](../building-sqlite-04-schema-table/index.md) finds a table's page number in the schema instead of being told it. Until then, minisql refuses three things with a clear message: a page that is not a table leaf, a row too large to fit on its page, and a database that stores its text as UTF-16.

Symbols: P the page size and U the usable bytes of a page, as in Lesson 1; k columns in a row, L payload bytes (the size of a stored row), r rows on a leaf page.

### The idea

<a id="lengths"></a>
**Lengths must be stored:** write the three values one after another, 42 as one byte (`2a`) and 'hello' as its five letters (`68 65 6c 6c 6f`), and NULL as nothing. The reader gets `2a 68 65 6c 6c 6f` and cannot tell where 42 ends, whether 'hello' is one value or two, or that a NULL was ever there. For each value it needs two facts: what kind of value it is, and how many bytes it takes.

There are two common answers. One is a separator between values, as in a CSV file; but then the separator may not appear inside a value without escaping, and to find the third value you read every byte of the first two. The other is to write each value's length in front of it. SQLite writes the lengths, and it writes all of them together at the front of the row, in a small **header**, so that a reader can learn the layout of the whole row before touching any value.

<a id="varints"></a>
**Small numbers should be small:** the header is made of numbers, and most of them are tiny (5 for 'hello'), while a few can be huge (a blob of a billion bytes). Eight bytes for each would cover every case, and would make the header of (42, 'hello', NULL) bigger than its values. So SQLite stores these numbers, and rowids too, as **varints** (variable-length integers): each byte holds 7 bits of the number, and its top bit says whether another byte follows. Type a number and Step through its encoding:

![The number 300 in binary, 100101100, cut into the 7-bit groups 0000010 and 0101100, which become the bytes 82 and 2c: the first has its top bit set because another byte follows.](assets/varint.svg)

A number that needs b bits takes about b/7 bytes:

| Bytes | Largest number |
| --- | --- |
| 1 | 127 |
| 2 | 16,383 |
| 3 | 2,097,151 |
| 4 | 268,435,455 |
| 5 | 34,359,738,367 |
| 6 | 4,398,046,511,103 |
| 7 | 562,949,953,421,311 |
| 8 | 72,057,594,037,927,935 (2⁵⁶ − 1) |
| 9 | every other 64-bit number, including every negative one |

Nine bytes is the limit: eight bytes of 7 bits give 56, and the ninth byte, which needs no "more follows" bit because nothing can follow it, adds all 8 of its bits, 64 in all. A negative rowid is stored as its 64-bit two's complement, whose top bit is 1, so it always takes nine bytes.

<a id="varint-end"></a>
**How a varint marks its end:** the reader never needs to be told how long a varint is. It reads bytes until one has its top bit clear (or until the ninth), and that byte is the last. No varint is the beginning of a longer one, so varints can be laid end to end with nothing between them and still be read back one by one ([Variable-Length Codes](../variable-length-codes/index.md#sqlite-varint) has the general idea, and UTF-8, which works the same way). The record header uses exactly that: varints back to back.

<a id="record"></a>
**The record:** a row is stored as a **record**: a header, then the values back to back. The header starts with its own size in bytes, as a varint that counts itself, and then holds one **serial type** per column, also as varints. A serial type is a small number that says both what kind of value a column holds and how many bytes it takes. The row (42, 'hello', NULL) is this record of 10 bytes:

```text
04 01 17 00 2a 68 65 6c 6c 6f
```

`04`: the header is 4 bytes, this one included. `01`: column a is a 1-byte integer. `17` (23): column b is text of (23 − 13)/2 = 5 bytes. `00`: column c is NULL and takes no bytes. Then the values: `2a` is 42, and `68 65 6c 6c 6f` is 'hello'. NULL has no bytes at all: its serial type says everything.

<a id="serial-types"></a>
**Serial types:**

| Serial type | The value | Bytes after the header |
| --- | --- | --- |
| 0 | NULL | 0 |
| 1, 2, 3, 4 | an integer of 1, 2, 3 or 4 bytes | 1, 2, 3, 4 |
| 5 | an integer of 6 bytes | 6 |
| 6 | an integer of 8 bytes | 8 |
| 7 | a floating-point number, a double | 8 |
| 8 | the integer 0 | 0 |
| 9 | the integer 1 | 0 |
| 10, 11 | reserved: never in a valid file | none |
| N ≥ 12, even | a blob of (N − 12)/2 bytes | (N − 12)/2 |
| N ≥ 13, odd | text of (N − 13)/2 bytes | (N − 13)/2 |

So the length of a blob or of a text is part of its serial type, and every other type has a fixed size. Types 8 and 9 exist because 0 and 1 are so common that storing even one byte for them is a waste; they appear in files whose schema format (Lesson 1) is 4, which is every file made since 2012.

<a id="integers"></a>
**Integers and sign extension:** an integer is stored in the fewest of 1, 2, 3, 4, 6 or 8 bytes that can hold it, big-endian ([byte order](../numbers-in-bytes/index.md#byte-order)) and in [two's complement](../numbers-in-bytes/index.md#twos-complement). One byte holds −128 to 127, two bytes −32,768 to 32,767, three bytes −8,388,608 to 8,388,607, and so on. So −32,769, the second row's first value, takes three bytes, `ff 7f ff`. To use it, minisql widens it to a 64-bit `int64_t`, and the five bytes it does not have must be copies of its sign bit: all ones for a negative number, all zeros for a positive one. That is [sign extension](../numbers-in-bytes/index.md#sign-extension):

![The three stored bytes ff 7f ff above a 64-bit integer whose top five bytes are filled with ff, giving −32,769; read without sign extension the same bytes would be 16,744,447.](assets/signext.svg)

<a id="reals"></a>
**Floating-point numbers:** serial type 7 is an IEEE 754 double, 8 bytes, stored big-endian like everything else ([Floating-Point Numbers](../floating-point-numbers/index.md) explains the bits). Reading one is a matter of putting the 8 bytes in the right order; printing it is harder. `sqlite3`'s quote mode prints a double with up to 20 significant digits, and minisql's `printf("%.20g")` gives the same digits whenever the exact value of the double has at most 18 of them, as for 1.5, −0.25, 2.0 or 1e+22. Most decimal fractions are not exact in binary: 3.14 is stored as 3.140000000000000124344978758…, which `sqlite3` prints as `3.140000000000000124` and minisql as `3.1400000000000001243`. The tests use only doubles of the first kind ([How SQLite does it](#how-sqlite-does-it) says where the difference comes from).

<a id="text"></a>
**Text and blobs:** both are runs of bytes whose length is in the serial type: even for a blob, odd for text. A blob is printed byte by byte in hex. Text is in the database's text encoding, which the header gives at offset 56 (Lesson 1). This lesson reads UTF-8 only, in which a character takes one to four bytes ([Variable-Length Codes](../variable-length-codes/index.md#utf8)), so the length counts bytes, not characters: 'héllo, π' is 8 characters and 10 bytes, serial type 13 + 2 · 10 = 33. A database whose text is UTF-16 is refused. When printing text, minisql doubles each quote inside it, as SQL does. It does not cover the one other change quote mode makes: text with control characters other than tab and newline is printed by `sqlite3` as `unistr('…')`.

<a id="page"></a>
**Where the rows are on page 2:** a page that holds rows is a list of **cells**, one per row. A table leaf cell is the row's **payload size** (the size of its record, as a varint), its rowid (a varint), then the record. The page starts with a small page header, and minisql reads three things from it: byte 0, the page type (`0x0d` for a table leaf); bytes 3–4, the number of cells; and from byte 8, a **cell pointer** per cell, 2 bytes each, giving the offset where that cell starts. The cells themselves are written from the end of the page backwards. On page 1 the same page header comes after the 100-byte file header, so it starts at byte 100. Step through the real page:

![Page 2 of values.db, 4,096 bytes: bytes 0 to 13 hold the page type 0d, the cell count 3 and three cell pointers, 4,072, 4,051 and 4,042; the three cells sit at the end of the page, before 12 reserved bytes.](assets/page.svg)

One more rule: a cell must fit on its page. A table leaf cell holds at most U − 35 bytes of payload (4,049 when U = 4,084); a larger row keeps part of itself on the page and the rest on **overflow pages**, which come in Lesson 3. minisql refuses such a row.

<a id="column-j"></a>
**Getting column j:** the header gives sizes, not positions. Column j's value starts at the header size plus the sizes of all the values before it, and those sizes are only known by reading the serial types before it, in order, because each is a varint and its length is known only once it has been read. So reaching column j means reading j + 1 serial types and adding j sizes: the cost grows with j. Choose a column of a wider row:

![The record of a row of eight columns: its header of nine bytes and its values drawn as wide as their sizes. To find column e, the serial types of columns a to e are read and four sizes are added, so column e starts at byte 23 of the record.](assets/column.svg)

The row is made by `sqlite3` from `CREATE TABLE t(a, b, c, d, e, f, g, h); INSERT INTO t VALUES (7, 'apple', NULL, 3.5, -300, x'beef', 'kiwi', 1);`. Printing a whole row needs every column anyway, so minisql walks the header and the values together, once, from left to right.

### The code

The lesson adds `src/record.c`: varints, serial types and records. A varint is read 7 bits at a time:

```c file=src/record.c tag=minisql-02 lines=8-18
@11 The varint must end before `end`, the end of the page or of the record it is in, so a damaged file cannot make the loop read past the buffer. It returns 0 then.
@12 Shift what we have up by 7 bits and add this byte's low 7 bits, `p[i] & 0x7f`.
@13 Top bit clear: this is the last byte. The return value is the varint's length, so the caller knows where the next thing starts.
@16 The ninth byte has no flag: all 8 of its bits are data. 8 · 7 + 8 = 64.
```

The sizes of the serial types are a table of twelve entries and one rule, and an integer of n bytes is widened to 64 bits:

```c file=src/record.c tag=minisql-02 lines=20-33
@22 Types 0 to 11, from the table in [The idea](#serial-types). 8 and 9 have size 0: the value is the type itself. 10 and 11 are refused before their size is asked for.
@25 From 12 on, the same expression gives the length of a blob (even) and of a text (odd): the division drops the last bit.
@30 Sign extension: when the first byte's top bit is set, start from all ones (`UINT64_MAX`); the shifts below then push the stored bytes in from the right. For 8 bytes, the ones are shifted out entirely.
@32 Turning a `uint64_t` above `INT64_MAX` into an `int64_t` gives the two's-complement value on every compiler minisql builds with.
```

A double is 8 bytes put in order, then copied into a `double`. Printing it adds a point where `sqlite3` would show one:

```c file=src/record.c tag=minisql-02 lines=35-54
@37 The same big-endian reading as Lesson 1's `get4`, twice: the high 4 bytes, then the low 4.
@39 `memcpy` reinterprets the 64 bits as a double, the one way C allows without undefined behaviour.
@47 `sqlite3` prints an infinite double as `Inf` or `-Inf`.
@48 SQLite prints −0.0 as 0.0. Assigning 0 drops the sign.
@53 `%.20g` prints 2.0 as `2` and 1e22 as `1e+22`; `sqlite3` always shows a point, `2.0` and `1.0e+22`.
```

Each value is printed by its serial type:

```c file=src/record.c tag=minisql-02 lines=56-77
@64 Types 8 and 9 are the integers 0 and 1, with no bytes to read.
@66 A blob prints as `X'…'`, two lowercase hex digits per byte, as `sqlite3` does.
@72 A quote inside text is written twice, the SQL way: `it's` becomes `'it''s'`.
```

`record_print` walks the header and the values together, with one pointer into each:

```c file=src/record.c tag=minisql-02 lines=79-98
@82 The header size, a varint that counts itself: for 04 the header is bytes 0 to 3.
@83 A header longer than the record, or shorter than its own size field, means a damaged file. `sqlite3` calls that "database disk image is malformed", and so does minisql.
@85 The values start right after the header.
@86 One serial type per column, until the header ends: a row of k columns has k serial types.
@92 A value that would run past the end of the record is refused too.
@95 The next value starts where this one ends: the sizes are added up as the walk goes, so the whole row costs one pass.
```

The command `.rows` reads one page and hands each cell's record to `record_print`. It lives in `main.c` for now; Lesson 3 moves the page into a B-tree module of its own. The picture after it steps through the cells of values.db as this loop decodes them:

```c file=src/main.c tag=minisql-02 lines=33-68
@37 On page 1 the page header comes after the 100-byte file header.
@38 Byte 0 is the page type. `0x0d` is a table leaf; anything else is refused, with the type in the message.
@42 Bytes 3–4: the number of cells, read with Lesson 1's `get2`.
@45 The cell pointers start at byte 8 of the page header, 2 bytes each.
@49 A cell starts with two varints: the payload size and the rowid.
@55 The most payload a table leaf cell keeps on its page is U − 35 bytes. More than that would continue on overflow pages, which minisql cannot read yet.
@61 With `MINISQL_TRACE` set, each decoded cell writes a line: the tests count them, and the pictures on this page replay them.
@62 The rowid first, then `record_print` adds `,value` for each column.
```

![The bytes of the cell of rowid 1 on page 2 of values.db, 0a 01 04 01 17 00 2a 68 65 6c 6c 6f, coloured part by part: payload size 10, rowid 1, header size 4, then the serial types 1, 23 and 0 with the values 42 and 'hello', ending with the line 1,42,'hello',NULL.](assets/cell.svg)

Reading the page is one call, at the page's place in the file:

```c file=src/file.c tag=minisql-02 lines=16-19
@18 start(p) = (p − 1) · P, from Lesson 1. One read of P bytes; the page is then decoded in memory.
```

```c file=src/main.c tag=minisql-02 lines=70-87
@75 The page number must be a page of the file, 1 to M.
@79 The text encoding from the header: 1 is UTF-8.
@81 One buffer of P bytes, freed before returning: the RAM of `.rows` is one page.
```

The whole lesson is the tag `minisql-02`:

```sh title=Terminal
git checkout minisql-02
cd minisql && make && make test
./minisql "$TMPDIR/minisql/fixtures/values.db" .rows 2
```

### Cost

| Operation · case | Page reads | Page writes | CPU time | RAM |
| --- | --- | --- | --- | --- |
| decode one varint · worst | 0 | 0 | O(1): at most 9 bytes | O(1) |
| find column j of a record · exact | 0 (the page is in memory) | 0 | O(j) serial types read, plus the size of value j to use it | O(1) |
| decode a row of k columns and L payload bytes · exact | 0 (the page is in memory) | 0 | O(k + L) | O(1): each value is printed as it is decoded |
| `.rows` on a leaf of r rows · exact | 1 read of 100 B, then 1 page read of P bytes | 0 | O(r + P): each cell pointer and each cell byte once | O(P): one page buffer |

All of it is linear in the bytes looked at ([Big-O and Cost](../big-o-and-cost/index.md)), and none of it depends on the size of the file: only the page asked for is read. Decoding is so cheap that starting the process and the two reads, which come from the operating system's file cache, are all that shows in the timings.

**Measured**, from `make bench`:

| Workload | minisql: time, peak RAM | sqlite3: time, peak RAM | reads predicted → measured |
| --- | --- | --- | --- |
| process start only | 3.92 ms, 1,408 KiB | 6.18 ms, 1,840 KiB | 0 → 0 |
| `.rows 2`, values.db: 3 rows, 8,192 bytes | 3.87 ms, 1,424 KiB | 6.65 ms, 2,768 KiB | 2 reads, 100 B + 4,096 B → 2 reads, 4,196 B |
| `.rows 2`, full.db: 149 rows filling page 2, 8,192 bytes | 3.73 ms, 1,424 KiB | 7.07 ms, 2,768 KiB | 2 reads, 100 B + 4,096 B → 2 reads, 4,196 B |

Apple M3 Max, 36 GiB, macOS 26.4.1, Apple clang 16.0.0 with -O2, sqlite3 3.51.0 (Apple build), tag `minisql-02`. Median of 51 runs, wall time including process start; peak RSS of one run (`/usr/bin/time -l`); warm OS cache. The `sqlite3` column runs `sqlite3 -cmd '.mode quote' FILE 'SELECT rowid, * FROM t'`, which also reads the schema and compiles the query. The two minisql rows differ by less than the noise between runs: 3 rows and 149 rows take the same time, and both are within the cost of starting the process. Measuring the decoding itself needs a table of many pages, from Lesson 5 on.

### How SQLite does it

**Varints.** `sqlite3GetVarint` in `util.c` has no loop: it is written out byte by byte, eight nested `if`s deep. It does not mask off each byte's top bit; it shifts whole bytes in, `iKey = (iKey<<7) ^ x`, and cancels the top bits it knows are set at the end with one constant, such as `iKey ^= 0x4000` for a two-byte varint. Short varints are the common case (serial types, header sizes, small rowids), so they get fast paths: the macro `getVarint32` in `sqliteInt.h` reads a one-byte varint inline, `sqlite3GetVarint32` spells out the two- and three-byte cases, and `sqlite3PutVarint` writes one- and two-byte varints directly when `v<=0x7f` or `v<=0x3fff`. The nine-byte form is chosen by `v & (((u64)0xff000000)<<32)`: any of the top 8 bits set, so v ≥ 2⁵⁶.

SQLite's reader takes no end pointer. Instead, each page buffer in the page cache is followed by a small structure whose first bytes have their top bit clear (`pcache1.c` explains why), so a varint that runs off the end of a damaged page stops within a few bytes and reads nothing that matters. minisql checks against `end`.

**Serial types.** `sqlite3VdbeSerialTypeLen` in `vdbeaux.c` looks sizes up in `sqlite3SmallTypeSizes[]`, a table of the first 128 types, and uses `(serial_type-12)/2` beyond it. `sqlite3VdbeSerialGet` reads a value with one `case` per type. It sign-extends with casts rather than a starting value: `THREE_BYTE_INT(x)` in `vdbeInt.h` is `65536*(i8)((x)[0])|((x)[1]<<8)|(x)[2]`, where the cast of the first byte to a signed 8-bit integer carries the sign into the 64-bit result, and `SIX_BYTE_INT` combines a signed 2-byte high part with an unsigned 4-byte low part. Two differences from minisql: SQLite reads types 10 and 11 as NULL rather than refusing them (10 is an internal marker), and it reads a stored NaN as NULL.

**Columns.** The `OP_Column` opcode in `vdbe.c` reads column j of a row. It parses the header only as far as column j and keeps the offsets it found (`aOffset[]`, `nHdrParsed`), so that reading the columns of a row from left to right costs O(k + L) in all, like minisql's single walk. When it has parsed the whole header it also checks that the values end exactly at the end of the payload. That check is why `sqlite3` calls the test file `reserved.db` malformed: changing a serial type from 1 to 10 leaves one byte of the record unaccounted for.

**Cells.** `btreeParseCellPtr` in `btree.c` decodes the payload size and the rowid of a table leaf cell, with the varint loops written inline. The largest payload kept on a leaf is `pBt->maxLeaf = (u16)(pBt->usableSize - 35)`.

**Printing.** In the shell of 3.51.0 (`shell.c.in`), quote mode prints a double with `sqlite3_snprintf(50,z,"%!.20g", r)`, text with `output_quoted_string` (quotes doubled, control characters escaped inside `unistr('…')`) and a blob with `output_hex_blob`. SQLite's `printf` turns a double into decimal digits with its own routine, `sqlite3FpDecode` in `util.c`, which scales the number into a 64-bit integer of 18 or 19 digits and stops there. C's `printf` produces the exact digits instead. When the exact value has at most 18 digits the two agree; for 3.14 they differ in the last places.

Reading: "Record Format" and "B-tree Pages" in the SQLite file format, sqlite.org/fileformat2.html.

### Checks

`tests/lesson-02.sh`, run by `make test`, compares minisql with `sqlite3` on databases that `sqlite3` built (`tests/fixtures/make.sh`). It passes at tag `minisql-02`, and so do Lesson 1's tests.

- **Same output.** Seven databases: values.db from the Goal; kinds.db, one value per row, with every serial type, each integer width at both of its limits and one past them (from −1 and −129 to −140,737,488,355,329), the largest and smallest 8-byte integers, doubles, infinity, empty text and an empty blob, text with a quote, with a newline and with non-ASCII letters, and rowids of 300, 2³⁵, −1 and the largest rowid (varints of 2, 6, 9 and 9 bytes); full.db, 149 rows of four columns that fill page 2 to within 3 bytes; and four of Lesson 1's databases, with page sizes 4,096, 512 and 65,536 and an empty table. `.rows 2` must equal `sqlite3 -cmd '.mode quote' FILE 'SELECT rowid, * FROM t'`, and `.rows 1` must equal the same query on `sqlite_schema`, which tests page 1, whose page header starts at byte 100.
- **One leaf page.** On each of them, byte 0 of page 2 must be `0x0d` and SQLite's `dbstat` must count table t as one page.
- **Two reads.** The trace must show exactly a read of 100 bytes at offset 0 and a read of P bytes at offset P, and one decoded cell per row. Predicted: 2 reads, the header and one page. Measured: the same on all seven databases, and in `make bench`.
- **Refusals.** big.db, whose page 2 is an interior page (`0x05`); overflow.db, one row of a 5,000-byte blob, a payload of 5,003 bytes where at most 4,049 fit; utf16.db; reserved.db, a record whose serial type was changed by hand from 1 to the reserved 10 (`sqlite3` refuses it too); and page numbers 3 and `x` of values.db. Each must fail with its own message.
- **Doubles.** Outside the tests, the `%.20g` rule was checked once against `sqlite3` on 16,204 doubles whose exact value has at most 18 significant digits: all were printed the same.

The pictures are drawn by `math-zen/tools/figures/building-sqlite-02-varints-and-records.py`, which builds the fixtures with `make.sh`, makes the wide row with `sqlite3`, and replays the traces of the minisql binary built from the tag.

### Where it is used

- [B-Tree Pages](../building-sqlite-03-b-tree-pages/index.md): the full page header, interior pages and overflow pages, the three things this lesson refuses or skips.
- [The Schema Table](../building-sqlite-04-schema-table/index.md): the schema is a table on page 1 whose rows are records like these; one column of each gives the page where a table starts.
- [Full Table Scan](../building-sqlite-05-full-table-scan/index.md): every row of a table of many pages, each decoded by the same walk over its record.
<!-- recovered:end -->

## Items to Recheck

- Written by Claude from the SQLite file format and SQLite's own source, checked on 23 November 2026 against `sqlite3GetVarint`, `sqlite3GetVarint32` and `sqlite3PutVarint` in `util.c`, `sqlite3VdbeSerialGet` and `sqlite3SmallTypeSizes` in `vdbeaux.c`, the integer macros in `vdbeInt.h`, `OP_Column` in `vdbe.c`, `btreeParseCellPtr` and `maxLeaf` in `btree.c`, the overread note in `pcache1.c`, and quote mode in `shell.c.in` and `sqlite3FpDecode` at version 3.51.0. Not reviewed by the author yet.
- Status set to draft; the author decides when it is complete.

## Topic

[Databases](../../topics/databases/index.md)
