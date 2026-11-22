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

### The code

Adds `src/pager.c`. Shown as the change from the tag `minisql-08`; the finished lesson is the tag `minisql-09`.

### How SQLite does it

`pager.c`; `pcache.c` and `pcache1.c`.

Reading: SQLite docs: "Architecture of SQLite".

### Checks

- Tests: `tests/lesson-09.sh` runs the same input through minisql and `sqlite3` and compares the output.
- Timing: `make bench`, compared with `sqlite3` on the same file.
<!-- recovered:end -->

## Items to Recheck

- Placeholder. Nothing is written yet; the lesson outline is a proposal.

## Topic

[Databases](../../topics/databases/index.md)
