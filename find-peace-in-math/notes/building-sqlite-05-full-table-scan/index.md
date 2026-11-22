---
id: "note-building-sqlite-05-full-table-scan"
type: "note"
title: "A Full Table Scan"
primary_topic: "building-sqlite"
status: "planned"
origin: "new"
tags: []
---

# A Full Table Scan

> Building a SQLite, lesson 5 of 18 (Reading a database file). A placeholder: what the lesson will cover.

## Prerequisites

- [The Schema Table](../building-sqlite-04-schema-table/index.md)

## Writing

<!-- recovered:start -->
### Goal

`SELECT * FROM t` prints the same rows as `sqlite3`, in the same order.

### The idea

- **Full table scan**: reading every row of a table, from the first leaf to the last.
- **Cursor**: an iterator over a B-tree. It holds the page it is on, the cell it is at, and a stack of the interior pages above it with the child it took in each, so it can climb back up when a leaf runs out.
- **Key order**: leaves are visited left to right, so rows come out in rowid order, which is the order `sqlite3` prints them in.

**Picture:** A cursor walks the leaves of a real table left to right, with its stack of (page, cell) pairs beside it. Step moves one row; at a leaf's last cell the stack pops to the parent and pushes the next child, and a counter shows the page reads so far. It moves only when you press Play, and replays a real minisql run.

Builds on: B-Trees (Algorithms corner), [Big-O and Cost](../big-o-and-cost/index.md), [The External-Memory Model](../external-memory-model/index.md).

### The code

Adds `src/exec.c`. The code blocks come from the tag `minisql-05`: the lines this lesson adds to `minisql-04` are marked, and numbered notes give the reason for each step.

### Cost

| Operation · case | Page reads | Page writes | CPU time | RAM |
| --- | --- | --- | --- | --- |
| Move to the first row · exact | h | 0 | O(h) | O(h·P) |
| Move to the next row · worst | up to h − 1 (climb, then down to the next leaf) | 0 | O(h) | O(h·P) |
| Move to the next row · amortized | about 1/r | 0 | O(1) | O(h·P) |
| Scan all N rows · exact | (N/r)(1 + 1/(f−1)): 11,111 leaves + 29 interior pages on the 45 MB file | 0 | O(N + total payload bytes) | O(h·P): 3 × 4,096 bytes on the 45 MB file |

Page reads dominate: every page of the table is read once, in order, so with a cold cache the scan runs at the speed the disk reads; decoding and printing the rows comes second.

Measured: to be filled from `bench/results.csv` when the lesson is written.

### How SQLite does it

`vdbe.c`, the opcodes `OP_Rewind`, `OP_Next` and `OP_Column`.

Reading: SQLite docs: "The Virtual Database Engine".

### Checks

- Tests: `tests/lesson-05.sh` runs the same input through minisql and `sqlite3` and compares the output.
- Timing: `make bench`, compared with `sqlite3` on the same file, and the predicted page reads beside the measured ones.
<!-- recovered:end -->

## Items to Recheck

- Placeholder. Nothing is written yet; the lesson outline is a proposal.

## Topic

[Databases](../../topics/databases/index.md)
