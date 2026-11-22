---
id: "note-building-sqlite-13-creating-tables"
type: "note"
title: "Creating Tables"
primary_topic: "building-sqlite"
status: "planned"
origin: "new"
tags: []
---

# Creating Tables

> Building a SQLite, lesson 13 of 18 (Writing). A placeholder: what the lesson will cover.

## Prerequisites

- [Deleting Rows and Merging Pages](../building-sqlite-12-deleting-and-merging/index.md)

## Writing

<!-- recovered:start -->
### Goal

`CREATE TABLE` in minisql; then `sqlite3` can insert into the new table and query it.

### The idea

- Allocating a root page.
- Writing the schema row, and the schema cookie that tells other readers the schema changed.

### The code

Adds `src/schema.c` (writing). The code blocks come from the tag `minisql-13`: the lines this lesson adds to `minisql-12` are marked, and numbered notes give the reason for each step.

### Cost

O(1) pages: a new root page, one row in the schema (an insert from Lesson 10), and the header.

### How SQLite does it

`build.c`, `sqlite3CreateTable` and `sqlite3EndTable`.

Reading: File format: "The Database Header" (schema cookie) and "Storage Of The SQL Database Schema".

### Checks

- Tests: `tests/lesson-13.sh` runs the same input through minisql and `sqlite3` and compares the output.
- Timing: `make bench`, compared with `sqlite3` on the same file, and the predicted page reads beside the measured ones.
<!-- recovered:end -->

## Items to Recheck

- Placeholder. Nothing is written yet; the lesson outline is a proposal.

## Topic

[Databases](../../topics/databases/index.md)
