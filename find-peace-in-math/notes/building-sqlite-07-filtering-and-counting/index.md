---
id: "note-building-sqlite-07-filtering-and-counting"
type: "note"
title: "Filtering, Choosing Columns and Counting"
primary_topic: "building-sqlite"
status: "planned"
origin: "new"
tags: []
---

# Filtering, Choosing Columns and Counting

> Building a SQLite, lesson 7 of 18 (Queries). A placeholder: what the lesson will cover.

## Prerequisites

- [Tokenizing and Parsing a Little SQL](../building-sqlite-06-tokenizing-and-parsing/index.md)

## Writing

<!-- recovered:start -->
### Goal

`SELECT a, b FROM t WHERE ...` and `SELECT count(*)` give the same answers as `sqlite3`.

### The idea

- **Evaluating an expression**: the `WHERE` clause is a tree from Lesson 6. For each row the scan finds, minisql computes the tree from the leaves up, reading only the columns it names, and keeps the row when the result is true.
- **NULL**: a missing value. Comparing anything with NULL gives NULL ("unknown"), not false, and `WHERE` keeps a row only when the answer is true.
- **Comparing values of different types**: SQLite sorts NULL first, then numbers (integers and floats compared by their value), then text, then blobs. A column's declared type can first turn the text `'5'` into the number 5; the rules are in "Datatypes In SQLite".
- **`count(*)`**: one counter, increased for each row that passes.

**Picture:** A row's values flow up the expression tree of a real `WHERE` clause, each node lighting up with its value (true, false or NULL); rows that come out true are printed, and a counter ticks for `count(*)`. Step moves one node at a time. It moves only when you press Play, and replays a real minisql run.

Builds on: [Parsing and Evaluating Expressions](../parsing-expressions/index.md), [Binary Search and Sorted Keys](../binary-search/index.md), [Floating-Point Numbers](../floating-point-numbers/index.md), [Variable-Length Codes](../variable-length-codes/index.md).

### The code

Adds `src/exec.c` (expressions). The code blocks come from the tag `minisql-07`: the lines this lesson adds to `minisql-06` are marked, and numbered notes give the reason for each step.

### Cost

| Operation · case | Page reads | Page writes | CPU time | RAM |
| --- | --- | --- | --- | --- |
| Compare two values · worst | 0 | 0 | O(1) for numbers, O(length) for text and blobs | O(1) |
| `SELECT` columns `WHERE` an expression · exact | the scan's (N/r)(1 + 1/(f−1)) | 0 | O(N·e), plus decoding the columns used: O(j + L_j) each | O(h·P + e) |
| `count(*)` with a `WHERE` · exact | the scan's (N/r)(1 + 1/(f−1)) | 0 | O(N·e) | O(h·P + e), the counter O(1) |

The scan's page reads still dominate; the expression adds CPU for each row, which shows only when the file is already in the operating system's cache.

Measured: to be filled from `bench/results.csv` when the lesson is written.

### How SQLite does it

`expr.c`; `vdbe.c`, the comparison opcodes.

Reading: SQLite docs: "Datatypes In SQLite".

### Checks

- Tests: `tests/lesson-07.sh` runs the same input through minisql and `sqlite3` and compares the output.
- Timing: `make bench`, compared with `sqlite3` on the same file, and the predicted page reads beside the measured ones.
<!-- recovered:end -->

## Items to Recheck

- Placeholder. Nothing is written yet; the lesson outline is a proposal.

## Topic

[Databases](../../topics/databases/index.md)
