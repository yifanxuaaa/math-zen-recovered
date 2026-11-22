---
id: "note-external-memory-model"
type: "note"
title: "The External-Memory Model"
primary_topic: "memory-and-disk"
status: "planned"
origin: "new"
tags: []
---

# The External-Memory Model

> Memory and Disk, Algorithms corner. A placeholder: what the note will cover.

## Prerequisites

## Writing

<!-- recovered:start -->
### What it is

Cost counted in blocks moved between disk and memory, not in instructions: memory of M bytes, blocks of B bytes, and why a tree on disk should be wide and shallow.

### Picture

Play a lookup in a binary tree and in a B-tree over the same strip of disk blocks, counting block reads; a slider changes the block size. It moves only when you press Play.

### Cost

| Operation | Time | Space | Case |
| --- | --- | --- | --- |
| Scan N items | Θ(N/B) block reads | O(B) | worst |
| Binary search of a sorted file | Θ(log(N/B)) block reads | O(B) | worst |
| B-tree search | Θ(log_B N) block reads | O(B log_B N) | worst |
| Range of m results | Θ(log_B N + m/B) block reads | O(B log_B N) | worst |

### Where it is used

- [The Database File](../building-sqlite-01-file-and-pages/index.md)
- [B-Tree Pages](../building-sqlite-03-b-tree-pages/index.md)
- [A Full Table Scan](../building-sqlite-05-full-table-scan/index.md)
- [Looking Up Rows with an Index](../building-sqlite-08-index-lookup/index.md)
- [The Pager and the Page Cache](../building-sqlite-09-pager-and-page-cache/index.md)
- [A Simple Query Planner](../building-sqlite-18-query-planner/index.md)
<!-- recovered:end -->

## Items to Recheck

- Placeholder. Notes in this corner have no proofs: pictures, animations and a complexity table (author, 23 November 2026).

## Topic

[Algorithms & Data Structures](../../topics/algorithms/index.md)
