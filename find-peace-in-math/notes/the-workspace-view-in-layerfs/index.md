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

> Every Bash call mounts its own Workspace, so its view must be ready at once, whatever the tree's size. A lookup seeks in the Workspace's small notebook of changes and, only when that is silent, walks down the shared committed snapshot: never more than two local layers and the snapshot, however many commits came before.

## Prerequisites

- [Why LayerFS Has Its Own Overlay: LayerFS and overlayfs](../layerfs-overlay-and-overlayfs/index.md)
- [B-Trees](../b-trees/index.md)
- [Merkle Trees](../merkle-trees/index.md)
- [Files as Ropes and Trees in LayerFS](../files-as-ropes-and-trees-in-layerfs/index.md)
- [Looking Up Rows with an Index](../building-sqlite-08-index-lookup/index.md)

## Writing

<!-- recovered:start -->
### One call mounts

Chapter 1 followed an agent's Bash calls one after another, each in its own Workspace: mount over the latest commit, run, commit, unmount. This page zooms into one call, which mounts in two moves. It copies an empty **Notebook**, the small database that will hold this Workspace's changes, from a template that the daemon, the LayerFS process on the machine, made when it started. Then it points the Workspace at the root of the Branch's latest commit, its **Base**, checking that one small record. Nothing under the root is listed and no file is copied.

![An empty Notebook sheet, copied from a template, points at the root of a grey 70,000-file tree; cat README.md walks one path down it and five pages fill the shared cache. Below, overlayfs's 128 lower directories at call 130 against LayerFS's template copy and one root.](assets/mount.svg)

Press Play or Step. The tree is never walked at mount, so 70 files or 7 million cost the same; a command pays for the pages it reads, when it reads them. They come from the **Store**, where commits are kept, through a cache keyed by each page's hash, so a Workspace over another commit that shares a page finds it too. overlayfs cannot work this way: its layers are local directories, not references to stored pages ([chapter 1](../layerfs-overlay-and-overlayfs/index.md#overlayfs-call-after-call)).

<a id="the-call"></a>
**The call this page follows:** chapter 1 spread the story's four changes over calls 1 to 4; here one call makes all four, in one script. It rewrites the 40-byte line at byte 9,000,000 of `src/big.txt` (24 MiB) in place, runs `mv src lib` (1,000 files) and `rm -r build` (100 files), and creates `notes.md`. It returns, leaving a background job running, and the call commits. While the commit runs, the job appends to `notes.md`, then runs `cat README.md`, `stat lib/big.txt`, `ls build` and `cat notes.md`. At that moment the view has three layers: the job's new rows (the **live page**), the script's rows, frozen for the commit (the **sealed page**), and the Base.

### Who does what

![The eight parts of the LayerFS Overlay in two rows: a file call runs from the Kernel through the Lookup and the Writer into the Notebook; the commit runs back through the Sealer, the Publisher and the Installer, which lays a new Base under the Notebook. Highlighted: the Lookup, the Notebook and the Base.](assets/map.svg)

The LayerFS Overlay, 2 of 6. Before: [Why LayerFS Has Its Own Overlay](../layerfs-overlay-and-overlayfs/index.md). Next: [Names Without Copy-Up](../names-serials-and-whiteouts-in-layerfs/index.md).

Each command first asks what is at its path. The **Kernel**, outside LayerFS, passes such questions (lookup, getattr, open) through FUSE; the **Lookup** answers from the Notebook and, only when it is silent, from the Base: for `README.md`, which nothing touched, the Base; for `lib/big.txt`, the Notebook's row for the edit, though nearly every byte stays in the Base. Writes come later: how a rename or a delete writes its rows is [chapter 3](../names-serials-and-whiteouts-in-layerfs/index.md#six-operations-row-by-row), and how a read finds bytes is [chapter 4](../cells-pieces-and-fall-through-in-layerfs/index.md#read).

<a id="base"></a>
### The Base: trees addressed by serial

