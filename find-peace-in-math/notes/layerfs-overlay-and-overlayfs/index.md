---
id: "note-layerfs-overlay-and-overlayfs"
type: "note"
title: "Why LayerFS Has Its Own Overlay: LayerFS and overlayfs"
primary_topic: "layerfs-overlay"
status: "draft"
origin: "new"
tags: []
---

# Why LayerFS Has Its Own Overlay: LayerFS and overlayfs

> Linux already has an overlay filesystem. This page plays one agent's afternoon on overlayfs and on LayerFS side by side, counts what each copies, and says honestly where the kernel's overlay is still the better tool.

## Prerequisites

- [Three-Way Merge](../three-way-merge/index.md)
- [B-Trees](../b-trees/index.md)
- [Content Addressing](../content-addressing/index.md)
- [Files as Ropes and Trees in LayerFS](../files-as-ropes-and-trees-in-layerfs/index.md)

## Writing

<!-- recovered:start -->
### Many agents, one repository

Picture a dozen coding agents working on one repository at once. Each runs for a few minutes and needs the whole tree, dependencies and build output included, as a private copy it can change freely. It must be able to save its work while its commands are still running, and when two agents save, their work must come together on one branch.

Copying the repository for each agent is too slow. The classic answer is an overlay: everyone shares one read-only copy, and each gets a thin private layer on top that records only what it changed. Linux has one built in, overlayfs, and container engines stand on it. LayerFS has its own instead. This page shows why, with one story played on both.

**The story.** The repository has 70,000 files. Agent A mounts it and, in this order: changes one line, 40 bytes, in the middle of `src/big.txt`, a 24 MiB file; renames `src/`, 1,000 files with `big.txt` among them, to `lib/`; deletes `build/` and its 100 files; creates `notes.md` at the top. Then it commits, while agent B, working on the same branch, has already committed a change to `README.md` and one line of `src/util.rs`. The six Overlay chapters all use this story.

### Who does what

![The eight parts of the LayerFS Overlay as two rows. A file call comes from the Kernel, outside LayerFS, and runs right through the Lookup and the Writer into the Notebook; the Notebook is sealed down to the Sealer, and the commit runs left through the Publisher and the Installer, which lays a new Base under the Notebook. The Lookup reads the Notebook and the Base (dashed). Highlighted here: all eight parts.](assets/map.svg)

LayerFS Overlay, 1 of 6. Next: [The Workspace View: Base and Overlay in LayerFS](../the-workspace-view-in-layerfs/index.md).

The overlay of LayerFS has eight parts, each with one job:

- **Kernel** asks the questions (look up, read, write, list) on behalf of the agent's programs. It is outside LayerFS.
- **Base** is the committed snapshot this mount shows: read-only, and shared by every mount of that commit.
- **Notebook** holds this mount's private changes: one row per changed name and per changed file.
- **Lookup** answers "what is here?" by looking at the Notebook's live page, then its sealed page, then the Base.
- **Writer** turns a write into rows of bytes, or into pieces that point at bytes already committed.
- **Sealer** seals the Notebook's current page so a commit can read it while writes go on.
- **Publisher** turns sealed rows into stored objects and moves the branch head, merging if someone moved it first.
- **Installer** lays the new Base under the Notebook and tells the kernel what to forget.

Chapters 2 to 6 open them up one or two at a time.

> **LayerFS calls it …** The Kernel's side is the FUSE *kernel routes*. A mount is a *Workspace*; its Base is `base_root`, a committed root in the Store. The Notebook is the Workspace's *overlay database*, one SQLite file per Workspace, with tables `fs_entry` (names) and `fs_inode` (files), and cells and pieces for bytes. Its pages are *generations*: the active one, the captured one, and the installed floor. Sealing is *capture*, publishing a *Commit*, and laying the new Base `install` (`install_merged` after a merge).

### How overlayfs works

![overlayfs: the merged view shows the upper directory over the lower one. A changed file was copied up whole, a deleted name is a whiteout in the upper directory, and an opaque directory hides the lower one of the same name.](assets/overlayfs.svg)

overlayfs stacks directory trees. One or more read-only **lower** directories sit under a writable **upper** directory, and the mount shows their union: where a name exists in both, the upper one wins, and two directories of the same name are merged. A **work** directory on the same filesystem as the upper one is scratch space for preparing changes.

