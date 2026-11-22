# minisql: guide for agents

minisql is a small SQLite written in C, one lesson at a time, for the Math Zen chapter
"Building a SQLite" (Databases corner). It reads and writes real SQLite files: anything it
writes must open in `sqlite3`, and anything `sqlite3` writes must open in minisql, within the
lessons done so far. The code exists to be taught: each lesson is a page on the site and a
tag here.

The site's own rules (`../math-zen/AGENTS.md`) apply to the lesson pages.

## Layout

- `src/`: the engine, one file per layer (`file.c`, `record.c`, `btree.c`, `schema.c`,
  `tokenize.c`, `parse.c`, `exec.c`, `pager.c`, `journal.c`, `wal.c`, `main.c`), plus
  `bytes.h` (big-endian numbers) and `trace.c` (the trace the pictures replay).
- `tests/lesson-NN.sh`: each runs the same input through minisql and `sqlite3` and compares.
- `tests/fixtures/make.sh`: builds the test databases with `sqlite3`. Databases are never committed.
- `bench/bench.py`: times minisql against `sqlite3` and appends to `bench/results.csv`.
- Lesson pages: `../find-peace-in-math/notes/building-sqlite-NN-<slug>/index.md`.

## Commands

```sh
make              # optimized build: cc -std=c11 -O2
make debug        # -O0 -g with undefined-behaviour checks (SAN=address,undefined adds address checks)
make test         # every lesson's tests so far, on the debug build
make bench        # timings against sqlite3, appended to bench/results.csv
make clean        # also deletes the generated databases
```

Generated databases live in `$TMPDIR/minisql/`. `MINISQL_TRACE=1` makes minisql write one
JSON line per file read or write to standard error.

## Sources

| Need | Source |
| --- | --- |
| What a byte means | SQLite file format, sqlite.org/fileformat2.html: the contract |
| How SQLite does it | SQLite's source (public domain): quote it with file and function |
| Why the pager, journal and locks work that way | Haldar, *SQLite Database System: Design and Implementation* (cite, never copy) |
| Commit, locking, WAL, bytecode | sqlite.org: atomiccommit, lockingv3, wal, opcode |
| B-tree splits and logging in general | Petrov, *Database Internals* |

The lesson list, with each lesson's goal, cost and sources, is the set of placeholder pages
on the site (Databases, "Building a SQLite").

## Rules

1. **One lesson at a time.** A lesson is one page and one tag, `minisql-NN`. Do not start the
   next lesson, or add a feature no lesson asks for.
2. **The file format is the contract.** Never invent a format or a shortcut that `sqlite3`
   could not read. Each struct and constant names its section of the spec.
3. **`sqlite3` is the judge.** Every feature has a test comparing it with `sqlite3` on the same
   file, including its error messages. Once minisql writes files, every file it writes passes
   `PRAGMA integrity_check`.
4. **Every tag passes every earlier test.** `git checkout minisql-NN && make test` works.
5. **Plain C.** C11, libc and POSIX only, no dependencies, `-Wall -Wextra -Werror`.
   `make test` (the debug build) must pass before a tag.
6. **Simple first, fast when measured.** Write the clearest version. Optimize only when
   `make bench` shows a gap, and say on the lesson page what changed and why.
7. **Use SQLite's names** (pager, cell, payload, serial type, rowid) where the idea is the same,
   so a reader can open SQLite's source beside ours.
8. **A lesson's code fits on its page.** About 300 new lines at most; otherwise split or simplify,
   and ask.
9. **Disk stays small.** No database over about 50 MB, generated only under `$TMPDIR/minisql/`,
   deleted by `make clean`. Never commit a database or a build output.

## A lesson page

Six sections: Goal, The idea, The code, Cost, How SQLite does it, Checks.

The reader is a programmer who knows some C but has never looked inside a database. Start
from a question and a picture, say every term in plain words the first time, and prefer an
animation (with Play, Step and Reset, never starting by itself) to an argument. No proofs:
state a result, cite where it is shown, give a one-line reason. General foundations (number
representation, big-O, the external-memory model, caching, binary search, parsing...) live in
the Algorithms corner; link to them instead of explaining them.

- **The code** never pastes code. A fence names the file and tag and the build fills it in:

  ````
  ```c file=src/file.c tag=minisql-01 lines=10-24
  @12 A note on line 12, shown as a numbered marker.
  ```
  ````

  Lines the tag adds to the previous tag are marked. Tags never move, so line ranges stay true.
- **Cost** is two tables. First `Operation · case | Page reads | Page writes | CPU time | RAM`
  (plus an fsync column in Lessons 14–16), the case one of exact, worst, expected, amortized,
  with one sentence under it on what dominates. Then the measurements, copied from
  `bench/results.csv`, never from memory: `Workload | minisql: time, peak RAM | sqlite3: time,
  peak RAM | reads predicted → measured`, with a line naming the machine, OS, compiler, sqlite3
  version and tag.
- **Symbols**, the same in every lesson: N rows, M pages in the file, P page size, U usable
  bytes, k columns, L payload bytes, r rows per leaf, f fan-out (children per interior page),
  h height (pages on a root-to-leaf path), B cached pages, D pages a transaction changes,
  W and W′ frames and distinct pages in the WAL, E schema entries (tables, indexes, views
  and triggers). RAM is in bytes: O(h·P), not O(h).
- **Checks** lists the tests and whether the predicted page reads matched the measured ones.
- Movable pictures replay a real minisql run or a real database made by `sqlite3`.

## Before you say a lesson is done

- `make test` passes, including every earlier lesson.
- `make bench` ran and the Cost section's measured table matches `bench/results.csv`.
- The tag `minisql-NN` exists and is pushed; `make clean` leaves no databases behind.
- The page builds with no warning, and you looked at it in the browser, also at phone width.
