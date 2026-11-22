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

- **Cell**: one entry in a page. On a table leaf it is a rowid (the row's number) and the row's record; on an interior page it is a child page number and a key that separates that child from the next.
- **Page header**: the first 8 bytes of a page (12 on an interior page): what kind of page it is, how many cells it has, and where its free space is. **Cell pointer array**: 2-byte offsets right after the header, one per cell, in key order, so the cells themselves can sit anywhere in the page.
- **Leaf and interior pages**: leaves hold the entries; interior pages only point down to other pages. A **table B-tree** is keyed by rowid and keeps its rows in the leaves; an **index B-tree** is keyed by (value, rowid) and keeps keys in its interior pages too.
- **Overflow**: a payload too big for its page keeps its first part in the page and the rest in a chain of overflow pages. Each overflow page starts with the number of the next, so it holds U − 4 bytes, and the chain can only be read one page after another.

**Picture:** A real page of the test database drawn as a strip of U bytes: the header, the cell pointer array growing from the front, the cells growing from the back and the free gap between them. Step follows each pointer to its cell; then the walk visits the table's pages one by one and adds up the cell counts of the leaves. It moves only when you press Play, and replays a real minisql run.

Builds on: B-Trees (Algorithms corner), [The External-Memory Model](../external-memory-model/index.md).

### The code

Adds `src/btree.c` (reading). The code blocks come from the tag `minisql-03`: the lines this lesson adds to `minisql-02` are marked, and numbered notes give the reason for each step.

### Cost

| Operation · case | Page reads | Page writes | CPU time | RAM |
| --- | --- | --- | --- | --- |
| Read a page and find cell i · exact | 1 | 0 | O(1) | O(P) |
| Count rows (walk the whole table tree) · exact | about (N/r)(1 + 1/(f−1)): 11,140 on the 45 MB file | 0 | O(pages read): a leaf's header gives its cell count | O(h·P) |
| Read a payload of L bytes that overflows · exact | ⌈(L − local)/(U − 4)⌉ extra, one after another | 0 | O(L) | O(L) to assemble it |

Page reads dominate: counting reads every page of the table once (11,111 leaves and 29 interior pages on the 45 MB file, with r ≈ 36 and f ≈ 384), and an overflow chain cannot be read in parallel because each page names the next.

Measured: to be filled from `bench/results.csv` when the lesson is written.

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
