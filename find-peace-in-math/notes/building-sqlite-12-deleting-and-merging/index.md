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

- **Removing a cell**: its pointer leaves the array and its bytes become a freeblock (Lesson 10).
- **Pages that get too empty**: merging a page as soon as it is half empty, while splitting as soon as it is full, would thrash: one insert and one delete at the edge would split and merge again and again. SQLite leaves a page alone until it falls below about a third full, then moves cells over from a sibling (**borrowing**) or joins the two pages (**merging**).
- **Freed pages** go to the freelist. The file does not get smaller; only `VACUUM` gives the space back to the operating system.
- **`UPDATE`**: a delete and an insert of the new row, done in place when the new record has the same size.

**Picture:** Rows are deleted from a real tree: cells leave a leaf and become freeblocks; when the leaf falls below a third full, it borrows from a sibling or the two merge, the emptied page joins the freelist, and the file size stays the same. It moves only when you press Play, and replays a real minisql run.

Builds on: B-Trees (Algorithms corner), [Big-O and Cost](../big-o-and-cost/index.md), [Free Lists and Fragmentation](../free-lists-and-fragmentation/index.md).

### The code

Adds `src/btree.c` (delete, merge). The code blocks come from the tag `minisql-12`: the lines this lesson adds to `minisql-11` are marked, and numbered notes give the reason for each step.

### Cost

| Operation · case | Page reads | Page writes | CPU time | RAM |
| --- | --- | --- | --- | --- |
| Delete a row, no rebalancing · exact | h | 2: the leaf and page 1 | O(h·log c + c) | O(h·P) |
| Delete that rebalances every level up to the root · worst | O(h): up to two siblings per level | O(h) | O(h·U) | O(h·P) |
| Delete or update, with a gap between the split and merge thresholds · amortized | h + O(1) | 2 + O(1) | O(h·log c + c) | O(h·P) |
| `UPDATE` in place · exact | h | 2 | O(h·log c + L) | O(h·P) |

Page writes dominate, as for inserts. Rebalancing stays O(1) amortized because a page that was just split or merged is far from both thresholds and needs many operations to reach one again (Huddleston and Mehlhorn, "A new data structure for representing sorted lists", Acta Informatica 17, 1982). The tree only gets shorter at the root.

Measured: to be filled from `bench/results.csv` when the lesson is written.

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
