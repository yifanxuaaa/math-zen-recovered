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

### The code

Adds `src/file.c`, `src/main.c`, the `Makefile`, the test and timing scripts. Shown as the change from the tag `minisql-00` (the empty project); the finished lesson is the tag `minisql-01`.

### How SQLite does it

`btree.c`, `lockBtree` (reading and checking the header).

Reading: File format: "The Database Header".

### Checks

- Tests: `tests/lesson-01.sh` runs the same input through minisql and `sqlite3` and compares the output.
- Timing: `make bench`, compared with `sqlite3` on the same file.
<!-- recovered:end -->

## Items to Recheck

- Placeholder. Nothing is written yet; the lesson outline is a proposal.

## Topic

[Databases](../../topics/databases/index.md)
