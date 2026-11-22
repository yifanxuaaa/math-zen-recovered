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

**Picture:** Frames append to the log, readers hold their snapshots, and a checkpoint copies the log back. It moves only when you press Play, and replays a real minisql run.

### The code

Adds `src/wal.c`. The code blocks come from the tag `minisql-16`: the lines this lesson adds to `minisql-15` are marked, and numbered notes give the reason for each step.

### Cost

A commit is D sequential frame writes and one `fsync`. A read first looks for the page in the log. A checkpoint copies D pages back, and the log grows until it runs.

### How SQLite does it

`wal.c`.

Reading: File format: "The Write-Ahead Log"; SQLite docs: "Write-Ahead Logging".

### Checks

- Tests: `tests/lesson-16.sh` runs the same input through minisql and `sqlite3` and compares the output.
- Timing: `make bench`, compared with `sqlite3` on the same file, and the predicted page reads beside the measured ones.
<!-- recovered:end -->

## Items to Recheck

- Placeholder. Nothing is written yet; the lesson outline is a proposal.

## Topic

[Databases](../../topics/databases/index.md)
