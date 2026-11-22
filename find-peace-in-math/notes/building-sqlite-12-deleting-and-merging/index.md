---
id: "note-building-sqlite-12-deleting-and-merging"
type: "note"
title: "Deleting Rows and Merging Pages"
primary_topic: "building-sqlite"
status: "planned"
origin: "new"
tags: []
---

# Deleting Rows and Merging Pages

> Building a SQLite, lesson 12 of 18 (Writing). A placeholder: what the lesson will cover.

## Prerequisites

- [Splitting Pages](../building-sqlite-11-splitting-pages/index.md)

## Writing

<!-- recovered:start -->
### Goal

`DELETE` and `UPDATE` give the same table as `sqlite3`, and `PRAGMA integrity_check` passes.

### The idea

- Removing a cell and returning its space.
- Pages that become too empty: merging with a sibling, or borrowing from one.
- `UPDATE` as a delete and an insert, and when it can be done in place.

### The code

Adds `src/btree.c` (delete, merge). Shown as the change from the tag `minisql-11`; the finished lesson is the tag `minisql-12`.

### How SQLite does it

`btree.c`, `sqlite3BtreeDelete`, `dropCell` and `balance`.

Reading: File format: "B-tree Pages".

### Checks

- Tests: `tests/lesson-12.sh` runs the same input through minisql and `sqlite3` and compares the output.
- Timing: `make bench`, compared with `sqlite3` on the same file.
<!-- recovered:end -->

## Items to Recheck

- Placeholder. Nothing is written yet; the lesson outline is a proposal.

## Topic

[Databases](../../topics/databases/index.md)
