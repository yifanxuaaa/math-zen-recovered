---
id: "note-building-sqlite-11-splitting-pages"
type: "note"
title: "Splitting Pages"
primary_topic: "building-sqlite"
status: "planned"
origin: "new"
tags: []
---

# Splitting Pages

> Building a SQLite, lesson 11 of 18 (Writing). A placeholder: what the lesson will cover.

## Prerequisites

- [Inserting into a Leaf Page and the Freelist](../building-sqlite-10-inserting-into-a-leaf/index.md)

## Writing

<!-- recovered:start -->
### Goal

Insert 100,000 rows in random order; `PRAGMA integrity_check` passes and the tree has the height `sqlite3` would give it.

### The idea

- Splitting a full page and promoting a divider key.
- Splitting the root, the only way the tree grows taller.
- Why every leaf stays at the same depth.

**Picture:** A full page splits and the divider key rises to the parent. It moves only when you press Play, and replays a real minisql run.

### The code

Adds `src/btree.c` (balance). The code blocks come from the tag `minisql-11`: the lines this lesson adds to `minisql-10` are marked, and numbered notes give the reason for each step.

### Cost

One split writes three pages: the two halves and the parent. A split can climb to the root, h splits at worst, but the average is O(1) splits per insert. After random inserts pages are about ln 2 ≈ 69% full, so the file is about 1.45× its data; inserts in order fill pages almost completely.

### How SQLite does it

`btree.c`, `balance_nonroot` and `balance_deeper`.

Reading: Petrov, *Database Internals*, on B-tree splits.

### Checks

- Tests: `tests/lesson-11.sh` runs the same input through minisql and `sqlite3` and compares the output.
- Timing: `make bench`, compared with `sqlite3` on the same file, and the predicted page reads beside the measured ones.
<!-- recovered:end -->

## Items to Recheck

- Placeholder. Nothing is written yet; the lesson outline is a proposal.

## Topic

[Databases](../../topics/databases/index.md)
