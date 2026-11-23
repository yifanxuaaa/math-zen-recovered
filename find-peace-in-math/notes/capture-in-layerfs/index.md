---
id: "note-capture-in-layerfs"
type: "note"
title: "Capture: Sealing the Overlay While Writes Go On in LayerFS"
primary_topic: "layerfs-overlay"
status: "draft"
origin: "new"
tags: []
---

# Capture: Sealing the Overlay While Writes Go On in LayerFS

> Every Bash call ends with a commit, and the commit's first move is the seal. LayerFS freezes the call's live page by moving a number, while a build the call left running keeps writing to a fresh page: no row copied, no pause, and a wait only for the replies already on their way.

## Prerequisites

- [The Workspace View: Base and Overlay in LayerFS](../the-workspace-view-in-layerfs/index.md)
- [Big-O and Cost: Worst, Expected and Amortized](../big-o-and-cost/index.md)
- [B-Trees](../b-trees/index.md)
- [Path Copying and Fat Nodes](../path-copying-and-fat-nodes/index.md)

## Writing

<!-- recovered:start -->
### Every call ends with a seal

Chapter 1 gave every Bash call its own Workspace: mount over the latest commit, run, commit, unmount. The **seal** is the commit's first move, on every call: the call's changes must stop changing before they can be stored. Often the call is not over: it may leave a dev server, a test watcher or a build started with `&` running, and Commit does not wait for them; it "captures the shared published frontier". So every call's commit must take a fixed set of changes without stopping the world.

<a id="the-call"></a>
**The call this page follows:** like chapter 2, one call makes the story's four changes in one script: the 40-byte edit of `big.txt`, `mv src lib`, `rm -r build`, a new `notes.md`. The script then starts a build with `&` and returns. The build, a background job of the call, writes object files (`a.o`, `b.o`, …) into a new `build/`, and it is still writing when the call commits.

LayerFS seals the Notebook's **live page** by moving a generation number: $O(1)$, nothing copied, while writes go on onto a fresh live page. overlayfs has no seal; Docker's `docker commit` pauses the container and tars the whole upper directory, on every call.

![A flip, not a copy. LayerFS: page 1's tab has flipped from live to sealed, an empty live page 2 lies on top and the build's d.o and b.o land on it; 0 rows copied. overlayfs with Docker: container paused, a red tar sweeping the upper directory, the same two writes held.](assets/flip.svg)

