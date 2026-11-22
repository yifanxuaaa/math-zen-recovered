---
id: "note-building-sqlite-04-schema-table"
type: "note"
title: "The Schema Table"
primary_topic: "building-sqlite"
status: "planned"
origin: "new"
tags: []
---

# The Schema Table

> Building a SQLite, lesson 4 of 18 (Reading a database file). A placeholder: what the lesson will cover.

## Prerequisites

- [B-Tree Pages: Cells, Leaves and Interior Pages](../building-sqlite-03-b-tree-pages/index.md)

## Writing

<!-- recovered:start -->
### Goal

`./minisql test.db .tables` lists the same tables as `sqlite3`.

### The idea

- `sqlite_schema`: the table on page 1 that describes every other table and index.
- Root pages: where each table's B-tree starts.

### The code

Adds `src/schema.c`. The code blocks come from the tag `minisql-04`: the lines this lesson adds to `minisql-03` are marked, and numbered notes give the reason for each step.

### Cost

Reading the schema scans the pages of `sqlite_schema`, usually one, once per open.

### How SQLite does it

`prepare.c`, `sqlite3InitOne`.

Reading: File format: "Storage Of The SQL Database Schema".

### Checks

- Tests: `tests/lesson-04.sh` runs the same input through minisql and `sqlite3` and compares the output.
- Timing: `make bench`, compared with `sqlite3` on the same file, and the predicted page reads beside the measured ones.
<!-- recovered:end -->

## Items to Recheck

- Placeholder. Nothing is written yet; the lesson outline is a proposal.

## Topic

[Databases](../../topics/databases/index.md)
