---
id: "note-building-sqlite-02-varints-and-records"
type: "note"
title: "Varints and the Record Format"
primary_topic: "building-sqlite"
status: "planned"
origin: "new"
tags: []
---

# Varints and the Record Format

> Building a SQLite, lesson 2 of 18 (Reading a database file). A placeholder: what the lesson will cover.

## Prerequisites

- [The Database File: Header and Pages](../building-sqlite-01-file-and-pages/index.md)

## Writing

<!-- recovered:start -->
### Goal

Decode any row of the test database into its values, the same values `sqlite3` returns.

### The idea

- The varint: 1 to 9 bytes, why it is never ambiguous, and how many bytes a number takes.
- A record: a header of serial types, then the values.
- Serial types: NULL, integers of each width, floats, the constants 0 and 1, text and blobs.

**Picture:** Type a number and see its varint bytes; step through decoding a record. It moves only when you press Play, and replays a real minisql run.

### The code

Adds `src/record.c`. The code blocks come from the tag `minisql-02`: the lines this lesson adds to `minisql-01` are marked, and numbered notes give the reason for each step.

### Cost

A varint is at most 9 bytes, so decoding one is O(1). A record with k columns and L bytes of values costs O(k + L) time and O(k) memory.

### How SQLite does it

`util.c`, `sqlite3GetVarint`; `vdbeaux.c`, `sqlite3VdbeSerialGet`.

Reading: File format: "Record Format".

### Checks

- Tests: `tests/lesson-02.sh` runs the same input through minisql and `sqlite3` and compares the output.
- Timing: `make bench`, compared with `sqlite3` on the same file, and the predicted page reads beside the measured ones.
<!-- recovered:end -->

## Items to Recheck

- Placeholder. Nothing is written yet; the lesson outline is a proposal.

## Topic

[Databases](../../topics/databases/index.md)
