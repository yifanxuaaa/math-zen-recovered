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

- **Write-ahead log (WAL)**: instead of saving the originals aside (Lesson 14), new versions of pages are appended to a log file, `test.db-wal`, and the database file is left alone until later.
- **Frame**: one page in the log, with a 24-byte header: the page number, and for the last frame of a transaction (the **commit frame**) the size of the database after it. **Salts**, random numbers from the log's header copied into each frame, tell frames of the current log from leftovers of an older one; a running **checksum** catches a frame that was only half written.
- **wal-index**: a hash table in shared memory (`test.db-shm`) from page number to its newest frame, so a reader finds a page without reading through the log.
- **Snapshot**: a reader notes the last commit frame when it starts and ignores frames added after it, so it sees one consistent database while a writer carries on.
- **Checkpoint**: copies the newest version of each page in the log back into the database, after which the log can start over. It runs automatically once the log reaches about 1,000 frames; a reader still holding an old snapshot can stop it from finishing, and then the log keeps growing.

**Picture:** Frames from a real minisql run append to the log, the wal-index fills in each page's newest frame, two readers hold snapshots at different frames, and a checkpoint copies the distinct pages back, stopping at the oldest reader's frame. It moves only when you press Play, and replays a real minisql run.

Builds on: [Checksums and Error Detection](../checksums/index.md), [Big-O and Cost](../big-o-and-cost/index.md), [Hash Tables and Universal Hashing](../hash-tables-and-universal-hashing/index.md).

### The code

Adds `src/wal.c`. The code blocks come from the tag `minisql-16`: the lines this lesson adds to `minisql-15` are marked, and numbered notes give the reason for each step.

### Cost

| Operation · case | Page reads | Page writes | `fsync` | CPU time | RAM |
| --- | --- | --- | --- | --- | --- |
| Commit D pages · exact | 0 | D frames of P + 24 bytes, appended | 1 at `synchronous=FULL`, 0 at `NORMAL` | O(D·P) for the checksums | O(D·P) for the dirty pages |
| Read a page · expected | 1, from the log or the database | 0 | 0 | O(1) to look it up in the wal-index | O(P) |
| Checkpoint a log of W frames · exact | W′ distinct pages from the log | W′ pages into the database | 2: the log, then the database | O(W) | O(P) |

The commit's single `fsync` (none at `NORMAL`) and its sequential appends make it cheaper than the rollback journal's; the cost moves to the checkpoint, which writes each changed page a second time, but only once however often it changed.

Why the log alone is enough to recover: a change is in the log, and synced, before it can reach the database, so after a crash the log holds every committed page (SQLite, "Write-Ahead Logging"; Mohan et al., "ARIES", ACM Transactions on Database Systems 17(1), 1992).

Measured: to be filled from `bench/results.csv` when the lesson is written.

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
