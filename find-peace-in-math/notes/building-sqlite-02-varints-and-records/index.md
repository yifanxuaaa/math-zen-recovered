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

A row like ('Rex', 'dog', 3) is three values of different kinds and sizes. How do you store it in bytes so that a reader can find each value again?

Make a table of three pets and ask `sqlite3` for its rows:

```text title=Terminal
$ sqlite3 pets.db "CREATE TABLE pets(name, kind, age); INSERT INTO pets VALUES ('Rex','dog',3), ('Tom','cat',NULL), ('Pip, Jr.','bird',2);"
$ sqlite3 -cmd '.mode quote' pets.db 'SELECT rowid, * FROM pets'
1,'Rex','dog',3
2,'Tom','cat',NULL
3,'Pip, Jr.','bird',2
```

Tom's age is unknown: NULL is SQL's "no value". Every row also gets a whole-number key, its **rowid**: 1, 2, 3. Quote mode puts text in quotes, so each line shows exactly what is stored.

The goal of this lesson is for `./minisql pets.db .rows 2` to print the same three lines, character for character. The rows are on page 2 because page 1 holds the list of tables ([Lesson 4](../building-sqlite-04-schema-table/index.md) reads it), and a table this small fits on one page.

### The idea

<a id="layouts"></a>
**Try it yourself first:** before looking at SQLite's answer, try the obvious ones on the three pets. Pick a layout and Step through a reader trying to get the values back:

