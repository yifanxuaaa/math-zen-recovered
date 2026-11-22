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

### The code

Adds `src/btree.c` (balance). Shown as the change from the tag `minisql-10`; the finished lesson is the tag `minisql-11`.

### How SQLite does it

`btree.c`, `balance_nonroot` and `balance_deeper`.

Reading: Petrov, *Database Internals*, on B-tree splits.

### Checks

- Tests: `tests/lesson-11.sh` runs the same input through minisql and `sqlite3` and compares the output.
- Timing: `make bench`, compared with `sqlite3` on the same file.
<!-- recovered:end -->

## Items to Recheck

- Placeholder. Nothing is written yet; the lesson outline is a proposal.

## Topic

[Databases](../../topics/databases/index.md)
