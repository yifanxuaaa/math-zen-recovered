---
id: "note-the-workspace-view-in-layerfs"
type: "note"
title: "The Workspace View: Base and Overlay in LayerFS"
primary_topic: "layerfs-overlay"
status: "draft"
origin: "new"
tags: []
---

# The Workspace View: Base and Overlay in LayerFS

> How an agent's Workspace answers "what is here?": a seek in its own small notebook of changes, and only when that is silent, a walk down the shared committed snapshot. Never more than two local layers and the snapshot, however many Commits came before.

## Prerequisites

- [Why LayerFS Has Its Own Overlay: LayerFS and overlayfs](../layerfs-overlay-and-overlayfs/index.md)
- [B-Trees](../b-trees/index.md)
- [Merkle Trees](../merkle-trees/index.md)
- [Files as Ropes and Trees in LayerFS](../files-as-ropes-and-trees-in-layerfs/index.md)
- [Looking Up Rows with an Index](../building-sqlite-08-index-lookup/index.md)

## Writing

<!-- recovered:start -->
### A file it never touched, and one it did

An agent has been working in its Workspace on a repository of 70,000 files. It changed one line in the middle of `src/big.txt`, a 24 MiB file; it renamed `src/`, 1,000 files, to `lib/`; it deleted `build/` and its 100 files; it created `notes.md`. Then it started a Commit, and while the Commit runs it keeps working: it appends to `notes.md`, runs `cat README.md`, a file it never touched, and runs `stat lib/big.txt`.

Both commands begin with the same question: what is at this path? For `README.md` the Workspace has nothing of its own to say, so the committed snapshot every Workspace on the Branch shares answers. For `lib/big.txt` the Workspace's own record of the edit answers, with the new time and size, though nearly every byte of the file still lives in the snapshot. Neither command copies anything.