![The three pets rows glued together with nothing between values: Rex's row is the bytes R e x d o g 03, Tom's row is T o m c a t, and Pip's row is P i p , space J r . b i r d 02, 26 bytes in all.](assets/layout.svg)

All three fail for the same reason. For each value, a reader needs two facts: what kind of value it is, and how many bytes it takes. Glue keeps neither, fixed width pays for both with wasted bytes, and commas break as soon as a value contains a comma.

<a id="header"></a>
**Write the kinds and lengths first:** so write those two facts down. Put a small **header** in front of the row, one entry per column: "text, 3 bytes", "text, 3 bytes", "an integer, 1 byte". The values follow back to back, with nothing between them. A reader reads the header first and knows the layout of the whole row before it touches a value. A NULL needs only its header entry and no value bytes.

<a id="varints"></a>
**But lengths cost bytes:** each header entry is a number. As a fixed 8-byte number, Rex's header would take 24 bytes to describe 7 bytes of values; as a single byte, no text could be longer than 255 bytes.

![Rex's row with three kinds of length in front: as 8-byte numbers the header is 24 bytes before 7 bytes of values; as single bytes it is 3 bytes, but no text could be longer than 255 bytes; as varints, as pets.db stores it, it is 3 bytes, 13 13 01, with room for any length.](assets/lengths.svg)

SQLite stores these numbers as **varints**, variable-length integers: each byte holds 7 bits of the number, and its top bit says whether another byte follows. A number up to 127 takes one byte, and almost every number in a header is that small. Type a number, or pick one, and Step:

![The number 300 in binary, 100101100, cut into the 7-bit groups 0000010 and 0101100, which become the bytes 82 and 2c: the first has its top bit set because another byte follows.](assets/varint.svg)

A reader finds the end of a varint by itself: it stops at the first byte whose top bit is 0. So varints can sit back to back with nothing between them. [Variable-Length Codes](../variable-length-codes/index.md#sqlite-varint) has the rest: why this works (a [prefix-free code](../variable-length-codes/index.md#prefix-free)), the 9-byte longest form, and negative numbers.

<a id="record"></a>
**The record:** SQLite stores a row as a **record**, a header of varints and then the values. Each header entry is a **serial type**, one number that gives both the kind and the length. The pets need only three:

| Serial type | The value | Value bytes |
| --- | --- | --- |
| 0 | NULL | 0 |
| 1 | an integer that fits in 1 byte | 1 |
| 13 + 2n, an odd number | text of n bytes | n |

So 'Rex' is text of 3 bytes, serial type 13 + 2 · 3 = 19, `13` in hex. One more number finishes the header: it starts with its own size, counting that first byte, so that the reader knows where the values begin. Build the three records:

![The record of Rex's row: the header 04 13 13 01, then the values 52 65 78 (Rex), 64 6f 67 (dog) and 03, 11 bytes in all. Each serial type is linked to the value it describes.](assets/record.svg)

Rex's row is the 11 bytes `04 13 13 01 52 65 78 64 6f 67 03`: 4 of header, 7 of values. Tom's NULL costs one header byte, `00`, and nothing else. Every number in these headers is below 128, so each varint is one byte.

<details>
<summary>Every serial type, and the other kinds of values</summary>

| Serial type | The value | Value bytes |
| --- | --- | --- |
| 0 | NULL | 0 |
| 1, 2, 3, 4 | an integer of 1, 2, 3 or 4 bytes | 1, 2, 3, 4 |
| 5 | an integer of 6 bytes | 6 |
| 6 | an integer of 8 bytes | 8 |
| 7 | a floating-point number, a double | 8 |
| 8 | the integer 0 | 0 |
| 9 | the integer 1 | 0 |
| 10, 11 | reserved: never in a valid file | none |
| N ≥ 12, even | a blob (raw bytes) of (N − 12)/2 bytes | (N − 12)/2 |
| N ≥ 13, odd | text of (N − 13)/2 bytes | (N − 13)/2 |

- **Integers** take the fewest of 1, 2, 3, 4, 6 or 8 bytes that hold them, most significant byte first ([byte order](../numbers-in-bytes/index.md#byte-order)), in [two's complement](../numbers-in-bytes/index.md#twos-complement). So −32,769 is the three bytes `ff 7f ff`. To widen it to a 64-bit `int64_t`, minisql fills the missing bytes with copies of the sign bit: [sign extension](../numbers-in-bytes/index.md#sign-extension).
- **0 and 1** are so common that types 8 and 9 store them with no value bytes at all.
- **Doubles** are 8 bytes, most significant first ([Floating-Point Numbers](../floating-point-numbers/index.md)).
- **Blobs** use the even numbers from 12 and print in hex, as `X'cafe'`.
- **Text** lengths count bytes, not characters: text is UTF-8, where a character takes one to four bytes ([UTF-8](../variable-length-codes/index.md#utf8)). minisql refuses a database whose text is stored as UTF-16.

</details>

<a id="cell"></a>
**A row on the page, the cell:** on the page, each record is wrapped in a **cell** with two more varints in front: the record's size in bytes (SQLite calls the record the payload) and the rowid. Read each pets cell back, byte by byte, the way minisql does:

![The cell of rowid 1 on page 2 of pets.db, 0b 01 04 13 13 01 52 65 78 64 6f 67 03, coloured part by part: record size 11, rowid 1, header size 4, then the serial types 19, 19 and 1 with the values 'Rex', 'dog' and 3, ending with the line 1,'Rex','dog',3.](assets/cell.svg)

<a id="page"></a>
**Finding the cells on page 2:** minisql reads page 2 in one read, then needs three things from it: byte 0, the page type (`0d` for a page that holds rows); bytes 3–4, the number of cells; and from byte 8, one 2-byte pointer per cell, the offset where that cell starts. The cells themselves are written from the end of the page backwards. Step through the real page:

![Page 2 of pets.db, 4,096 bytes: bytes 0 to 13 hold the page type 0d, the cell count 3 and three cell pointers, 4,071, 4,059 and 4,040; the three cells sit at the end of the page, before 12 reserved bytes.](assets/page.svg)

The rest of the page header, and tables too big for one page, come in [Lesson 3](../building-sqlite-03-b-tree-pages/index.md).

### The code

The lesson adds `src/record.c` and the command `.rows` in `src/main.c`. Four pieces carry the idea, in the order above. A varint is read 7 bits at a time:

```c file=src/record.c tag=minisql-02 lines=8-18
@11 The varint must end before `end`, the end of the page or of the record, so a damaged file cannot make the loop read past the buffer. It returns 0 then.
@12 Shift what we have up by 7 bits and add this byte's low 7 bits, `p[i] & 0x7f`.
@13 Top bit clear: this is the last byte. `13` stops here at once; `82 2c` takes two rounds. The return value is the varint's length, so the caller knows where the next thing starts.
@16 The ninth byte has no flag and keeps all 8 bits ([Variable-Length Codes](../variable-length-codes/index.md#sqlite-varint) says why).
```

The size of a value comes from its serial type: a table for the small types, one rule for text and blobs:

```c file=src/record.c tag=minisql-02 lines=20-26
@22 Types 0 to 11, from the table in [The idea](#record): NULL takes 0 bytes, a 1-byte integer 1, and so on.
@25 From 12 on, text and blobs: the division drops the last bit, so the type 19 of 'Rex' gives (19 − 12)/2 = 3.
```

`record_print` walks the header and the values together, with one pointer in each:

```c file=src/record.c tag=minisql-02 lines=79-98
@82 The header size, a varint that counts itself: `04` for Rex.
@83 A header longer than the record, or shorter than its own size field, means a damaged file. `sqlite3` calls that "database disk image is malformed", and so does minisql.
@84 The serial types start right after the header size: byte 1 of Rex's record, `13`.
@85 The values start right after the header: byte 4, `52`, the R of Rex.
@91 The serial type gives the size of the value.
@94 `print_value` (lines 56–77) prints it by kind: NULL, an integer, or text in quotes.
@95 The next value starts where this one ends, so the whole row costs one pass.
```

`.rows` finds each cell on the page and reads its two varints before handing the record to `record_print`:

```c file=src/main.c tag=minisql-02 lines=42-54
@42 Bytes 3–4 of the page: the number of cells, 3 for pets.db, read with Lesson 1's `get2`.
@45 Cell pointer i, 2 bytes from byte 8: 4,071, 4,059 and 4,040.
@49 The record size, `0b` = 11 for Rex.
@52 The rowid, `01`; what follows is the record.
```

Everything else, printing each kind of value (with sign extension in `get_int` and doubles in `get_real`), refusing what this lesson cannot read yet and reading the page, is in the tag `minisql-02`:

```sh title=Terminal
git checkout minisql-02
cd minisql && make && make test
./minisql path/to/pets.db .rows 2
```

### Cost

**Getting one column:** the header gives sizes, not positions. To read Pip's age, a reader walks the header from the left and adds up the sizes of the values before it:

![The record of Pip's row: a header of 4 bytes, 04 1d 15 01, and the values 'Pip, Jr.' (8 bytes), 'bird' (4) and 2 (1). To find column age, the serial types of name, kind and age are read and two sizes added: age starts at byte 4 + 8 + 4 = 16.](assets/column.svg)

So column j costs j + 1 serial types read. Printing a whole row needs every column anyway, so minisql walks the header and the values once, left to right. With k columns in a row, L bytes of payload and r rows on the page:

| Operation · case | Page reads | Page writes | CPU time | RAM |
| --- | --- | --- | --- | --- |
| find column j of a record · exact | 0 (the page is in memory) | 0 | O(j) serial types read, plus the size of value j to use it | O(1) |
| decode a row of k columns and L payload bytes · exact | 0 (the page is in memory) | 0 | O(k + L) | O(1): each value is printed as it is decoded |
| `.rows` on a page of r rows · exact | 1 read of 100 B, then 1 page read of P bytes | 0 | O(r + P): each cell pointer and each cell byte once | O(P): one page buffer |

None of it depends on the size of the file: only the page asked for is read. Decoding is so cheap that starting the process is all that shows in the timings ([Big-O and Cost](../big-o-and-cost/index.md)).

**Measured**, from `make bench`:

| Workload | minisql: time, peak RAM | sqlite3: time, peak RAM | reads predicted → measured |
| --- | --- | --- | --- |
| process start only | 3.92 ms, 1,408 KiB | 6.18 ms, 1,840 KiB | 0 → 0 |
| `.rows 2`, values.db: 3 rows, 8,192 bytes | 3.87 ms, 1,424 KiB | 6.65 ms, 2,768 KiB | 2 reads, 100 B + 4,096 B → 2 reads, 4,196 B |
| `.rows 2`, full.db: 149 rows filling page 2, 8,192 bytes | 3.73 ms, 1,424 KiB | 7.07 ms, 2,768 KiB | 2 reads, 100 B + 4,096 B → 2 reads, 4,196 B |

Apple M3 Max, 36 GiB, macOS 26.4.1, Apple clang 16.0.0 with -O2, sqlite3 3.51.0 (Apple build), tag `minisql-02`. Median of 51 runs, wall time including process start; peak RSS of one run (`/usr/bin/time -l`); warm OS cache. values.db and full.db are test databases like pets.db, with 3 rows and with 149 rows that fill page 2: both take the same time, within the cost of starting the process.

### How SQLite does it

- **Varints.** `sqlite3GetVarint` in `util.c` has no loop: it is written out byte by byte, and the macro `getVarint32` in `sqliteInt.h` reads the common one-byte case inline.
- **Serial types.** `sqlite3VdbeSerialTypeLen` in `vdbeaux.c` looks sizes up in a table, `sqlite3SmallTypeSizes[]`, and uses `(serial_type-12)/2` beyond it, as `serial_size` does.
- **Columns.** The `OP_Column` opcode in `vdbe.c` parses a header only as far as the column it wants and keeps the offsets it found (`aOffset[]`), so reading a row's columns from left to right costs O(k + L), like minisql's single walk.
- **Cells.** `btreeParseCellPtr` in `btree.c` reads the two varints at the start of a cell, the record size and the rowid.

Reading: "Record Format" and "B-tree Pages" in the SQLite file format, sqlite.org/fileformat2.html.

<details>
<summary>More: fast paths, damaged pages, and printing doubles</summary>

- `sqlite3PutVarint` writes one- and two-byte varints directly. Its reader does not mask each byte's top bit; it shifts whole bytes in and cancels the known top bits at the end with one constant.
- SQLite's reader takes no end pointer. Each page buffer is followed by a few bytes whose top bit is clear (`pcache1.c` explains why), so a varint that runs off a damaged page stops within a few bytes. minisql checks against `end` instead.
- `sqlite3VdbeSerialGet` sign-extends with casts, as in `THREE_BYTE_INT(x)` in `vdbeInt.h`. It reads types 10 and 11 as NULL rather than refusing them, and a stored NaN as NULL.
- When `OP_Column` has parsed a whole header, it checks that the values end exactly at the end of the record. That is why `sqlite3` calls the test file reserved.db malformed.
- Quote mode in the shell (`shell.c.in`) prints a double with SQLite's own `"%!.20g"`, whose digits come from `sqlite3FpDecode` in `util.c`, at most 18 or 19 significant digits. C's `"%.20g"`, which minisql uses, gives the exact digits instead. The two agree when the exact value has at most 18 digits, as for 1.5 or 1e+22, but not for 3.14. minisql adds the point that `sqlite3` always shows, as in `2.0`. Text with control characters is printed by `sqlite3` as `unistr('…')`, which minisql does not do.

</details>

### Checks

`tests/lesson-02.sh`, run by `make test`, compares minisql with `sqlite3` on databases that `sqlite3` built (`tests/fixtures/make.sh`). It passes at tag `minisql-02`, and so do Lesson 1's tests.

- **Same output.** On seven databases, `.rows 2` prints exactly what `sqlite3 -cmd '.mode quote' FILE 'SELECT rowid, * FROM t'` prints, and `.rows 1` matches the same query on the list of tables.
- **One page.** Each table fits on one page of rows: byte 0 of page 2 is `0x0d`, and SQLite's `dbstat` counts one page.
- **Two reads.** Predicted: the 100-byte header and one page. Measured by the trace: exactly those two reads on all seven databases, and one decoded cell per row.
- **Refusals.** A page that does not hold rows, a row too big for its page, a UTF-16 database, a reserved serial type, and a page number out of range each fail with their own message.

<details>
<summary>The databases and refusals in detail</summary>

- **values.db**: three rows that hold every kind of value, (42, 'hello', NULL), (−32,769, 'it''s', 1.5) and (0, x'cafe', 1) with rowid 300.
- **kinds.db**: one value per row, with every serial type, each integer width at both of its limits and one past them (from −1 and −129 to −140,737,488,355,329), the largest and smallest 8-byte integers, doubles, infinity, empty text and an empty blob, text with a quote, with a newline and with non-ASCII letters, and rowids of 300, 2³⁵, −1 and the largest rowid (varints of 2, 6, 9 and 9 bytes).
- **full.db**: 149 rows of four columns that fill page 2 to within 3 bytes.
- Four of Lesson 1's databases, with page sizes 4,096, 512 and 65,536 and an empty table.
- `.rows 1` reads page 1, whose page header starts at byte 100, after the file header.
- **Refusals**: big.db, whose page 2 is an interior page (type `0x05`, Lesson 3); overflow.db, one row of a 5,000-byte blob, a payload of 5,003 bytes where at most U − 35 = 4,049 fit on a page (the rest would go to overflow pages, Lesson 3); utf16.db; reserved.db, a record whose serial type was changed by hand from 1 to the reserved 10 (`sqlite3` refuses it too); and page numbers 3 and `x` of values.db.
- **Doubles.** Outside the tests, the `%.20g` rule was checked once against `sqlite3` on 16,204 doubles whose exact value has at most 18 significant digits: all were printed the same.

</details>

The pictures are drawn by `math-zen/tools/figures/building-sqlite-02-varints-and-records.py`. It makes pets.db with `sqlite3`, checks that the minisql built from the tag prints the same lines as `sqlite3` with two reads, and takes every byte shown from that file and that run.

### Where it is used

- [B-Tree Pages](../building-sqlite-03-b-tree-pages/index.md): the full page header, interior pages and overflow pages, the three things this lesson refuses or skips.
- [The Schema Table](../building-sqlite-04-schema-table/index.md): the schema is a table on page 1 whose rows are records like these; one column of each gives the page where a table starts.
- [Full Table Scan](../building-sqlite-05-full-table-scan/index.md): every row of a table of many pages, each decoded by the same walk over its record.
<!-- recovered:end -->

## Items to Recheck

- Written by Claude from the SQLite file format and SQLite's own source, checked on 23 November 2026 against `sqlite3GetVarint`, `sqlite3GetVarint32` and `sqlite3PutVarint` in `util.c`, `sqlite3VdbeSerialGet` and `sqlite3SmallTypeSizes` in `vdbeaux.c`, the integer macros in `vdbeInt.h`, `OP_Column` in `vdbe.c`, `btreeParseCellPtr` and `maxLeaf` in `btree.c`, the overread note in `pcache1.c`, and quote mode in `shell.c.in` and `sqlite3FpDecode` at version 3.51.0. Not reviewed by the author yet.
- Rebuilt on 23 November 2026 from the storyboard the author approved: one running example (pets.db), naive layouts first, then the header, varints, the record, the cell and the page. Sign extension, doubles, blobs and printing moved into folds or to the foundation notes.
- Status set to draft; the author decides when it is complete.

## Topic

[Databases](../../topics/databases/index.md)
