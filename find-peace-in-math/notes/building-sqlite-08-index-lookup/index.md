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

- **Index**: a second B-tree, sorted by a column's value. Each entry is (value, rowid), so rows with equal values are ordered by rowid, and every entry says where its row is.
- **Searching a B-tree**: in each page a binary search over the keys picks the child to go down to, so a search reads one page per level, from the root to a leaf.
- **Height h**: the number of pages on that path, the leaf included. Each level multiplies the number of leaves the tree can reach by the fan-out f, so h grows very slowly with N.
- **Back to the row**: the rowid found in the index is looked up in the table's own tree, another h_t pages. An index that already holds every column the query needs (a **covering index**) skips this step.

**Picture:** Pick a key and follow its path: in each page a binary search narrows the keys, then the cursor drops to a child; from the index leaf a second path runs down the table's tree to the row. A slider for N redraws the tree from files `sqlite3` built, showing h stay at 3 from a few tens of thousands of rows to about 5 million. It moves only when you press Play, and replays a real minisql run.

Builds on: B-Trees (Algorithms corner), [Binary Search and Sorted Keys](../binary-search/index.md), [The External-Memory Model](../external-memory-model/index.md).

### The code

Adds `src/btree.c` (search), `src/exec.c`. The code blocks come from the tag `minisql-08`: the lines this lesson adds to `minisql-07` are marked, and numbered notes give the reason for each step.

### Cost

| Operation · case | Page reads | Page writes | CPU time | RAM |
| --- | --- | --- | --- | --- |
| Look up one rowid in a table tree · exact | h_t | 0 | O(h_t·log c) | O(h_t·P) |
| Look up one value through an index · exact | h_i + h_t | 0 | O((h_i + h_t)·log c) | O(h·P) |
| A range of m rows by rowid, or through a covering index · exact | h + ⌈m/r⌉ | 0 | O(h·log c + m) | O(h·P) |
| A range of m rows through an index, cold cache · exact | h_i + ⌈m/r_i⌉ + m·h_t: each row goes back to the table | 0 | O(m·h_t·log c) | O(h·P) |

Page reads dominate, and the last line shows why an index is not always a win: every row it finds costs another trip down the table's tree.

The typical height is h ≤ 1 + ⌈log_f(N/r)⌉, with average f and r. For a table tree with U = 4,084 an interior page holds about 384 children (at most 447), so a million rows give h = 3, and h stays 3 up to about r·f² ≈ 5.3 million rows. Index interior pages hold whole keys, so their fan-out is smaller: about 112 measured for an index on random integers. Why it grows so slowly: each level multiplies the reachable leaves by f (Cormen, Leiserson, Rivest and Stein, *Introduction to Algorithms*, 4th ed., ch. 18, Theorem 18.1; Comer, "The Ubiquitous B-Tree", ACM Computing Surveys 11(2), 1979).

Measured: to be filled from `bench/results.csv` when the lesson is written.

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
