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

- **Plan**: the way a query will be run, for example a full scan of the table or a search through an index. The **planner** chooses one before the query runs.
- **The cost of a plan**: the pages it will read. A scan reads (N/r)(1 + 1/(f−1)); an index that finds m rows reads about h_i + m/r_i + m·h_t (Lesson 8).
- **Selectivity**: the fraction m/N of rows a condition keeps. The index wins only when m/N is below about 1/r, about 2.8% on the test file, because each row it finds costs a trip down the table's tree, while a scan gets about r rows from every page.
- **Estimating m**: the planner cannot count the rows without running the query, so it guesses. Without `ANALYZE`, which stores statistics about each index, SQLite uses fixed default estimates.

**Picture:** A slider sets the fraction of rows a `WHERE` keeps; two bars show the predicted page reads of a scan and of the index plan on the test file, they cross near 1/r, and the planner's choice flips. Each point is checked against a real run. It moves only when you press Play, and replays a real minisql run.

Builds on: [The External-Memory Model](../external-memory-model/index.md).

### The code

Adds `src/plan.c`. The code blocks come from the tag `minisql-18`: the lines this lesson adds to `minisql-17` are marked, and numbered notes give the reason for each step.

### Cost

| Operation · case | Page reads | Page writes | CPU time | RAM |
| --- | --- | --- | --- | --- |
| Choose a plan · exact | 0 | 0 | O(indexes × conditions) | O(1) per candidate plan |
| Run a full scan · exact | (N/r)(1 + 1/(f−1)) | 0 | O(N·e) | O(h·P) |
| Run an index range of m rows, cold cache · exact | h_i + ⌈m/r_i⌉ + m·h_t | 0 | O(m·(h_t·log c + e)) | O(h·P) |

Page reads decide everything: choosing costs nothing next to running, and the planner's only job is to pick the plan that reads fewer pages. Ranking plans by estimated page reads, from statistics and a guessed selectivity for each condition, goes back to System R (Selinger et al., "Access path selection in a relational database management system", SIGMOD 1979).

Measured: to be filled from `bench/results.csv` when the lesson is written.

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
