---
id: "note-commit-and-install-in-layerfs"
type: "note"
title: "Commit, Merge and Install, Seen From the Workspace in LayerFS"
primary_topic: "layerfs-overlay"
status: "draft"
origin: "new"
tags: []
---

# Commit, Merge and Install, Seen From the Workspace in LayerFS

> Every Bash call ends with a commit. LayerFS stores a new root that shares every unchanged page of the old one, moves the Branch head by compare-and-set, merging by serial when another agent got there first, and lays the new root under a running Workspace, telling the kernel exactly what to forget.

## Prerequisites

- [Capture: Sealing the Overlay While Writes Go On in LayerFS](../capture-in-layerfs/index.md)
- [Content Addressing](../content-addressing/index.md)
- [Path Copying and Fat Nodes](../path-copying-and-fat-nodes/index.md)
- [B-Trees](../b-trees/index.md)
- [Three-Way Merge](../three-way-merge/index.md)
- [Files as Ropes and Trees in LayerFS](../files-as-ropes-and-trees-in-layerfs/index.md)

## Writing

<!-- recovered:start -->
### Commit, the third step of every call

Every Bash call runs in a Workspace of its own: mount over the newest commit, run, commit, unmount ([chapter 1](../layerfs-overlay-and-overlayfs/index.md#one-bash-call-one-workspace)). This page is the commit: seal the call's writes ([chapter 5](../capture-in-layerfs/index.md#capture)), build stored objects for only its changes, move the Branch head by compare-and-set (merging by serial if another agent moved it first), and install the new root as the Workspace's Base, which matters to a call still running. Then the Workspace unmounts and the next call mounts over the new root.

Two of chapter 1's requirements are decided here, on every call: a commit must cost what the call changed, and history must not deepen. LayerFS stores only the pages on the paths to the call's changes, at most 54,761 bytes for call 1's one-line edit *[modelled, upper bound]*, and every call mounts over one root. overlayfs has no commit: under Docker a call's commit is a tar of its upper directory, the container paused (25,165,824 bytes for that line), and one more plate under the next call ([chapter 1](../layerfs-overlay-and-overlayfs/index.md#cost)).

<a id="race"></a>
**Agent B's commit, as a race:** chapter 1 puts it between calls 2 and 3. B's long call, mounted over commit 1, commits `README.md` and one line of `src/util.rs` at the same moment as call 2, and both expect the head to be c1. Call 2 gets through the publication lane first and moves the head to c2. B, next in the lane, finds the head moved, merges by serial there, and publishes the merged root. Call 3 mounts over it.

![Call 1's commit: the new root has new pages only on the path to big.txt's serial, 3 of 707, and shares every other page of the old tree (green). It stores at most 54,761 bytes; Docker archives 25,165,824 and stacks one more plate.](assets/commit.svg)

Press Play or Step: calls 1 to 4, agent B's merge, then calls 5 to 130. The tree is the Base's inode table: a new page is outlined dark, green is shared with the old root, never copied. The strip sets each commit against Docker's archive, to scale.

### Who does what

![The eight parts of the LayerFS Overlay in two rows, from the Kernel through the Lookup and the Writer into the Notebook, and back through the Sealer, the Publisher and the Installer to a new Base. Highlighted: the Sealer, the Publisher, the Installer and the Base.](assets/map.svg)

LayerFS Overlay, 6 of 6. Before: [Capture: Sealing the Overlay While Writes Go On in LayerFS](../capture-in-layerfs/index.md). [Chapter 1](../layerfs-overlay-and-overlayfs/index.md#the-story) plays the whole story on both systems.

Here the **Publisher** turns the rows the **Sealer** sealed into stored objects and moves the Branch head, and the **Installer** lays the new Base under the **Notebook**.

> **LayerFS calls it …** construction, publish and merge-on-commit (the second merge is the in-lane step), then `install` or `install_merged`, then kernel invalidation. The live page is the `active` generation, the sealed page the `captured` one, the floor `installed`, the Base root `base_root` and the open Base reads `base_readers`; the Branch row is `branch_id`, `base_layer_id` and `head_commit_id`.

### What a Commit works on

![The Branch row and its compare-and-set, the sorted set of serials a merge changed, and the Notebook's install fields before and after an install.](assets/fields.svg)

**The sealed rows:** after a [capture](../capture-in-layerfs/index.md#capture) the call's changes sit in the sealed page G, one row per changed name or file, read in key order at most 1,024 at a time; later writes go to G+1, the live page, which the Commit never reads. The Commit's working state is records in the same Notebook file, written at most 64 per job, so memory does not grow with the change.

**The Base it builds on:** a committed root is a [Merkle tree](../merkle-trees/index.md#update-path) of pages named by their hash ([Content Addressing](../content-addressing/index.md)). Its inode table is a [B+ tree](../b-trees/index.md#b-plus-tree) keyed by serial ([chapter 2](../the-workspace-view-in-layerfs/index.md#base)), rows of 81 bytes in pages of at most 8,192: the story's 70,000 files make 707 pages in 3 levels, 1 root, 6 branches and 700 leaves. Each directory's listing is a tree of names to serials, each large file a rope of pieces ([Files as Ropes and Trees](../files-as-ropes-and-trees-in-layerfs/index.md#a-filesystem-is-a-tree-of-trees)).

**The head and its expected value:** a Branch is one row in the Store: its id, its layer and its head commit (17, 33 and 33 bytes). The publish request carries the head the Commit expects; the head moves only if it still holds that value.

**The serials a merge changed:** a sorted list of the serials whose value differs between the Commit's own root and the merged one, shared, never copied, searched by binary search.

**The install fields:** three of the Notebook's state fields: the Base root (32 bytes, what the view shows), the floor (pages at or below it never enter the view) and the sealed page. Beside them, a count of reads still open on the old Base.

### The Commit, step by step

<a id="seal"></a>
**1. Seal:** a Workspace runs one Commit at a time; a second request is refused as busy. If nothing changed and the head has not moved, the answer is `UpToDate` at once, with no capture. Otherwise the Sealer turns the live page into the sealed page G and opens G+1, copying no row ([Capture](../capture-in-layerfs/index.md#capture)).

<a id="construct"></a>
**2. Construct:** one producer thread passes over the sealed rows twice, names then files. A changed Base file gets indexed edits on its file tree, rebuilding only the path to the edit ([Files as Ropes and Trees](../files-as-ropes-and-trees-in-layerfs/index.md#the-change-step-by-step)); a new file is [chunked](../content-defined-chunking/index.md), and bytes already stored are [reused](../cas-cdc-and-delta-together-in-layerfs/index.md). Then one update of the tree: each changed directory gets a new listing, and the changed values go into the inode table by [path copying](../path-copying-and-fat-nodes/index.md#path-copying): new pages on the paths to the changes, every child no change reaches kept unread. Objects stream through a bounded queue to the Commit thread, which stores them in one save. Call 1's one changed serial becomes 11 objects: 3 inode-table pages, big.txt's 5 new file pages, its 40-byte piece, its file root and a filesystem root. Call 3's removals merge two leaves (4 pages); call 4's new file splits one (6).

![Call 2 moved the head from c1 to c2 first; agent B then merged by serial, two change lists with no serial in common, so util.rs lands at lib/util.rs, and published over c2: 3 new pages. overlayfs would extract a merged tree of 311,881,728 bytes.](assets/publish.svg)

Press Play or Step: steps 3 and 4 for [the race](#race). Of two commits expecting c1, only one can move the head.

<a id="publish"></a>
**3. Publish by compare-and-set:** the Publisher reads the Branch head. Everything that grows with the Commit runs first: finishing the save, validating the candidate, preparing the install. Then it takes the Store's *publication lane*, one Commit at a time across all Workspaces, reads the head again and publishes in one transaction: check the expected head and base, insert the Commit row, and end with

```sql
UPDATE branch
   SET head_commit_id = :new
 WHERE branch_id = :b
   AND base_layer_id = :l
   AND head_commit_id = :expected
```

One row changed: the Commit exists from that moment, whether or not the reply arrives. No row: `HeadMoved`, nothing published. The lane makes the race orderly, and the `WHERE` clause makes it safe: of two commits expecting c1, exactly one changes the row.

<a id="merge"></a>
**4. When the head moved, merge by serial:** the Commit merges its candidate (ours) with the head (theirs) against the root the Workspace was built on (the base) ([Three-Way Merge](../three-way-merge/index.md)). If ours equals the base or theirs, the answer is theirs; if theirs equals the base, it is ours. Otherwise the merge walks one side's changed serials, 256 at a time, and reads each on the other side:

| On the other side the serial is | Then |
| --- | --- |
| equal | nothing to do |
| as in the base | take the changed value |
| a directory both changed | merge its names one by one |
| changed differently | decide: equal bytes agree; `/.lww` rules take the newer modification time; text files up to 1 MiB get a line merge, with marker blocks for a conflict; otherwise ours is kept and a conflict listed |

A move found at the first head read is merged before the lane, in the Commit's own save. A move found only inside the lane, as B's is, is merged there: just what landed in between, in memory, up to 1,024 changed serials, else nothing is published. B's two lists are call 2's serial 1 (`/`, whose listing now says `lib`) and its own, `README.md`'s serial 7 and `util.rs`'s 31,500. No serial is on both, so nothing conflicts, and `util.rs`, still serial 31,500 inside directory 2, which `/` now calls `lib`, shows B's edit at `lib/util.rs`. The merged root writes only the 3 pages where both sides' changes share a page, at most 24,692 bytes, and B publishes it over c2. Had B won, call 2 would have merged: whoever finds the head moved merges. A conflicted merge publishes nothing: the merge with its marker blocks becomes the local Base, and the next Commit is refused while a marker block remains.

<a id="install"></a>
**5. Install, holding writes from the check to the install:** for the Commit's own root the install is short: it waits until no read holds the old Base, then, in one transaction of the Notebook, sets the Base root, raises the floor to G, clears the sealed page and queues the retirement of G's rows ([Capture](../capture-in-layerfs/index.md#success-and-failure)). G+1 stays on top, untouched; the view does not change, since the root holds exactly what the sealed rows showed.

![Agent B's merged root slid in under its Notebook as the new Base: the live page stays on top, the sealed page is under the floor, and the kernel forgets /'s attributes and the names src and lib; ls / now shows lib.](assets/install.svg)

A merged root is different: rows of G+1 hold absolute facts worked out against the old Base (a file's size and [fall-through cutoff](../cells-pieces-and-fall-through-in-layerfs/index.md#cutoff), link and entry counts), wrong over a root that changed the same serial. So before publishing a merge the Commit holds the Workspace's writes (reads go on) and reads the live rows a page at a time. A file row of a changed serial, or a name in a changed directory, refuses the Commit with `LiveConflict` (naming at most 16 paths): nothing is published and the sealed page folds back. With no overlap the hold lasts through the publish and the install, which also deletes rows carried only for a time change of a changed serial; rows of unchanged serials stay valid. Press Play: B's `tests/out.log`, written after the seal, is a new serial in a directory the merge left alone; in **Live overlap**, a new `/todo.md` is a name in `/`, which the merge changed.

<a id="invalidation"></a>
**6. Tell the kernel what to forget:** after installing its own root, the daemon sends nothing. After a merge, it walks the difference between what the Workspace showed and the merged root before it replies: an inode notice (dropping cached attributes, pages or listing) for each serial that changed or vanished, and an entry notice for each name rebound in a directory present in both. Serials only the merged root has are skipped: nothing could have cached them. For B: 1 inode notice for `/` and 2 entry notices, `src` and `lib`.

<a id="stale"></a>
**When an inode number goes stale:** a file keeps its serial, and so its [inode number](../names-serials-and-whiteouts-in-layerfs/index.md#inode-numbers-that-stay-put), through a merge, even when both agents edited it. A serial the Workspace showed is missing from the merged root only in three cases: the other agent deleted the file or directory and this agent left it alone; both put something at the same name and the merge kept the other's (two new directories at one name become the other's, with this agent's names moved in); or a merged file needs a fresh serial because its own would otherwise hold two values, as for a file hard-linked under several names. The kernel is told to forget the old serial; a process still holding it, as its current directory or an open file, gets "stale file handle" (`ESTALE`) on each request, and the mount goes on serving. In the story none goes stale.

<a id="outcomes"></a>
**7. Success, definite failure and an uncertain outcome:**

| Outcome | What happens | Next Commit |
| --- | --- | --- |
| Known success | Published and installed; cleanup runs after the reply | admitted |
| Definite failure: refused before the publish, `HeadMoved` or `LiveConflict` | Nothing published; the sealed page folds back into the live page; code `Failed` | admitted, takes G and G+1 together |
| Uncertain: the publish did not answer, or it published but the install failed | Everything kept: the sealed page, the request, the merged root and its changed serials; code `Unknown` | one resolution first |

The resolution reads the head once: if our Commit is there, it installs it; if the head is still the one we expected, it folds the sealed page back; otherwise everything stays and the Commit is refused `Unknown`. Nothing is resent and nothing is guessed. A doubt about the Workspace's own state, such as an uncertain write to the Notebook, keeps everything until the Workspace is force-unmounted.

### Cost

Sizes: $M$ files in the Base and $h$ the height of its inode table (about $1 + \log_{64}(M/100)$, 3 for the story); $N$ the call number; $s$ serials a call changed and $r$ its sealed rows; $k$ changed bytes of edited files, $E$ pieces of an edited file and $F$ bytes of new files; $c_o$ the serials the merge walks; $c$ the serials that differ between the Commit's own root and the merged one; $c_\ell$ the serials that landed while the Commit waited for the lane; $A$ live rows written since the seal; $K$ rows carried for a time-only change; $H$ rows in the Store's history tables; $U$ bytes in an overlayfs upper directory; $T$ bytes of a whole tree.

overlayfs has no commit and no merge, so its column shows what Docker does instead: a tar of the upper directory, the container paused, which becomes one more plate under the next call.

| Operation | LayerFS time | LayerFS space | Case | overlayfs (Docker) |
| --- | --- | --- | --- | --- |
| Construction | $O(r \log M + \sum (\log E + k) + F)$ | $O(r \log M + k + F)$ stored; memory bounded | worst | $O(U)$ time and bytes, the container paused |
| Commit on call $N$ | $O(s \cdot h + \sum (\log E + k) + F)$: change × depth, the same at every $N$ | at most $s \cdot h$ new inode pages plus the changed bytes; the rest shared | worst | $O(U)$ archived, and one more plate under call $N + 1$ |
| History after $N$ calls | one root deep; the sum of each call's change × depth | as time | worst | one plate per call ($N - 1$ here: 129 after call 130), refused past 128 (Docker) or 500 (kernel); the sum of every $U$ |
| Publish | $O(\log H)$ in the lane | $O(1)$ | worst, plus the wait for the lane | none (no head to compare) |
| Merge by serial | $O((c_o + c)\log M)$, plus line merges | $O(c_o \log M)$ pages emitted; memory ≤ 8 MiB | worst | none: build the merged tree elsewhere and extract it, $O(T)$ |
| Merge in the lane | $O(c_\ell \log M)$, $c_\ell \le 1{,}024$ | in memory | worst | none |
| Overlap check | $O(A \log c)$ | $O(1)$, ≤ 16 paths | worst | none |
| Install | $O(1)$ own root; $O(K\log c)$ merged | $O(1)$ | worst; retiring G is amortized | none: a lower may not change while mounted |
| Invalidation | $O(c \log M)$ reads, one notice per changed serial or name | $O(1)$, streamed | worst; 0 for its own root | unmount and mount again |

- **Construction:** each of the $r$ rows rewrites at most the $h$ pages on its path, shared with its neighbours; an edit adds a walk of its file tree and $k$ bytes to chunk. Memory is bounded by the queue and the record windows, not by $r$. A Docker commit writes every changed path as whole files: 24 MiB for one line of `big.txt`, every file of the renamed `lib/`.
- **Commit on call $N$:** the new root is the old one with the $s$ changed paths copied, so nothing depends on $N$ or on the history before it; for a tiny change the $h$ path pages dominate, which is why call 4's 4 KiB file costs LayerFS 36,909 bytes against Docker's 4,096. Docker's cost follows the upper directory instead, and every layer deepens the next mount.
- **History after $N$ calls:** each commit adds only its own new pages, and a call reads one root whatever came before. Every Docker archive stays as a plate, so lookups walk deeper each call until Docker refuses the mount; only a squash, copying the whole tree, gets the pile down.
- **Publish:** a constant number of index operations of $O(\log H)$ each: read the Branch row and head Commit, insert one Commit row, update one Branch row. Only the second head read and this transaction run in the lane.
- **Merge by serial:** the diff from the base reads only pages that differ, $O(c_o \log M)$; each walked serial is read on the other side in $O(\log M)$, and the result rewrites those paths. Listing the $c$ serials that differ from the Commit's own root is one more such diff; a file both sides changed adds a line merge of at most 1 MiB. overlayfs layers know paths, not files: B's plate stacked on call 2's would bring back `src/` holding `util.rs` alone.
- **Merge in the lane:** the same walk over what landed between the two head reads, capped so the lane is held briefly.
- **Overlap check:** the $A$ live rows are read a page at a time, each looked up in the sorted set by binary search; the scan stops after 16 overlaps.
- **Install:** one transaction writes the state fields and queues one cleanup item; a merged install also walks the $K$ carried rows. Deleting G's rows is later maintenance in pages, $O(r)$ amortized ([Capture](../capture-in-layerfs/index.md#maintenance)).
- **Invalidation:** the same page-skipping diff as the changed set, one listing diff per changed directory, one notice per stale serial or name.

![Bars to scale: bytes each commit of the story writes, LayerFS against Docker, with B's extracted merged tree off scale. Below, inode-table pages one commit writes for a thousand to ten million files: they follow the tree's height, not its size.](assets/cost.svg)

All bars are modelled; LayerFS's are upper bounds before compression and delta encoding. A call that edits `big.txt` stores 460 times less than Docker archives; by call 130 the Branch's commits have stored 7,067,991 bytes, B's merge included, against Docker's 3,225,321,472 archived and 129 plates. In practice what dominates is the Store's reads and writes and, when several Workspaces commit at once, the wait for the lane. The model behind these numbers took 0.52 to 0.53 s of CPU and 46 to 49 MiB peak RSS over three runs on 24 November 2026 (Python 3.14.3, Apple M3 Max, macOS 26.4.1); it times nothing in LayerFS.

### Where the numbers come from

Everything about LayerFS is from LayerFS 2.0, branch `layerfs_v2_0_0` at commit `8676948f10`.

- **Constants:** `PAGE_ROWS` 1,024 and `RECORD_ROWS` 64 (`layerfs-overlay/src/contract/types.rs`); a queue of 32 messages, batches of 256 KiB or 512 objects (`layerfs-store-service/src/store/pipeline.rs`); `LANE_MERGE_PATHS` 1,024 (`store/commit_merge.rs`); `LIVE_CONFLICT_PATHS` 16 (`store/live.rs`); the merge's window of 256, 8 MiB before spilling, `MAXIMUM_TEXT_BYTES` 1 MiB (`layerfs-content/src/merge/serial.rs`, `merge/spill.rs`, `compare/text.rs`); page fills (`filesystem/limits.rs`) and the 73-byte file value (`object/inode_leaf.rs`); the Branch row (`layerfs-persistence/sql/sqlite/history.sql`) and the compare-and-set (`queries/history/commit_advance_branch.sql`).
- **The steps:** `docs/architecture/engine/commit/`, `flows/commit.md`, `core/compare-and-merge/merge.md` and `engine/overlay/lifetimes.md`, checked against `store/commit.rs` (the head read, the merge before the lane, the re-read and in-lane step), `settle.rs`, `live.rs`, `layerfs-overlay/src/lifetime/generation.rs`, `layerfs-workspace/src/workspace/install.rs` and `stale_after_install` in `commit_merge.rs`.
- **Stale serials:** `assign` in `merge/build.rs`, `collide` and `absorb` in `merge/names.rs`, the in-place decision in `merge/serial.rs`; `ESTALE` per request in `layerfs-fuse/src/request/terminal.rs`.
- **[test]** `concurrent_commits.rs`, `lane_merge.rs`, `commit_live_merge.rs`, `mounted_install.rs` and `store_commit.rs` check the moved-head merge, the in-lane bound, the overlap refusal, the silent own-root install and the one resolution: behaviour, not time.
- **The story:** [chapter 1's](../layerfs-overlay-and-overlayfs/index.md#where-the-numbers-come-from), with the same sources. Agent B's long call mounted over commit 1 and its job's `tests/out.log` are this page's choices.
- **The model** (`math-zen/tools/figures/commit-and-install-in-layerfs.py --model`, which chapter 1's model imports) copies the inode table's fill rules, a localized update that rewrites the paths to its changes (touched pages re-partitioned evenly), and the merge decision, changed set, overlap check and kernel notices at the level of serials. 70,000 inodes, numbered breadth first as LayerFS's import does, pages full; chosen positions: `build/`'s files at 1 % of the serials, `util.rs` at 45 %, `big.txt` at 60 %; the top-level serials are chapter 2's (`src` 2, `README.md` 7). The big file's 5 pages and piece are [the Files as Ropes and Trees model](../files-as-ropes-and-trees-in-layerfs/index.md#cost); directory and file pages count 8,192 bytes each, so bytes are upper bounds. Docker's side is chapter 1's stack model (`layerfs-overlay-stack.py`): file bytes before tar headers, other files 4 KiB.
- **Docker and overlayfs:** moby's `daemon/graphdriver/overlay2/overlay.go` (`Diff` tars the layer's `diff` directory, or with `redirect_dir` diffs against the parent layer, `check.go`; over 128 lowers is "max depth exceeded"), the `docker container commit` reference (paused by default), and the kernel's overlayfs documentation (whole-file copy-up; layers unchanged while mounted; no commit).

### Where it is used

- [Why LayerFS Has Its Own Overlay](../layerfs-overlay-and-overlayfs/index.md#how-layerfs-works): the commit at the end of every call of the shared story.
- [Capture: Sealing the Overlay While Writes Go On in LayerFS](../capture-in-layerfs/index.md#success-and-failure): what happens to the sealed page after a success or a definite failure.
- [Names Without Copy-Up](../names-serials-and-whiteouts-in-layerfs/index.md#inode-numbers-that-stay-put): inode numbers that a merge keeps, and when it does not.
<!-- recovered:end -->

## Items to Recheck

- Written by an agent from the shared Overlay spec of 23 November 2026; the author has not reviewed it.
- Rebuilt 24 November 2026 around the per-call frame: the commit placed in each call, with per-call bytes against Docker's per-call archives, replacing the one-mount Docker figure and the one-commit story; new pictures `commit.js`, `publish.js` and `install.js`; Cost rows for the commit on call $N$ and history after $N$ calls; sizes as in chapter 1.
- Reviewed by a fresh reader on 24 November 2026: B's commit told plainly as a race lost to call 2 and merged in the lane; serials made chapters 2 and 3's (`src` 2, `README.md` 7) in model, pictures and text; code names out of the prose and fields picture; Docker's plates after $N$ calls corrected to $N - 1$; repetition trimmed; model re-timed.
- Agent B's long call is mounted over commit 1 and loses the race to call 2, so its merge is the in-lane step; chapter 1's model counts calls 1 and 2 on the other side: the same 3 new pages (checked in the model). The picture's refused update shows what the compare-and-set would do; in code the re-read inside the lane already sees c2.
- Reviewed by a fresh reader on 23 November 2026, before the rebuild: stale inode numbers read in the merge code.
- No v2 test counts a Commit's pages. The model re-partitions touched pages evenly, not at the sorted engine's split points (`filesystem/sorted/`): counts of the right order, not exact. "3 new pages" assumes the merged root's other pages are byte-identical to stored ones; not traced in code. Directory and file pages count 8 KiB each; the big file's 5 pages are the Ropes page's model (at `04e55a7f4c`), not recomputed.
- The publish transaction is costed as a constant number of index operations; its epoch fence and lineage inserts were not read in detail.
- The stale-serial cases are read from `build.rs`, `names.rs` and `serial.rs`, not run. Branch merges with merge units (`revert.rs`), which a Commit does not use, can also rebuild a directory under a fresh serial.
- The kernel's cache in the install picture is illustrative (a remembered "no such name" for `lib` is drawn to show why the entry notice matters). The 3 notices follow `stale_after_install`'s walk: that the rename leaves directory 2's own value unchanged is read from `rename.rs` (no row for the moved directory), not run.
- In the overlap story the merge's objects are stored but unreferenced when the Commit is refused. In the pictures the Publisher asks the Sealer; in code the Commit thread calls capture through the Workspace owner. The NFS route (no FUSE notices) is left out.

## Used in / Applications

- [Why LayerFS Has Its Own Overlay: LayerFS and overlayfs](../layerfs-overlay-and-overlayfs/index.md)
- [Capture: Sealing the Overlay While Writes Go On in LayerFS](../capture-in-layerfs/index.md)

## Topic

[LayerFS, Overlay](../../topics/layerfs/index.md)
