---
id: "note-building-sqlite-15-locking"
type: "note"
title: "Locking"
primary_topic: "building-sqlite"
status: "planned"
origin: "new"
tags: []
---

# Locking

> Building a SQLite, lesson 15 of 18 (Keeping data safe). A placeholder: what the lesson will cover.

## Prerequisites

- [The Rollback Journal and Atomic Commit](../building-sqlite-14-rollback-journal/index.md)

## Writing

<!-- recovered:start -->
### Goal

Run minisql and `sqlite3` on the same file at once; neither ever reads a half-finished commit.

### The idea

- The lock states: unlocked, shared, reserved, pending, exclusive.
- POSIX advisory locks and the lock-byte page.

### The code

Adds `src/pager.c` (locks), `src/os.c`. The code blocks come from the tag `minisql-15`: the lines this lesson adds to `minisql-14` are marked, and numbered notes give the reason for each step.

### Cost

O(1) system calls per transaction. The real cost is waiting: a writer waits for readers to finish. Measured with one and with several readers.

### How SQLite does it

`os_unix.c`.

Reading: File format: "The Lock-Byte Page"; SQLite docs: "File Locking And Concurrency In SQLite Version 3".

### Checks

- Tests: `tests/lesson-15.sh` runs the same input through minisql and `sqlite3` and compares the output.
- Timing: `make bench`, compared with `sqlite3` on the same file, and the predicted page reads beside the measured ones.
<!-- recovered:end -->

## Items to Recheck

- Placeholder. Nothing is written yet; the lesson outline is a proposal.

## Topic

[Databases](../../topics/databases/index.md)
