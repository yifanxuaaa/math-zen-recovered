---
id: "note-free-lists-and-fragmentation"
type: "note"
title: "Free Lists and Fragmentation"
primary_topic: "memory-and-disk"
status: "planned"
origin: "new"
tags: []
---

# Free Lists and Fragmentation

> Memory and Disk, Algorithms corner. A placeholder: what the note will cover.

## Prerequisites

## Writing

<!-- recovered:start -->
### What it is

Keeping track of free space: free blocks inside a fixed region, first fit, merging free neighbours, fragmentation, compaction, and whole free blocks kept on a stack.

### Picture

Play allocations and frees in a page-shaped strip: freed neighbours merge, and compaction slides the used space together. It moves only when you press Play.

### Cost

| Operation | Time | Space | Case |
| --- | --- | --- | --- |
| Allocate (first fit), free with merging | O(f) for f free blocks | O(1) | worst |
| Compact a page of U bytes | O(U) | O(U) | worst |
| Take or return a free page | O(1) | O(1) | worst |

### Where it is used

- [Inserting into a Leaf Page](../building-sqlite-10-inserting-into-a-leaf/index.md)
- [Deleting Rows and Merging Pages](../building-sqlite-12-deleting-and-merging/index.md)
- [Creating Tables](../building-sqlite-13-creating-tables/index.md)
<!-- recovered:end -->

## Items to Recheck

- Placeholder. Notes in this corner have no proofs: pictures, animations and a complexity table (author, 23 November 2026).

## Topic

[Algorithms & Data Structures](../../topics/algorithms/index.md)
