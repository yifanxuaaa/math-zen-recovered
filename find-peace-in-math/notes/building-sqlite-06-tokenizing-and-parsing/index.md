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

- **Token**: the smallest piece of a statement that means something: a keyword (`SELECT`), a name (`t`), a number, a string in quotes, or a symbol (`>=`). The **tokenizer** turns the characters into tokens in one pass, skipping spaces and comments.
- **Grammar**: the rules for which sequences of tokens make a valid statement, written down for the small part of SQL this chapter supports.
- **Recursive-descent parser**: one C function per grammar rule, each calling the functions of the rules inside it. Operator precedence (`AND` binds tighter than `OR`) comes from one function per level.
- **Parse tree**: what the parser returns, the statement as a tree of nodes, ready to be run. A token that fits no rule stops the parser with its position.

**Picture:** The characters of `SELECT a, b FROM t WHERE a > 5 AND b = 'x'` turn into tokens one by one; then Step builds the tree node by node, beside the stack of parser functions that are running. It moves only when you press Play, and replays a real minisql run.

Builds on: [Parsing and Evaluating Expressions](../parsing-expressions/index.md).

### The code

Adds `src/tokenize.c`, `src/parse.c`. The code blocks come from the tag `minisql-06`: the lines this lesson adds to `minisql-05` are marked, and numbered notes give the reason for each step.

### Cost

| Operation · case | Page reads | Page writes | CPU time | RAM |
| --- | --- | --- | --- | --- |
| Tokenize n characters · exact | 0 | 0 | O(n) | O(t) tokens |
| Parse t tokens · exact | 0 | 0 | O(t) | O(e) tree nodes, plus a call stack as deep as the nesting |
| Reject bad input · worst | 0 | 0 | O(n): it stops at the first bad token | O(e) |

Nothing touches the disk: a statement is a few dozen characters, so parsing takes microseconds and never matters next to a scan.

Measured: to be filled from `bench/results.csv` when the lesson is written.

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
