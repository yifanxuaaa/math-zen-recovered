---
id: "note-building-sqlite-06-tokenizing-and-parsing"
type: "note"
title: "Tokenizing and Parsing a Little SQL"
primary_topic: "building-sqlite"
status: "planned"
origin: "new"
tags: []
---

# Tokenizing and Parsing a Little SQL

> Building a SQLite, lesson 6 of 18 (Queries). A placeholder: what the lesson will cover.

## Prerequisites

- [A Full Table Scan](../building-sqlite-05-full-table-scan/index.md)

## Writing

<!-- recovered:start -->
### Goal

Parse `SELECT` statements with a column list and a `WHERE` clause into a tree, and reject bad input with the position of the error.

### The idea

- The grammar of the subset this chapter supports.
- A tokenizer, then a recursive-descent parser.

### The code

Adds `src/tokenize.c`, `src/parse.c`. The code blocks come from the tag `minisql-06`: the lines this lesson adds to `minisql-05` are marked, and numbered notes give the reason for each step.

### Cost

O(n) time and memory for a statement of n characters. No page reads.

### How SQLite does it

`tokenize.c`, `sqlite3GetToken`; `parse.y` (SQLite uses the Lemon parser generator).

Reading: SQLite docs: "SQL As Understood By SQLite".

### Checks

- Tests: `tests/lesson-06.sh` runs the same input through minisql and `sqlite3` and compares the output.
- Timing: `make bench`, compared with `sqlite3` on the same file, and the predicted page reads beside the measured ones.
<!-- recovered:end -->

## Items to Recheck

- Placeholder. Nothing is written yet; the lesson outline is a proposal.

## Topic

[Databases](../../topics/databases/index.md)
