---
id: "note-building-sqlite-03-b-tree-pages"
type: "note"
title: "B-Tree Pages: Cells, Leaves and Interior Pages"
primary_topic: "building-sqlite"
status: "planned"
origin: "new"
tags: []
---

# B-Tree Pages: Cells, Leaves and Interior Pages

> Building a SQLite, lesson 3 of 18 (Reading a database file). A placeholder: what the lesson will cover.

## Prerequisites

- [Varints and the Record Format](../building-sqlite-02-varints-and-records/index.md)

## Writing

<!-- recovered:start -->
### Goal

Walk every page of a table and count its rows, matching `SELECT count(*)` in `sqlite3`.

### The idea

- The page header and the cell pointer array.
- Leaf and interior pages; table B-trees (keyed by rowid) and index B-trees.
- Payloads too big for a page, and the overflow pages that hold the rest.

### The code

Adds `src/btree.c` (reading). The code blocks come from the tag `minisql-03`: the lines this lesson adds to `minisql-02` are marked, and numbered notes give the reason for each step.

### Cost

One page read per page visited. A payload of L bytes that does not fit costs about ⌈(L − local)/(U − 4)⌉ extra reads for its overflow pages.

### How SQLite does it

`btree.c`, `sqlite3BtreeNext` and `moveToChild`.

Reading: File format: "B-tree Pages" and "Cell Payload Overflow Pages".

### Checks

- Tests: `tests/lesson-03.sh` runs the same input through minisql and `sqlite3` and compares the output.
- Timing: `make bench`, compared with `sqlite3` on the same file, and the predicted page reads beside the measured ones.
<!-- recovered:end -->

## Items to Recheck

- Placeholder. Nothing is written yet; the lesson outline is a proposal.

## Topic

[Databases](../../topics/databases/index.md)
