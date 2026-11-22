---
id: "note-building-sqlite-18-query-planner"
type: "note"
title: "A Simple Query Planner"
primary_topic: "building-sqlite"
status: "planned"
origin: "new"
tags: []
---

# A Simple Query Planner

> Building a SQLite, lesson 18 of 18 (Going further). A placeholder: what the lesson will cover.

## Prerequisites

- [Compiling Queries to Bytecode](../building-sqlite-17-compiling-to-bytecode/index.md)

## Writing

<!-- recovered:start -->
### Goal

minisql picks an index or a full scan the way `sqlite3` does for the chapter's queries, and says which.

### The idea

- The cost of a plan, counted in pages read.
- Estimating how many rows a condition keeps.

### The code

Adds `src/plan.c`. Shown as the change from the tag `minisql-17`; the finished lesson is the tag `minisql-18`.

### How SQLite does it

`where.c`.

Reading: SQLite docs: "The SQLite Query Optimizer Overview".

### Checks

- Tests: `tests/lesson-18.sh` runs the same input through minisql and `sqlite3` and compares the output.
- Timing: `make bench`, compared with `sqlite3` on the same file.
<!-- recovered:end -->

## Items to Recheck

- Placeholder. Nothing is written yet; the lesson outline is a proposal.

## Topic

[Databases](../../topics/databases/index.md)
