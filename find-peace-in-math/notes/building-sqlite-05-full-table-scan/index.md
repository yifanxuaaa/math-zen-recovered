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

- A cursor: a position in a B-tree and a stack of the pages above it.
- Visiting every leaf in key order.

**Picture:** A cursor walks the leaves in order, with its stack of pages beside it. It moves only when you press Play, and replays a real minisql run.

### The code

Adds `src/exec.c`. The code blocks come from the tag `minisql-05`: the lines this lesson adds to `minisql-04` are marked, and numbered notes give the reason for each step.

### Cost

About N/r leaf reads plus the interior pages above them, for N rows and r rows per leaf. Memory O(h) for the cursor's stack of pages.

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
