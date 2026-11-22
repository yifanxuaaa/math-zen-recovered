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

**Picture:** Pick a key and follow its path from the root to a leaf; a slider for N shows how slowly the height grows. It moves only when you press Play, and replays a real minisql run.

### The code

Adds `src/btree.c` (search), `src/exec.c`. The code blocks come from the tag `minisql-08`: the lines this lesson adds to `minisql-07` are marked, and numbered notes give the reason for each step.

### Cost

h page reads per lookup, with the height bound h ≤ 1 + ⌈log_f(N/r)⌉ proved in numbered steps. With U = 4,084 an interior page holds about 400 children, so a million rows give h = 3. A range of m rows costs about h + m/r reads.

### How SQLite does it

`btree.c` (moving a cursor to a key); `where.c`.

Reading: File format: "B-tree Pages"; SQLite docs: "Query Planning".

### Checks

- Tests: `tests/lesson-08.sh` runs the same input through minisql and `sqlite3` and compares the output.
- Timing: `make bench`, compared with `sqlite3` on the same file, and the predicted page reads beside the measured ones.
<!-- recovered:end -->

## Items to Recheck

- Placeholder. Nothing is written yet; the lesson outline is a proposal.

## Topic

[Databases](../../topics/databases/index.md)
