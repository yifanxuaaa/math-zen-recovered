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

- **Free space inside a page**: the **gap** between the cell pointer array and the cells; **freeblocks**, holes left by deleted cells and chained together inside the page; and **fragmented bytes**, holes of 1 to 3 bytes too small to chain, only counted in the header. A new cell goes into the gap or into a freeblock that fits. When the free bytes add up but no hole is big enough, the page is **defragmented**: its cells are packed together again.
- **Keeping order**: the new cell's 2-byte pointer goes into the array at its key's position, found by binary search, and the pointers after it shift by 2 bytes.
- **Freelist**: pages the file owns but does not use, listed in trunk pages that page 1 points to. A new page comes from there before the file grows.
- **Page 1 changes too**: every write that changes the file also increases the change counter in the header, so another program can tell the file changed.

**Picture:** A real leaf page as a strip of U bytes: a new cell drops into the gap or into a freeblock that fits, its pointer slides into place in the array, and the free-space numbers in the header update. When no hole fits, Step shows the cells being packed to the end. It moves only when you press Play, and replays a real minisql run.

Builds on: [Binary Search and Sorted Keys](../binary-search/index.md), [Free Lists and Fragmentation](../free-lists-and-fragmentation/index.md), [Big-O and Cost](../big-o-and-cost/index.md).

### The code

Adds `src/btree.c` (insert), `src/pager.c` (writing). The code blocks come from the tag `minisql-10`: the lines this lesson adds to `minisql-09` are marked, and numbered notes give the reason for each step.

### Cost

| Operation · case | Page reads | Page writes | CPU time | RAM |
| --- | --- | --- | --- | --- |
| Insert into a leaf with room · exact | h | 2: the leaf and page 1 | O(h·log c + c): search each level, shift up to c pointers | O(h·P) |
| Insert that needs defragmenting · worst | h | 2 | O(h·log c + U) | O(h·P) |
| Take a page from the freelist · exact | 1 more (the trunk page) | 1 more (the trunk page) | O(1) | O(P) |

Page writes dominate: each one puts P bytes on disk for a cell of perhaps 30, and page 1 is written every time; the work inside the page is a few `memmove` calls.

Measured: to be filled from `bench/results.csv` when the lesson is written.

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
