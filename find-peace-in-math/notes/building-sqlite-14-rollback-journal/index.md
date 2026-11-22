---
id: "note-building-sqlite-14-rollback-journal"
type: "note"
title: "The Rollback Journal and Atomic Commit"
primary_topic: "building-sqlite"
status: "planned"
origin: "new"
tags: []
---

# The Rollback Journal and Atomic Commit

> Building a SQLite, lesson 14 of 18 (Keeping data safe). A placeholder: what the lesson will cover.

## Prerequisites

- [Creating Tables](../building-sqlite-13-creating-tables/index.md)

## Writing

<!-- recovered:start -->
### Goal

Kill minisql in the middle of a commit; the database reopens in `sqlite3` exactly as it was before.

### The idea

- Copying original pages to a journal before changing them.
- The order of writes and `fsync` calls, and why that order makes a commit atomic.
- Hot journals: rolling back after a crash.

### The code

Adds `src/journal.c`, `src/pager.c`. Shown as the change from the tag `minisql-13`; the finished lesson is the tag `minisql-14`.

### How SQLite does it

`pager.c`.

Reading: File format: "The Rollback Journal"; SQLite docs: "Atomic Commit In SQLite".

### Checks

- Tests: `tests/lesson-14.sh` runs the same input through minisql and `sqlite3` and compares the output.
- Timing: `make bench`, compared with `sqlite3` on the same file.
<!-- recovered:end -->

## Items to Recheck

- Placeholder. Nothing is written yet; the lesson outline is a proposal.

## Topic

[Databases](../../topics/databases/index.md)
