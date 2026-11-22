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

- **Allocating a root page**: a new table needs a page for its B-tree to start on. It comes from the freelist, or is added at the end of the file, and starts as an empty leaf.
- **The schema row**: one row inserted into `sqlite_schema` (Lesson 4): `table`, the name twice, the root page number and the `CREATE TABLE` text.
- **Schema cookie**: a counter in the file header that every change to the schema increases. A program that has the file open sees it change and reads the schema again before running its next statement.

**Picture:** Step through `CREATE TABLE` on a real file: a page is taken from the freelist or added at the end, page 1 gains a schema row, and the schema cookie and change counter tick in the header. It moves only when you press Play, and replays a real minisql run.

Builds on: [Free Lists and Fragmentation](../free-lists-and-fragmentation/index.md).

### The code

Adds `src/schema.c` (writing). The code blocks come from the tag `minisql-13`: the lines this lesson adds to `minisql-12` are marked, and numbered notes give the reason for each step.

### Cost

| Operation · case | Page reads | Page writes | CPU time | RAM |
| --- | --- | --- | --- | --- |
| `CREATE TABLE`, schema fits on page 1 · exact | 1 (page 1), plus 1 if the root comes from a freelist trunk | 2: the new root and page 1, plus the trunk if used | O(n) to parse, O(c) to insert the row | O(P) per page touched |
| `CREATE TABLE`, schema larger than page 1 · worst | h of the schema tree | the new root, the schema leaf and page 1, more if the leaf splits | O(n + h·log c + c) | O(h·P) |

Two page writes dominate, whatever the size of the file: creating a table costs the same in an empty database as in a full one.

Measured: to be filled from `bench/results.csv` when the lesson is written.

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
