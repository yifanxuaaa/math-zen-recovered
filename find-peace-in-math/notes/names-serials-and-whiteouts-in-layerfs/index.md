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

> Three of the story's Bash calls change names: call 2 renames `src/`, call 3 removes `build/`, call 4 creates `notes.md`. Each starts from an empty Notebook and writes a handful of rows, because a name points at a number that never changes; overlayfs pays for the same commands in copied files and in whiteouts that stay in its stack for every later call.

## Prerequisites

- [The Workspace View: Base and Overlay in LayerFS](../the-workspace-view-in-layerfs/index.md)
- [B-Trees](../b-trees/index.md)
- [Building a SQLite, Lesson 8: Index Lookup](../building-sqlite-08-index-lookup/index.md)
- [Files as Ropes and Trees in LayerFS](../files-as-ropes-and-trees-in-layerfs/index.md)
- [Big-O and Cost](../big-o-and-cost/index.md)

## Writing

<!-- recovered:start -->
### Three calls that change names

Every Bash call mounts its own Workspace over the latest commit, runs, commits and unmounts ([chapter 1](../layerfs-overlay-and-overlayfs/index.md#one-bash-call-one-workspace)). Its **Notebook** starts empty and holds only that call's changes; its **Base**, the commit it mounted, holds earlier calls' names (call 3's says `lib`, not `src`). This chapter is the *run* step of the three calls that change names:

| Call | Command | LayerFS: rows in the call's Notebook | overlayfs: what the call leaves in its layer |
| --- | --- | --- | --- |
| 2 | `mv src lib` (1,000 files) | 3: a whiteout for `src`, `lib` → serial 2, the root's row | `EXDEV`, so `mv` copies 1,000 files (29,257,728 B) and leaves a whiteout for `src`; with `redirect_dir`, only `src/` is copied up, with a redirect |
| 3 | `rm -r build` (100 files) | 203: 101 whiteouts and 102 file rows | 100 whiteouts, folded into one for `build` |
| 4 | create `notes.md` | 4: the name, the file's and the root's rows, and one 4 KiB cell of data | the new 4,096-byte file |

Why it matters on every call: overlayfs has no commit, so each call's upper directory becomes one more lower layer under the next, and what a rename or removal leaves there (copies, a redirect, a whiteout) stays in the stack. In LayerFS the commit puts the new names into the Base itself, and the next call starts empty, with nothing to step over.

![mv src lib in call 2: overlayfs's upper layer fills with copies of all 1,000 files under a whiteout for src; LayerFS's Notebook gets three rows, and the 1,000 files under serial 2 stay put.](assets/rename.svg)

Press Play or Step: call 2 on overlayfs, top, then on LayerFS. A whiteout is drawn as a sticker that hides a name. Serials are illustrative, as in chapter 2.

### Where this happens

![The eight parts of the LayerFS Overlay in two rows: a file call runs from the Kernel through the Lookup and the Writer into the Notebook; the commit runs back through the Sealer, the Publisher and the Installer, which lays a new Base under the Notebook. Highlighted: the Lookup, the Writer and the Notebook.](assets/map.svg)

LayerFS Overlay, 3 of 6. Before: [The Workspace View: Base and Overlay in LayerFS](../the-workspace-view-in-layerfs/index.md). Next: [Bytes in the Overlay: Cells, Pieces and Fall-Through in LayerFS](../cells-pieces-and-fall-through-in-layerfs/index.md).

Three parts handle a name. The **Lookup** answers "what does this name hold?" from the live page, then the sealed page, then the Base ([chapter 2](../the-workspace-view-in-layerfs/index.md#lookup)). The **Writer** turns a change into final rows. The **Notebook** keeps the call's changes, one row per changed name and per changed file.

### Names point at serials

**A serial is a file's identity:** every file, directory and symlink has one, a positive 63-bit number, never reused: a Workspace takes ranges of 1,024 from one allocator per project, and an unused serial is skipped, never given twice. The Base is keyed the same way ([chapter 2](../the-workspace-view-in-layerfs/index.md#base)).

**A name is a row keyed by its parent's serial and the name:** (parent serial, name, page) → serial. The key is a [B-tree](../b-trees/index.md) key, so finding a name's rows is [one index seek](../building-sqlite-08-index-lookup/index.md), $O(\log R)$ for $R$ rows; with no row, the Base decides.

**A row with no serial is a whiteout:** "this name is gone here", hiding the name below. It is written only where something below still has the name; removing a name that exists only in this Notebook deletes its row. Each row keeps one bit, set when written, saying whether the layer below binds the name, so a later removal need not ask the Base again.

**A directory's row carries two counts:** `entries`, its visible names, and `subdirs`, those that are directories, changed in the same transaction as the name that changes them. A Base directory's first change fills them (`subdirs`, which the committed format lacks, by listing it once: [chapter 2](../the-workspace-view-in-layerfs/index.md#getattr-and-open)). So "is it empty?" is one number, and its link count, which tools such as `find` use, is `subdirs` + 2.

> **LayerFS calls it …** The Notebook is the overlay database, one SQLite file per Workspace. A name row is an `fs_entry` row, primary key `(parent, name, generation)`, with `inode` NULL for a whiteout and `inherited` for the bit; a file's row is an `fs_inode` row, primary key `(inode, generation)`, with `nlink`, `entries` and `subdirs` among its columns. Pages are *generations* ([chapter 5](../capture-in-layerfs/index.md#generations)).

In the three calls' rows nothing names a file under `lib/`, and no row holds a path.

### Six operations, row by row

Each operation is one job: the Writer reads the rows it needs, checks the POSIX rules, and stores the final rows in one SQLite transaction with one reply, changing at most four file rows and two names.

1. **Create:** `creat`, `mkdir` or `symlink`. Read the parent and the name, which must be free; take the next serial. Write three rows: the new file, the name bound to it, and the parent with `entries` (and `subdirs`) one higher. A symlink's target, at most one 4 KiB cell, goes in the same transaction.
2. **Unlink:** Read the parent, the name and the file. Write three rows: the name becomes a whiteout if the layer below binds it, else its row is deleted; the file's link count and the parent's `entries` drop by one. A file with no name left keeps its row at link count 0, so its serial cannot fall through to the Base's copy while a process still has it open.
3. **Rmdir:** The same three rows. Emptiness is the check `entries = 0` on the directory's row: one row read, however many names it once had.
4. **Rename:** Read both parents and both names. Write the old name unbound (a whiteout if the layer below binds it), the new name bound to the same serial, and each parent: three rows in one directory, four across two; renaming over a name also drops that file's link count. The moved file keeps its serial, so nothing is written for it or beneath it.
5. **Rename's cycle check:** A directory moved to another parent must not land inside itself. The Writer walks the destination's links up to the root, checking each against the current rows, and refuses (`EINVAL`) if it meets the moved directory: at most 256 links, never the moved subtree.
6. **Link:** Write three rows: the file's link count one higher, the new name bound to the same serial, and the parent. Hard links share one serial, one row and one set of bytes; directories cannot be linked.

A file renamed over another records it as its *predecessor*, a delta base for the commit, because many editors save by renaming a new file over the old ([Files as Ropes and Trees in LayerFS](../files-as-ropes-and-trees-in-layerfs/index.md#the-change-step-by-step)).

`rm -r build` is not one operation: `rm` removes each of the $m$ files, three row writes each, then the directory, checking one count. That leaves $2m + 3$ rows: a whiteout and a removed-file row per file, plus `build/`'s row, its whiteout and the root's row; for 100 files, 303 row writes leave 203 rows.

### Whiteouts, call after call

A whiteout is a sticker: it hides a name below without touching it. Both systems need one, since neither may erase the Base; what differs is how long it lives.

![ls build at call 130: overlayfs walks 128 layers down to call 3's whiteout; LayerFS asks an empty Notebook and a Base that no longer has build.](assets/stickers.svg)

Press Play or Step: call 3 removes `build/`, then later calls look it up.

- **In LayerFS, a whiteout lives for one call:** a Notebook row hiding the Base's name until the commit applies it as a removed binding: the new Base's directory lacks the name, and the Base holds no whiteouts.
- **In overlayfs, a whiteout lives as long as the stack:** a 0/0 character device in the upper directory, which becomes a lower layer. A lookup walks the layers from the top, so every later lookup of `build` walks past the calls stacked since, $N - 2$ layers at call $N$, until a squash copies the whole tree into one layer. A `redirect_dir` redirect stays in its layer the same way, and every lookup under `lib/` that reaches that layer goes on at `/src` below it.

In chapter 1's model, the tree extracted for agent B's merge, before call 3, flattens call 2's copies, whiteout or redirect; call 3's whiteout stays.

### Inode numbers that stay put

The kernel's inode number for a file, `st_ino`, is its serial plus one; the root is 1. The serial survives a rename, a move, a hard link, a seal, a commit and every later call's mount, so tools that remember inode numbers, such as `git`'s index and `rsync -H`, see the same file from call to call.

The exception is a merge with another agent's commit that drops a serial (a file the other agent deleted or replaced, or one that must take a new serial, [chapter 6](../commit-and-install-in-layerfs/index.md#stale)): the old number then answers "stale file handle" (`ESTALE`) instead of naming something else. A file both agents edited keeps its serial.

On overlayfs a file's `st_ino` is unique only with `st_dev`, and both can change, as when a copy-up gives it a new inode; `xino` composes a number from the real inode and the layer, persistent only when every layer supports NFS file handles.

### Listing a directory: an ordered merge in windows

`ls /` must show the Base's names, minus those under a sticker, plus the new ones, the newest layer winning. Every list is sorted by name, so this is one ordered merge, like a step of merge sort. While a commit runs, the sealed page is a third list, merged the same way.

![ls / as two sorted lists zipped into one, the Base's names of / and the Notebook's rows, in windows of 4 keys; stickers hide build/ and src/. A strip below: overlayfs at call 130 reads / in 129 layers, LayerFS in 2.](assets/merge.svg)

Press Play or Step. So that the merge has something to hide, the picture lists `/` inside one call that made all four changes in one script, as chapter 2's call does, with windows of 4 keys instead of 1,024.

1. **Fetch:** A window starts after the last name the previous one visited. One index seek reads up to 1,024 live rows after that name, one more up to 1,024 sealed rows, each with its file's kind, and the Base supplies a page of up to 1,024 names.
2. **Merge:** Take the smallest name at the heads of the lists. If several lists have it, the sealed row beats the Base and the live row beats both; if the winner is a whiteout, the name is hidden. Either way it counts as a visited key.
3. **Stop:** after 1,024 visited keys, or as soon as the Base page is used up and says it has more: a local name past that point could skip Base names in between.
4. **Resume:** after the window's last visited name. Nothing is kept between windows, so a name bound throughout is listed exactly once, and one created or removed meanwhile may or may not appear.

LayerFS fills each kernel reply until it would pass 128 KiB (24 bytes plus the name per entry, rounded up to 8) or the kernel's buffer is full; the names the kernel accepted become its resume points ("cookies"), and a window whose names were all hidden lists nothing and the next is read at once.

> **LayerFS calls it …** The window is `PAGE_ROWS` (1,024), the Base page `list_after_bytes`, the reply budget `READ_WINDOW`.

### Cost

Sizes: $R$ rows in the call's Notebook; $h$ levels of a Base tree; $d$ parts in a path (at most 256); $m$ files and $s$ bytes under a directory; $F$ bytes in a file; $n$ distinct names a listing visits, whiteouts included, $\ell$ of them with Notebook rows; $w$ = 1,024, the window; $N$ the call number and $k$ the call that removed or renamed a name; $L$ overlayfs lower layers ($N - 2$ in the story).

| Operation | LayerFS time | LayerFS space | Case | overlayfs |
| --- | --- | --- | --- | --- |
| Create | $O(\log R + h)$ | 3 rows | worst | $O(1)$ in the upper layer, after copying up the parent directory and its ancestors once, $O(d)$ |
| Unlink | $O(\log R + h)$ | 3 rows | worst | a whiteout, after the same copy-up of the parents |
| Rmdir of an empty directory | $O(\log R + h)$ | 3 rows | worst | $O(n \log n)$: reads the merged list, deletes the whiteouts |
| Rename a file | $O(\log R + h)$ | 3 to 6 rows | worst | a lower file is copied up first: $O(F)$ |
| Rename a directory, same parent | $O(\log R + h)$ | 3 rows, for any $m$ | worst | default: `EXDEV`, then `mv` copies, $O(m + s)$: 29,257,728 B in call 2; `redirect_dir`: one directory copied up |
| Move a directory to another parent | $O(d(\log R + h))$ | 4 rows | worst | as above |
| Link | $O(\log R + h)$ | 3 rows | worst | a lower file is copied up first, $O(F)$; without `index` a copy-up breaks existing hard links |
| Count a Base directory's subdirectories, at the first change in it | $O(n + \tfrac{n}{256} h)$ | one count | once per directory, then remembered | none: the real directory has a link count |
| A serial for a create | $O(1)$ | — | amortized | — |
| `rm -r` of $m$ Base files | $O(m(\log R + h))$ | $3m + 3$ writes, $2m + 3$ rows (203 in call 3) | worst | $m$ whiteouts; the last rmdir reads the $2m$ merged names and folds them into one |
| List a whole directory | $O(n + \ell \log R + \tfrac{n}{w}(h + \log R))$ | $O(w)$: at most 3 × 1,024 rows held | worst | $O(L + n \log n)$, the directory read in every layer that has it; $O(n)$ held while open |
| Look up a name removed in call $k$, at call $N$ | $O(\log R + h)$: the Base no longer has it | $O(1)$ | worst | $N - k + 1$ layers to reach the whiteout: 128 for `build` at call 130 |
| Look up under a directory renamed in call $k$ with `redirect_dir`, at call $N$ | $O(\log R + h)$ | $O(1)$ | worst | $O(L)$: down the stack, then the redirect into the layers below |
| List `/` at call $N$ | as any listing, independent of $N$ | $O(w)$ | worst | `/` is read in all $L + 1$ layers: 129 at call 130 |
| Whiteouts in the view at call $N$ | only call $N$'s own, in its Notebook; none in the Base | $O(\text{this call's})$ | worst | every whiteout left since the last squash or extraction |

- **Create, unlink, link:** two to four index seeks of $O(\log R)$ each and three row writes; a Base name not yet in memory costs one descent of its Base tree, $O(h)$.
- **Counting subdirectories:** the first change in a Base directory lists it once, $\lceil n/256 \rceil$ windows of a Base page and a batch of kind lookups; the count is remembered (16,384 per daemon), so later changes pay nothing.
- **Rmdir:** emptiness is a count kept in the directory's row, so no listing is read; overlayfs proves a merged directory empty by reading its whole merged listing.
- **Rename:** two names and one or two parent rows; a replaced file adds its row and a predecessor row. The moved serial is untouched, so $m$ is absent; overlayfs by default copies every file, and with `redirect_dir` copies up one directory and sets one extended attribute.
- **Move to another parent:** the cycle check adds at most $d$ link checks, each a seek and possibly a Base fact.
- **Serials:** one allocator call per 1,024 creates; the rest are a counter in memory.
- **`rm -r`:** $m$ unlinks of three row writes each. Both systems pay $O(m)$; LayerFS's whiteouts are rows of the name plus four integers, and the final rmdir reads one count.
- **Listing:** each window seeks twice in the Notebook, reads a Base page, $O(h)$ plus its rows, and merges up to three lists of 1,024 in one pass; a local row's kind costs a seek, Base kinds one batch per level. Nothing survives a window; overlayfs reads the directory in each layer and keeps the merged list, a red-black tree, while it is open.
- **A removed name, call after call:** LayerFS's commit removes the binding from the next Base, so at any later call the lookup is an empty seek and a Base walk that finds nothing. overlayfs's whiteout sits in call $k$'s layer, under one more layer per call: the lookup asks the upper and each layer down to it, $N - k + 1$.
- **A redirect, call after call:** a name under `lib/` is looked up in each layer down to the redirect, then at `/src` in the layers below it, until a squash or an extraction rewrites the stack. The kernel documentation says lookup follows a redirect in a middle layer; it does not say how a later copy-up of `lib/` carries the redirect, which does not change the count of layers.
- **Listing `/` at call $N$:** every overlayfs layer is a tree with its own root, so `ls /` reads $L + 1$ directories; LayerFS's view is one Notebook and one Base at every call.
- **Whiteouts kept:** a LayerFS whiteout ends with its call's commit; an overlayfs whiteout ends only when a squash or an extraction rewrites the stack, at the cost of copying the tree.

![Log-scale bars, LayerFS against overlayfs: files a directory rename copies, names an rmdir reads, names a listing holds at once, and layers a lookup of build asks at calls 4 and 130.](assets/cost.svg)

In practice the CPU work here is small. What costs is SQLite pages, which live in the Notebook's own page cache (2 MiB by default) and are never synced to disk; and for a Base directory not yet in memory, fetching its pages from the Store. On overlayfs, what costs is the bytes a copy-up moves and, as the stack deepens, the layers each lookup and listing reads.

### Where the numbers come from

Everything about LayerFS is from LayerFS 2.0, branch `layerfs_v2_0_0` at commit `8676948f10`.

- **Rows and operations:** `engine/crates/layerfs-overlay/sql/schema.sql`; `NAME_LAYERS` (`src/database/statements.rs`); the whiteout-or-drop rule, `apply_checked` and `name_inheritance` (`src/namespace/`); the job limits `COMPOUND_INODES` 4 and `COMPOUND_DIRECTORY_ENTRIES` 2 (`src/contract/types.rs`); `engine/crates/layerfs-workspace/src/operations/namespace/` and `touched` (`src/mutation/eval.rs`); `docs/architecture/engine/workspace/operations.md`; the 256-part path limit (`core/crates/layerfs-content/src/filesystem/limits.rs`); Base counts: `entries` from `root_shape` (`filesystem/directory/read.rs`), `subdirs` derived in windows of 256 and remembered, 16,384 per daemon (`layerfs-workspace/src/base/links.rs`, `mutation/facts.rs`).
- **A whiteout at commit:** the committed directory takes final bindings, `(name, Option<serial>)`, and a whiteout is applied as a removed binding (`apply_bindings` in `core/crates/layerfs-content/src/filesystem/directory/update.rs`); the committed format has no whiteout.
- **Serials:** ranges of 1,024 (`SERIAL_REFILL`, `layerfs-workspace/src/workspace/serials.rs`), never recycled, at most $2^{63} - 1$; inode number = serial + 1, root 1, directory link count `subdirs` + 2 (`engine/crates/layerfs-fuse/src/attributes.rs`).
- **Listing:** `list_from_window` (`layerfs-workspace/src/operations/namespace/list.rs`), `PAGE_ROWS` 1,024, `PAGE_BYTES` = 1,024 × (2 + 8 + 255) = 271,360, so a Base page always ends on its row bound; `list_after_bytes` (`core/crates/layerfs-content/src/filesystem/directory/read.rs`); `READ_WINDOW` 128 KiB and the $24 + \text{name}$ entry size (`engine/crates/layerfs-fuse/src/request/directory.rs`).
- **The test:** `layerfs-workspace/tests/kernel_directory.rs`, `empty_whiteout_pages_continue_and_only_accepted_names_become_resume_cookies`: 2,050 removed Base names beside 7 others and one new file give two windows of 1,024 whiteouts that list nothing, then 8 names; the model agrees.
- **Model:** the counts, pictures and bars come from `math-zen/tools/figures/names-serials-and-whiteouts-in-layerfs.py --model`, which copies the operations and the merge above row by row. Per call, over an empty Notebook: `mv src lib` 4 seeks, 4 Base facts, 3 rows; `rm -r build` 303 row writes, 203 rows; create `notes.md` 3 rows plus its cell; a move to another parent 4 rows. `rm -r` of 500 files leaves 1,003 rows, of 25,000 50,003. 100,000 names list in 98 windows holding at most 1,024 names (2,048 with 10,000 removed live); 1,000,000 in 977. The 500 and 25,000 are scales from LayerFS's research note `docs/research/v016-sandbox-snapshot-review-2026-09-15.md`; the story's sizes are chapter 1's.
- **overlayfs call after call [modelled]:** the script replays chapter 1's stack model (`layerfs-overlay-stack.py`): `mv src lib` copies 29,257,728 B (big.txt's 25,165,824 B and 999 files of 4,096 B); B's merged tree is one layer under call 3; at call $N$ a lookup of `build` walks $N - 2$ layers (2 at call 4, 128 at call 130), and all $N - 1$ layers hold a `/`.
- **overlayfs:** `Documentation/filesystems/overlayfs.rst` (EXDEV, `redirect_dir`, whiteouts, copy-up of parents, the cached merged listing, `st_ino` and `xino`, `index`) and `fs/overlayfs/readdir.c` (the red-black tree, the per-directory cache, `ovl_check_empty_dir`). Its counts here are modelled from these, not measured.
- The model took 6.7 s of CPU and 389 MiB peak RSS (Python 3.14.3, Apple M3 Max, macOS 26.4.1, a shared machine), nearly all of it listing the million-name directory. It times nothing in LayerFS or Linux.

### Where it is used

- [Why LayerFS Has Its Own Overlay: LayerFS and overlayfs](../layerfs-overlay-and-overlayfs/index.md#cost): the story's rename and removal on both systems.
- [The Workspace View: Base and Overlay in LayerFS](../the-workspace-view-in-layerfs/index.md#lookup): how a lookup reads these rows.
- [Capture: Sealing the Overlay While Writes Go On in LayerFS](../capture-in-layerfs/index.md#capture): where the sealed page comes from.
- [Commit, Merge and Install, Seen From the Workspace in LayerFS](../commit-and-install-in-layerfs/index.md#merge): these rows becoming the next Base; a merge following a moved file by serial.
<!-- recovered:end -->

## Items to Recheck

- Written by an agent on 23 November 2026; the author has not reviewed it. LayerFS facts are read from `8676948f10`, not run.
- Rebuilt 24 November 2026 around the per-call frame: opens with calls 2, 3 and 4, each in an empty Notebook; new rename and whiteout pictures and a whiteout section (128 layers to `build` at call 130); listing picture rebuilt as two sorted lists zipping; per-call Cost rows; sizes as in chapter 1, serials as in chapter 2.
- Reviewed by a fresh reader on 24 November 2026: labels that collided in the whiteout, listing and rename pictures moved; the `redirect_dir` claim kept to what the kernel documentation says; the database's file name dropped; repetition across sections, captions and alt text trimmed.
- Reviewed by a fresh reader on 23 November 2026 (story aligned, model re-run, serial exception narrowed to chapter 6's merge cases).
- `SourceView::list`'s doc comment says "at most64" keys per window; the loop and `operations.md` say `PAGE_ROWS` (1,024). The page follows the code.
- The kernel's own READDIR buffer is not in LayerFS's code (fuser's `reply.add` reports it full).
- The kernel route's cycle check (`kernel_ancestors`) was read, not traced; the 256-part bound is explicit only for the path route.
- overlayfs: the whiteout a `redirect_dir` rename leaves and the copy-up before renaming a lower file follow the docs' general rules; check `ovl_rename` in `fs/overlayfs/dir.c`. The docs cache the merged listing in the `struct file`; current `readdir.c` shares one per directory inode. The kernel documentation (read 24 November 2026) says a lookup follows a middle layer's redirect, not how a later copy-up of `lib/` carries it; the page claims only that the redirect stays in its layer.
- The listing picture merges one local list; a running commit's sealed page would be a third (the prose says so).

## Used in / Applications

- [Why LayerFS Has Its Own Overlay: LayerFS and overlayfs](../layerfs-overlay-and-overlayfs/index.md)
- [Commit, Merge and Install, Seen From the Workspace in LayerFS](../commit-and-install-in-layerfs/index.md)

## Topic

[LayerFS, Overlay](../../topics/layerfs/index.md)
