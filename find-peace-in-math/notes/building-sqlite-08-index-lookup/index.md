---
id: "note-building-sqlite-08-index-lookup"
type: "note"
title: "Looking Up Rows with an Index"
primary_topic: "building-sqlite"
status: "planned"
origin: "new"
tags: []
---

# Looking Up Rows with an Index

> Building a SQLite, lesson 8 of 18 (Queries). A placeholder: what the lesson will cover.

## Prerequisites

- [Filtering, Choosing Columns and Counting](../building-sqlite-07-filtering-and-counting/index.md)

## Writing

<!-- recovered:start -->
### Goal

A `WHERE` on an indexed column returns the same rows as `sqlite3` while reading only a handful of pages.

### The idea

- An index is a B-tree whose keys are (value, rowid).
- Searching a B-tree, and why it reads about log_f N pages: the height of a B-tree.
- From an index entry back to the row in the table.

### The code

Adds `src/btree.c` (search), `src/exec.c`. Shown as the change from the tag `minisql-07`; the finished lesson is the tag `minisql-08`.

### How SQLite does it

`btree.c` (moving a cursor to a key); `where.c`.

Reading: File format: "B-tree Pages"; SQLite docs: "Query Planning".

### Checks

- Tests: `tests/lesson-08.sh` runs the same input through minisql and `sqlite3` and compares the output.
- Timing: `make bench`, compared with `sqlite3` on the same file.
<!-- recovered:end -->

## Items to Recheck

- Placeholder. Nothing is written yet; the lesson outline is a proposal.

## Topic

[Databases](../../topics/databases/index.md)
