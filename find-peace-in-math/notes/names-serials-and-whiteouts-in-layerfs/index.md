---
id: "note-names-serials-and-whiteouts-in-layerfs"
type: "note"
title: "Names Without Copy-Up: Serials, Whiteouts and Renames in LayerFS"
primary_topic: "layerfs-overlay"
status: "draft"
origin: "new"
tags: []
---

# Names Without Copy-Up: Serials, Whiteouts and Renames in LayerFS

> Why renaming a directory with 25,000 files in it writes three rows in LayerFS: a name points at a number that never changes, so moving a name moves nothing else.

## Prerequisites

- [The Workspace View: Base and Overlay in LayerFS](../the-workspace-view-in-layerfs/index.md)
- [B-Trees](../b-trees/index.md)
- [Building a SQLite, Lesson 8: Index Lookup](../building-sqlite-08-index-lookup/index.md)
- [Files as Ropes and Trees in LayerFS](../files-as-ropes-and-trees-in-layerfs/index.md)
- [Big-O and Cost](../big-o-and-cost/index.md)

## Writing

<!-- recovered:start -->
### Two commands

An agent is working in its Workspace on a repository of 70,000 files. It runs `mv src lib` on a `src/` of 1,000 files, then `rm -rf build` on a `build/` of 100. How much work is each?

On overlayfs, the first one fails: `src/` belongs to the read-only lower layer, and renaming a lower directory returns an error that tells `mv` to copy the whole tree instead, every file and every byte. A mount option, `redirect_dir`, avoids the copy by copying up the directory itself and leaving a note on it that says where its contents really are.

In LayerFS the rename writes three small rows, whether `src/` holds 1,000 files or 25,000. Nothing under the directory is read, copied or rewritten, and every file keeps the number it had. The trick is the shape of a name: it points at a number, the file's *serial*, never at a path or at bytes.

