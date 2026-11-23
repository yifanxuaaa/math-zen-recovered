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

> How a Workspace's sealed changes become a Commit while the agent keeps writing: stored objects built from the changed rows only, a head moved by compare-and-set, a merge by serial when another agent got there first, and a new Base laid under the live page with the kernel told to forget exactly what changed.

## Prerequisites

- [Capture: Sealing the Overlay While Writes Go On in LayerFS](../capture-in-layerfs/index.md)
- [Content Addressing](../content-addressing/index.md)
- [Path Copying and Fat Nodes](../path-copying-and-fat-nodes/index.md)
- [B-Trees](../b-trees/index.md)
- [Three-Way Merge](../three-way-merge/index.md)
- [Files as Ropes and Trees in LayerFS](../files-as-ropes-and-trees-in-layerfs/index.md)

## Writing

<!-- recovered:start -->
### Two agents, one Branch

An agent has been working in its Workspace on a repository of 70,000 files. It changed one line in the middle of the 24 MiB `src/big.txt`, renamed `src/` to `lib/`, deleted `build/` with its 100 files and created `notes.md`. Now it asks for a Commit. But a second agent, in another Workspace on the same Branch, finished first: its Commit edited `README.md` and one line of `src/util.rs`, and the Branch has moved on.

Nothing is lost. LayerFS seals the agent's changes, builds stored objects from them, sees that the Branch moved, merges, publishes, and lays the result under the Workspace as its new Base. The other agent's edit shows up at `lib/util.rs`, because the merge follows files by identity, not by path. The agent keeps writing throughout, except for a short hold near the end.

![The last step of a Commit whose Branch head had moved: the merged root Rm is the new Base under the live page, the sealed page is retired, the head moved from C1 to C2 by compare-and-set, and the Installer tells the kernel to forget the two inodes the merge changed, README.md and lib/util.rs.](assets/commit.svg)

Press Play or Step. Each step is a short conversation between the parts across the top: the one speaking in the Overlay tone, the one spoken to dashed. Orange is the live page, blue the sealed page, green a root built, red a refusal. **Head moved** is the story above; **Head unchanged** is the plain Commit; in **Live overlap** the agent edits `lib/util.rs` again during the Commit, and the Commit is refused before anything is published.

### Who does what

![The eight parts of the LayerFS Overlay as two rows. A file call comes from the Kernel, outside LayerFS, and runs right through the Lookup and the Writer into the Notebook; the Notebook is sealed down to the Sealer, and the commit runs left through the Publisher and the Installer, which lays a new Base under the Notebook. The Lookup reads the Notebook and the Base (dashed). Highlighted here: the Sealer, the Publisher, the Installer and the Base.](assets/map.svg)

