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

- Evaluating an expression against a row.
- SQLite's comparison rules: NULL, and comparing values of different types.

### The code

Adds `src/exec.c` (expressions). Shown as the change from the tag `minisql-06`; the finished lesson is the tag `minisql-07`.

### How SQLite does it

`expr.c`; `vdbe.c`, the comparison opcodes.

Reading: SQLite docs: "Datatypes In SQLite".

### Checks

- Tests: `tests/lesson-07.sh` runs the same input through minisql and `sqlite3` and compares the output.
- Timing: `make bench`, compared with `sqlite3` on the same file.
<!-- recovered:end -->

## Items to Recheck

- Placeholder. Nothing is written yet; the lesson outline is a proposal.

## Topic

[Databases](../../topics/databases/index.md)
