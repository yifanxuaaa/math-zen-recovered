---
id: "note-binary-search"
type: "note"
title: "Binary Search and Sorted Keys"
primary_topic: "foundations"
status: "planned"
origin: "new"
tags: []
---

# Binary Search and Sorted Keys

> Foundations, Algorithms corner. A placeholder: what the note will cover.

## Prerequisites

## Writing

<!-- recovered:start -->
### What it is

Searching a sorted array by halving, the position where a missing key would go, and composite keys such as (value, rowid) compared field by field.

### Picture

Play moves the low and high markers over a page of sorted keys, halving the range until the key, or its place, is found. It moves only when you press Play.

### Cost

| Operation | Time | Space | Case |
| --- | --- | --- | --- |
| Search n sorted keys | O(log n) | O(1) | worst |
| Insert into a sorted array | O(n) | O(1) | worst |
| Compare two keys of k fields | O(k) | O(1) | worst |

### Where it is used

- [Filtering and Counting](../building-sqlite-07-filtering-and-counting/index.md)
- [Looking Up Rows with an Index](../building-sqlite-08-index-lookup/index.md)
- [Inserting into a Leaf Page](../building-sqlite-10-inserting-into-a-leaf/index.md)
- [Splitting Pages](../building-sqlite-11-splitting-pages/index.md)
<!-- recovered:end -->

## Items to Recheck

- Placeholder. Notes in this corner have no proofs: pictures, animations and a complexity table (author, 23 November 2026).

## Topic

[Algorithms & Data Structures](../../topics/algorithms/index.md)
