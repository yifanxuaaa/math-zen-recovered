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

> Linux already has an overlay filesystem. In LayerFS every Bash call an agent makes gets a Workspace of its own: mounted, used, committed and thrown away. This page plays those calls on overlayfs and on LayerFS, shows why overlayfs fits that rhythm badly, and says where the kernel's overlay is still the better tool.

## Prerequisites

- [Three-Way Merge](../three-way-merge/index.md)
- [B-Trees](../b-trees/index.md)
- [Content Addressing](../content-addressing/index.md)
- [Files as Ropes and Trees in LayerFS](../files-as-ropes-and-trees-in-layerfs/index.md)

## Writing

<!-- recovered:start -->
### Base and overlay

An overlay filesystem gives you a tree you can change freely without ever writing to the tree underneath. The tree underneath is the **base**: read-only, and shared by everyone who uses it. Over it lies a private, writable **overlay**, empty at first, like a sheet of tracing paper laid over a printed page. A read looks at the overlay first and falls through to the base wherever the overlay has nothing. A write lands on the overlay. A delete cannot erase anything in the base, so it puts a mark on the overlay that says "this name is gone", called a **whiteout**. Throwing the overlay away brings the base back exactly as it was.

![Three rows: what you see, a clear overlay sheet, and the read-only base. The sheet holds an edited big.txt, a whiteout over build/ and a new notes.md; README.md and util.rs show through from the base.](assets/intro.svg)

Press Play or Step. overlayfs, in the Linux kernel, builds the sheet as a directory of whole files; LayerFS builds it as a **Notebook**, a small database with one row per changed name or file and bytes stored a few kilobytes at a time. Which suits the way LayerFS is used?

### One Bash call, one Workspace

LayerFS is built for ephemeral computing: compute exists only while a command runs. Each Bash tool call an agent makes gets its own **Workspace**, which mounts a fresh, empty overlay over the latest **commit** (a saved snapshot of the whole tree) of its **Branch** (a line of commits), runs the command, commits what changed, and unmounts. Nothing stays mounted between calls.

![A Branch of commits 0, 1, 2 and agent B's, with one Workspace per call above it; call 3 is mounted over B's commit and has run its command.](assets/cycle.svg)

The next call starts from the newest commit, which may be another agent's. A background process the command left running may keep writing; the commit takes what is written so far ([chapter 5](../capture-in-layerfs/index.md#capture)). With thousands of calls an hour, every one passing through the overlay, six requirements follow:

| Requirement | Why, when every call is a Workspace |
| --- | --- |
| **Instant mount,** in time that does not depend on the tree's size | every call mounts: 70,000 files must mount as fast as seven |
| **Commit cost follows the change** | every call commits; a one-line edit should cost about a line |
| **Depth does not grow with history** | call 1,000 must read a file as fast as call 1 |
| **Renames cost what they name** | `mv` of a folder is an everyday command |
| **Cheap to throw away** | each Workspace lives for one command |
| **Each call starts from the latest commit,** other agents' included | the next command must see teammates' work |

<a id="the-story"></a>
**The story:** a repository of 70,000 files. Call 1 changes one 40-byte line in the middle of `src/big.txt`, a 24 MiB file; call 2 runs `mv src lib` (1,000 files, `big.txt` among them); agent B, on the same Branch, then commits a change to `README.md` and one line of `src/util.rs`; call 3 runs `rm -r build` (100 files); call 4 creates `notes.md`; calls 5 onwards each edit one more line of `lib/big.txt`. All six Overlay chapters use this story.

### How overlayfs works

![One overlayfs mount after five operations: README.md read from the lower directory, big.txt copied up whole, build opaque over a whiteout, src moved to lib by copying all its files, and to-scale bars of 25,165,824 bytes copied to change 40.](assets/overlayfs.svg)

An overlayfs mount stacks directories: read-only **lower** directories under one writable **upper**, with the **merged** directory showing the union and a **work** directory beside the upper as scratch space. Lookup asks the upper first, then each lower in turn.

