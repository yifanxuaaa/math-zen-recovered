---
id: "note-building-sqlite-01-file-and-pages"
type: "note"
title: "The Database File: Header and Pages"
primary_topic: "building-sqlite"
status: "planned"
origin: "new"
tags: []
---

# The Database File: Header and Pages

> Building a SQLite, lesson 1 of 18 (Reading a database file). A placeholder: what the lesson will cover.

## Prerequisites

- Reading C, and a terminal with `sqlite3` (it comes with macOS).

## Writing

<!-- recovered:start -->
### Goal

`./minisql test.db .dbinfo` prints the same page size, page count and text encoding as `sqlite3 test.db .dbinfo`.

### The idea

- A database file is an array of fixed-size pages, numbered from 1.
- The 100-byte header at the start of page 1: what each field means.
- Big-endian integers, and why a page size of 65,536 is stored as 1.

**Picture:** Click a field of the 100-byte map to see its bytes and how they decode (`10 00` → 4096). It moves only when you press Play, and replays a real minisql run.

### The code

Adds `src/file.c`, `src/main.c`, the `Makefile`, the test and timing scripts. The code blocks come from the tag `minisql-01`: the lines this lesson adds to `minisql-00` (the empty project) are marked, and numbered notes give the reason for each step.

### Cost

Opening reads 100 bytes: O(1) time and memory, whatever the size of the file.

### How SQLite does it

`btree.c`, `lockBtree` (reading and checking the header).

Reading: File format: "The Database Header".

### Checks

- Tests: `tests/lesson-01.sh` runs the same input through minisql and `sqlite3` and compares the output.
- Timing: `make bench`, compared with `sqlite3` on the same file, and the predicted page reads beside the measured ones.
<!-- recovered:end -->

## Items to Recheck

- Placeholder. Nothing is written yet; the lesson outline is a proposal.

## Topic

[Databases](../../topics/databases/index.md)
