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

- **Transaction**: a group of changes that happen all together or not at all. **Commit**: the moment they become permanent.
- **Rollback journal**: a second file, `test.db-journal`. Before a page of the database is changed, its original content is copied there, with its page number and a checksum that catches a half-written record.
- **`fsync`**: the system call that waits until written data is really on the drive, not only in the operating system's memory. On macOS, `fsync` returns once the data reaches the drive, which may still hold it in its own cache; only `fcntl(F_FULLFSYNC)` waits until the drive has stored it. The lesson says which one minisql uses.
- **The order of a commit**: write the originals to the journal, `fsync`; write the new pages into the database, `fsync`; delete the journal. Deleting it is the commit point: before it, the originals can always be put back; after it, the new pages are all on disk.
- **Hot journal**: a journal left behind by a crash. The next program to open the file copies the originals back (a **rollback**), and the database is as it was before the transaction.

**Picture:** A commit as a timeline of writes and `fsync` calls from a real minisql run, with a "crash here" button at each step that shows what the next program to open the file finds, and whether it rolls back. It moves only when you press Play, and replays a real minisql run.

Builds on: [Checksums and Error Detection](../checksums/index.md).

### The code

Adds `src/journal.c`, `src/pager.c`. The code blocks come from the tag `minisql-14`: the lines this lesson adds to `minisql-13` are marked, and numbered notes give the reason for each step.

### Cost

| Operation · case | Page reads | Page writes | `fsync` | CPU time | RAM |
| --- | --- | --- | --- | --- | --- |
| Commit D pages, `synchronous=FULL` · exact | 0 (the originals are in the cache) | journal: D·(P + 8) bytes and a header; database: D·P bytes | about 4, the directory included | O(D·P) | O(D·P) for the dirty pages |
| Commit D pages, `synchronous=NORMAL` · exact | 0 | the same | 3 | O(D·P) | O(D·P) |
| Roll back a hot journal · exact | D records from the journal | D pages into the database | 1 or 2 | O(D·P) | O(P) |

`fsync` dominates: each one waits for the drive, milliseconds against microseconds for the writes, so a thousand inserts in one transaction cost little more than one, and a thousand transactions cost a thousand times as many `fsync` calls.

Why the order makes a commit atomic: the database is not touched until the originals are safely in the journal, and the commit itself is one step, deleting a file (SQLite, "Atomic Commit In SQLite"; Gray and Reuter, *Transaction Processing: Concepts and Techniques*, 1993, ch. 9–10).

Measured: to be filled from `bench/results.csv` when the lesson is written.

### How SQLite does it

`pager.c`.

Reading: File format: "The Rollback Journal"; SQLite docs: "Atomic Commit In SQLite".

### Checks

- Tests: `tests/lesson-14.sh` runs the same input through minisql and `sqlite3` and compares the output.
- Timing: `make bench`, compared with `sqlite3` on the same file, and the predicted page reads beside the measured ones.
<!-- recovered:end -->

## Items to Recheck

- Placeholder. Nothing is written yet; the lesson outline is a proposal.

## Topic

[Databases](../../topics/databases/index.md)