The Base is one committed filesystem root in the Store. Under it are two kinds of tree, both [B+ trees](../b-trees/index.md#b-plus-tree) whose pages name their children by hash, so the root is a [Merkle root](../merkle-trees/index.md#root-authenticates) for all of it:

- **The inode table:** keyed by **serial**, a number given to each file and directory at creation and never reused. A row says what the inode is, how many names point at it, its mode and time, and its content: a [file tree](../files-as-ropes-and-trees-in-layerfs/index.md) or a directory tree. A leaf holds 50 to 100 rows and a branch 64 to 127 children, so the story's 70,001 serials fit in 3 levels, and 100 million in 4 or 5.
- **One directory tree per directory:** it maps a name to a serial, in pages of at most 8,192 bytes. With 12-byte names a leaf holds 147 to 370 names, so a directory of 20 names is one page, the story's `src/` of 1,000 names is 2 levels, and one of 100,000 names is 3.

![The three-level inode table beside the one page of /'s directory tree, with three numbered walks to README.md's row: 3 + 1 + 3 = 7 page visits.](assets/base.svg)

Press Play or Step. The number between a name and its file is the point of the design: a walk never reads past the pages on its path, and a rename changes a name, not what lies under it.

> **LayerFS calls it …** The Base is the Workspace's `base_root`, a `FilesystemRoot` in the Store; the inode table rows are `InodeValue`s (73 bytes), the directory trees are `LFS6NSP` pages, and the shared cache is the `CanonicalCache`.

<a id="notebook"></a>
### The Notebook: two tables keyed by generation

The Notebook is a SQLite file. Two of its tables hold everything this page needs (abridged, comments added):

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

1. **The generation is the last column of each key:** A generation is the number of the page a row belongs to. In the table's [B-tree](../building-sqlite-08-index-lookup/index.md), all rows of one name, or of one serial, sit side by side, oldest to newest. "The newest row of this name in my view" is then one seek to the end of that run.
2. **A row is a whole answer:** A name row gives a serial, or none: a **whiteout**, the name is gone. An inode row carries every attribute `stat` shows, size included, plus `born`, the generation that created the serial (0 for one from the Base), and a directory's counts of `entries` and `subdirs`, kept with the names that change them.
3. **Only changes have rows:** An untouched file costs the Notebook nothing, so its size follows the work done, not the size of the Base.

![The two tables in key order during the commit: /'s name rows, all sealed (a gap where README.md would sit, whiteouts for build and src, lib → 2, notes.md → 70,002); inode rows 1, 9 and 70,002 sealed, and 70,002 again live, which a seek reaches first.](assets/rows.svg)

> **LayerFS calls it …** The Notebook is the Workspace's overlay database, `<n>.sqlite`, one per mounted Workspace (`page_size` 4096, no journal on disk, no sync: it is disposable). Its other tables hold bytes, pieces and maintenance.

<a id="pages"></a>
### Pages: live, sealed and the floor

Three numbers in the Workspace's memory say which generations count:

- **live:** new rows go here. It is 1 at mount, and 2 in the call above once the commit has sealed.
- **sealed:** the page a running commit reads, frozen; in the call, 1. Sealing copies no row; it only starts a new live number ([chapter 5](../capture-in-layerfs/index.md#capture)).
- **the floor:** generations at or below it never enter the view, because the Base already holds what they said; 0 at mount. Installing a commit lays it under the Workspace as the new Base and raises the floor ([chapter 6](../commit-and-install-in-layerfs/index.md#install)).

![A ruler of generations, floor 128, sealed 129, live 130, over the Notebook's rows: only the two columns above the floor are in view. Below, LayerFS's two pages and the Base against overlayfs's 129 plates, past Docker's limit of 128.](assets/pages.svg)

Press Play or Step. Two rules keep the view at most two pages wide: a seal is refused while another page is sealed, or while a failed commit's page is being folded back into the live one (the fold empties that page), and an install raises the floor to exactly the sealed number. So a lookup asks at most two local pages and the Base, after 1 commit or 10,000. The picture has one Workspace commit 129 times, as a long call might; most calls commit once, and the next call starts again at floor 0 and live 1 over the newest Base. The strip is chapter 1's overlayfs pile.

> **LayerFS calls it …** live, sealed and the floor are `active`, `captured` and `installed`.

<a id="lookup"></a>
### Lookup, step by step

The kernel asks for one name in one directory at a time, the directory given by its serial. LayerFS answers in one short job on the Notebook:

1. **The directory's row:** one seek in `fs_inode` for the parent's newest row in the view. A removed directory or a non-directory ends the lookup with an error; a `born` above the floor marks a directory created here, so step 3 is skipped.
2. **The name's row:** one seek in `fs_entry` at (parent, name), from the live generation down to just above the floor, so rows under the floor are never reached. It reads at most the live row and the sealed one, and the newest decides: a serial, or a whiteout, which answers "no such file" at once.
3. **The Base, only if no row decided:** the three walks of [the Base](#base), 7 page visits for `README.md`. A renamed directory keeps its serial, so `lib/` is still serial 2 ([chapter 3](../names-serials-and-whiteouts-in-layerfs/index.md#six-operations-row-by-row)).
4. **The child's attributes:** one more seek in `fs_inode` for the child's serial; a row there wins over the Base's row (that is how `stat lib/big.txt` shows the edit).
5. **The reply:** it carries the attributes and a 60-second lifetime, so for the next minute the kernel answers the same lookup itself. A missing name is remembered for 60 seconds too, until something creates it through the mount.

The job never waits for the Store while it holds the Notebook: if it needs a Base page the cache lacks, it ends, the page is fetched outside, and the job reruns (up to four rounds).

![Four commands, each an arrow looking down through the live page, the sealed page and the Base: README.md reaches the Base, big.txt stops at a sealed row, build at a whiteout, notes.md at a live row. Below, overlayfs's 129 layers at call 130 against LayerFS's three.](assets/lookup.svg)

Press Play or Step: the four commands of [the call](#the-call), one arrow each. The seek tallies include the directory's own row (step 1), which the picture does not draw.

<a id="getattr-open"></a>
### Getattr and open

**Getattr:** the kernel names a serial it already holds, so this is step 4 alone: one seek in `fs_inode`, else the Base's inode row. A Base file's length is asked of the Store once and remembered, with those of up to 128 files listed after it: one request per 129 files for `ls -l`. A Base directory's link count needs its number of subdirectories, which the Base does not store: it is counted once by listing the directory, and remembered under the directory's hash (16,384 counts per daemon); a Notebook row carries its own count. A serial an install dropped while the kernel held it answers "stale file handle" (`ESTALE`).

**Open:** the serial is checked the same way (a removed file whose last name is gone stays openable while the kernel holds it), and a descriptor is recorded in the Workspace's memory, in the same job. No byte is read and none is copied, for reading or for writing; where a written byte goes, and where a read finds one, is [chapter 4](../cells-pieces-and-fall-through-in-layerfs/index.md#write).

### Cost

Sizes: $N$ rows in one Notebook table (all generations still stored), $M$ inodes in the Base, $n$ names in the directory, $f_I$ the inode table's fan-out (64 to 127), $f_D$ a directory tree's fan-out (71 to 177 with 12-byte names), $D$ open descriptors, $H$ commits so far, $F$ bytes in a file, $L$ overlayfs lower layers.

| Operation | LayerFS time | Space | Case | overlayfs |
| --- | --- | --- | --- | --- |
| Mount | copy one empty template, bind one root: $O(1)$ in $M$ and $H$ | $O(1)$ | worst | the `mount` call is $O(L)$, but all $L$ layers must already be local directories |
| Lookup, name with a Notebook row | $O(\log N)$: 3 seeks | $O(1)$ | worst | 1 lookup in the upper layer; a directory also 1 per lower, to merge |
| Lookup, name with no row | $O(\log N + \log_{f_I} M + \log_{f_D} n)$ | $O(1)$ | worst, cold | up to $L + 1$ directory lookups |
| Lookup in a directory made here | $O(\log N)$, no Base read | $O(1)$ | worst | 1 (upper only) |
| Lookup repeated within 60 s | $O(1)$ in the kernel | $O(1)$ | amortized | $O(1)$ in the kernel |
| Getattr, inode with a row | $O(\log N)$: 1 seek | $O(1)$ | worst | $O(1)$: the real inode |
| Getattr, untouched file | $O(\log N + \log_{f_I} M)$ + 1 length request per 129 files | $O(1)$ | amortized | $O(1)$ |
| Getattr, untouched directory | $O(n)$ once, then $O(\log N + \log_{f_I} M)$ | $O(1)$ per count | first, then amortized | $O(1)$, from the upper directory |
| Open | $O(\log N + \log D)$, 0 bytes copied | $O(1)$ per descriptor | worst | read: $O(1)$; first write: copy-up, $O(F)$ |
| Layers one lookup may ask | at most 2 local and the Base, $O(1)$ in $H$ | — | worst | $L + 1$; a stack per commit, $H + 2$ |

**Mount:** LayerFS copies an empty template (77,824 bytes for the schema at 4,096-byte pages, in the model) and checks one root record; nothing under the root is read, so neither $M$ nor $H$ enters. overlayfs's `mount` opens its $L$ lowers quickly, but each must already be a local directory: a commit this machine does not hold is extracted whole first ([chapter 1](../layerfs-overlay-and-overlayfs/index.md#cost)).

**Lookup with a row:** three [index seeks](../building-sqlite-08-index-lookup/index.md) (directory row, name row, child row), each one root-to-leaf path of a B-tree of $N$ rows, because the generation is the key's last column and the range "above the floor, up to live" holds at most two rows.

**Lookup with no row:** the same seeks, then three walks of the Base, one page per level: $2\lceil\log_{f_I} M\rceil + \lceil\log_{f_D} n\rceil$ pages at most, 7 in the story for a name in `/` ($M$ = 70,001, $n$ = 20), 8 for one in `lib/` ($n$ = 1,000), and 11 for $M$ = 10 million and $n$ = 100,000. overlayfs looks the name up in each layer's directory until one decides; for a name that only the bottom layer has, or that no layer has, that is all $L + 1$.

**Lookup in a directory made here:** its `born` is above the floor, so no Base can hold a name in it and step 3 is skipped.

**Repeated lookup:** both systems leave repeats to the kernel's cache of names; LayerFS replies with a 60-second lifetime and tells the kernel to forget exactly what an install changed ([chapter 6](../commit-and-install-in-layerfs/index.md#invalidation)).

**Getattr:** a row is one seek; without one, the Base's row is one inode-table walk, plus one Store request per 129 file lengths, or a listing of $\lceil n / 256 \rceil$ windows once per directory count, remembered until evicted. overlayfs asks the real inode it found at lookup.

**Open:** one seek and an insert into an in-memory ordered map of descriptors. overlayfs copies a lower file whole to the upper layer before its first write (`metacopy` delays the data); [chapter 4](../cells-pieces-and-fall-through-in-layerfs/index.md#cost) costs that out.

**Layers:** at most two generations hold rows in view and the Base is one tree, so the depth is 3 whatever $H$ is. overlayfs fixes $L$ at mount; nothing in it merges two lower layers, so a stack that keeps every commit as a plate asks $H + 2$ layers (the strip under the pages picture).

**Space:** the Notebook holds $O(c)$ rows for $c$ changed names and inodes, at most two rows of each in view; the Base costs a Workspace nothing, since its pages are shared by hash.

**What dominates in practice:** not the CPU (a seek takes about 1 to 2.5 µs in the model): a cold Base page is a Store request, and the kernel's caches decide how often LayerFS is asked at all.

Measured on the model: the Notebook's two tables in SQLite with LayerFS's schema and lookup statements, random keys, half hits and half misses. Times are per statement, Python's `sqlite3` call included, as the range over three runs on 24 November 2026 (Apple M3 Max, macOS 26.4.1):

| Rows $N$ | `fs_entry` levels | `fs_inode` levels | Name seek | Inode seek |
| ---: | ---: | ---: | ---: | ---: |
| 1,000 | 2 | 2 | 1.02–1.08 µs | 2.03–2.13 µs |
| 10,000 | 2 | 2 | 1.10–1.16 µs | 2.11–2.19 µs |
| 100,000 | 3 | 3 | 1.34–1.35 µs | 2.28–2.35 µs |
| 1,000,000 | 3 | 3 | 1.52–1.61 µs | 2.38–2.47 µs |

Times vary from run to run (an earlier run measured each about a third higher, a later one up to a tenth above these ranges); the levels do not. With 100,000 names, leaving each name's rows from 10 or 30 older generations under the floor (maintenance not run) grows the table to 1.1 and 3.1 million rows, and the tree to 4 levels at the larger; the name seek measured 1.26–1.30 µs with none, 1.44–1.75 µs with 10 and 1.36–1.74 µs with 30: the effect hides inside the spread between runs, because only the tree's height, $\log N$, sees old rows. Each run of the whole model took 18.8 to 19.1 s of CPU and 452 to 459 MiB peak RSS, most of it the 3.1-million-row table held in memory.

<a id="numbers"></a>
### Where the numbers come from

Everything about LayerFS is from LayerFS 2.0, branch `layerfs_v2_0_0` at commit `8676948f10`; crates are under `engine/crates/` or `core/crates/`.

- **Mount and the Notebook:** "copied at mount from a template built before readiness", with no base scan, import or copy (`docs/general/workspace-filesystem-view.md`; `copy_template` in `layerfs-overlay/src/database/startup.rs`); the root checked in `BaseView::open` (`layerfs-workspace/src/base/view.rs`); tables and keys, `layerfs-overlay/sql/schema.sql` (`user_version` 39); its profile, `src/database/profile.rs`.
- **The lookup statements:** `INODE_LOOKUP`, `DIRECTORY_ENTRY_LOOKUP` and `NAME_LAYERS` in `src/database/statements.rs` (the newest row with `generation <= active AND generation > installed`), used by `src/namespace/inode.rs`.
- **Generations:** `active`, `captured`, `installed`, `born` in `src/contract/types.rs`; `capture`, `capture_ready` and `install_merged` in `src/lifetime/generation.rs`; the fold in `src/lifetime/composition.rs`; live 1 and floor 0 at start, `src/lifetime/workspace.rs`. A Workspace may send another Commit (`docs/architecture/flows/commit.md`, step 11).
- **The algorithm:** `layerfs-workspace/src/operations/kernel_read.rs` (LOOKUP, GETATTR, OPEN), `src/mutation/eval.rs`, `src/workspace/view.rs`; `ROUNDS` = 4 in `src/operations/kernel_visit.rs`.
- **The Base:** 50 to 100 rows a leaf, 64 to 127 children a branch, 8,192-byte pages with 44 bytes of overhead and a fill of at least 3,277 (`layerfs-content/src/filesystem/limits.rs`); directory rows of 2 + name + 8 bytes, branch rows of 2 + name + 32 (`filesystem/sorted/format.rs`). `SIBLING_LENGTHS` 128 in `layerfs-workspace/src/base/view.rs`; windows of 256 and `DIRECTORY_COUNT_CAPACITY` 16,384 in `base/links.rs`; the 64 MiB cache in `layerfs-daemon/src/install_types.rs`.
- **The kernel side:** `TTL` = 60 s in `layerfs-fuse/src/request/reply.rs`; ESTALE in `docs/architecture/engine/kernel-routes/fuse.md`.
- **The story:** 70,000 files is the size of LayerFS's largest test fixture (`layerfs-store-service/tests/support/installed_store.rs`); `src/` holds 1,000 files, as in chapter 1; the serials (1, 2, 7, 9, 70,002) and the 20 names of `/` are illustrative; 1 and 7 share a leaf, which holds at least 50 rows.
- **overlayfs:** the kernel's `Documentation/filesystems/overlayfs.rst` (docs.kernel.org, read 23 November 2026): a lookup in a merged directory "is performed in each actual directory"; whiteouts and opaque directories hide what is below; copy-up copies the data, or with `metacopy` the metadata first; no limit on the number of layers is given. The strips' plates follow chapter 1's stack model (`layerfs-overlay-stack.py --model`).
- **Pictures and model:** in `math-zen/tools/figures/`, `the-workspace-view-mount.py` draws the mount and `the-workspace-view-pages.py` the pages and Base, each printing its counts with `--model` (0.01 s of CPU, 21 MiB peak RSS); `the-workspace-view-in-layerfs.py` draws the lookup and rows, and with `--model` builds the two tables with the schema copied verbatim in SQLite 3.51.2 (LayerFS pins 3.51.0 or 3.53.2), runs LayerFS's exact statements, reads each B-tree's height from `dbstat` and each plan from `EXPLAIN QUERY PLAN` (all three a primary-key search bounded on `generation`), and counts Base pages from the rules above, with 12-byte names. Runs: Python 3.14.3, on the machine and dates above; it times nothing in LayerFS itself.

### Where it is used

- [Names Without Copy-Up](../names-serials-and-whiteouts-in-layerfs/index.md): how the name rows read here are written, and listings over the same layers.
- [Bytes in the Overlay](../cells-pieces-and-fall-through-in-layerfs/index.md): the read that follows the open, over the same three layers.
- [Capture](../capture-in-layerfs/index.md): how the live page becomes the sealed page.
- [Commit, Merge and Install](../commit-and-install-in-layerfs/index.md): how the floor rises and the kernel is told what to forget.
<!-- recovered:end -->

## Items to Recheck

- Written by an agent for the author's 23 November direction; the author has not reviewed it.
- Rebuilt 24 November 2026 around the per-call frame: opens with one call's mount and follows one call making the story's four changes; new mount, Base and pages pictures, the lookup picture redrawn; the pages picture's strip replaces `depth.svg`; overlayfs's mount cost now says its layers must be local; seek times are the range of three reruns, lower than the first run's.
- Base page counts assume pages of one fill (all full, or all at the minimum); the real fill was not read. The story's 7 pages are visits; 4 are distinct.
- Simplified in the pictures: the mount assumes a cold cache; the lookup folds a kernel visit's facts into one Base step (`kernel_read.rs`, `eval.rs`) and `lib`'s resolution into a caption, and counts the directory's row undrawn.
- The sealed row for `/` follows from `touched` in `eval.rs` (a parent's counts and time change with its names); that a rename writes no row for the moved directory, from `rename.rs`.
- overlayfs costs are read from the kernel document's rules, not measured; "up to $L + 1$" is the worst they allow.
- Reviewed by a fresh reader on 24 November 2026: bold leads end in colons; repetition between sections, captions and alt text trimmed; internal page names moved to an aside; labels fixed in the pages and Base pictures.
- Reviewed by a fresh reader on 23 November 2026: story matches the other chapters (`lib` has no inode row, so its attributes come from the Base); "two local layers and the Base" checked in `generation.rs` and `composition.rs`.

## Used in / Applications

- [Names Without Copy-Up: Serials, Whiteouts and Renames in LayerFS](../names-serials-and-whiteouts-in-layerfs/index.md)
- [Bytes in the Overlay: Cells, Pieces and Fall-Through in LayerFS](../cells-pieces-and-fall-through-in-layerfs/index.md)
- [Capture: Sealing the Overlay While Writes Go On in LayerFS](../capture-in-layerfs/index.md)
- [Commit, Merge and Install, Seen From the Workspace in LayerFS](../commit-and-install-in-layerfs/index.md)

## Topic

[LayerFS, Overlay](../../topics/layerfs/index.md)
