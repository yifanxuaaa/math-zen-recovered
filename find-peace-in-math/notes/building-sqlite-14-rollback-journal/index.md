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

**Picture:** A commit as a timeline of writes and `fsync` calls, with a "crash here" button at each point that shows what recovery finds. It moves only when you press Play, and replays a real minisql run.

### The code

Adds `src/journal.c`, `src/pager.c`. The code blocks come from the tag `minisql-14`: the lines this lesson adds to `minisql-13` are marked, and numbered notes give the reason for each step.

### Cost

For D changed pages: about 2D page writes (journal and database) and 2 to 4 `fsync` calls. The `fsync` calls dominate, so many inserts in one transaction cost little more than one.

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