Press Play or Step; the last step adds up chapter 1's calls. The tar counts only `big.txt`'s copy, 25,165,824 B, so for this call it is a lower bound: the upper also holds `notes.md`, the objects and, by default, every file `mv` copied into `lib/` (chapter 1's call 2 alone tars 29,257,728 B). The tar's length on screen grows with the bytes; no time is modelled.

### Who does what

![The eight parts of the LayerFS Overlay in two rows: a file call runs from the Kernel through the Lookup and the Writer into the Notebook; the commit runs back through the Sealer, the Publisher and the Installer, which lays a new Base under the Notebook. Highlighted: the Notebook and the Sealer.](assets/map.svg)

The LayerFS Overlay, 5 of 6. Before: [Bytes in the Overlay: Cells, Pieces and Fall-Through in LayerFS](../cells-pieces-and-fall-through-in-layerfs/index.md). Next: [Commit, Merge and Install, Seen From the Workspace in LayerFS](../commit-and-install-in-layerfs/index.md).

This page is about the **Sealer**, which seals the **Notebook**'s live page so the Commit can read it while writes go on, and the upkeep that follows: retiring a page the Base now holds, or folding a failed one back.

> **LayerFS calls it …** The seal is *capture*; a page is a *generation* of overlay rows; the sealed page is the *captured* generation, the live page the *active* one, and the floor the *installed* generation.

<a id="generations"></a>
### Pages are numbered, not copied

Every row in the Notebook carries a generation number: name rows, inode rows and the byte rows of [chapter 4](../cells-pieces-and-fall-through-in-layerfs/index.md#cells). The primary keys put it last, `(inode, generation)` and `(parent, name, generation)`, so a name or file has at most one row per page; a second index puts it first, `(generation, inode)` and `(generation, parent, name)`, so one page can be listed in key order without touching the others.

Which rows a reader sees depends on three numbers in memory, the markers on [chapter 2's ruler](../the-workspace-view-in-layerfs/index.md#pages):

![Three rulers of generations. At mount: floor 0, live 1. After the seal: floor 0, sealed 1, live 2; no row moved. After the install: floor 1, live 2; page 1 is under the floor and retires later. A band from the floor to live marks the view.](assets/generations.svg)

- **live:** the page new rows go to; 1 at mount.
- **sealed:** the page a Commit is reading, or none.
- **the floor:** a page at or below it is already in the Base and never enters the view; 0 at mount.

The Lookup answers from the newest row above the floor, up to live, and falls back to the Base when there is none. So a seal moves no data: it changes which number counts as live. And the view never holds more than two pages, because a seal is refused while another page is sealed or a failed one is still folding back. Beside the three numbers sit a few more fields, all in memory and of fixed size:

| Field | What it holds | Why the Sealer needs it |
| --- | --- | --- |
| revision | how many jobs have published; each adds one | the seal records it, so a stale seal's token is refused |
| dirty counters | rows the live page gained: one for inodes, one for names | "anything to commit?" in O(1) |
| reply tickets | published jobs whose reply is not yet sent | the seal waits for them |
| Base readers | reads of the Base in flight | an install waits for them |
| folding | a failed sealed page being folded back, or none | the next seal waits for it |

A dirty counter goes up only when the live page *gains* a row, so 1,000 writes to one file count 1. In the story, page 1 ends with 108 inode rows and 107 name rows, most of them from `rm -r build`, which leaves a removed-file row and a whiteout per file ([chapter 3](../names-serials-and-whiteouts-in-layerfs/index.md#six-operations-row-by-row)); the counters read 108 and 107 [model].

> **LayerFS calls it …** These fields are the `WorkspaceState`: `active`, `captured`, `captured_revision`, `installed`, `revision`, `dirty_inodes`, `dirty_directory_entries`, `base_readers`, `consolidating`. No row of the database holds them.

<a id="tickets"></a>
### Reply tickets: only answered writes

A write takes effect when its job commits, a short transaction under the Workspace's one lock that publishes at most 4 inodes, 2 names and one payload write and adds 1 to revision. The reply goes to the kernel after the lock is released, so for a moment the write is published but not answered. A **reply ticket** covers that moment: the job takes one when it commits, numbered by the revision it made (and hands it back if it rolls back), and the replying thread tears it off once the send was attempted, received or not.

Tickets live in a small sorted map, revision → generation, behind their own mutex, so tearing one off runs no SQL. The answer is *more are out*, *that was the last*, or *that was the last, and a seal was waiting*; only the third wakes anyone. Through FUSE a Workspace has 2 receive workers, and each runs its request to the end, reply attempt included, before taking the next, so at most 2 tickets from FUSE are out at once.

> **LayerFS calls it …** `ReplyTickets`, a `Mutex<BTreeMap>`; tearing one off is `attempted`, which returns `Pending`, `Last` or `Watched`.

<a id="walkthrough"></a>
### The seal, step by step

![The build's writes: a.o answered; b.o and c.o on page 1, each with a reply ticket hanging under it, 107 and 108; a rope behind them; d.o and a rewrite of b.o queued behind the rope. The seal waits for tickets 107 and 108; page 1 is live over the Base.](assets/timeline.svg)

Press Play or Step, and pick what happens to the Commit. A tag under a write is its ticket, torn off when the reply is sent; the rope is the frontier.

<a id="frontier"></a>
### The frontier: a wait that cannot grow

A seal may happen only when no ticket is out. Waiting alone could last forever under a busy build, each new write taking a ticket before the last is torn off. So while a seal waits, any *later* write waits too, before it has any effect; reads go on. The tickets the seal waits for can only run out. The waits are on the Workspace's condition variable with the lock released: readiness waits, not retries. In the picture, `d.o` and the rewrite of `b.o` queue behind the rope until the flip.

An install uses the same trick with the Base readers: the new Base is laid down only when no read of the old one is in flight, and while a known install waits, later reads of the Base wait behind it.

> **LayerFS calls it …** The Workspace lock's `behind_frontier`, with the counts `captures_waiting` and `installs_waiting`.

<a id="capture"></a>
### Capture is a flip

When the last ticket is torn off, the Sealer runs one short job:

1. **Check:** no page is sealed, no failed page is still folding back, and no ticket is out.
2. **Flip:** sealed ← live; the sealed revision ← revision; live ← live + 1.
3. **Restart the counters:** both dirty counters go to 0, since the new live page has no rows yet.
4. **Hand out the seal:** the Commit gets a small token, the Workspace's identity, the sealed page, its revision and the Base it sits on. Every later step checks it, so a token from an older seal is refused.

That is all. The job changes only memory, so it runs 0 SQL statements whether the page holds 10 rows or 100,000 [model]; it also clears a set of rows carried for time-only changes, usually empty. The sealed page holds exactly what was published when the seal got its turn, every write in it answered; the line never falls between a write and its reply. Bytes still in the kernel's page cache, not yet sent as a write, are outside it.

The Commit reads the sealed page through a **sealed reader**, in windows of at most 1,024 rows in key order on the generation-first index; later writes go to another page and cannot change a window. In the story the sealed page is 108 inode rows, 107 name rows and 8 byte rows holding 38 cells: one window of inodes, one of names, then their bytes [model]. Turning them into stored objects is the [Publisher's work](../commit-and-install-in-layerfs/index.md#construct).

<a id="success-and-failure"></a>
### After the Commit: install, or fold back

The Sealer acts on two endings; an uncertain outcome keeps everything as it is ([chapter 6](../commit-and-install-in-layerfs/index.md#outcomes)).

**A known success:** the Base now holds everything in the sealed page. Once no Base read is in flight, one job raises the floor to the sealed page, points the Base at the new root, clears sealed and queues *retire page g*. The sealed rows drop under the floor, and the live page sits on the new Base unchanged, still right because the Base holds what the sealed page said. (A merged root can make the install refuse first: [chapter 6](../commit-and-install-in-layerfs/index.md#install).)

**A definite failure:** nothing was published, and the next Commit must include the changes. One job marks the sealed page *folding*, clears sealed and queues *fold page g*. Until the fold runs, the dirty counters cover only rows written after the seal (3 and 2 in the story), so "anything to commit?" also counts a folding page. The next seal waits for the fold; writes do not.

> **LayerFS calls it …** `install` and `resolve_failed_capture`, which queue `RETIRE` (kind 3) and `FOLD` (kind 1) rows in the `cleanup_task` table; the sealed reader is the *captured reader*.

<a id="maintenance"></a>
### Maintenance, one page at a time

Both endings leave an item in a queue table inside the Notebook, worked off in **steps**, each one short job under the lock with a cursor saying where the next resumes. After a job, the caller's thread runs ready steps one at a time and lets waiting writes in between; a Commit's own releases leave their work to a daemon thread that drains it after the Commit has answered.

**Retiring:** each step deletes a batch of at most 14 cells or 64 rows (a 32 KiB run counts as 8 cells), table by table in key order: byte rows, shrink staircase, names, inodes, then pieces if any were written. A step that finds nothing closes its table. In the story, retiring page 1 takes 12 steps: three of cells (4, 2 and 2 rows), two of names (64 and 43), two of inodes (64 and 44) and five closing steps [model]. While the Commit's sealed reader holds the page, the item is parked until the reader is released.

**Folding:** one name, byte row or inode moves into the live page per step. Where the live page has a row for the same name or file, the live row wins, and a sealed byte row under live bytes is dropped rather than moved: in the story, the rewrite of `b.o` beats `b.o`'s sealed bytes. The fold takes 225 steps, then queues the retirement of the emptied page, 5 more [model].

### Cost

Sizes: $N$ rows in the sealed page (inodes, names and byte rows together), $C$ the cells its byte rows hold, $t$ reply tickets out when the seal arrives (at most 2 through FUSE), $b$ reads of the Base in flight at install, $M$ items in the maintenance queue, $c$ the call number. For overlayfs, $U$ is the bytes in the upper directory and $E$ its entries; $F$ is the big file's size.

| Operation | LayerFS time | Space | Case | overlayfs + Docker (tar of the upper) |
| --- | --- | --- | --- | --- |
| Seal | $O(1)$, 0 SQL statements | $O(1)$ | worst | no seal; the tar is $O(U)$ time and writes $O(U)$ bytes |
| Seal on call $c$ | $O(1)$, 0 B copied, the same on call 1 and call 130 | $O(1)$ | worst | $O(U)$ with the container paused, every call: 25,165,824 B per call that edits `big.txt`, 3,225,321,472 B by call 130 *[modelled]* |
| Wait for answered writes | $t$ reply attempts, $O(\log t)$ each | $O(t)$ | worst | `docker commit` pauses the container for the whole tar: $O(U)$ |
| A write during the wait | waits for at most $t$ replies, then its usual cost | $O(1)$ | worst | paused for $O(U)$, or, unpaused, may be archived half-written |
| Writes held, per call | at most $t \le 2$ reply sends, on every call | $O(1)$ | worst | every write, for the whole tar, on every call |
| "Anything to commit?" | $O(1)$ | $O(1)$ | worst | walk the upper directory: $O(E)$ |
| Read the sealed page | $\lceil N/1024 \rceil$ windows, $O(N + \tfrac{N}{1024}\log N)$ in all | one window, $O(1024)$ rows | worst | read $U$ bytes |
| Install after success | $O(\log M)$, after $b$ reads end | $O(1)$ | worst | none (a new container starts on the image) |
| Resolve a definite failure | $O(\log M)$ | $O(1)$ | worst | nothing to undo: $O(1)$ |
| Fold a failed page back | $O(N)$ steps, $O(\log N)$ each | $O(1)$ a step | amortized: $O(\log N)$ per row | none |
| Retire after success | $\lceil C/14 \rceil + O(N/64)$ steps, $O(N \log N)$ in all | one batch a step | amortized: $O(\log N)$ per row | delete the old upper: $O(E)$ |

- **Seal:** a few integer assignments in memory; nothing on disk depends on $N$ (0 statements at 10, 1,000 and 100,000 rows [model]). overlayfs describes no snapshot, so the snapshot is the archive, and every upper byte goes into it.
- **Seal on call $c$:** the flip touches three numbers whatever the call number, and each call's Notebook starts empty at mount. overlayfs's upper holds every whole file the call touched, so each call that edits `big.txt` tars its 24 MiB again ([chapter 1](../layerfs-overlay-and-overlayfs/index.md#cost)).
- **Wait for answered writes:** each ticket is one removal from a sorted map of at most $t$ entries, and the frontier stops new ones, so the wait is $t$ reply attempts, at most 2 through FUSE, however busy the build.
- **A write during the wait:** it waits before any effect, then runs into the new live page as usual. Unpaused, an archive can catch a file between two writes.
- **Writes held, per call:** a call's background job meets at most two reply sends at the seal; under Docker, a pause as long as the tar.
- **"Anything to commit?":** two counters and two flags in memory; an upper directory has no such count and must be walked.
- **Read the sealed page:** each window is one seek, $O(\log N)$, then up to 1,024 rows read in key order at $O(1)$ each; later writes cost the reader nothing. The tar reads at least the copied-up big file, $F$ bytes, where the sealed page holds at most 4.5 KiB of it (a 4 KiB cell and its 512-byte mask; 1,269 B for the story's 40-byte edit).
- **Install:** a few fields and one queue insert; its only wait is for $b$ reads, which the frontier stops from growing.
- **Resolve:** two fields and one queue insert. overlayfs just discards the archive: a tie.
- **Fold:** a step moves one row with a few B-tree seeks; merging under a live row touches at most one 32 KiB run. For $n$ one-cell files that is $3n + 2$ steps [model, table below], paid once per failed Commit a row lives through.
- **Retire:** a full batch of 14 cells or 64 rows a step plus one closing step per table [model, table below]. Each row is retired once, $O(\log N)$ per row ever written, paid after the Commit answers, with the build let in between steps.

![Bars on a log scale for a big file of 8 MiB, 24 MiB and 1 GiB. A tar of the overlayfs upper directory copies at least the whole copied-up file while writers are held: at least 8 MiB, 24 MiB and 1 GiB. LayerFS's seal copies 0 bytes, and its Commit later reads at most 4.5 KiB of that file.](assets/seal-cost.svg)

What dominates in practice is not the CPU: a seal costs nothing that grows, so a Commit's time goes to reading and storing the sealed rows ([chapter 6](../commit-and-install-in-layerfs/index.md#cost)), and a writer waits at most two reply sends. Retiring and folding are small transactions in the Notebook's SQLite file, which LayerFS never syncs.

### Where the numbers come from

Everything about LayerFS is from LayerFS 2.0, branch `layerfs_v2_0_0` at commit `8676948f10`.

- **Commit and running commands:** `docs/general/sdk.md` (Commit "captures the shared published frontier" and "does not filter mutations by launch route or command completion").
- **State and keys:** `engine/crates/layerfs-overlay/src/contract/types.rs` (`WorkspaceState`, `COMPOUND_INODES` 4, `COMPOUND_DIRECTORY_ENTRIES` 2, `PAGE_ROWS` 1,024, `CELL_BYTES` 4,096, `MASK_BYTES` 512, `RUN_BYTES` 32,768), `src/lifetime/workspace.rs` (live starts at 1, the floor at 0), `sql/schema.sql` (keys and the generation-first indexes); `docs/architecture/engine/overlay/lifetimes.md` and `README.md`.
- **Jobs and tickets:** `src/namespace/inode.rs` (`settle`), `src/database/connection.rs` (a ticket taken or handed back), `src/lifetime/tickets.rs`, `src/lifetime/frontier.rs`.
- **Frontier:** `engine/crates/layerfs-store-service/src/overlay/state.rs` (`behind_frontier`) and `owner.rs` (the readiness loop, `reply_attempted`).
- **Capture, install, failure:** `src/lifetime/generation.rs`, `src/lifetime/composition.rs`, `src/lifetime/close.rs`; callers in `layerfs-store-service/src/store/commit.rs` and `settle.rs`.
- **Maintenance:** `src/maintenance/ready.rs` (`PAGE` 14 cells, 64 rows; `FOLD` 1, `RETIRE` 3), `garbage.rs`, `source_wait.rs`; `layerfs-store-service/src/overlay/lifetime_operations.rs`.
- **Two receive workers:** `engine/crates/layerfs-fuse/src/dispatch/types.rs` (`RECEIVE_SLOTS` 2), `session/startup.rs` (one receive thread per slot), `dispatch/requests.rs` (each request served to completion on its thread), `request/mutate.rs` and `coherence/reply_order.rs` (reply sent, then ticket settled).
- **The story:** `big.txt` is 24 MiB, the file of LayerFS's edit test (`core/crates/layerfs-content/tests/edit_localized.rs`), whose other file is 8 MiB; 1 GiB is added for scale. `build/` holds 100 files and `notes.md` is 4 KiB, as in the [first chapter](../layerfs-overlay-and-overlayfs/index.md#the-story). The build's objects are illustrative.
- **overlayfs and Docker:** the kernel's `Documentation/filesystems/overlayfs.rst` (no snapshot of the upper layer; whole-file copy-up; no changes to the underlying filesystems while mounted); moby's `daemon/graphdriver/overlay2/overlay.go` (`Diff` tars the layer's `diff` directory, or falls back to a generic diff); Docker's `docker container commit` reference (paused by default). The per-call bytes, 25,165,824 B a call and 3,225,321,472 B by call 130, are chapter 1's model (`layerfs-overlay-stack.py --model`), which counts file data, not tar headers, and models no time.
- **Model and pictures:** the flip, the tickets picture, the story's row counts and every step count come from `math-zen/tools/figures/capture-in-layerfs.py`, which draws the stills and, with `--model`, copies capture, tickets, the frontier, install, the fold and retirement row by row from the files above. The story's row shapes are illustrative (a create and its write drawn as one job); the algorithm is the code's. For $n$ new files of one 4 KiB cell each:

| n | Seal: statements | Install: statements | Retire: steps | Fold: steps | Retire after the fold: steps |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 10 | 0 | 1 | 8 | 32 | 5 |
| 1,000 | 0 | 1 | 109 | 3,002 | 5 |
| 100,000 | 0 | 1 | 10,274 | 300,002 | 5 |

- The model took 2.14 to 2.20 s of CPU over three runs on 24 November 2026 and 193 to 196 MiB peak RSS (Python 3.14.3, Apple M3 Max, macOS 26.4.1), almost all of it for the 100,000-file rows. It times nothing in LayerFS.

### Where it is used

- [Commit, Merge and Install, Seen From the Workspace in LayerFS](../commit-and-install-in-layerfs/index.md): what the Publisher and Installer do with the sealed page and the token.
- [The Workspace View: Base and Overlay in LayerFS](../the-workspace-view-in-layerfs/index.md): the view between the floor and live that a seal and an install move.
- [Why LayerFS Has Its Own Overlay: LayerFS and overlayfs](../layerfs-overlay-and-overlayfs/index.md): the seal against Docker's tar, call after call.
<!-- recovered:end -->

## Items to Recheck

- Written by an agent on 23 November 2026 from the shared Overlay spec; the author has not reviewed it.
- Rebuilt 24 November 2026 around the per-call frame: opens with the seal as the first move of every call's commit (background jobs keep writing; Commit does not wait); one call makes the four changes and leaves a build running; new picture `flip.js` against Docker's pause and tar, with chapter 1's per-call bytes; `timeline.js` rebuilt as tickets and a rope; generations redrawn as chapter 2's ruler; plain names live, sealed, floor; Cost gains "Seal on call $c$" and "Writes held, per call"; 4.5 KiB is now "at most" (1,269 B for the edit).
- Reviewed by a fresh reader on 24 November 2026: the flip picture's Docker tar is labelled a lower bound (≥ on its counters; the caption says what else this call's upper holds) and its image layer now shows; bold leads end in colons; a maintenance step's batch is no longer called a page; opening, captions and map text trimmed.
- Reviewed by a fresh reader on 23 November 2026: the story aligned with the other chapters and the model re-run, so the sealed page is 108 inode and 107 name rows, retirement 12 steps and the fold 225; the two-ticket bound checked in the FUSE dispatch code; the Docker sentence checked against moby and the `docker commit` reference.
- NFS and SDK writes reach the overlay through other routes; their bound on pending tickets was not checked.
- The story's row shapes are illustrative: whether a rename writes the root directory's row, object files of 48 KiB as one 32 KiB run plus one 16 KiB run, and a create drawn together with its write. The algorithm over them is the code's.
- The flip picture's overlayfs side shows only the lower bound, the copied-up `big.txt`; in one call that also runs `mv src lib`, the upper holds more. Its tar has no modelled time.
- The model's fold drops a sealed byte row whenever the live page has a row at the same offset; the code (`transfer_row`) merges the sealed row's effective bytes under the live ones, which can keep some of its bytes. In the story the rewrite covers the whole file, so the two agree.
- The model omits orphans (rows an unlinked but still open file keeps) and pieces; both skip or add maintenance steps in the code.
- The install's wait for Base readers and the merged install's refusal are only named here; chapter 6 owns them.
- `assets/map.svg` is drawn by the shared `tools/figures/layerfs-overlay-map.py`.

## Used in / Applications

- [Commit, Merge and Install, Seen From the Workspace in LayerFS](../commit-and-install-in-layerfs/index.md)
- [Why LayerFS Has Its Own Overlay: LayerFS and overlayfs](../layerfs-overlay-and-overlayfs/index.md)

## Topic

[LayerFS, Overlay](../../topics/layerfs/index.md)
