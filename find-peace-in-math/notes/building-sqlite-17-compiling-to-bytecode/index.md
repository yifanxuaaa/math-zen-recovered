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

- **Bytecode**: the query turned into a short program of simple instructions for a small virtual machine inside minisql, much as SQLite does. Each instruction is an **opcode**, such as "open a cursor on table t", "move to the first row", "read column 2", "jump if greater" or "output a row".
- **Registers**: numbered slots that hold values while the program runs. **Cursors**: the same cursors as in Lesson 5, one for each open table or index.
- **Compiling**: walking the parse tree from Lesson 6 and writing out instructions; a `WHERE` becomes a test and a jump, and the scan becomes a loop that jumps back.

**Picture:** `EXPLAIN`'s program for a real query beside the table: Step runs one opcode at a time, with the program counter, the registers and the cursor's position changing, and each "output a row" printing one. It moves only when you press Play, and replays a real minisql run.

Builds on: [Parsing and Evaluating Expressions](../parsing-expressions/index.md).

### The code

Adds `src/vm.c`, `src/compile.c`. The code blocks come from the tag `minisql-17`: the lines this lesson adds to `minisql-16` are marked, and numbered notes give the reason for each step.

### Cost

| Operation · case | Page reads | Page writes | CPU time | RAM |
| --- | --- | --- | --- | --- |
| Compile a statement · exact | 0 | 0 | O(n + e): tokenize, parse, emit | O(e) instructions |
| Run a scan with a `WHERE` · exact | the scan's (N/r)(1 + 1/(f−1)), as in Lesson 7 | 0 | O(N·e) opcodes | O(h·P), plus the registers |

Page reads still dominate; dispatching each opcode adds a few nanoseconds per row, which shows only when the file is already cached.

Measured: to be filled from `bench/results.csv` when the lesson is written.

### How SQLite does it

`vdbe.c`, `select.c`.

Reading: SQLite docs: "The SQLite Bytecode Engine".

### Checks

- Tests: `tests/lesson-17.sh` runs the same input through minisql and `sqlite3` and compares the output.
- Timing: `make bench`, compared with `sqlite3` on the same file, and the predicted page reads beside the measured ones.
<!-- recovered:end -->

## Items to Recheck

- Placeholder. Nothing is written yet; the lesson outline is a proposal.

## Topic

[Databases](../../topics/databases/index.md)
