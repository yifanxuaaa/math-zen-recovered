---
id: "note-building-sqlite-02-varints-and-records"
type: "note"
title: "Varints and the Record Format"
primary_topic: "building-sqlite"
status: "planned"
origin: "new"
tags: []
---

# Varints and the Record Format

> Building a SQLite, lesson 2 of 18 (Reading a database file). A placeholder: what the lesson will cover.

## Prerequisites

- [The Database File: Header and Pages](../building-sqlite-01-file-and-pages/index.md)

## Writing

<!-- recovered:start -->
### Goal

Decode any row of the test database into its values, the same values `sqlite3` returns.

### The idea

- **Varint** (variable-length integer): a whole number stored in 1 to 9 bytes, so small numbers take few bytes. Each of the first 8 bytes carries 7 bits of the number, and its top bit says "another byte follows"; a 9th byte, if reached, carries 8 bits. A number of b bits takes ⌈b/7⌉ bytes up to 8 bytes (56 bits), and 9 beyond that. A negative integer has its top bit set, so it always takes 9 bytes. It is never ambiguous: the top bits alone say where it ends.
- **Record**: how a row is stored. A header first (its own length as a varint, then one serial type per column), then the column values back to back, with no separators.
- **Serial type**: a small number that says a value's type and size: 0 is NULL, 1 to 6 are big-endian integers of 1, 2, 3, 4, 6 or 8 bytes, 7 is an 8-byte float, 8 and 9 are the constants 0 and 1 with no bytes at all, and from 12 on, even numbers are blobs and odd numbers are text, with the length in the number.
- **Getting column j**: add up the sizes of the first j serial types to find where its value starts. The header's varints can only be read in order, so this costs O(j + L_j) for a value of L_j bytes.

**Picture:** Type a number and watch it split into 7-bit groups, each byte's top bit lighting up when another byte follows; then Step through a real row of the test database: the header length, each serial type and the value it points to, highlighted byte by byte. It moves only when you press Play, and replays a real minisql run.

Builds on: [Variable-Length Codes](../variable-length-codes/index.md), [Numbers in Bytes](../numbers-in-bytes/index.md), [Floating-Point Numbers](../floating-point-numbers/index.md).

### The code

Adds `src/record.c`. The code blocks come from the tag `minisql-02`: the lines this lesson adds to `minisql-01` are marked, and numbered notes give the reason for each step.

### Cost

| Operation · case | Page reads | Page writes | CPU time | RAM |
| --- | --- | --- | --- | --- |
| Decode one varint · worst | 0 | 0 | O(1): at most 9 bytes | O(1) |
| Get column j of a record · exact | 0 (the page is in memory) | 0 | O(j + L_j) | O(1), or O(L_j) to copy text |
| Decode a whole row of k columns · exact | 0 (the page is in memory) | 0 | O(k + L) | O(k) values, plus O(L) if copied |

Nothing here touches the disk: the time is the byte-by-byte walk over the header, so a column far to the right costs more than one near the left.

Measured: to be filled from `bench/results.csv` when the lesson is written.

### How SQLite does it

`util.c`, `sqlite3GetVarint`; `vdbeaux.c`, `sqlite3VdbeSerialGet`.

Reading: File format: "Record Format".

### Checks

- Tests: `tests/lesson-02.sh` runs the same input through minisql and `sqlite3` and compares the output.
- Timing: `make bench`, compared with `sqlite3` on the same file, and the predicted page reads beside the measured ones.
<!-- recovered:end -->

## Items to Recheck

- Placeholder. Nothing is written yet; the lesson outline is a proposal.

## Topic

[Databases](../../topics/databases/index.md)
