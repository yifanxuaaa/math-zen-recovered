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

**Picture:** Cells leave a page and two thin siblings merge. It moves only when you press Play, and replays a real minisql run.

### The code

Adds `src/btree.c` (delete, merge). The code blocks come from the tag `minisql-12`: the lines this lesson adds to `minisql-11` are marked, and numbered notes give the reason for each step.

### Cost

h reads and one write. A merge writes up to three pages and can climb to the root; the tree only gets shorter at the root.

### How SQLite does it

`btree.c`, `sqlite3BtreeDelete`, `dropCell` and `balance`.

Reading: File format: "B-tree Pages".

### Checks

- Tests: `tests/lesson-12.sh` runs the same input through minisql and `sqlite3` and compares the output.
- Timing: `make bench`, compared with `sqlite3` on the same file, and the predicted page reads beside the measured ones.
<!-- recovered:end -->

## Items to Recheck

- Placeholder. Nothing is written yet; the lesson outline is a proposal.

## Topic

[Databases](../../topics/databases/index.md)
