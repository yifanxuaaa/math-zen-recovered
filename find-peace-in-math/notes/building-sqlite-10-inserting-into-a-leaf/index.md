---
id: "note-building-sqlite-10-inserting-into-a-leaf"
type: "note"
title: "Inserting into a Leaf Page and the Freelist"
primary_topic: "building-sqlite"
status: "planned"
origin: "new"
tags: []
---

# Inserting into a Leaf Page and the Freelist

> Building a SQLite, lesson 10 of 18 (Writing). A placeholder: what the lesson will cover.

## Prerequisites

- [The Pager and the Page Cache](../building-sqlite-09-pager-and-page-cache/index.md)

## Writing

<!-- recovered:start -->
### Goal

`INSERT` into a page with room; `sqlite3` reads the row back and `PRAGMA integrity_check` passes.

### The idea

- Free space inside a page: the gap, freeblocks and fragmented bytes.
- The freelist: pages the file owns but does not use.
- Keeping the page header and the cell pointer array in order.

**Picture:** Cells slide into a page and its free space shrinks. It moves only when you press Play, and replays a real minisql run.

### The code

Adds `src/btree.c` (insert), `src/pager.c` (writing). The code blocks come from the tag `minisql-10`: the lines this lesson adds to `minisql-09` are marked, and numbered notes give the reason for each step.

### Cost

h reads and one page write. Inside the page, O(P) work to shift the cell pointers.

### How SQLite does it

`btree.c`, `insertCell` and `allocateSpace`.

Reading: File format: "The Freelist" and "B-tree Pages".

### Checks

- Tests: `tests/lesson-10.sh` runs the same input through minisql and `sqlite3` and compares the output.
- Timing: `make bench`, compared with `sqlite3` on the same file, and the predicted page reads beside the measured ones.
<!-- recovered:end -->

## Items to Recheck

- Placeholder. Nothing is written yet; the lesson outline is a proposal.

## Topic

[Databases](../../topics/databases/index.md)