The movable picture under [Lookup, step by step](#lookup) follows both commands, and two more, through the parts of LayerFS.

### Who does what

![The eight parts of the LayerFS Overlay as two rows. A file call comes from the Kernel, outside LayerFS, and runs right through the Lookup and the Writer into the Notebook; the Notebook is sealed down to the Sealer, and the commit runs left through the Publisher and the Installer, which lays a new Base under the Notebook. The Lookup reads the Notebook and the Base (dashed). Highlighted here: the Lookup, the Notebook and the Base.](assets/map.svg)

The LayerFS Overlay, 2 of 6. Before: [Why LayerFS Has Its Own Overlay](../layerfs-overlay-and-overlayfs/index.md). Next: [Names Without Copy-Up](../names-serials-and-whiteouts-in-layerfs/index.md).

The **Kernel**, outside LayerFS, asks the questions (lookup, getattr, open) through FUSE. The **Lookup** answers "what is here?" from the **Notebook**, this Workspace's private changes, one row per changed name and per changed file, and, only when the Notebook is silent, from the **Base**, the committed snapshot it shows, read-only and shared. Writes, names and bytes come later: how a rename or a delete writes its rows is [chapter 3](../names-serials-and-whiteouts-in-layerfs/index.md#six-operations-row-by-row), and how a read finds bytes is [chapter 4](../cells-pieces-and-fall-through-in-layerfs/index.md#read).

<a id="base"></a>
### The Base: trees addressed by serial

The Base is one committed filesystem root in the Store. Under it are two kinds of tree, both [B+ trees](../b-trees/index.md#b-plus-tree) whose pages name their children by hash, so the root is a [Merkle root](../merkle-trees/index.md#root-authenticates) for all of it:

- **The inode table**, keyed by **serial**, a number given to each file and directory at creation and never reused. A row says what the inode is, how many names point at it, its mode and time, and its content: a [file tree](../files-as-ropes-and-trees-in-layerfs/index.md) or a directory tree. A leaf holds 50 to 100 rows and a branch 64 to 127 children, so the story's 70,001 serials fit in 3 levels, and 100 million in 4 or 5.
- **One directory tree per directory**, mapping a name to a serial, in pages of at most 8,192 bytes. With 12-byte names a leaf holds 147 to 370 names, so a directory of 20 names is one page, the story's `src/` of 1,000 names is 2 levels, and one of 100,000 names is 3.

A name points at a serial, never at content, so resolving `README.md` in `/` is three short walks, one page per level: the inode table to `/`'s row, which names its directory tree; that tree to the name, serial 7; the inode table again to serial 7's row. Mounting reads the root once and scans nothing; later pages are read on demand through one object cache shared by every Workspace of the daemon (64 MiB by default), keyed by the page's hash.

> **LayerFS calls it …** The Base is the Workspace's `base_root`, a `FilesystemRoot` in the Store; the inode table rows are `InodeValue`s (73 bytes), the directory trees are `LFS6NSP` pages, and the shared cache is the `CanonicalCache`.

<a id="notebook"></a>
### The Notebook: two tables keyed by generation

Each Workspace has its own small SQLite file, copied at mount from an empty template. Two of its tables hold everything this page needs (abridged: the column checks are left out, and the comments are added):

```sql title=layerfs-overlay/sql/schema.sql
CREATE TABLE fs_entry (            -- one row per changed name per generation
    parent INTEGER NOT NULL,       -- serial of the directory
    name BLOB NOT NULL,            -- 1 to 255 bytes
    generation INTEGER NOT NULL,
    inode INTEGER,                 -- NULL: a whiteout, the name is gone
    inherited INTEGER NOT NULL,    -- the layer below binds this name
    PRIMARY KEY(parent,name,generation)
) STRICT, WITHOUT ROWID;
CREATE TABLE fs_inode (            -- one row per changed inode per generation
    inode INTEGER NOT NULL,        -- the serial
    generation INTEGER NOT NULL,
    kind, mode, mtime_seconds, mtime_nanoseconds, nlink, size,
    inherited_cutoff, born, entries, subdirs, epoch, height, referenced, sequence,
    PRIMARY KEY(inode,generation)
) STRICT, WITHOUT ROWID;
```

Three choices make lookup cheap:

1. **The generation is the last column of each key.** In the table's [B-tree](../building-sqlite-08-index-lookup/index.md), all rows of one name, or of one serial, sit side by side, oldest to newest. "The newest row of this name in my view" is then one seek to the end of that run.
2. **A row is a whole answer.** A name row gives a serial, or none: a whiteout, the name is gone. An inode row carries every attribute `stat` shows, size included, plus `born`, the generation that created the serial (0 for one from the Base), and a directory's counts of `entries` and `subdirs`, kept with the names that change them.
3. **Only changes have rows.** An untouched file costs the Notebook nothing, so its size follows the work done, not the size of the Base.

![The two tables in key order during the Commit. Name rows of directory 1, all sealed: a dashed gap where README.md would sit, whiteouts for build and src, lib bound to 2 and notes.md to 70,002. Inode rows: serials 1, 9 and 70,002 sealed, and 70,002 again live, which a seek for 70,002 reaches first.](assets/rows.svg)

> **LayerFS calls it …** The Notebook is the Workspace's overlay database, `<n>.sqlite`, one per mounted Workspace (`page_size` 4096, no journal on disk, no sync: it is disposable). Its other tables hold bytes, pieces and maintenance; these two also have a second index led by `generation`, for the Sealer (`fs_entry_capture`, `fs_inode_capture`).

<a id="pages"></a>
### Pages: live, sealed and the floor

Every row carries a generation number, and three numbers in the Workspace's memory say which generations count:

- **live** (`active`): new rows go here. In the story it is 2.
- **sealed** (`captured`): the page a running Commit reads, frozen. In the story it is 1. Sealing copies no row; it only starts a new live number ([chapter 5](../capture-in-layerfs/index.md#capture)).
- **the floor** (`installed`): generations at or below it never enter the view, because the Base already holds what they said. In the story it is 0. When the Commit is installed, the floor rises to 1 and the new Base takes the sealed page's place ([chapter 6](../commit-and-install-in-layerfs/index.md#install)).

The view is every generation above the floor up to live, and it never holds rows of more than two: a new seal is refused while one is sealed or while a failed Commit's page is being folded back into the live one (the fold empties that page), and an install raises the floor to exactly the sealed number. So a lookup asks at most two local layers and the Base, after 1 Commit or 10,000. Old rows wait under the floor until maintenance deletes them a page at a time; no seek reaches them, because every lookup bounds the generation from below.

![Bars: layers one lookup may ask after H snapshots. LayerFS stays at 3 (live, sealed, Base) for H = 0, 1, 2, 4, 8 and 16; an overlayfs stack that keeps each snapshot as a lower layer asks 2, 3, 4, 6, 10 and 18.](assets/depth.svg)

The red bars are a stack that keeps each snapshot as a new lower layer, as container images do: a name that lives only in the bottom layer is looked for in every one. LayerFS folds each snapshot into a new Base instead, so the depth stays put.

<a id="lookup"></a>
### Lookup, step by step

The kernel asks for one name in one directory at a time, the directory given by its serial. LayerFS answers in one short job on the Notebook (the movable picture shows each step):

1. **The directory's row.** One seek in `fs_inode` for the parent's newest row in the view. A removed directory or a non-directory ends the lookup with an error; a `born` above the floor marks a directory created here, which no Base can hold names in.
2. **The name's row.** One seek in `fs_entry` at (parent, name), from the live generation down to just above the floor. It reads at most the live row and the sealed one, and the newest decides: a serial, or a whiteout, which answers "no such file" at once.
3. **The Base, only if no row decided.** The Base walks the inode table to the directory's row, its directory tree to the name, and the inode table to the child's row: in the story, 3 + 1 + 3 page visits, the second inode walk mostly served by the cache.
4. **The child's attributes.** One more seek in `fs_inode` for the child's serial; a row there wins over the Base's row (that is how `stat lib/big.txt` shows the edit).
5. **The reply** carries the attributes and a 60-second lifetime, so for the next minute the kernel answers the same lookup itself. A missing name is remembered for 60 seconds too, until something creates it through the mount.

The job never waits for the Store while it holds the Notebook: if it needs a Base fact the shared cache lacks, it ends without writing, the fact is read outside, and the job runs again over the current rows (up to four rounds of cached facts fit in one job).

A renamed directory keeps its serial, so after `src/` became `lib/`, names inside it are still looked up under serial 2, and the Base finds them in the tree it stored as `src`: the rename moved no child ([chapter 3](../names-serials-and-whiteouts-in-layerfs/index.md#six-operations-row-by-row)).

![The lookup of README.md during the Commit. The live page (orange) and the sealed page (blue) have no row for the name, shown as a dashed "no row" in each; below the floor line, the Base reads three inode-table pages (root, branch, leaf) and the one page of directory 1, and answers serial 7.](assets/lookup.svg)

Press Play or Step, then try the other commands: `stat lib/big.txt`, `ls build` and `stat notes.md`. Across the top are the parts that take part: the one speaking is tinted, the one spoken to is dashed. Below are the three layers a lookup can ask, newest first: the live page, the sealed page, then the Base. A row or page that a step reads gets a thick dark outline; a dashed box is a seek that found no row.

<a id="getattr-open"></a>
### Getattr and open

**Getattr** names a serial the kernel already holds: it is step 4 alone, one seek in `fs_inode`, else the Base's inode row. A Base file's length is asked of the Store once and remembered, with the lengths of up to 128 files listed after it, so `ls -l` pays one request per 129 files. A Base directory's link count needs its number of subdirectories, which the Base does not store: it is counted once, listing the directory in windows of 256 names, and remembered under the directory's hash (16,384 counts per daemon); a directory with a Notebook row has the count in its row. A serial an install dropped while the kernel held it answers "stale file handle" (`ESTALE`) for that request alone.

**Open** checks the serial the same way (a removed file whose last name is gone stays openable while the kernel holds it), then records a descriptor in the Workspace's memory, in the same job. No byte is read and none is copied, for reading or for writing; where a written byte goes, and where a read finds one, is [chapter 4](../cells-pieces-and-fall-through-in-layerfs/index.md#write).

### Cost

Sizes: $N$ rows in one Notebook table (all generations still stored), $M$ inodes in the Base, $n$ names in the directory, $f_I$ the inode table's fan-out (64 to 127), $f_D$ a directory tree's fan-out (71 to 177 with 12-byte names), $D$ open descriptors, $H$ Commits so far, $F$ bytes in a file, $L$ overlayfs lower layers.

| Operation | LayerFS time | Space | Case | overlayfs |
| --- | --- | --- | --- | --- |
| Lookup, name with a Notebook row | $O(\log N)$: 3 seeks | $O(1)$ | worst | 1 lookup in the upper layer; a directory also 1 per lower, to merge |
| Lookup, name with no row | $O(\log N + \log_{f_I} M + \log_{f_D} n)$ | $O(1)$ | worst, cold | up to $L + 1$ directory lookups |
| Lookup in a directory made here | $O(\log N)$, no Base read | $O(1)$ | worst | 1 (upper only) |
| Lookup repeated within 60 s | $O(1)$ in the kernel | $O(1)$ | amortized | $O(1)$ in the kernel |
| Getattr, inode with a row | $O(\log N)$: 1 seek | $O(1)$ | worst | $O(1)$: the real inode |
| Getattr, untouched file | $O(\log N + \log_{f_I} M)$ + 1 length request per 129 files | $O(1)$ | amortized | $O(1)$ |
| Getattr, untouched directory | $O(n)$ once, then $O(\log N + \log_{f_I} M)$ | $O(1)$ per count | first, then amortized | $O(1)$, from the upper directory |
| Open | $O(\log N + \log D)$, 0 bytes copied | $O(1)$ per descriptor | worst | read: $O(1)$; first write: copy-up, $O(F)$ |
| Layers one lookup may ask | at most 2 local and the Base, $O(1)$ in $H$ | — | worst | $L + 1$; a stack per snapshot, $H + 2$ |
| Mount | copy one empty template, $O(1)$ in $M$ | $O(1)$ | worst | $O(1)$ |

**Lookup with a row.** Three [index seeks](../building-sqlite-08-index-lookup/index.md) (directory row, name row, child row), each one root-to-leaf path of a B-tree of $N$ rows, because the generation is the key's last column and the range "above the floor, up to live" holds at most two rows. In the model, 1,000,000 rows make a tree of 3 levels.

**Lookup with no row.** The same seeks, then three walks of the Base, one page per level: $2\lceil\log_{f_I} M\rceil + \lceil\log_{f_D} n\rceil$ pages at most, 7 in the story for a name in `/` ($M$ = 70,001, $n$ = 20), 8 for one in `lib/` ($n$ = 1,000), and 11 for $M$ = 10 million and $n$ = 100,000. overlayfs looks the name up in each layer's directory until one decides; for a name that only the bottom layer has, or that no layer has, that is all $L + 1$.

**Lookup in a directory made here.** Its `born` is above the floor, so step 3 is skipped: no Base can hold a name in it.

**Repeated lookup.** Both systems leave repeats to the kernel's cache of names; LayerFS replies with a 60-second lifetime and tells the kernel to forget exactly what an install changed ([chapter 6](../commit-and-install-in-layerfs/index.md#invalidation)).

**Getattr.** A row is one seek. Without one, the Base's row is one inode-table walk; a file's length is one Store request, shared with up to 128 neighbours, and then remembered. A Base directory's subdirectory count lists the directory once, $\lceil n / 256 \rceil$ windows, and is remembered until evicted. overlayfs asks the real inode it found at lookup.

**Open.** One seek and an insert into an in-memory ordered map of descriptors. overlayfs copies a lower file whole to the upper layer before its first write (`metacopy` delays the data); [chapter 4](../cells-pieces-and-fall-through-in-layerfs/index.md#cost) costs that out.

**Layers.** At most two generations hold rows in view and the Base is one tree, so the depth is 3 whatever $H$ is. overlayfs fixes $L$ at mount; nothing in it merges two lower layers.

**Mount.** LayerFS copies an empty template file (77,824 bytes for the schema at 4,096-byte pages, in the model) and reads one Base root; overlayfs records its layer directories. Neither touches the files.

**Space.** The Notebook holds $O(c)$ rows for $c$ changed names and inodes, at most two rows of each in view; the Base costs a Workspace nothing, since its pages are shared by hash.

**What dominates in practice.** Not the CPU (a seek is 1.4 to 3.5 µs in the model): a cold Base page is a Store request, and the kernel's caches decide how often LayerFS is asked at all.

Measured on the model, the Notebook's two tables in SQLite with LayerFS's schema and lookup statements, random keys, half hits and half misses (times per statement, Python's `sqlite3` call included):

| Rows $N$ | `fs_entry` levels | `fs_inode` levels | Name seek | Inode seek |
| ---: | ---: | ---: | ---: | ---: |
| 1,000 | 2 | 2 | 1.40 µs | 2.81 µs |
| 10,000 | 2 | 2 | 1.53 µs | 2.94 µs |
| 100,000 | 3 | 3 | 1.65 µs | 3.07 µs |
| 1,000,000 | 3 | 3 | 2.12 µs | 3.44 µs |

With 100,000 names, leaving each name's rows from 10 or 30 older generations under the floor (as if maintenance had not run) grows the table to 1.1 and 3.1 million rows, and the tree from 3 to 4 levels at the larger size; the name seek goes only from 1.68 µs to about 2.2 µs: only the tree's height, $\log N$, sees them. These are single runs, accurate to about a tenth of a microsecond. The whole model, these tables and the Base counts, took 26 s of CPU and 458 MiB peak RSS, most of it the 3.1-million-row table held in memory.

<a id="numbers"></a>
### Where the numbers come from

Everything about LayerFS is from LayerFS 2.0, branch `layerfs_v2_0_0` at commit `8676948f10`.

- **The Notebook:** tables and keys, `engine/crates/layerfs-overlay/sql/schema.sql` (`user_version` 39); its profile and template, `src/database/profile.rs`, `startup.rs`, `docs/architecture/engine/overlay/README.md`.
- **The lookup statements:** `INODE_LOOKUP`, `DIRECTORY_ENTRY_LOOKUP` and `NAME_LAYERS` in `src/database/statements.rs` (the newest row with `generation <= active AND generation > installed`), used by `src/namespace/inode.rs`.
- **Generations:** `active`, `captured`, `installed`, `born` in `src/contract/types.rs`; `capture`, `capture_ready` and `install_merged` in `src/lifetime/generation.rs`; the fold in `src/lifetime/composition.rs`; live 1 and floor 0 at start, `src/lifetime/workspace.rs`.
- **The algorithm:** `engine/crates/layerfs-workspace/src/operations/kernel_read.rs` (LOOKUP, GETATTR, OPEN), `src/mutation/eval.rs`, `src/workspace/view.rs`; `ROUNDS` = 4 in `src/operations/kernel_visit.rs`.
- **The Base:** 50 to 100 rows a leaf, 64 to 127 children a branch, 8,192-byte pages with 44 bytes of overhead and a fill of at least 3,277 (`core/crates/layerfs-content/src/filesystem/limits.rs`); directory rows of 2 + name + 8 bytes, branch rows of 2 + name + 32 (`filesystem/sorted/format.rs`). `SIBLING_LENGTHS` 128 in `engine/crates/layerfs-workspace/src/base/view.rs`; windows of 256 and `DIRECTORY_COUNT_CAPACITY` 16,384 in `base/links.rs`; the 64 MiB cache in `engine/crates/layerfs-daemon/src/install_types.rs`.
- **The kernel side:** `TTL` = 60 s in `engine/crates/layerfs-fuse/src/request/reply.rs`; ESTALE in `docs/architecture/engine/kernel-routes/fuse.md`.
- **The story:** 70,000 files is the size of LayerFS's largest test fixture (`engine/crates/layerfs-store-service/tests/support/installed_store.rs`); `src/` holds 1,000 files, as in chapter 1; the serials (1, 2, 7, 9, 70,002) and the 20 names of `/` are illustrative.
- **overlayfs:** the kernel's `Documentation/filesystems/overlayfs.rst` (docs.kernel.org, read 23 November 2026): a lookup in a merged directory "is performed in each actual directory"; whiteouts and opaque directories hide what is below; copy-up copies the data, or with `metacopy` the metadata first; no limit on the number of layers is given.
- **Model.** `math-zen/tools/figures/the-workspace-view-in-layerfs.py --model` builds the two tables with the schema copied verbatim in SQLite 3.51.2 (LayerFS pins 3.51.0 or 3.53.2), runs LayerFS's exact statements, reads each B-tree's height from `dbstat` and each plan from `EXPLAIN QUERY PLAN` (all three a primary-key search bounded on `generation`), and counts Base pages from the rules above, with 12-byte names. It took 26.1 s of CPU and 458 MiB peak RSS (Python 3.14.3, Apple M3 Max, macOS 26.4.1), and times nothing in LayerFS itself.

### Where it is used

- [Names Without Copy-Up](../names-serials-and-whiteouts-in-layerfs/index.md): how the name rows this page reads are written, and listings over the same three layers.
- [Bytes in the Overlay](../cells-pieces-and-fall-through-in-layerfs/index.md): the read that follows the open, over the same live, sealed and Base layers.
- [Capture](../capture-in-layerfs/index.md): how the live page becomes the sealed page.
- [Commit, Merge and Install](../commit-and-install-in-layerfs/index.md): how the floor rises and the kernel is told what to forget.
<!-- recovered:end -->

## Items to Recheck

- Written by an agent for the author's 23 November direction; the author has not reviewed it.
- Base page counts assume pages of one fill (all full, or all at the minimum); the real fill of a Base was not read. The story's 7 pages are visits, not distinct pages.
- The picture folds the facts a kernel visit supplies into one Base step per lookup (`kernel_read.rs`, `eval.rs`); the round structure is simplified.
- The sealed row for `/` follows from `eval.rs` `touched` (a parent's counts and time change with its names); that a rename writes no row for the moved directory is the comment and code of `rename.rs`.
- overlayfs costs are read from the kernel document's rules, not measured; "up to $L + 1$" is the worst its rules allow. The per-snapshot stack in `depth.svg` is a model.
- Reviewed by a fresh reader on 23 November 2026: the story matches the other chapters (`notes.md` at the root, `src/` of 1,000 files, so `lib` has no row and its attributes come from the Base); model rerun (timings moved by up to 0.2 µs); "two local layers and the Base" checked in `generation.rs` and `composition.rs`; links point at sections.

## Used in / Applications

- [Names Without Copy-Up: Serials, Whiteouts and Renames in LayerFS](../names-serials-and-whiteouts-in-layerfs/index.md)
- [Bytes in the Overlay: Cells, Pieces and Fall-Through in LayerFS](../cells-pieces-and-fall-through-in-layerfs/index.md)
- [Capture: Sealing the Overlay While Writes Go On in LayerFS](../capture-in-layerfs/index.md)
- [Commit, Merge and Install, Seen From the Workspace in LayerFS](../commit-and-install-in-layerfs/index.md)

## Topic

[LayerFS, Overlay](../../topics/layerfs/index.md)
