---
id: "note-caching-and-page-replacement"
type: "note"
title: "Caching and Page Replacement"
primary_topic: "memory-and-disk"
status: "planned"
origin: "new"
tags: []
---

# Caching and Page Replacement

> Memory and Disk, Algorithms corner. A placeholder: what the note will cover.

## Prerequisites

## Writing

<!-- recovered:start -->
### What it is

A cache of B pages: hits and misses, the LRU, clock and FIFO policies, the optimal policy that sees the future, dirty pages written back, and why one scan larger than the cache empties an LRU cache.

### Picture

Play one sequence of page requests through LRU and clock side by side, counting hits; a preset runs a scan one page larger than the cache. It moves only when you press Play.

### Cost

| Operation | Time | Space | Case |
| --- | --- | --- | --- |
| Look up a page | O(1) | O(B·P) for the cache | expected |
| LRU: update on a hit, evict on a miss | O(1) | O(B) | worst |
| Clock: evict | O(1) | O(B) | amortized; O(B) worst |

### Where it is used

- [The Pager and the Page Cache](../building-sqlite-09-pager-and-page-cache/index.md)
- [The Write-Ahead Log](../building-sqlite-16-write-ahead-log/index.md)
<!-- recovered:end -->

## Items to Recheck

- Placeholder. Notes in this corner have no proofs: pictures, animations and a complexity table (author, 23 November 2026).

## Topic

[Algorithms & Data Structures](../../topics/algorithms/index.md)
