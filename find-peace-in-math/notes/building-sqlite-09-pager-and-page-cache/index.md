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

- The pager: the only layer that touches the file.
- A page cache, what to evict, and dirty pages.

**Picture:** Queries run while hits and misses fill the cache and evict pages. It moves only when you press Play, and replays a real minisql run.

### The code

Adds `src/pager.c`. The code blocks come from the tag `minisql-09`: the lines this lesson adds to `minisql-08` are marked, and numbered notes give the reason for each step.

### Cost

Memory B·P for B cached pages. A hit costs no read, so page reads = misses. A scan larger than the cache gets no help from it.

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