LayerFS Overlay, 6 of 6. Before: [Capture: Sealing the Overlay While Writes Go On in LayerFS](../capture-in-layerfs/index.md). The first chapter, [Why LayerFS Has Its Own Overlay](../layerfs-overlay-and-overlayfs/index.md#the-story), plays the whole story on both systems, one Workspace per Bash call.

After the **Sealer** has sealed the live page, the **Publisher** turns sealed rows into stored objects and moves the Branch head, merging first if it moved, and the **Installer** lays the new Base under the **Notebook** and tells the kernel what to forget.

> **LayerFS calls it:** construction, publish and merge-on-commit, then `install` or `install_merged`, then kernel invalidation.

### What a Commit works on

![The structures a Commit touches. The Branch row in the Store, whose head moves only by a compare-and-set on its old value; the publish request, which carries the expected head; the sorted set of serials a merge changed; and the Notebook's install fields before and after an install.](assets/fields.svg)

**The sealed rows.** After a [capture](../capture-in-layerfs/index.md#capture) the changes sit in generation G, the sealed page: one row per changed name and per changed file, read in key order at most 1,024 at a time. Later writes go to G+1, the live page, which the Commit never reads. The Commit's working state is records in the same Notebook file, keyed by kind, then serial (a *header* per changed directory, a *value* per changed serial, a *fresh* rank per new serial), written at most 64 per job, so nothing that grows with the change is held in memory.

**The Base it builds on.** A committed root is a [Merkle tree](../merkle-trees/index.md#update-path) of pages named by their hash ([Content Addressing](../content-addressing/index.md)). Its *inode table*, the table of files, is a [B+ tree](../b-trees/index.md#b-plus-tree) keyed by serial: leaves of 50 to 100 rows of 81 bytes (a serial and a 73-byte file value), branches of 64 to 127 children, no page over 8,192 bytes. The story's 70,000 files make 707 pages in 3 levels. Each directory's listing is a tree of names to serials, each large file a rope of pieces ([Files as Ropes and Trees](../files-as-ropes-and-trees-in-layerfs/index.md#a-filesystem-is-a-tree-of-trees)).

**The head and its expected value.** A Branch is one row in the Store: `branch_id` (17 bytes), `base_layer_id` (33) and `head_commit_id` (33, empty before the first Commit). The publish request carries the head the Commit expects; the head moves only if it still holds that value.

**The serials a merge changed.** A sorted list of the 64-bit serials whose value differs between the agent's own result and the merged one, shared, never copied, searched by binary search.

**The install fields.** Three of the Notebook's state fields: `base_root` (the 32-byte root the view shows), `installed` (the floor: generations at or below it never enter the view) and `captured`. Beside them, `base_readers` counts reads still open on the old Base; an install waits until it is 0.

### The Commit, step by step

<a id="seal"></a>
**1. Seal.** A Workspace runs one Commit at a time; a second request is refused as busy. If nothing changed and the head has not moved, the answer is `UpToDate` at once, with no capture. Otherwise the Sealer turns the live page into the sealed page G and opens G+1, copying no row ([Capture](../capture-in-layerfs/index.md#capture)).

<a id="construct"></a>
**2. Construct: sealed rows become stored objects.** One producer thread makes two passes over the sealed rows: over names, writing a header for each changed directory, then over files, writing each final value and building each changed file. A changed Base file gets indexed edits on its file tree, rebuilding only the path to the edit ([Files as Ropes and Trees](../files-as-ropes-and-trees-in-layerfs/index.md#the-change-step-by-step)). A new file is [chunked](../content-defined-chunking/index.md), with the file it was renamed from (else the Base file at its path) offered for [delta encoding](../cas-cdc-and-delta-together-in-layerfs/index.md); bytes that hash to a stored root reuse it.

The records then drive one update of the tree: each changed directory gets a new listing, and the changed values go into the inode table by [path copying](../path-copying-and-fat-nodes/index.md#path-copying), new pages on the paths to the changes while every child no change reaches is kept unread. Objects go through a queue of 32 messages (batches of at most 256 KiB or 512 objects) to the Commit thread, which stores them in one save. In the story, 104 changed serials (`build/` and its 100 files, the root, `big.txt` and `notes.md`) become 19 stored objects: 9 inode-table pages, the root's new listing, the big file's 5 new pages, its 40-byte piece and its new file root, `notes.md`, and a new filesystem root, the candidate R.

<a id="publish"></a>
**3. Read the head and publish with compare-and-set.** The Publisher reads the Branch head. Everything that grows with the Commit runs first: finishing the save, validating the candidate, preparing the install. Then it takes the Store's *publication lane*, one Commit at a time across all Workspaces, reads the head again and publishes in one transaction: read the Branch row, check the expected head and base, answer `UpToDate` if the candidate's root is already the head's, else insert the Commit row and end with

```sql
UPDATE branch
   SET head_commit_id = :new
 WHERE branch_id = :b
   AND base_layer_id = :l
   AND head_commit_id = :expected
```

One row changed: the Commit exists from that moment, whether or not the reply arrives. No row: `HeadMoved`, nothing published. A forced Commit publishes over a moved head and records the one it displaced.

<a id="merge"></a>
**4. When the head moved: a 3-way merge by serial.** The Commit merges its candidate (ours) into the head (theirs) against the root the Workspace was built on (the base), before the lane and in the same save ([Three-Way Merge](../three-way-merge/index.md)); LayerFS's History pages will cover it in depth. If ours equals the base or theirs, the answer is theirs; if theirs equals the base, it is ours. Otherwise the merge walks only *our* changed serials from the base, 256 at a time, and reads each one's value on theirs:

| On theirs the serial is | Then |
| --- | --- |
| equal to ours | nothing to do |
| as in the base | take ours |
| a directory both changed | merge its names one by one |
| changed differently | decide: equal bytes agree; `/.lww` rules take the newer modification time; text files up to 1 MiB get a line merge, with marker blocks for a conflict; otherwise ours is kept and a conflict listed |

The result is built on theirs by the same tree update as a Commit, and a move follows its serial: the other agent's edit to serial 31,500 lands at `lib/util.rs`. In the story theirs left all 104 of our serials as in the base, so each takes our value and nothing conflicts. The merged root Rm emits 11 inode-table pages, but only 3 hold changes from both sides; the other 8 are byte-identical to pages already stored, so Rm adds 4 objects with its filesystem root. A conflicted merge publishes nothing: the merge with its marker blocks becomes the local Base, and the next Commit is refused while a marker block remains.

If the head moves again while the Commit waits for the lane, a second merge inside the lane takes in only what landed in between, in memory, up to 1,024 changed serials; past that, nothing is published. Last, a diff that skips identical pages lists the serials that differ between R and Rm: here 2, `README.md` and `lib/util.rs`.

<a id="install"></a>
**5. Install, holding mutations from the check to the install.** For R itself the install is short: it waits until no read holds the old Base, then, in one transaction of the Notebook, sets `base_root`, raises `installed` to G, clears `captured` and queues the retirement of G's rows ([Capture](../capture-in-layerfs/index.md#success-and-failure)). G+1 stays on top, untouched; the view does not change, since R holds exactly what the sealed rows showed.

A merged root is different. Rows of G+1 hold absolute facts worked out against the old Base: a file's size and [fall-through cutoff](../cells-pieces-and-fall-through-in-layerfs/index.md#the-fall-through-cutoff), link and entry counts. Over a root that changed the same serial they would be wrong, cutting bytes off or counting a full directory empty. So before publishing a merge the Commit holds the Workspace's mutations (reads go on) and reads the live rows a page at a time. A file row of a changed serial, or a name in a changed directory, refuses the Commit with `LiveConflict`, naming at most 16 paths; nothing is published and the sealed page folds back. With no overlap the hold lasts through the publish and the install, and `install_merged` also deletes rows carried only for a time change of a changed serial. Rows of unchanged serials stay valid. In the story, `lib/todo.txt`, written after the capture, is a new serial in a directory the merge did not change.

<a id="invalidation"></a>
**6. Tell the kernel what to forget.** After installing its own root, the daemon sends nothing. After a merge, it walks the difference between R and Rm before it replies: an inode notice (dropping cached attributes, pages or listing) for each serial that changed or vanished, and an entry notice for each name rebound in a directory present in both. Serials only Rm has are skipped: nothing could have cached them. In the story: 2 inode notices.

<a id="stale"></a>
**When an inode number goes stale.** A file keeps its serial, and so its [inode number](../names-serials-and-whiteouts-in-layerfs/index.md#inode-numbers-that-stay-put), through a merge, even when both agents edited it: the merged text stays under its serial. A serial the Workspace showed is missing from the merged root in three cases:

- the other agent deleted that file or directory and the merge kept the deletion, as it always does when this agent left the file alone;
- both agents put a file or directory at the same name and the merge kept the other agent's (two new directories at one name become the other's, with this agent's names moved in);
- a merged file has to be written under a fresh serial, because its own serial cannot carry the merged value without one serial having two values, as for a file this agent had hard-linked under several names.

The kernel is told to forget the old serial; a process still holding it, as its current directory or an open file, gets "stale file handle" (`ESTALE`) on each request, and the mount goes on serving. In the story none goes stale.

<a id="outcomes"></a>
**7. Success, definite failure and an uncertain outcome.**

| Outcome | What happens | Next Commit |
| --- | --- | --- |
| Known success | Published and installed; cleanup runs after the reply | admitted |
| Definite failure: refused before the publish, `HeadMoved` or `LiveConflict` | Nothing published; the sealed page folds back into the live page; code `Failed` | admitted, takes G and G+1 together |
| Uncertain: the publish did not answer, or it published but the install failed | Everything kept: the sealed page, the request, the merged root and its changed serials; code `Unknown` | one resolution first |

The resolution reads the head once: if our Commit is there, it installs it; if the head is still the one we expected, it folds the sealed page back; otherwise everything stays and the Commit is refused `Unknown`. Nothing is resent and nothing is guessed. A doubt about the Workspace's own state, such as an uncertain write to the Notebook, keeps everything until the Workspace is force-unmounted.

### Cost

Sizes: $N$ files in the Base and $h$ the height of its inode table (about $1 + \log_{64}(N/100)$, 3 for the story); $r$ sealed rows; $k$ changed bytes of edited files, $E$ pieces of an edited file and $F$ bytes of new files; $c_o$ the serials ours changed; $c$ the serials that differ between R and the merged root; $c_\ell$ the serials that landed while the Commit waited for the lane; $A$ live rows written since the capture; $K$ rows carried for a time-only change; $H$ rows in the Store's history tables; $U$ bytes in an overlayfs upper directory.

overlayfs has no commit and no merge, so its column shows what is done instead. With the overlay2 storage driver, Docker builds a commit's new layer as a tar archive of the container's upper directory (`moby`, `daemon/graphdriver/overlay2`), and `docker commit` pauses the container by default. Bringing another writer's work in means copying whole files.

| Operation | LayerFS time | LayerFS space | Case | overlayfs (Docker commit, whole files) |
| --- | --- | --- | --- | --- |
| Construction | $O(r \log N + \sum (\log E + k) + F)$ | $O(r \log N + k + F)$ stored; memory bounded | worst | $O(U)$ time and bytes, the container paused |
| Publish | $O(\log H)$ in the lane | $O(1)$ | worst, plus the wait for the lane | none (no head to compare) |
| Merge by serial | $O((c_o + c)\log N)$, plus line merges | $O(c_o \log N)$ pages emitted; memory ≤ 8 MiB | worst | none: copy whole changed files, no 3-way decision |
| Merge in the lane | $O(c_\ell \log N)$, $c_\ell \le 1{,}024$ | in memory | worst | none |
| Overlap check | $O(A \log c)$ | $O(1)$, ≤ 16 paths | worst | none |
| Install | $O(1)$ own root; $O(K\log c)$ merged | $O(1)$ | worst; retiring G is amortized | none: the lower layer may not change while mounted |
| Invalidation | $O(c \log N)$ reads, one notice per changed serial or name | $O(1)$, streamed | worst; 0 for its own root | unmount and mount again |

- **Construction.** Each of the $r$ rows rewrites at most the $h$ pages on its path, shared with its neighbours; an edit adds a walk of its file tree and $k$ bytes to chunk. Memory is bounded by the queue and the record windows, not by $r$. A Docker commit writes every path the container changed, as whole files: the 24 MiB `big.txt` for one line, and every file of the renamed `lib/`.
- **Publish.** A constant number of index operations of $O(\log H)$ each: read the Branch row and head Commit, insert one Commit row, update one Branch row. Only the second head read and this transaction run in the lane.
- **Merge by serial.** The diff from base to ours reads only pages that differ, $O(c_o \log N)$; each of our serials is read on theirs in $O(\log N)$, and building on theirs rewrites those paths. Listing the $c$ serials that differ from R is one more such diff; what theirs changed costs only through $c$. A file both sides changed adds a line merge of at most 1 MiB.
- **Merge in the lane.** The same walk over what landed between the two head reads, capped so the lane is held briefly.
- **Overlap check.** The $A$ live rows are read a page at a time, each looked up in the sorted set by binary search; the scan stops after 16 overlaps.
- **Install.** One transaction writes the state fields and queues one cleanup item; a merged install also walks the $K$ carried rows. Deleting G's rows is later maintenance in pages, $O(r)$ amortized ([Capture](../capture-in-layerfs/index.md#maintenance)).
- **Invalidation.** The same page-skipping diff as the changed set, one listing diff per changed directory, one notice per stale serial or name.

![Bars. Bytes one Commit of the story writes: LayerFS at most 124 kB, a Docker commit of the overlayfs upper directory at least 29.3 MB, all of lib/ included. Below, inode-table pages the Commit writes and the merge reads, for repositories of a thousand to ten million files: they grow with the height of the tree, not with its size.](assets/cost.svg)

For the story LayerFS stores at most 124 kB (123,985 B) before compression and delta encoding. A Docker commit writes at least 29,261,824 B, about 29.3 MB and 236 times as much: an image layer is a tar of paths, and the renamed `lib/` is a new path either way, so all of it goes in, with `big.txt` whole. [Chapter 1](../layerfs-overlay-and-overlayfs/index.md#cost) counts the same kind of archive call by call, one upper directory per Bash call. From $10^3$ to $10^7$ files the inode table grows from 11 to 100,796 pages, while construction writes 5 to 13 of them and the merge reads 15 to 39. In practice what dominates is the Store's reads and writes and, when several Workspaces commit at once, the wait for the lane. The model behind these numbers took 0.040 s of CPU and 36.8 MiB peak RSS; it times nothing in LayerFS.

### Where the numbers come from

Everything about LayerFS is from LayerFS 2.0, branch `layerfs_v2_0_0` at commit `8676948f10`.

- **Constants:** `PAGE_ROWS` 1,024 and `RECORD_ROWS` 64 (`engine/crates/layerfs-overlay/src/contract/types.rs`); the queue of 32 and batches of 256 KiB or 512 objects (`layerfs-store-service/src/store/pipeline.rs`); `LANE_MERGE_PATHS` 1,024 (`store/commit_merge.rs`); `LIVE_CONFLICT_PATHS` 16 (`store/live.rs`); the merge's window of 256, 8 MiB held before spilling and `MAXIMUM_TEXT_BYTES` 1 MiB (`core/crates/layerfs-content/src/merge/serial.rs`, `merge/spill.rs`, `compare/text.rs`); page fills and 8,192-byte pages (`filesystem/limits.rs`), the 73-byte file value (`object/inode_leaf.rs`); the Branch row (`layerfs-persistence/sql/sqlite/history.sql`) and the compare-and-set (`sql/sqlite/queries/history/commit_advance_branch.sql`).
- **The steps:** `docs/architecture/engine/commit/`, `docs/architecture/flows/commit.md`, `docs/architecture/core/compare-and-merge/merge.md` and `docs/architecture/engine/overlay/lifetimes.md`, checked against `store/commit.rs`, `settle.rs`, `live.rs`, `layerfs-overlay/src/lifetime/generation.rs`, `layerfs-workspace/src/workspace/install.rs` and `stale_after_install` in `commit_merge.rs`.
- **Stale serials:** `assign` in `merge/build.rs` (a merged file keeps its serial unless one serial would get two values), `collide` and `absorb` in `merge/names.rs`, the in-place decision in `merge/serial.rs`; `ESTALE` per request in `engine/crates/layerfs-fuse/src/request/terminal.rs`.
- **[test]** `concurrent_commits.rs`, `lane_merge.rs`, `commit_live_merge.rs`, `mounted_install.rs` and `store_commit.rs` check the moved-head merge, the in-lane bound, the overlap refusal, the silent own-root install and the one resolution: behaviour, not time.
- **The story:** 70,000 files is LayerFS's largest test fixture (`layerfs-store-service/tests/support/installed_store.rs`); `big.txt` is the 24 MiB file of `core/crates/layerfs-content/tests/edit_localized.rs`; `notes.md` is 4 KiB, as in the first chapter.
- **The model** (`math-zen/tools/figures/commit-and-install-in-layerfs.py --model`) copies the inode table's fill rules, a localized update that rewrites the paths to its changes (touched pages re-partitioned evenly), and the merge decision, changed set and overlap check at the level of serials. It counts 70,000 inodes, numbered breadth first as LayerFS's import does, pages full at the start; the positions are chosen: `build/`'s 100 files contiguous at 1 % of N, `util.rs` at 45 %, `big.txt` at 60 %. A changed directory counts one page; the big file's 5 pages and 40-byte piece are [the Files as Ropes and Trees model](../files-as-ropes-and-trees-in-layerfs/index.md#cost). The Docker figure is a floor, file bytes before tar headers: `big.txt`, the 999 other 4 KiB files of `lib/` and `notes.md`. With `redirect_dir` off, `mv` copies all of `src/` into the upper directory as `lib/`; with it on, moby builds the layer by comparing against the parent layer instead (`daemon/graphdriver/overlay2/check.go`), where `lib/` is new. 0.040 s of CPU, 36.8 MiB peak RSS (Python 3.14.3, Apple M3 Max, macOS 26.4.1).
- **Docker and overlayfs:** moby's `daemon/graphdriver/overlay2/overlay.go` (`Diff` tars the layer's `diff` directory, or, when `redirect_dir` is on, falls back to a diff against the parent layer, `check.go`), the `docker container commit` reference (paused by default), and the kernel's overlayfs documentation (whole-file copy-up; layers unchanged while mounted; no commit).

### Where it is used

- [Why LayerFS Has Its Own Overlay](../layerfs-overlay-and-overlayfs/index.md#how-layerfs-works): the Commit at the end of every call of the shared story.
- [Capture: Sealing the Overlay While Writes Go On in LayerFS](../capture-in-layerfs/index.md#success-and-failure): what happens to the sealed page after a success or a definite failure.
- [Names Without Copy-Up](../names-serials-and-whiteouts-in-layerfs/index.md#inode-numbers-that-stay-put): inode numbers that a merge keeps, and when it does not.
<!-- recovered:end -->

## Items to Recheck

- Written by an agent from the shared Overlay spec of 23 November 2026; the author has not reviewed it.
- Reviewed by a fresh reader on 23 November 2026: model re-run for the shared story (70,000 files, `build/` of 100 files, `notes.md`, `big.txt`: 104 changed serials and 19 objects, where the old story had 209 and 23); added when an inode number goes stale, read in the merge code; step 2 made prose again; section anchors added; Docker sentence aligned with chapters 1 and 5; the Docker floor is now all of `lib/` (29,261,824 B, as in chapter 1); trimmed.
- No v2 test counts a Commit's pages. The model re-partitions touched pages evenly, not at the sorted engine's split points (`filesystem/sorted/`): counts of the right order, not exact. "3 new pages after content addressing" assumes Rm's other pages are byte-identical to R's or the head's; not traced in code.
- Directory and file pages are counted at 8 KiB each; the big file's 5 pages are the Ropes page's model (at `04e55a7f4c`), not recomputed.
- The publish transaction is costed as a constant number of index operations; its epoch fence and lineage inserts were not read in detail.
- The stale-serial cases are read from `build.rs`, `names.rs` and `serial.rs`, not run. Branch merges with merge units (`revert.rs`), which a Commit does not use, can also rebuild a directory under a fresh serial.
- In the overlap story the save has finished when the Commit is refused, so its objects are stored but unreferenced; the picture keeps counting them. In the picture the Publisher asks the Sealer; in code the Commit thread calls capture through the Workspace owner. The NFS route (no FUSE notices) is left out.

## Used in / Applications

- [Why LayerFS Has Its Own Overlay: LayerFS and overlayfs](../layerfs-overlay-and-overlayfs/index.md)
- [Capture: Sealing the Overlay While Writes Go On in LayerFS](../capture-in-layerfs/index.md)

## Topic

[LayerFS, Overlay](../../topics/layerfs/index.md)
