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

### The code

Adds `src/exec.c`. Shown as the change from the tag `minisql-04`; the finished lesson is the tag `minisql-05`.

### How SQLite does it

`vdbe.c`, the opcodes `OP_Rewind`, `OP_Next` and `OP_Column`.

Reading: SQLite docs: "The Virtual Database Engine".

### Checks

- Tests: `tests/lesson-05.sh` runs the same input through minisql and `sqlite3` and compares the output.
- Timing: `make bench`, compared with `sqlite3` on the same file.
<!-- recovered:end -->

## Items to Recheck

- Placeholder. Nothing is written yet; the lesson outline is a proposal.

## Topic

[Databases](../../topics/databases/index.md)
