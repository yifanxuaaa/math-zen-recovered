---
id: "note-building-sqlite-11-splitting-pages"
type: "note"
title: "Splitting Pages"
primary_topic: "building-sqlite"
status: "planned"
origin: "new"
tags: []
---

# Splitting Pages

> Building a SQLite, lesson 11 of 18 (Writing). A placeholder: what the lesson will cover.

## Prerequisites

- [Inserting into a Leaf Page and the Freelist](../building-sqlite-10-inserting-into-a-leaf/index.md)

## Writing

<!-- recovered:start -->
### Goal

Insert 100,000 rows with random rowids, and 100,000 into a table with an index on a random column; `PRAGMA integrity_check` passes and `sqlite3` reads back the same rows.

### The idea

- **Insert order**: a rowid table gives each new row the largest rowid so far plus one, so plain `INSERT`s always land in the rightmost leaf. Random order needs explicit random rowids, or an index on a column with random values.
- **Split**: when a cell does not fit, the full page's cells are divided over two pages, and a **divider key**, the key that separates them, goes into the parent with a pointer to the new page. If the parent is full, it splits too.
- **Splitting the root**: the root's page number is fixed (`sqlite_schema` records it), so the root cannot move. Its contents go to a new child, which then splits, and the root keeps only the two pointers. This is the only way the tree grows taller.
- **Same depth**: the tree only grows at the top, so every leaf stays at the same depth.

**Picture:** Rows with random rowids pour into a real tree: a full leaf splits, its divider rises into the parent, and when the root fills, its contents drop into a new child and the tree grows a level. A gauge shows how full the pages are on average. It moves only when you press Play, and replays a real minisql run.

Builds on: B-Trees (Algorithms corner), [Big-O and Cost](../big-o-and-cost/index.md).

### The code

Adds `src/btree.c` (balance). The code blocks come from the tag `minisql-11`: the lines this lesson adds to `minisql-10` are marked, and numbered notes give the reason for each step.

### Cost

| Operation · case | Page reads | Page writes | CPU time | RAM |
| --- | --- | --- | --- | --- |
| Insert, no split · exact | h | 2: the leaf and page 1 | O(h·log c + c) | O(h·P) |
| Insert that splits every level up to the root · worst | h | at most 2h + 2 with two-way splits | O(h·c) | O(h·P) |
| Insert, with inserts only · amortized | h | 2 + O(1/r) | O(h·log c + c) | O(h·P) |

Page writes dominate. Splits are rare: with inserts only there are O(1/r) splits per insert, amortized, because a split leaves two half-full pages that need many more inserts before either splits again (Mehlhorn, *Data Structures and Algorithms 1*, 1984, §III.5.3).

How full the pages end up decides the size of the file. With 50/50 splits and random inserts, pages are about ln 2 ≈ 69% full, so the file is about 1/ln 2 ≈ 1.44 times its data (Yao, "On random 2–3 trees", Acta Informatica 9, 1978; Knuth, *The Art of Computer Programming*, vol. 3, §6.2.4). SQLite does better: `balance_nonroot` spreads the cells over up to three siblings, and measured pages about 88% full for random inserts and about 99% for inserts in order, where `balance_quick` starts a new rightmost leaf instead of splitting.

Measured: to be filled from `bench/results.csv` when the lesson is written.

### How SQLite does it

`btree.c`, `balance_nonroot` and `balance_deeper`.

Reading: Petrov, *Database Internals*, on B-tree splits.

### Checks

- Tests: `tests/lesson-11.sh` runs the same input through minisql and `sqlite3` and compares the output.
- Compared: `PRAGMA integrity_check` and the rows themselves, not the exact height or file size, since minisql and SQLite split pages differently.
- Timing: `make bench`, compared with `sqlite3` on the same file, and the predicted page reads beside the measured ones.
<!-- recovered:end -->

## Items to Recheck

- Placeholder. Nothing is written yet; the lesson outline is a proposal.

## Topic

[Databases](../../topics/databases/index.md)
