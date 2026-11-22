---
id: "note-building-sqlite-16-write-ahead-log"
type: "note"
title: "The Write-Ahead Log"
primary_topic: "building-sqlite"
status: "planned"
origin: "new"
tags: []
---

# The Write-Ahead Log

> Building a SQLite, lesson 16 of 18 (Keeping data safe). A placeholder: what the lesson will cover.

## Prerequisites

- [Locking](../building-sqlite-15-locking/index.md)

## Writing

<!-- recovered:start -->
### Goal

In WAL mode, commits append to the log, readers keep their snapshot, and `sqlite3` reads the log minisql wrote.

### The idea

- Frames, commit frames, salts and checksums.
- Readers and snapshots, and the checkpoint that copies the log back.

### The code

Adds `src/wal.c`. Shown as the change from the tag `minisql-15`; the finished lesson is the tag `minisql-16`.

### How SQLite does it

`wal.c`.

Reading: File format: "The Write-Ahead Log"; SQLite docs: "Write-Ahead Logging".

### Checks

- Tests: `tests/lesson-16.sh` runs the same input through minisql and `sqlite3` and compares the output.
- Timing: `make bench`, compared with `sqlite3` on the same file.
<!-- recovered:end -->

## Items to Recheck

- Placeholder. Nothing is written yet; the lesson outline is a proposal.

## Topic

[Databases](../../topics/databases/index.md)