- **Copy-up.** The lower layer is never written. The first time a lower file is opened for writing, or its metadata changes, overlayfs copies the whole file, with its parent directories, into the upper layer, and from then on the upper copy is the file.
- **Whiteouts.** Deleting a lower name leaves a *whiteout* in the upper layer, a special file that says "this name is gone".
- **Opaque directories.** An upper directory marked *opaque* hides the whole lower directory of the same name.
- **Options.** `redirect_dir` lets a lower directory be renamed by copying up the directory alone and recording where it came from; without it, the default, such a rename fails with `EXDEV`. `index` keeps hard links together across copy-up. `metacopy` copies only metadata for a change like `chmod`, and the data later, at the first write. `xino` makes inode numbers unique and stable across layers. `volatile` skips every sync to the upper filesystem.
- **One rule above all.** The underlying directories must not change while the overlay is mounted; if they do, the behaviour is undefined. An upper or work directory in use by one mount may not be used by another.

### The same story on both systems

![The end of the story on both systems. overlayfs: the upper directory holds lib with copies of all 1,000 files, whiteouts for src and build, and notes.md; the snapshot archived 29,261,824 bytes, and agent B's commit cannot reach the mount. LayerFS: the sealed page is installed, and the new Base holds A's four changes and B's two files, merged; nothing was copied.](assets/scenario.svg)

Press Play or Step. overlayfs is on the left (above, on a phone), LayerFS on the right; each band lists what that layer holds. Red chips are bytes overlayfs copied, orange ones rows in the Notebook's live page, blue ones its sealed page, green what came from the other agent without a copy, and a dashed grey chip with × is a whiteout. The button under the picture switches overlayfs to `redirect_dir=on`, which changes the rename.

The last two steps have no overlayfs counterpart: the other agent's work has no way into a running overlayfs mount, while LayerFS merges it and slides it underneath.

### Three costs, side by side

![Bytes copied, log scale: the 40-byte edit makes overlayfs copy 25,165,824 bytes and LayerFS store 1,269; a snapshot archives 29,261,824 bytes where a capture copies none; mv src lib copies 29,257,728 bytes under overlayfs's default and none with redirect_dir or in LayerFS.](assets/costs.svg)

- **A small edit in a big file.** overlayfs copies all 25,165,824 bytes of `big.txt` before the 40 change. LayerFS stores 1,269: one 4 KiB cell of the Notebook, trimmed after the last byte written (1,128 bytes), plus a mask of one bit per stored byte (141 bytes), so that bytes not written keep coming from the Base. A write inside one cell never stores more than 4,608 bytes, whatever the file's size; [Bytes in the Overlay](../cells-pieces-and-fall-through-in-layerfs/index.md#cells) shows the cells.
- **A snapshot.** overlayfs has none, so the snapshot is the container engine's. With the overlay2 storage driver, Docker builds a commit's new layer as a tar archive of the container's upper directory (`moby`, `daemon/graphdriver/overlay2`), and `docker commit` pauses the container by default. Here that archive holds 29,261,824 bytes of files: every file of `lib/`, `big.txt` whole, and `notes.md`. LayerFS's capture seals the 210 rows where they are, by moving a generation number, and copies none; [Capture](../capture-in-layerfs/index.md#capture) shows how writes go on meanwhile.
- **A rename.** By default overlayfs answers `EXDEV`, and `mv` copies the whole tree, 29,257,728 bytes with the copy of `big.txt` made a moment earlier, then deletes `src/` name by name. With `redirect_dir=on` the rename itself copies nothing, though the snapshot still archives every file under the new name. LayerFS writes three rows: a whiteout for `src`, a row binding `lib` to the same directory, and one for the parent. Nothing under it changes, because LayerFS finds a directory's children by its number, not by its path; [Names Without Copy-Up](../names-serials-and-whiteouts-in-layerfs/index.md#cost) explains.

Deleting `build/` costs both systems about the same, one whiteout per removed name, and creating `notes.md` is one written file either way.

### Why overlayfs does not fit

- **It has no commit.** What an agent did lives on as a directory of copied files and whiteouts. Keeping it as history means packing that directory into a layer, an archive of whole files by path, not a change on a branch.
- **It copies whole files on first write**, in time at the write and in space for the rest of the mount. `metacopy` only delays it to the first open for writing.
- **Writers cannot share an upper directory, and nothing merges their work.** Each agent has its own, and putting two together means comparing directories of whole files and whiteouts, with no common ancestor to merge against.
- **The lower layer is frozen.** When another agent commits, a running mount cannot take its work in; it must be mounted again over a new lower layer. With `redirect_dir`, `index`, `metacopy` or `xino` in use, the lower layer may not change even while unmounted.
- **Directory renames fail with `EXDEV` by default**, and the fallback is a full copy; `redirect_dir` avoids it at the price above.

LayerFS keeps the overlay's good idea, a private layer over a shared read-only base, and changes what the layer is made of: rows in a small database instead of files in a directory. Rows can be sealed in place, read by a commit while writes continue, and merged by file identity with another agent's commit; the base can then be swapped underneath a live mount.

### Where overlayfs wins

![fio data bandwidth of LayerFS 1.0.0 as a multiple of libfuse passthrough: 0.31 on sequential writes, 0.40 on random writes, 0.81 on sequential reads, 1.49 to 2.23 on random read and write mixes. Measured once on LayerFS 1.0.0, not on 2.0; overlayfs was not in the run.](assets/throughput.svg)

- **Speed of ordinary writes.** After copy-up, an overlayfs file is a file on the upper filesystem, written at the kernel's speed. Every LayerFS write leaves the kernel for the LayerFS daemon, at most 128 KiB per request, and becomes one small database transaction. The only LayerFS throughput figures published are release 1.0.0's fio runs against libfuse passthrough, a FUSE filesystem that does no work of its own: slower on sequential writes (0.31×), random writes (0.40×) and sequential reads (0.81×), faster on random mixes (1.49 to 2.23×). overlayfs, with no trip to user space at all, was not in that run, and LayerFS 2.0 has not been measured.
- **One page cache for everyone.** A file no mount has changed is the lower file itself, so all overlayfs mounts read it through the same kernel inode and share its cached pages. Each LayerFS mount has its own kernel cache; what they share is the daemon's object cache.
- **The whole of POSIX.** overlayfs passes through whatever the filesystems underneath support. LayerFS 1.0.0's POSIX conformance run kept 76 % of overlayfs's passes; the rest are the limits below.

### What LayerFS gives up

- **Ownership.** Every file shows one configured owner and group, and a `chown` to anyone else is refused. Set-id bits are not kept.
- **Extended attributes and ACLs.** Not implemented; the kernel is told so and stops asking.
- **Special files.** Only regular files, directories and symbolic links exist. A FIFO, socket or device node cannot be created.
- **`statfs`.** It reports fixed declared values (2^30 blocks of 4 KiB, 2^30 files), not real free space.
- **Separate times.** Access, change and modification times are one value.
- **A page cache shared across mounts, and kernel-speed writes**, as above.

These follow from the committed format, which LayerFS keeps on purpose: it has three kinds of file and stores only portable metadata (permission bits, size, one time), no owner.

### Many Workspaces, one Base

Many Workspaces of one commit share its Base and pay only for their own Notebooks.

- **A Notebook starts as a copy of a template.** The daemon builds one empty overlay database when it starts; mounting copies that file, scans no tree and copies nothing of the Base. Unmounting deletes it.
- **Admission caps how many there are.** A daemon admits a fixed number of Workspaces at once (16 by default in the library) and refuses one more.
- **The object cache is shared.** Committed objects are read on demand and kept in one cache per daemon (64 MiB by default), keyed by the object's hash, so two Workspaces reading the same dependency read it once.
- **Each mount has its own page cache**, unlike overlayfs mounts of one lower directory.

In overlayfs the lower directory plays the Base and is shared just as freely; what each mount cannot share is its upper and work directory.

### The six chapters

1. **This page:** why, and how the two compare.
2. [The Workspace View: Base and Overlay in LayerFS](../the-workspace-view-in-layerfs/index.md): the Base, the Notebook's tables and pages, and a lookup that asks at most two local layers and the Base, however long the history.
3. [Names Without Copy-Up: Serials, Whiteouts and Renames in LayerFS](../names-serials-and-whiteouts-in-layerfs/index.md): files known by number, whiteouts, renames in a few rows, listings.
4. [Bytes in the Overlay: Cells, Pieces and Fall-Through in LayerFS](../cells-pieces-and-fall-through-in-layerfs/index.md): the 40-byte edit in detail.
5. [Capture: Sealing the Overlay While Writes Go On in LayerFS](../capture-in-layerfs/index.md): the snapshot that copies nothing.
6. [Commit, Merge and Install, Seen From the Workspace in LayerFS](../commit-and-install-in-layerfs/index.md): from sealed rows to a new Base, with agent B's merge.

### Cost

Sizes: $F$ bytes in a file; $k$ bytes written in one request (at most 256 KiB); $n$ names in a directory; $m$ names and $s$ bytes under a renamed directory; $d$ the parts of a path; $L$ overlayfs lower layers; $U$ bytes in the upper directory. For LayerFS: $N$ rows in a Notebook table; $R$ byte rows in the Notebook; $M$ files in the Base and $h$ the height of a Base tree, $O(\log M)$ or $O(\log n)$; $r$ sealed rows; $c_A$ the files A changed and $c$ those that differ after the merge. The LayerFS column summarizes the Cost sections of chapters [2](../the-workspace-view-in-layerfs/index.md#cost), [3](../names-serials-and-whiteouts-in-layerfs/index.md#cost), [4](../cells-pieces-and-fall-through-in-layerfs/index.md#cost), [5](../capture-in-layerfs/index.md#cost) and [6](../commit-and-install-in-layerfs/index.md#cost), which derive each row and give its full form.

| Operation | overlayfs | LayerFS | Case |
| --- | --- | --- | --- |
| Look up a name | $O(L)$ directory lookups | $O(\log N)$, plus $O(\log M + \log n)$ Base pages if no row decides | worst |
| First write of $k$ bytes to a committed file | $O(F + k)$: copy-up | $O(k + \lceil k/32\,\text{KiB}\rceil \log R)$, no Base read | worst |
| Later write of $k$ bytes | $O(k)$ | $O(k + (k/4\,\text{KiB} + 2)\log R)$, more after a shrink | worst |
| Rename a committed directory, same parent | $O(m + s)$ by `mv` after `EXDEV`; with `redirect_dir`, one directory copied up | $O(\log N + h)$: three rows, for any $m$ | worst |
| Remove one name | parents copied up once, $O(d)$; one whiteout | $O(\log N + h)$: three rows | worst |
| Remove an empty directory | $O(n \log n)$: reads the merged listing | $O(\log N + h)$: emptiness is one count | worst |
| List a directory | $O(n \log n)$ time, $O(n)$ memory while open | $O(n)$ merge plus a seek per Notebook row, in windows of 1,024 names; $O(1{,}024)$ memory | worst |
| Snapshot | none; a Docker commit archives $O(U)$, container paused | $O(1)$, 0 rows copied | worst |
| Commit | none | $O(r \log M)$ pages, plus the changed and new bytes | worst |
| Merge another writer's commit | none | $O((c_A + c)\log M)$, plus line merges | worst |
| Take it into a running mount | not possible: unmount, mount again | install $O(1)$ for its own root; after a merge, $O(c \log M)$ to tell the kernel what changed | worst |
| Space for one changed file | $O(F)$ | $O(k)$; at most 4,608 B per touched 4 KiB cell | worst |

- **Look up.** overlayfs asks each layer of a merged directory until one decides. LayerFS seeks the name's rows in one B-tree of $N$ rows; the view holds rows of at most two local generations, the live page and the sealed one, so one seek sees both. With no row, the Base's trees answer in one page per level. However many commits came before, a name is decided by at most two local layers and the Base.
- **Writes.** Copy-up reads and writes all $F$ bytes before the first byte changes. LayerFS writes only the cells the $k$ bytes touch, one [B-tree](../b-trees/index.md) search per 32 KiB slot or per row in the way, and reads nothing from the Base; a file once shrunk adds a short binary search per row. Each request of at most 128 KiB is also a round trip to the daemon and one transaction, which is why overlayfs wins on raw bandwidth.
- **Rename and remove.** `mv` copies every byte and name under the directory. LayerFS changes two names and the parent's row (a move to another parent also walks up to $d$ links to rule out a cycle); a removal writes a whiteout row, keeps the file's row with no links, and updates the parent's count.
- **Empty and list.** overlayfs reads every layer's listing and keeps the merged list while the directory is open. LayerFS keeps a count of entries with each directory, and merges three sorted listings (live, sealed, Base) in windows of 1,024 names.
- **Snapshot.** The archive reads every byte the mount changed, with the container paused. Capture moves a generation number and copies no row; it waits only for replies already on their way.
- **Commit, merge and install.** Construction rewrites the Base's pages on the paths to the $r$ sealed rows and stores only new objects; the merge walks the files A changed and reads each on the other side; after a merge the kernel gets one notice per file that changed, 2 in the story (`README.md` and `lib/util.rs`; [chapter 6](../commit-and-install-in-layerfs/index.md#invalidation)).

The figures run no LayerFS code: the page's numbers come from a small model of both systems (below), which took 0.096 s of CPU and 56 MiB peak RSS. In practice, overlayfs's cost is disk bandwidth during copy-up and archiving; LayerFS's is the trip from the kernel to the daemon on every request, and reads of the Base from the Store when the object cache misses.

### Where the numbers come from

Everything about LayerFS is from LayerFS 2.0, branch `layerfs_v2_0_0` at commit `8676948f10`. Everything about overlayfs is from the kernel's `Documentation/filesystems/overlayfs.rst` as published at docs.kernel.org on 23 November 2026.

- **The story's sizes.** 70,000 files is LayerFS's largest test fixture (`engine/crates/layerfs-store-service/tests/support/installed_store.rs`). The 24 MiB `big.txt` is the larger file of `core/crates/layerfs-content/tests/edit_localized.rs`; the change at byte 9,000,000 is the place used in [Files as Ropes and Trees in LayerFS](../files-as-ropes-and-trees-in-layerfs/index.md). `src/` and `build/` take the 1,000- and 100-file tiers of LayerFS's Project Init benchmark family (`docs/general/benchmark_agent_report.md`); the other files of `src/`, and `notes.md`, are 4 KiB, as in smallfile. The names are the chapters' own.
- **Notebook constants** (`engine/crates/layerfs-overlay/src/contract/types.rs`): `CELL_BYTES` 4,096, `MASK_BYTES` 512, `PAGE_ROWS` 1,024, `WRITE_WINDOW` 256 KiB, `READ_WINDOW` 128 KiB. The cell row's 1,128 + 141 bytes follow `Window::trim` in `src/payload/cells.rs` (40 bytes written 1,088 bytes into the cell at 8,998,912; a mask of ⌈1,128/8⌉ bytes) and the `fs_data` checks in `sql/schema.sql`. The kernel's largest write is `READ_WINDOW`, set in `engine/crates/layerfs-fuse/src/mount/profile.rs`.
- **Two local layers.** A capture is refused while a sealed page is out or a failed one is being folded back, and an install raises the floor to the sealed generation (`src/lifetime/generation.rs`, `composition.rs`), so the view never holds rows of more than two generations. The byte layers' query is capped at four rows (`LAYERS … LIMIT 4`, `src/database/statements.rs`); that is a bound in the query, not a layer that can occur.
- **Rows per step.** A rename writes an unbind, a bind and its parents' rows and no row for the moved directory or anything beneath it (`layerfs-workspace/src/operations/namespace/rename.rs`); an unlink writes a whiteout and keeps the inode's row with no links (`.../remove.rs`); capture copies no rows (`generation.rs`). The model counts 2, 3, 202 and 3 rows for the four changes, 210 in all.
- **What LayerFS gives up.** `engine/crates/layerfs-mount-ports/src/operations/unsupported.rs` (`ENOSYS` for extended attributes, locks, `fallocate`, `copy_file_range`; only regular files from `mknod`; one owner); `engine/crates/layerfs-fuse/src/attributes.rs` (three file kinds, one uid and gid, one time) and `src/request/inline.rs` (`DECLARED_BLOCKS`, `DECLARED_FILES` 2^30); permission bits only, `docs/architecture/engine/workspace/operations.md`.
- **Many Workspaces.** Template copy and admission (`OwnerConfig { namespaces: 16 }`) in `engine/crates/layerfs-store-service/src/overlay/` (`workspaces.rs`, `owner.rs`); the 64 MiB shared object cache in `engine/crates/layerfs-daemon/src/install_types.rs`; per-mount kernel caches in `docs/general/workspace-filesystem-view.md`.
- **[measured, release]** fio bandwidth and the pjdfstest comparison with kernel overlayfs are LayerFS 1.0.0's, quoted in the README at `8676948f10`; the fio run is against libfuse passthrough, not overlayfs. LayerFS 2.0 has no published throughput measurement.
- **overlayfs.** Copy-up, whiteouts, opaque directories, `redirect_dir`, `index`, `metacopy`, `xino`, `volatile`, shared lower layers and the rule on changing underlying filesystems: the kernel documentation's sections of those names.
- **Docker.** The overlay2 driver's `Diff` (`moby`, `daemon/graphdriver/overlay2/overlay.go`, read 23 November 2026) tars the upper directory; when the kernel has `redirect_dir` on, the driver compares the mount with its parent layer instead (`check.go`), and either way the layer is a tar archive of paths. "The container being committed and its processes will be paused" by default: Docker's `docker container commit` reference.
- **Model.** `math-zen/tools/figures/layerfs-overlay-and-overlayfs.py --model` plays the story on two bookkeeping machines, one following the kernel documentation, one copying the Notebook rows above, and prints every number on this page and in the animation (Python 3.14.3, Apple M3 Max, macOS 26.4.1). It times nothing in LayerFS or the kernel.

### Where it is used

Chapters 2 to 6, listed above, each open one part of this comparison: the [pages](../the-workspace-view-in-layerfs/index.md#pages) a lookup reads, the rename, the [1,269-byte edit](../cells-pieces-and-fall-through-in-layerfs/index.md#cells), the [capture](../capture-in-layerfs/index.md#capture) and agent B's [merge](../commit-and-install-in-layerfs/index.md#merge).
<!-- recovered:end -->

## Items to Recheck

- Written by an agent to the author's direction of 23 November (chapter 1 of six Overlay chapters); the author has not reviewed it.
- Reviewed by a fresh reader on 23 November 2026: the story now has the shared sizes (70,000 files, `src/big.txt` inside the renamed `src/`, B's `README.md` and `src/util.rs`), and the rerun model gives a rename of 29,257,728 bytes and a snapshot of 29,261,824 in both modes; the Docker sentence was checked in moby and Docker's reference; the summary table follows chapters 2 to 6; "at most two local layers and the Base" throughout.
- The throughput bars are LayerFS 1.0.0 against libfuse passthrough, as the 2.0 README quotes them; 1.0.0's engine predates the 2.0 overlay database, and no run compares LayerFS 2.0 with overlayfs. Replace them when 2.0 is measured.
- "Every file shows one owner" and the other give-ups are read from the FUSE route (`layerfs-fuse`, `layerfs-mount-ports`); the NFS route was not checked.
- The overlayfs side models the kernel documentation, not a run: the objects `mv` and `rm -rf` create depend on the tools' order of operations; the bytes copied do not. The snapshot counts file bytes, not tar headers.
- The LayerFS row counts are read from the code, not from a run; the rm -rf count assumes one unlink per file and the parent's row upserted once per generation.
- "Mounts share a lower file's cached pages" follows from the documentation presenting non-directories from the lower filesystem; it does not say "page cache".
- An unlinked file still open reads its own extra layer over at most two retained ones (`lifetime/orphan.rs`); no lookup reaches it, and chapter 4 says so.
- The summary table follows chapters 2 to 6 as of this review; keep them in step.
- `assets/map.svg` is drawn by the shared `tools/figures/layerfs-overlay-map.py`.

## Used in / Applications

- [The Workspace View: Base and Overlay in LayerFS](../the-workspace-view-in-layerfs/index.md)
- [Names Without Copy-Up: Serials, Whiteouts and Renames in LayerFS](../names-serials-and-whiteouts-in-layerfs/index.md)
- [Bytes in the Overlay: Cells, Pieces and Fall-Through in LayerFS](../cells-pieces-and-fall-through-in-layerfs/index.md)
- [Capture: Sealing the Overlay While Writes Go On in LayerFS](../capture-in-layerfs/index.md)
- [Commit, Merge and Install, Seen From the Workspace in LayerFS](../commit-and-install-in-layerfs/index.md)

## Topic

[LayerFS, Overlay](../../topics/layerfs/index.md)
