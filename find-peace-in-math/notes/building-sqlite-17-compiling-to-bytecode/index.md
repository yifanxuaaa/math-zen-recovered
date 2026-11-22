---
id: "note-building-sqlite-17-compiling-to-bytecode"
type: "note"
title: "Compiling Queries to Bytecode"
primary_topic: "building-sqlite"
status: "planned"
origin: "new"
tags: []
---

# Compiling Queries to Bytecode

> Building a SQLite, lesson 17 of 18 (Going further). A placeholder: what the lesson will cover.

## Prerequisites

- [The Write-Ahead Log](../building-sqlite-16-write-ahead-log/index.md)

## Writing

<!-- recovered:start -->
### Goal

`EXPLAIN` prints a small program for each query, and running it gives the same rows as before.

### The idea

- Opcodes, registers and cursors.
- Compiling the parse tree into a program.

### The code

Adds `src/vm.c`, `src/compile.c`. Shown as the change from the tag `minisql-16`; the finished lesson is the tag `minisql-17`.

### How SQLite does it

`vdbe.c`, `select.c`.

Reading: SQLite docs: "The SQLite Bytecode Engine".

### Checks

- Tests: `tests/lesson-17.sh` runs the same input through minisql and `sqlite3` and compares the output.
- Timing: `make bench`, compared with `sqlite3` on the same file.
<!-- recovered:end -->

## Items to Recheck

- Placeholder. Nothing is written yet; the lesson outline is a proposal.

## Topic

[Databases](../../topics/databases/index.md)
