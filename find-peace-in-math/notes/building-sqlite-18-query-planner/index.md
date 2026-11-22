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

Adds `src/plan.c`. The code blocks come from the tag `minisql-18`: the lines this lesson adds to `minisql-17` are marked, and numbered notes give the reason for each step.

### Cost

The planner compares estimated page reads, N/r for a scan against h + m/r for an index returning m rows, and picks the cheaper one.

### How SQLite does it

`where.c`.

Reading: SQLite docs: "The SQLite Query Optimizer Overview".

### Checks

- Tests: `tests/lesson-18.sh` runs the same input through minisql and `sqlite3` and compares the output.
- Timing: `make bench`, compared with `sqlite3` on the same file, and the predicted page reads beside the measured ones.
<!-- recovered:end -->

## Items to Recheck

- Placeholder. Nothing is written yet; the lesson outline is a proposal.

## Topic

[Databases](../../topics/databases/index.md)