- **Copy-up:** The unit of change is the whole file: the first write to a lower file copies it up whole, through the work directory, before a byte changes (629,145 bytes copied per byte changed here). `metacopy` only delays the data copy to the first write.
- **Whiteouts and opaque directories:** A delete leaves a whiteout, a 0/0 character device that hides the name. A directory made again over a whiteout is marked **opaque**, so nothing below shows through.
- **Renaming a directory:** By default the kernel answers `EXDEV` (as if the new name were on another disk), and `mv` falls back to copying every file and deleting the originals. With `redirect_dir=on` only the directory is copied up, with an extended attribute pointing at its old path.
- **Other options and one rule:** `index` keeps hard links together across copy-up, `xino` makes inode numbers unique, `volatile` skips syncs. The lowers must not change while mounted, and an upper belongs to one mount.

Press Play for the five operations; the switch changes the rename mode.

### overlayfs, call after call

![A pile of 129 overlayfs lower layers, one per committed call; call 131's mount is refused with "max depth exceeded", past Docker's 128 and below the kernel's 500.](assets/stack.svg)

Now give every Bash call its own overlayfs mount. overlayfs has no commit, so for call 2 to start where call 1 ended, call 1's upper must become one more lower: a **plate** on the stack (Docker pauses the container and archives the upper as a tar). Each call starts with an empty upper on a pile one plate higher, so every edit of `big.txt` copies all 24 MiB again. Press Play to watch the pile grow.

The `mount` system call itself stays quick. The cost is that every plate must already be a local directory, and history can only grow as a deeper stack.

### Why overlayfs is a poor fit

The six requirements, what goes wrong, and what in overlayfs's design is to blame:

| Requirement | What goes wrong with overlayfs | Root cause in overlayfs's design |
| --- | --- | --- |
| Instant mount | quick only when every lower is local; a commit this machine does not hold (another agent's, or any on a fresh machine) is extracted whole first: 311,881,728 bytes *[modelled]* | A layer must be a local directory, not a reference to stored objects. |
| Commit cost follows the change | a 40-byte edit makes a 24 MiB plate, archived with the container paused | The unit of change is a whole file (copy-up), and there is no commit: the container engine tars the upper. |
| Depth does not grow with history | one plate per call: a lookup of an unchanged file walks $L + 1$ layers, and Docker refuses call 131 ("max depth exceeded", over 128 lowers; the kernel stops at 500); only a squash, copying the whole tree, gets the pile down | A layer is a directory tree addressed by path, so history can only be a stack of trees that share nothing. |
| Renames cost what they name | `mv src lib` copies all 1,000 files by default; `redirect_dir` avoids that, but then the lower may not change even offline, and the redirect is a path again | Directories are addressed by path; a rename moves a path, not an object. |
| Cheap to throw away | one upper is cheap to drop, but the plates kept as history hold about 3.5 GB by call 130 *[modelled]*, mostly copies of one file | Whole-file copies, kept once per layer. |
| Each call starts from the latest commit | B's plate cannot be stacked: plates match by path, so it would bring back `src/` holding only `util.rs`; the merged tree is built outside and extracted, and no new lower can slide under a live mount | Files have no identity across layers but their path (`index` and `xino` only patch hard links and inode numbers), so nothing can merge; the lower must not change while mounted. |

LayerFS keeps overlayfs's good idea, a private writable layer over a shared read-only base. It changes what the table blames: a layer becomes rows keyed by file identity rather than a directory of whole files, and history becomes a tree of commits that share structure, so the depth a lookup sees stays the same at every call.

### How LayerFS works

![LayerFS at call 131, committing: an empty live page over one sealed page over the Base, and the newest root sharing all but one page of the one before. A strip below sets overlayfs's 129 plates at the same call against LayerFS's one root.](assets/layerfs.svg)

Press Play or Step: the same calls on LayerFS, with overlayfs's pile at the same moment in the strip underneath. The commit a Workspace mounts over is its **Base**, stored as trees of pages, so a mount needs nothing local but a Notebook.

- **Mount:** copy an empty Notebook from a template and point it at the newest commit. Nothing is scanned or copied: the same work for 70 files or 70,000 ([chapter 2](../the-workspace-view-in-layerfs/index.md#one-call-mounts)).
- **Write:** the 40-byte edit becomes one row holding a 4 KiB cell, trimmed to 1,269 bytes with a mask of written bytes; the rest of `big.txt` falls through to the Base ([chapter 4](../cells-pieces-and-fall-through-in-layerfs/index.md#cells)).
- **Rename:** LayerFS knows each file and directory by a number, its **serial**, not its path, so `mv src lib` writes three rows (a whiteout for `src`, `lib` bound to the same serial, the parent) and the 1,000 files under it do not move ([chapter 3](../names-serials-and-whiteouts-in-layerfs/index.md#six-operations-row-by-row)).
- **Seal:** the Notebook's writable **live page** becomes its read-only **sealed page** when a number moves; no row is copied, and later writes go to a fresh live page ([chapter 5](../capture-in-layerfs/index.md#capture)).
- **Publish:** the sealed rows become stored objects and a new root sharing every unchanged page of the old one; the Branch moves to it. B's commit, made on an older Base, is merged by serial, so `util.rs` lands in `lib/`, and call 3 just mounts over the merged root ([chapter 6](../commit-and-install-in-layerfs/index.md#merge)).
- **Unmount:** delete the Notebook. The next call starts from one root, not a stack: at call 131, as at call 1, a lookup asks the live page, at most one sealed page and the Base.

Many Workspaces share one Base and pay only for their own Notebooks: committed objects are read on demand into one cache per daemon (64 MiB by default), so a dependency two Workspaces read is read once. A daemon admits a fixed number of Workspaces (16 by default in the library), and each mount keeps its own kernel page cache.

### Cost

![Two charts over calls 1 to 200: overlayfs's lower layers climb one per call past Docker's 128 while LayerFS stays at 3; drawn to scale, overlayfs has copied 5.3 GB by call 200 while LayerFS's commits, 10.9 MB (modelled), lie on the floor.](assets/percall.svg)

The two pictures as curves; the slider picks any call. At call 3 B's extracted tree makes overlayfs's layers dip and its bytes jump; past call 130 the curves are dashed, as only the kernel would allow. A call that edits `big.txt` stores 54,761 bytes on LayerFS (an upper bound from [chapter 6](../commit-and-install-in-layerfs/index.md#cost)'s model), 460 times less than overlayfs copies.

Sizes: $N$ the call number; $L$ overlayfs lowers under a call ($N - 2$ here); $F$ bytes in a file; $k$ bytes per write request (at most 256 KiB); $m$ names and $s$ bytes under a renamed directory; $n$ names in a directory or removed; $d$ parts of a path; $U$ bytes in an upper; $T$ bytes of a whole tree. For LayerFS: $M$ files in the Base, $h$ a Base tree's height, $O(\log M)$; $R$ rows in the Notebook; $r$ sealed rows; $c_A$ files the committing agent changed and $c$ those differing after a merge. The LayerFS column summarizes chapters [2](../the-workspace-view-in-layerfs/index.md#cost), [3](../names-serials-and-whiteouts-in-layerfs/index.md#cost), [4](../cells-pieces-and-fall-through-in-layerfs/index.md#cost), [5](../capture-in-layerfs/index.md#cost) and [6](../commit-and-install-in-layerfs/index.md#cost).

| Operation | overlayfs | LayerFS | Case |
| --- | --- | --- | --- |
| Mount at call $N$ | $O(L)$ to open the lowers; $O(T)$ first to extract a tree this machine does not hold | $O(1)$ in $M$ and $N$: copy a fixed template, bind a root | worst |
| Look up an unchanged name at call $N$ | $O(L)$ directory lookups, $L$ growing by one per call to 128 (Docker) or 500 (kernel) | $O(\log R + h)$: at most 3 layers, for any $N$ | worst, cold cache |
| First write of $k$ bytes to an $F$-byte file in a call | $O(F + k)$ time, $O(F)$ space: copy-up, again in every call | $O(k + \lceil k/32\,\text{KiB}\rceil \log R)$; at most 4,608 B per touched 4 KiB cell, no Base read | worst |
| Later write of $k$ bytes in the same call | $O(k)$ | $O(k + (k/4\,\text{KiB} + 2)\log R)$, more after a shrink | worst |
| Rename a directory of $m$ names, $s$ bytes | default: `mv` copies $O(m + s)$ after `EXDEV`; `redirect_dir`: one directory copied up | $O(\log R + h)$: 3 rows, for any $m$ | worst |
| Remove $n$ names (`rm -r`) | parents copied up once, $O(d)$; $O(n)$ whiteouts, folded into one when the directory goes | $O(n \log R)$: about $2n + 3$ rows (203 for `build/`) | worst |
| Remove an empty directory | $O(n \log n)$: reads the merged listing | $O(\log R + h)$: emptiness is one count | worst |
| List a directory | $O(n \log n)$ time, $O(n)$ memory while open | $O(n)$ merge plus a seek per Notebook row, in windows of 1,024 names; $O(1{,}024)$ memory | worst |
| Seal (snapshot) | none; Docker archives $O(U)$, container paused | $O(1)$, no row copied | worst |
| Commit | none: the upper becomes the next plate | $O(r \log M)$ pages plus the changed bytes (21,860 to 54,761 B per call here, modelled upper bound); one compare-and-set | worst |
| Take another agent's commit | cannot merge: build the merged tree elsewhere and extract it, $O(T)$ | merge in that agent's publish, $O((c_A + c)\log M)$ plus line merges; the next call mounts over it in $O(1)$ | worst |
| Unmount | `umount`; the upper stays on disk as the next plate | delete one Notebook file | worst |
| Layers after $N$ calls | $N - 2$ here; refused past 128 (call 131) or 500; a squash copies $O(T)$ | the Base + at most 2 | worst |
| Space after $N$ calls | $O(F)$ per call that touches the $F$-byte file: 5.30 GB by call 200 (3.54 GB by call 130) | $O(h)$ pages plus the changed bytes per call: 10.9 MB by call 200 (modelled); no Notebook outlives its call | amortized per call |

- **Mount:** LayerFS copies one small template file and records a root; nothing reads the Base, so neither $M$ nor $N$ matters. overlayfs's `mount` is quick too, but the $L$ lowers must already be on local disk.
- **Look up:** overlayfs asks the upper, then each lower, so a name from the bottom plate costs $L + 1$ lookups. LayerFS holds rows of at most two local pages, so one [B-tree](../b-trees/index.md) seek sees both; if no row decides, the Base answers in one page per level.
- **Writes:** Copy-up moves all $F$ bytes before the first changes, and each call starts with an empty upper, so each call pays $F$ again. LayerFS writes only the cells the $k$ bytes touch, one search per 32 KiB slot or per row in the way, reading nothing from the Base; a shrunk file adds a binary search per row.
- **Rename and remove:** `mv` copies everything under the directory. LayerFS finds children by the directory's serial, so unbind, bind and the parent's row are the whole rename (a move to another parent also walks up to $d$ links to rule out a cycle). A removal writes a whiteout row and keeps the file's row with no links, hence about $2n + 3$ rows: both systems spend about one mark per name.
- **Empty and list:** overlayfs reads every layer's listing and keeps the merge while the directory is open. LayerFS keeps an entry count per directory and merges three sorted listings (live, sealed, Base) in windows of 1,024 names.
- **Seal and commit:** The archive reads every byte of the upper, container paused. The seal moves a number and waits only for replies already on their way. Construction rewrites only the Base pages on the paths to the $r$ sealed rows (three inode pages per changed serial at 70,000 files) and stores only new objects.
- **Another agent's commit:** the merge walks one side's changed serials and reads each on the other; only pages changed on both sides are new (3, at most 24,692 B, for B). A running Workspace gets the merged root laid underneath, and the kernel is told about the $c$ changed files ([chapter 6](../commit-and-install-in-layerfs/index.md#invalidation)). overlayfs's plates know paths, not files, so the merged tree is written out whole.
- **Layers and space:** LayerFS's history is a tree sharing unchanged pages, so a view never deepens; overlayfs's is a stack of whole-file layers, deeper and bigger every call.

The pictures run no LayerFS code; their numbers come from small models (below). The one-mount overlayfs model took 0.001 s of CPU and 17.0 MiB peak RSS, the stack model 0.30 s and 39.9 MiB, the LayerFS model (which runs the stack model too) 0.37 s and 58.3 MiB (Python 3.14.3, Apple M3 Max, macOS 26.4.1). In practice overlayfs's cost is disk bandwidth for copy-up, extraction and archiving; LayerFS's is the kernel-to-daemon trip on every request, and Store reads when the object cache misses.

### Where overlayfs wins

![fio data bandwidth of LayerFS 1.0.0 as a multiple of libfuse passthrough: 0.31 on sequential writes, 0.40 on random writes, 0.81 on sequential reads, 1.49 to 2.23 on random mixes. Measured once on 1.0.0, not on 2.0; overlayfs was not in the run.](assets/throughput.svg)

- **Speed of ordinary writes:** after copy-up an overlayfs file is a plain file, written at kernel speed, while every LayerFS write goes to the daemon, at most 128 KiB per request, as one small database transaction. The only published LayerFS throughput is 1.0.0's, against libfuse passthrough (a FUSE filesystem doing no work of its own); overlayfs was not in that run, and 2.0 has not been measured.
- **One page cache for everyone:** An unchanged file is the lower file itself, so all overlayfs mounts share its cached pages.
- **The whole of POSIX:** overlayfs passes through what the filesystems underneath support; LayerFS 1.0.0's POSIX conformance run kept 76 % of overlayfs's passes. The rest are the limits below.

### What LayerFS gives up

| What | In LayerFS |
| --- | --- |
| Ownership | every file shows one configured owner and group; a `chown` to anyone else is refused, and set-id bits are not kept |
| Extended attributes and ACLs | not implemented; the kernel is told so and stops asking |
| Special files | only regular files, directories and symbolic links; no FIFO, socket or device node |
| `statfs` | fixed declared values (2^30 blocks of 4 KiB, 2^30 files), not real free space |
| Separate times | access, change and modification times are one value |
| A page cache shared across mounts | each mount has its own; what Workspaces share is the daemon's object cache |
| Kernel-speed writes | every request is a round trip to the daemon |

The first five follow from the committed format, which LayerFS keeps on purpose: three kinds of file and only portable metadata (permission bits, size, one time), no owner.

### The map and the six chapters

![The eight parts of the LayerFS Overlay in two rows, all highlighted: Kernel, Lookup, Writer and Notebook on top; Sealer, Publisher, Installer and Base below, the Installer laying a new Base under the Notebook.](assets/map.svg)

LayerFS Overlay, 1 of 6. Next: [The Workspace View: Base and Overlay in LayerFS](../the-workspace-view-in-layerfs/index.md).

The **Kernel**, outside LayerFS, asks the questions; the **Base** and the **Notebook** hold the view; the **Lookup** reads it (live page, sealed page, Base); the **Writer** turns writes into cells, or pieces that point at committed bytes; the **Sealer** seals the live page; the **Publisher** stores sealed rows and moves the Branch, merging if it moved; the **Installer** lays the new Base under a running Workspace and tells the kernel what to forget.

1. **This page:** why, and how the two compare.
2. **[The Workspace View](../the-workspace-view-in-layerfs/index.md):** the Base, the Notebook's tables and pages, and lookup.
3. **[Names Without Copy-Up](../names-serials-and-whiteouts-in-layerfs/index.md):** serials, whiteouts, renames, listings.
4. **[Bytes in the Overlay](../cells-pieces-and-fall-through-in-layerfs/index.md):** the 40-byte edit in detail.
5. **[Capture](../capture-in-layerfs/index.md):** the seal that copies nothing.
6. **[Commit, Merge and Install](../commit-and-install-in-layerfs/index.md):** sealed rows to a new Base, and B's merge.

> **LayerFS calls it …** The Kernel's side is the FUSE *kernel routes*. The Base is `base_root`, a committed root in the Store. The Notebook is the Workspace's *overlay database*, one SQLite file per Workspace, with tables `fs_entry` (names) and `fs_inode` (files), and cells and pieces for bytes. Its pages are *generations*: the active one, the captured one, and the installed floor. Sealing is *capture*, publishing a *Commit*, and laying the new Base `install` (`install_merged` after a merge).

### Where the numbers come from

Everything about LayerFS is from LayerFS 2.0, branch `layerfs_v2_0_0` at commit `8676948f10`; everything about overlayfs is from the kernel's `Documentation/filesystems/overlayfs.rst` (docs.kernel.org, 23 November 2026) unless a source file is named.

- **The story:** 70,000 files: LayerFS's largest test fixture (`layerfs-store-service/tests/support/installed_store.rs`); the 24 MiB `big.txt`: `layerfs-content/tests/edit_localized.rs`, edited at byte 9,000,000 as in [Files as Ropes and Trees](../files-as-ropes-and-trees-in-layerfs/index.md); 1,000 and 100 files: the Project Init benchmark tiers (`docs/general/benchmark_agent_report.md`); other files 4 KiB, as in smallfile. The cycle picture's 1,000 calls are illustrative.
- **Mount:** The database is "copied at mount from a template built before readiness and deleted at terminal unmount", with no base scan, import or copy (`docs/general/workspace-filesystem-view.md`; `Owner::start_copy`, `AdmissionFull` in `layerfs-store-service/src/overlay/workspaces.rs`; 16 in `owner.rs`). No 2.0 mount timing exists; the claim is structural.
- **Seal and commit:** A Commit "captures the shared published frontier" without waiting for commands (`docs/general/sdk.md`). A capture copies no rows and is refused while a sealed page is out (`layerfs-overlay/src/lifetime/generation.rs`, `composition.rs`), so at most two local pages; the byte query's `LIMIT 4` (`src/database/statements.rs`) is a bound, not a layer that occurs.
- **Notebook constants:** in `layerfs-overlay/src/contract/types.rs`, `CELL_BYTES` 4,096, `MASK_BYTES` 512, `PAGE_ROWS` 1,024, `WRITE_WINDOW` 256 KiB, `READ_WINDOW` 128 KiB (the kernel's largest write, `layerfs-fuse/src/mount/profile.rs`). The 1,128 + 141 bytes follow `Window::trim` (`src/payload/cells.rs`: 40 bytes written 1,088 bytes into the cell at 8,998,912, a mask of ⌈1,128/8⌉ bytes) and the `fs_data` checks in `sql/schema.sql`.
- **Rows per call:** A rename writes "no row for anything beneath a moved directory" (`layerfs-workspace/src/operations/namespace/rename.rs`); an unlink keeps the inode's row with no links (`remove.rs`). The model counts 2, 3, 203 and 4 rows for calls 1 to 4.
- **Commit bytes [modelled, upper bound]:** chapter 6's model (`commit-and-install-in-layerfs.py --model`) at 70,000 inodes (height 3, 707 inode pages): 21,860 to 54,761 B per call, 7,122,752 B by call 131.
- **Give-ups and caches:** `layerfs-mount-ports/src/operations/unsupported.rs`, `layerfs-fuse/src/attributes.rs`, `src/request/inline.rs` (`DECLARED_BLOCKS`, `DECLARED_FILES`), `docs/architecture/engine/workspace/operations.md`; the 64 MiB cache in `layerfs-daemon/src/install_types.rs`.
- **Throughput [measured, release]:** fio bandwidth and the pjdfstest comparison with kernel overlayfs are LayerFS 1.0.0's, quoted in the README at `8676948f10`; the fio run is against libfuse passthrough, not overlayfs.
- **overlayfs:** Behaviour and options: the documentation's sections of those names. From the source (Linux master, read 23 November 2026): `fs/overlayfs/copy_up.c` builds a copy-up in the work directory; `dir.c`, `ovl_create_over_whiteout`, marks a directory made over a whiteout opaque; `params.h`, `OVL_MAX_STACK` 500.
- **Docker:** The overlay2 driver (`moby`, `daemon/graphdriver/overlay2/overlay.go`, read 23 November 2026) refuses more than `maxDepth` = 128 lowers with "max depth exceeded"; its `Diff` tars the upper directory, so a layer is a tar of paths. `docker container commit` pauses the container by default.
- **overlayfs numbers [modelled]:** other files are 4 KiB; B's merged tree is built outside overlayfs and extracted as one plate (311,881,728 B; the squash copies 311,476,224 B); the Docker archive (3,225,321,472 B by call 130) counts file data, not tar headers, and is kept apart from bytes copied, since on one machine an upper could become the next lower without a copy. No time is modelled.
- **Models:** in `math-zen/tools/figures/`, each with `--model`: `layerfs-overlay-overlayfs.py` (one mount), `layerfs-overlay-stack.py` (calls on overlayfs), `layerfs-overlay-layerfs.py` (calls on LayerFS, using the Notebook model in `layerfs-overlay-and-overlayfs.py` and chapter 6's commit model); `layerfs-overlay-intro.py` draws the first two pictures. None times LayerFS or the kernel.

### Where it is used

Chapters 2 to 6, listed above, each open one step of the LayerFS calls.
<!-- recovered:end -->

## Items to Recheck

- Written by an agent to the author's direction of 23 November (chapter 1 of six Overlay chapters); the author has not reviewed it.
- Rebuilt 23 November 2026 around one Workspace per Bash call, opening with base and overlay and putting "Why overlayfs is a poor fit" before LayerFS; the side-by-side animation, the three bars and the one-mount snapshot figure are gone.
- Reviewed by a fresh reader on 23 November 2026: captions cut to one plain sentence and held longer; the LayerFS picture outlines in red the whole file overlayfs would copy and has a strip of overlayfs's plates against LayerFS's one root; the per-call bytes are drawn to scale, not log; prose trimmed.
- Replace the throughput bars (1.0.0, which predates the overlay database, against libfuse passthrough) when 2.0 is measured against overlayfs.
- The overlayfs side models the documentation and source, not a run; the objects `mv` and `rm -r` create depend on the tools' order of operations, the bytes copied do not.
- Commit bytes are upper bounds: every directory and file page counts as 8,192 B, the 24 MiB rope's 5 file pages come from the Files as Ropes and Trees model, and later edits reuse that figure.
- LayerFS row counts are read from the code, not a run; each call has a fresh Notebook, so calls 3 and 4 count the root's inode row again. Later edits take the worst-case cell row, 4,608 B; call 1's is exactly 1,269 B.
- B's merge: LayerFS's total counts the merged root's 3 pages, not B's own objects; overlayfs's counts the extraction, not B's 8,192-byte plate. Without the merge on both sides the per-call ratio of 460× stays.
- The give-ups are read from the FUSE route; the NFS route was not checked. "Mounts share a lower file's cached pages" follows from the documentation presenting non-directories from the lower filesystem; it does not say "page cache".
- The Cost table follows chapters 2 to 6; keep them in step.

## Used in / Applications

- [The Workspace View: Base and Overlay in LayerFS](../the-workspace-view-in-layerfs/index.md)
- [Names Without Copy-Up: Serials, Whiteouts and Renames in LayerFS](../names-serials-and-whiteouts-in-layerfs/index.md)
- [Bytes in the Overlay: Cells, Pieces and Fall-Through in LayerFS](../cells-pieces-and-fall-through-in-layerfs/index.md)
- [Capture: Sealing the Overlay While Writes Go On in LayerFS](../capture-in-layerfs/index.md)
- [Commit, Merge and Install, Seen From the Workspace in LayerFS](../commit-and-install-in-layerfs/index.md)

## Topic

[LayerFS, Overlay](../../topics/layerfs/index.md)
