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

- **Lock**: a mark a program puts on the file so other programs know what it is doing. SQLite has five states: **unlocked**; **shared** (reading, and many programs can share it); **reserved** (one program plans to write, readers carry on); **pending** (the writer waits for the readers to leave, and no new reader may start); **exclusive** (writing the database file, nobody else inside).
- **POSIX advisory locks**: `fcntl` locks on ranges of bytes of a file. "Advisory" means they stop only programs that check them. SQLite locks bytes on the **lock-byte page**, the page at offset 1 GiB, which never holds data.
- **Never waiting in the kernel**: the locks are taken with `F_SETLK`, which returns at once if another program holds the lock. The program then gets a BUSY error ("database is locked"), or, with a `busy_timeout`, sleeps and tries again.
- **Seeing another program's commit**: on taking a shared lock, minisql compares the change counter on page 1 with the one it saw last; if it changed, its whole page cache is stale and is dropped.

**Picture:** Two programs on one file, minisql and `sqlite3`, from a real run: their lock states move along a ladder from unlocked to exclusive, the locked bytes light up on the lock-byte page, and a reader that arrives during pending gets BUSY and retries. It moves only when you press Play, and replays a real minisql run.

### The code

Adds `src/pager.c` (locks), `src/os.c`. The code blocks come from the tag `minisql-15`: the lines this lesson adds to `minisql-14` are marked, and numbered notes give the reason for each step.

### Cost

| Operation · case | Page reads | Page writes | `fsync` | CPU time | RAM |
| --- | --- | --- | --- | --- | --- |
| Take or release a lock · exact | 0 | 0 | 0 | O(1) `fcntl` calls | O(1) |
| Start reading after another program committed · worst | up to B, as the dropped cache refills | 0 | 0 | O(B·P) | the cache's B·P |
| A lock that is taken · worst | 0 | 0 | 0 | one `fcntl` per try, until `busy_timeout` runs out | O(1) |

Waiting dominates, not the lock calls: a writer must wait for every reader to leave before it can write the database, and a program that finds a lock taken either fails at once or sleeps and tries again.

Why a reader never sees a half-finished commit: the writer needs the exclusive lock to change the database file, and no shared lock can be held at the same time (SQLite, "File Locking And Concurrency In SQLite Version 3"; how `fcntl` record locks behave: Stevens and Rago, *Advanced Programming in the UNIX Environment*, 3rd ed., §14.3).

Measured: to be filled from `bench/results.csv` when the lesson is written.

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
