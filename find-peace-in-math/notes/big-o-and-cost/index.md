---
id: "note-big-o-and-cost"
type: "note"
title: "Big-O and Cost: Worst, Expected and Amortized"
primary_topic: "foundations"
status: "planned"
origin: "new"
tags: []
---

# Big-O and Cost: Worst, Expected and Amortized

> Foundations, Algorithms corner. A placeholder: what the note will cover.

## Prerequisites

## Writing

<!-- recovered:start -->
### What it is

How to state a cost: O, Θ and Ω over named sizes, and the three cases, worst, expected and amortized. Amortized cost as a running balance: cheap steps pay for the rare expensive one.

### Picture

Play a run of operations as bars, with a running balance that never goes below zero. It moves only when you press Play.

### Cost

| Operation | Time | Space | Case |
| --- | --- | --- | --- |
| Append to a growing array | O(1) | O(n) | amortized; O(n) worst |
| Cursor to the next row of a B-tree | O(1) | O(h) | amortized; O(h) worst |

### Where it is used

- [The Database File](../building-sqlite-01-file-and-pages/index.md)
- [A Full Table Scan](../building-sqlite-05-full-table-scan/index.md)
- [Inserting into a Leaf Page](../building-sqlite-10-inserting-into-a-leaf/index.md)
- [Splitting Pages](../building-sqlite-11-splitting-pages/index.md)
- [Deleting Rows and Merging Pages](../building-sqlite-12-deleting-and-merging/index.md)
- [The Write-Ahead Log](../building-sqlite-16-write-ahead-log/index.md)
<!-- recovered:end -->

## Items to Recheck

- Placeholder. Notes in this corner have no proofs: pictures, animations and a complexity table (author, 23 November 2026).

## Topic

[Algorithms & Data Structures](../../topics/algorithms/index.md)
