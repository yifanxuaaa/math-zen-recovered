---
id: "note-building-sqlite-09-pager-and-page-cache"
type: "note"
title: "The Pager and the Page Cache"
primary_topic: "building-sqlite"
status: "planned"
origin: "new"
tags: []
---

# The Pager and the Page Cache

> Building a SQLite, lesson 9 of 18 (Writing). A placeholder: what the lesson will cover.

## Prerequisites

- [Looking Up Rows with an Index](../building-sqlite-08-index-lookup/index.md)

## Writing

<!-- recovered:start -->
### Goal

Every page read goes through one cache; `.stats` reports reads, hits and misses.

### The idea

- **Pager**: the only part of minisql that touches the file. Everything above it asks "give me page p" and gets P bytes back.
- **Page cache**: up to B pages kept in memory, found by page number through a hash map. A **hit** is a page already there; a **miss** reads it from the file. A "read" here is a `pread` call, which the operating system may answer from its own file cache without touching the disk.
- **Eviction**: when the cache is full, a miss must drop a page. minisql drops the least recently used one (**LRU**). LRU has a weak spot: a scan over more pages than the cache misses on every page, on every pass, and pushes out the root and interior pages that every lookup needs.
- **Dirty page**: a page changed in memory but not yet written back. It must be written before it can be dropped; Lesson 14 decides when.

**Picture:** Two queries run against a cache of B slots: an index lookup that hits the root and interior pages again and again, then a scan larger than the cache that pushes them out. Each slot shows its page number; a hit flashes, a miss evicts the least recently used page, and counters show reads, hits and misses. It moves only when you press Play, and replays a real minisql run.

Builds on: [Caching and Page Replacement](../caching-and-page-replacement/index.md), [The External-Memory Model](../external-memory-model/index.md), [Hash Tables and Universal Hashing](../hash-tables-and-universal-hashing/index.md).

### The code

Adds `src/pager.c`. The code blocks come from the tag `minisql-09`: the lines this lesson adds to `minisql-08` are marked, and numbered notes give the reason for each step.

### Cost

| Operation · case | Page reads | Page writes | CPU time | RAM |
| --- | --- | --- | --- | --- |
| Get a page, hit · expected | 0 | 0 | O(1) | none extra |
| Get a page, miss · exact | 1 `pread` of P bytes | 0, or 1 if the evicted page is dirty | O(P) to copy it in | none extra |
| Repeated scan of more than B pages under LRU · worst | every page, on every pass | 0 | O(pages per pass) | the cache: B·P, plus O(B) for the map and the list |

Misses dominate, and a miss may cost microseconds (the OS cache) or milliseconds (the disk). How close LRU comes to the best possible policy: at most about B times as many misses, because in any stretch of requests for B new pages LRU misses at most B times and even the best policy misses at least once (Sleator and Tarjan, "Amortized efficiency of list update and paging rules", CACM 28(2), 1985). Scans are its worst case; LRU-K, which looks at a page's last K uses, keeps a scan from pushing out hot pages (O'Neil, O'Neil and Weikum, "The LRU-K page replacement algorithm for database disk buffering", SIGMOD 1993).

Measured: to be filled from `bench/results.csv` when the lesson is written.

### How SQLite does it

`pager.c`; `pcache.c` and `pcache1.c`.

Reading: SQLite docs: "Architecture of SQLite".

### Checks

- Tests: `tests/lesson-09.sh` runs the same input through minisql and `sqlite3` and compares the output.
- Timing: `make bench`, compared with `sqlite3` on the same file, and the predicted page reads beside the measured ones.
<!-- recovered:end -->

## Items to Recheck

- Placeholder. Nothing is written yet; the lesson outline is a proposal.

## Topic

[Databases](../../topics/databases/index.md)