![mv src lib in LayerFS: lib/ is serial 7 beside a whiteout for src, the files under it green and untouched; the live page holds three rows: a whiteout for (1, "src"), (1, "lib") bound to 7, and the root's row.](assets/rename.svg)

Press Play or Step, then run the same command on overlayfs, with its default options and with `redirect_dir`. Across the top, the part speaking is in the Overlay tone and the part spoken to is dashed; a thick dark outline is a read, orange a live row, green shared with no byte copied, red overlayfs's copies or a refusal, and a dashed box with a small × a whiteout. Serials are illustrative.

### Where this happens

![The eight parts of the LayerFS Overlay as two rows. A file call comes from the Kernel, outside LayerFS, and runs right through the Lookup and the Writer into the Notebook; the Notebook is sealed down to the Sealer, and the commit runs left through the Publisher and the Installer, which lays a new Base under the Notebook. The Lookup reads the Notebook and the Base (dashed). Highlighted here: the Lookup, the Writer and the Notebook.](assets/map.svg)

LayerFS Overlay, 3 of 6. Before: [The Workspace View: Base and Overlay in LayerFS](../the-workspace-view-in-layerfs/index.md). Next: [Bytes in the Overlay: Cells, Pieces and Fall-Through in LayerFS](../cells-pieces-and-fall-through-in-layerfs/index.md).

Three parts handle a name. The **Lookup** answers "what does this name hold?" from the live page, then the sealed page, then the Base ([chapter 2](../the-workspace-view-in-layerfs/index.md#lookup)). The **Writer** turns a change into final rows. The **Notebook** keeps this Workspace's private changes, one row per changed name and per changed file. This chapter is about what the Writer stores when a name changes, and how a directory is listed through all three layers.

### Names point at serials

**A serial is a file's identity.** Every file, directory and symlink has one, a positive 63-bit number. It is never reused: one allocator per project hands out ranges, and a mounted Workspace takes 1,024 serials at a time; a range is spent once handed out, so a serial that goes unused is skipped, never handed out twice. The Base, the committed snapshot under the Notebook, is keyed the same way: its table of files is a tree keyed by serial, and a folder maps each name to a serial ([Files as Ropes and Trees in LayerFS](../files-as-ropes-and-trees-in-layerfs/index.md#a-filesystem-is-a-tree-of-trees)).

**A name is a row keyed by its parent's serial and the name.** The Notebook keeps one row per changed name: (parent serial, name, page) → serial. The key is a [B-tree](../b-trees/index.md) key, so finding a name's rows is [one index seek](../building-sqlite-08-index-lookup/index.md), $O(\log N)$ for $N$ rows. One seek returns the name's row in the live page and its newest row below, in the sealed page, at once; with neither, the Base decides.

**A row with no serial is a whiteout.** It says "this name is gone here", and hides the name in the layers below. A whiteout is written only where something below still has the name: removing a name that exists only in this Workspace deletes its row, and leaves nothing behind. Each row also records, in one bit computed when it is written, whether the layer below binds the name, so a later removal knows whether to leave a whiteout or drop the row without asking the Base again.

**A directory's row carries two counts:** `entries`, its visible names, and `subdirs`, those that are directories. Both move in the same transaction as the name that changes them. For a directory still in the Base, the first change in it fills its row from the Base: `entries` comes from the directory's root page, one object, with no listing, but `subdirs` is not stored in the committed format, so it is counted once by listing the directory in windows of 256 names and reading their kinds, then remembered under the directory's hash ([chapter 2](../the-workspace-view-in-layerfs/index.md#getattr-and-open)). After that both counts are in the row. So "is this directory empty?" is one number, and a directory's link count, which some tools such as `find` use, is `subdirs` + 2.

> **LayerFS calls it …** The Notebook is the overlay database, `overlay.sqlite`, one per Workspace. A name row is an `fs_entry` row, primary key `(parent, name, generation)`, with `inode` NULL for a whiteout and `inherited` for the bit; a file's row is an `fs_inode` row, primary key `(inode, generation)`, with `nlink`, `entries` and `subdirs` among its columns. Pages are *generations*: the live page is the active generation, the sealed one the captured generation ([chapter 5](../capture-in-layerfs/index.md#generations)). A name is 1 to 255 bytes and is compared as bytes.

After the story's name changes (the rename, `rm -rf build` with its 100 files and the new `notes.md`), plus one extra command to show a hard link, `ln notes.md docs/notes.md`, the live page holds:

| Row | Key | Value |
| --- | --- | --- |
| name | (1, `src`), (1, `build`) | whiteouts |
| name | (1, `lib`) | serial 7 |
| name | (8, `out0.o`), (8, `out1.o`), … | 100 whiteouts, one per file of `build/` |
| name | (1, `notes.md`), (5, `notes.md`) | serial 100, twice: a hard link |
| file | 1 (root), 5 (`docs/`) | new counts |
| file | 8 (`build/`), 200, 201, … | link count 0: removed, 101 rows |
| file | 100 (`notes.md`) | link count 2 |

Nothing in the table names a file under `lib/`, and no row holds a path.

### Six operations, row by row

Each operation is one job: the Writer reads the rows it needs, checks the POSIX rules, and stores the final rows in one SQLite transaction with one reply. A job changes at most four file rows and two names, enough for a rename that replaces something.

1. **Create** (`creat`, `mkdir`, `symlink`). Read the parent and the name, which must be free; take the next serial. Write three rows: the new file, the name bound to it, and the parent with `entries` (and `subdirs` for a directory) one higher. A symlink's target, one 4 KiB cell at most, goes in the same transaction.
2. **Unlink.** Read the parent, the name and the file. Write three rows: the name becomes a whiteout if the layer below binds it, else its row is deleted; the file's link count and the parent's `entries` drop by one. A file with no name left keeps its row at link count 0, so its serial cannot fall through to the Base's copy, while a process that has it open goes on using it.
3. **Rmdir.** The same three rows. Emptiness is the check `entries = 0` on the directory's row: one row read, however many names it once had, whiteouts included.
4. **Rename.** Read both parents and both names. Write the old name unbound (a whiteout if the layer below binds it), the new name bound to the same serial, and each parent: three rows in one directory, four across two; renaming over a name also drops that file's link count. The moved file or directory keeps its serial, so nothing is written for it or beneath it.
5. **Rename's cycle check.** Moving a directory into another parent must not put it inside itself. The Writer walks up from the destination to the root, one link per level, checking each link against the current rows, and refuses (`EINVAL`) if it meets the directory being moved. A path has at most 256 parts, so the walk is bounded, and it never visits the moved directory's subtree. For a request from the kernel, the walk starts from where the kernel last saw each directory and rechecks every link, since an install may have moved one.
6. **Link.** Write three rows: the file's link count one higher, the new name bound to the same serial, and the parent. Hard links share one serial, one row and one set of bytes; directories cannot be linked.

A file renamed over another records it as its *predecessor*, a delta base for the Commit, because many editors save by renaming a new file over the old ([Files as Ropes and Trees in LayerFS](../files-as-ropes-and-trees-in-layerfs/index.md#the-change-step-by-step)).

`rm -rf build` is not one operation: `rm` removes each file, then the directory. For $m$ Base files that is $m$ unlinks of three rows each and a final `rmdir` that checks one count, leaving $2m + 3$ rows: a whiteout and a removed-file row per file, plus `build/`'s row, its whiteout and the root's row. For the story's 100 files that is 203 rows, 202 of them new, since the rename already wrote the root's row in the same page.

### Inode numbers that stay put

What the kernel reports as a file's inode number, `st_ino`, is its serial plus one; the root is always 1. The serial survives everything a name goes through: a rename, a move to another directory, a hard link, a Capture, a Commit and a new mount of the same Branch. Tools that remember inode numbers, such as `git`'s index and `rsync -H`, see the same file as the same file.

The exception is a merge with another agent's Commit, and only for a file the merge drops: one the other agent deleted, one it replaced at the same name, or a merged file that must take a new serial. The kernel's old number then answers "stale file handle" (`ESTALE`) instead of naming something else; a file both agents edited keeps its serial ([chapter 6](../commit-and-install-in-layerfs/index.md#stale)).

overlayfs's documentation says that for a file `st_ino` is unique only together with `st_dev`, and both can change over its lifetime, as when a copy-up gives it a new inode; `xino` composes a number from the real inode and the layer, persistent only when every layer supports NFS file handles.

### Listing a directory: an ordered merge in windows

`ls` at the repository root must show the Base's names, minus the whiteouts, plus the new names, with the newest layer winning. Every list is sorted by name, so this is one ordered merge of three sorted lists, like a merge step of merge sort.

![The last window of listing the repository root with windows of 3 keys: the Base page holds src and tests, the sealed rows a whiteout for src, the live rows notes.md. Keys visited in order: notes.md, listed from the live page; src, hidden by the sealed whiteout; tests, listed from the Base. The whole listing is 8 names over 3 windows.](assets/merge.svg)

Press Play or Step. The columns are what one window fetched; the key being read has a thick dark outline, and each listed name's chip shows its layer on its left edge. "The test" replays LayerFS's own test with the real window.

1. **Fetch.** A window starts after the last name the previous one visited (at the beginning for the first). One index seek reads up to 1,024 live rows of the directory after that name, one more up to 1,024 sealed rows, each with the kind of its file in the same statement, and the Base supplies a page of up to 1,024 names after it.
2. **Merge.** Take the smallest name at the heads of the three lists. If several lists have it, the sealed row beats the Base and the live row beats both; if the winner is a whiteout, the name is hidden. Either way it counts as a visited key.
3. **Stop** after 1,024 visited keys, or as soon as the Base page is used up and says it has more: a local name past that point could skip Base names in between.
4. **Resume.** The window's last visited name is the place to resume. Nothing is kept between windows, so a name that stays bound during the whole listing is listed exactly once, and a name created or removed meanwhile may or may not appear.

The kernel asks for one reply at a time. LayerFS fills a reply with entries until it would pass 128 KiB, each entry taking 24 bytes plus its name, rounded up to 8, or until the kernel's own buffer is full. The names the kernel accepted become its resume points ("cookies"); a window whose names were all hidden lists nothing but still gives a resume point, and the next window is read at once. LayerFS's test removes 2,050 Base names: the first two windows each visit 1,024 whiteouts and list nothing, and the third visits 10 keys and lists the 8 remaining names.

> **LayerFS calls it …** The window is `PAGE_ROWS` (1,024). The Base page is `list_after_bytes` with 1,024 rows and 271,360 bytes, 1,024 rows of the longest name, so it always ends on its row bound. The reply budget is `READ_WINDOW`.

### Cost

Sizes: $N$ rows in the Notebook; $h$ levels of a Base directory tree; $d$ parts in a path (at most 256); $m$ files under a directory; $F$ bytes in a file; $n$ distinct names a listing visits, whiteouts included, $\ell$ of them with Notebook rows; $w$ = 1,024, the window; $L$ overlayfs lower layers.

| Operation | LayerFS time | LayerFS rows written | overlayfs | Case |
| --- | --- | --- | --- | --- |
| Create | $O(\log N + h)$ | 3 | $O(1)$ in the upper layer, after copying up the parent directory and its ancestors once, $O(d)$ | worst |
| Unlink | $O(\log N + h)$ | 3 | a whiteout, after the same copy-up of the parents | worst |
| Rmdir of an empty directory | $O(\log N + h)$ | 3 | $O(n \log n)$: reads the merged list, deletes the whiteouts | worst |
| Rename a file | $O(\log N + h)$ | 3 to 6 | a lower file is copied up first: $O(F)$ | worst |
| Rename a directory, same parent | $O(\log N + h)$ | 3, for any $m$ | default: `EXDEV`, then `mv` copies, $O(m + \text{bytes})$; `redirect_dir`: $O(1)$ objects, then each lookup below follows the redirect, $O(L)$ | worst |
| Move a directory to another parent | $O(d(\log N + h))$ | 4 | as above | worst |
| Link | $O(\log N + h)$ | 3 | a lower file is copied up first, $O(F)$; without `index` a copy-up breaks existing hard links | worst |
| Count a Base directory's subdirectories, at the first change in it | $O(n + \tfrac{n}{256} h)$ | — | none: the real directory has a link count | once per directory, then remembered |
| A serial for a create | $O(1)$ | — | — | amortized |
| `rm -rf` of $m$ Base files | $O(m(\log N + h))$ | $3m + 3$; $2m + 3$ remain | $m$ whiteouts, then the last rmdir reads the $2m$ merged names and deletes $m$ whiteouts | worst |
| List a whole directory | $O(n + \ell \log N + \tfrac{n}{w}(h + \log N))$ | — | first read of a merged directory: $O(n \log n)$, all $n$ names cached | worst |
| Memory of a listing | $O(w)$: at most 3 × 1,024 rows | — | $O(n)$, the whole merged list | worst |

- **Create, unlink, link.** Two to four index seeks of $O(\log N)$ each (the model's count) and three row writes; a Base name not yet in memory costs one descent of its Base tree, $O(h)$.
- **Counting subdirectories.** The first change in a Base directory of $n$ names lists it once, $\lceil n/256 \rceil$ windows, each a Base page read and one batch of kind lookups; the count is then remembered (16,384 per daemon) and the directory's row holds it, so later changes pay nothing for it.
- **Rmdir.** Emptiness is a count kept in the directory's row, so no listing is read; overlayfs proves a merged directory empty by reading its whole merged listing.
- **Rename.** Two names and one or two parent rows; a replaced file adds its row and a predecessor row. The moved serial is untouched, so $m$ is absent; overlayfs by default copies every file, and with `redirect_dir` copies up one directory and sets one extended attribute.
- **Move to another parent.** The cycle check adds at most $d$ link checks, each a seek and possibly a Base fact.
- **Serials.** One allocator call per 1,024 creates; the rest are a counter in memory.
- **`rm -rf`.** $m$ unlinks of three row writes each. Both systems pay $O(m)$; LayerFS's whiteouts are rows of the name plus four integers, and the final rmdir reads one count.
- **Listing.** Each window seeks twice in the Notebook, reads a Base page, $O(h)$ plus its rows, and merges three lists of up to 1,024 in one pass; each local row costs a seek for its kind, and Base kinds come in one batch per level of the Base's table of files.
- **Memory of a listing.** A window holds at most 1,024 rows of each list and nothing survives it; overlayfs keeps the whole merged list, in a red-black tree, while the directory is open.

![Bars on a log scale for m or n of 500 and 25,000. Renaming a directory holding m files copies no file in LayerFS or in overlayfs with redirect_dir, and every file in overlayfs by default. Proving a directory of m removed names empty reads one count in LayerFS and 2m names in overlayfs. A listing holds at most 1,024 names in LayerFS and all n in overlayfs.](assets/cost.svg)

In practice the CPU work here is small. What costs is SQLite pages, which live in the Notebook's own page cache (2 MiB by default) and are never synced to disk; and for a Base directory not yet in memory, fetching its pages from the Store. On overlayfs, what costs is the bytes a copy-up moves.

### Where the numbers come from

Everything about LayerFS is from LayerFS 2.0, branch `layerfs_v2_0_0` at commit `8676948f10`.

- **Rows and operations:** `engine/crates/layerfs-overlay/sql/schema.sql`; `NAME_LAYERS` (`src/database/statements.rs`); the whiteout-or-drop rule, `apply_checked` and `name_inheritance` (`src/namespace/`); the job limits `COMPOUND_INODES` 4 and `COMPOUND_DIRECTORY_ENTRIES` 2 (`src/contract/types.rs`); `engine/crates/layerfs-workspace/src/operations/namespace/` and `touched` (`src/mutation/eval.rs`); `docs/architecture/engine/workspace/operations.md`; the 256-part path limit (`core/crates/layerfs-content/src/filesystem/limits.rs`); Base counts: `entries` from `root_shape` (`filesystem/directory/read.rs`), `subdirs` derived in windows of 256 and remembered, 16,384 per daemon (`layerfs-workspace/src/base/links.rs`, `mutation/facts.rs`).
- **Serials:** ranges of 1,024 (`SERIAL_REFILL`, `layerfs-workspace/src/workspace/serials.rs`), never recycled, at most $2^{63} - 1$; inode number = serial + 1, root 1, directory link count `subdirs` + 2 (`engine/crates/layerfs-fuse/src/attributes.rs`).
- **Listing:** `list_from_window` (`layerfs-workspace/src/operations/namespace/list.rs`), `PAGE_ROWS` 1,024, `PAGE_BYTES` = 1,024 × (2 + 8 + 255) = 271,360; `list_after_bytes` (`core/crates/layerfs-content/src/filesystem/directory/read.rs`); `READ_WINDOW` 128 KiB and the $24 + \text{name}$ entry size (`engine/crates/layerfs-fuse/src/request/directory.rs`).
- **[test]** `layerfs-workspace/tests/kernel_directory.rs`, `empty_whiteout_pages_continue_and_only_accepted_names_become_resume_cookies`: 2 × 1,024 + 2 removed Base names beside the fixture's 7 and one new file give two empty windows, then 8 names. The model gives 1,024, 1,024 and 10 keys visited and 0, 0 and 8 names.
- **Model.** The counts, pictures and bars come from `math-zen/tools/figures/names-serials-and-whiteouts-in-layerfs.py --model`, which copies the operations and the merge above row by row. `mv src lib`: 4 seeks, 4 Base facts, 3 rows; unlink, rmdir, create, link: 3 rows; a move to another parent: 4. `rm -rf build`: 303 row writes and 202 new rows for the story's 100 files; 1,503 and 1,003 rows left for 500 files; 75,003 and 50,003 for 25,000. 100,000 names list in 98 windows holding at most 1,024 names (2,048 with 10,000 of them removed live); 1,000,000 in 977. The 500 and 25,000 are scales, from LayerFS's research note `docs/research/v016-sandbox-snapshot-review-2026-09-15.md`; the story's sizes are the shared ones (70,000 files from LayerFS's largest test fixture, `src/` of 1,000, `build/` of 100), and its serials are illustrative.
- **overlayfs:** `Documentation/filesystems/overlayfs.rst` (EXDEV, `redirect_dir`, whiteouts, copy-up of parents, the cached merged listing, `st_ino` and `xino`, `index`) and `fs/overlayfs/readdir.c` (the red-black tree, the per-directory cache, `ovl_check_empty_dir`). Its counts here are modelled from these, not measured.
- The model took 5.5 to 6.0 s of CPU over three runs and 364 MiB peak RSS (Python 3.14.3, Apple M3 Max, macOS 26.4.1, a machine shared with other work), nearly all of it listing the million-name directory. It times nothing in LayerFS or in Linux.

### Where it is used

- [Why LayerFS Has Its Own Overlay: LayerFS and overlayfs](../layerfs-overlay-and-overlayfs/index.md#three-costs-side-by-side): the story's rename on both systems.
- [The Workspace View: Base and Overlay in LayerFS](../the-workspace-view-in-layerfs/index.md#lookup): how a lookup reads these rows.
- [Capture: Sealing the Overlay While Writes Go On in LayerFS](../capture-in-layerfs/index.md#capture): where the sealed page comes from.
- [Commit, Merge and Install, Seen From the Workspace in LayerFS](../commit-and-install-in-layerfs/index.md#merge): how these rows become the next Base, and how a merge follows a moved file by its serial.
<!-- recovered:end -->

## Items to Recheck

- Written by an agent on 23 November 2026; the author has not reviewed it. LayerFS facts are read from `8676948f10`, not run.
- Reviewed by a fresh reader on 23 November 2026: the story aligned with the other chapters (70,000 files, `src/` of 1,000, `build/` of 100, giving 203 rows for `rm -rf build`, 202 new) and the model re-run; the serial exception narrowed to the merge cases chapter 6 lists from the merge code; links to exact sections; Base `subdirs` counted by listing, as on chapter 2, with its Cost row.
- `SourceView::list`'s doc comment says "at most64" keys per window; the loop and `operations.md` say `PAGE_ROWS` (1,024). The page follows the code.
- The kernel's own READDIR buffer is not in LayerFS's code (fuser's `reply.add` reports it full).
- The kernel route's cycle check (`kernel_ancestors`) was read, not traced; the 256-part bound is explicit only for the path route.
- overlayfs: the whiteout left at the old name by a `redirect_dir` rename and the copy-up before renaming a lower file follow the docs' general rules, not a sentence about rename; check `ovl_rename` in `fs/overlayfs/dir.c`. The docs say the merged listing is cached in the `struct file`; current `readdir.c` shares one per directory inode while its version matches.
- `assets/map.svg` is drawn by the shared `tools/figures/layerfs-overlay-map.py`.

## Used in / Applications

- [Why LayerFS Has Its Own Overlay: LayerFS and overlayfs](../layerfs-overlay-and-overlayfs/index.md)
- [Commit, Merge and Install, Seen From the Workspace in LayerFS](../commit-and-install-in-layerfs/index.md)

## Topic

[LayerFS, Overlay](../../topics/layerfs/index.md)
