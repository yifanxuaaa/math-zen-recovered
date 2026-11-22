---
id: "note-building-sqlite-04-schema-table"
type: "note"
title: "The Schema Table"
primary_topic: "building-sqlite"
status: "planned"
origin: "new"
tags: []
---

# The Schema Table

> Building a SQLite, lesson 4 of 18 (Reading a database file). A placeholder: what the lesson will cover.

## Prerequisites

- [B-Tree Pages: Cells, Leaves and Interior Pages](../building-sqlite-03-b-tree-pages/index.md)

## Writing

<!-- recovered:start -->
### Goal

`./minisql test.db .tables` lists the same tables as `sqlite3`.

### The idea

- **Schema**: the list of tables and indexes in a database, with the `CREATE` statement of each. SQLite keeps it in an ordinary table, `sqlite_schema`, whose B-tree starts on page 1, right after the file header.
- **Schema rows**: each has five columns: the kind (`table` or `index`), its name, the table it belongs to, its root page and its SQL text.
- **Root page**: the page number where a table's or an index's B-tree starts. Knowing a table's name, minisql finds its root page here, then reads the tree from Lesson 3.

**Picture:** Page 1 of a real database: the 100-byte file header, then the schema rows as cells. Step through the rows, and each one's root page number draws an arrow to the page where that table's tree begins. It moves only when you press Play, and replays a real minisql run.

### The code

Adds `src/schema.c`. The code blocks come from the tag `minisql-04`: the lines this lesson adds to `minisql-03` are marked, and numbered notes give the reason for each step.

### Cost

| Operation · case | Page reads | Page writes | CPU time | RAM |
| --- | --- | --- | --- | --- |
| Read the schema when opening a file · exact | the pages of `sqlite_schema`: usually 1, page 1 | 0 | O(bytes of schema) | O(bytes of schema), kept for the session |
| Find a table by name · worst | 0 | 0 | O(schema rows), a linear search | O(1) |

One read when the file opens dominates; after that the schema is in memory and a query pays nothing to find its table.

Measured: to be filled from `bench/results.csv` when the lesson is written.

### How SQLite does it

`prepare.c`, `sqlite3InitOne`.

Reading: File format: "Storage Of The SQL Database Schema".

### Checks

- Tests: `tests/lesson-04.sh` runs the same input through minisql and `sqlite3` and compares the output.
- Timing: `make bench`, compared with `sqlite3` on the same file, and the predicted page reads beside the measured ones.
<!-- recovered:end -->

## Items to Recheck

- Placeholder. Nothing is written yet; the lesson outline is a proposal.
- Carried over from the Lesson 3 review (the code at `minisql-03` stays as tagged):
  - Refuse a table-interior page with no cells unless it is page 1, as `sqlite3` does. At `minisql-03`, an empty interior root counts and prints only its right-most child. Add the case to `tests/lesson-04.sh`.
  - `btree.c` forms pointers past the page buffer before checking (`f->page + at`, `hdr + … + 2*cells`). Compare integer offsets first.
  - The comment on `btree.c` line 32 says the read cap catches "a cycle"; the depth limit stops cycles, the read cap stops a page reached from two parents. Lesson 3's page says this is corrected in Lesson 4.
  - `file.c` (Lesson 1) trusts a header page count larger than the file. `sqlite3` says "malformed"; refuse it too.

## Topic

[Databases](../../topics/databases/index.md)
