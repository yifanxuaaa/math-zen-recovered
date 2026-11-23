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

> How a Commit gets a fixed set of changes to read while a build keeps writing: LayerFS seals the live page by changing a few numbers, copies no row, and waits only for the replies already on their way.

## Prerequisites

- [Big-O and Cost: Worst, Expected and Amortized](../big-o-and-cost/index.md)
- [B-Trees](../b-trees/index.md)
- [Path Copying and Fat Nodes](../path-copying-and-fat-nodes/index.md)

## Writing

<!-- recovered:start -->
### A Commit in the middle of a build

The agent has changed one line in the 24 MiB `big.txt`, renamed `src/` to `lib/`, deleted `build/` with its 100 files and created `notes.md`. Now it runs a build, which writes object files into a new `build/`, and while the build is still writing, it asks for a Commit.

The Commit needs a fixed set of changes, and turning them into stored objects takes a while. The build should not stop for that long, and no write should end up half in the Commit. overlayfs itself has no snapshot, so the usual answer is a container engine's. With the overlay2 storage driver, Docker builds a commit's new layer as a tar archive of the container's upper directory (`moby`, `daemon/graphdriver/overlay2`), and `docker commit` pauses the container by default. LayerFS draws a line through the stream of writes instead: what came before becomes the **sealed page**, which the Commit reads at its own pace, and what comes after goes to a fresh **live page**. Drawing the line changes a few integers, moves no row, and waits only for the replies to the at most two writes already in flight.

![The last step of the timeline, the Commit having succeeded: all six build writes answered; the Sealer reports that the new Base R1 holds generation 1; the live page, generation 2, holds d.o, the rewrite of b.o and e.o; there is no sealed page; the Base R1 holds the agent's changes and a.o, b.o and c.o; on the number line installed is 1 and active is 2; the queue line says RETIRE 1 was done in 12 steps, at revision 111.](assets/timeline.svg)

Press Play or Step, and pick what happens to the Commit. Across the top are the build's writes: an orange outline with a dot is published but not yet answered, orange fill is answered, grey dashes wait behind the Capture, and the purple dashed bar is the Capture's frontier. Below are the live page (orange), the sealed page (blue) and the Base (grey), and a number line of the three integers that define them.

### Who does what

![The eight parts of the LayerFS Overlay as two rows. A file call comes from the Kernel, outside LayerFS, and runs right through the Lookup and the Writer into the Notebook; the Notebook is sealed down to the Sealer, and the commit runs left through the Publisher and the Installer, which lays a new Base under the Notebook. The Lookup reads the Notebook and the Base (dashed). Highlighted here: the Notebook and the Sealer.](assets/map.svg)

The LayerFS Overlay, 5 of 6. Before: [Bytes in the Overlay: Cells, Pieces and Fall-Through in LayerFS](../cells-pieces-and-fall-through-in-layerfs/index.md). Next: [Commit, Merge and Install, Seen From the Workspace in LayerFS](../commit-and-install-in-layerfs/index.md).

This page is about the **Sealer**, which seals the **Notebook**'s current page so a Commit can read it while writes go on, and about the maintenance that follows: retiring a page the Base now holds, or folding a failed one back. What the **Publisher** and **Installer** do with the sealed page is the next chapter.

> **LayerFS calls it …** The Sealer's step is *capture*; a page is a *generation* of overlay rows; the sealed page is the *captured* generation and the live page the *active* one.

<a id="generations"></a>
### Pages are numbered, not copied

Every row in the Notebook carries a generation number: name rows, inode rows and the byte rows of [chapter 4](../cells-pieces-and-fall-through-in-layerfs/index.md#cells-and-their-masks). The primary keys put it last, `(inode, generation)` and `(parent, name, generation)`, so a name or file has at most one row per page; a second index puts it first, `(generation, inode)` and `(generation, parent, name)`, so one page can be listed in key order without touching the others.

Which rows a reader sees depends on three integers held in memory:

![A number line of generations 1 to 4. Generations 1 and 2 are retired, at or below installed = 2, and are in the Base now. Generation 3 is sealed (captured = 3) and generation 4 is live (active = 4). The view is installed < g ≤ active. Capture moves active 3 to captured 3 and active 4, and no row moves. Install moves installed from 2 to 3, and the rows of 3 retire later. A row is found as the newest one in the view; no row at all means the Base decides.](assets/generations.svg)

- **active**: the page new rows go to.
- **captured**: the sealed page while a Commit holds it, or none.
- **installed**: the floor. A page at or below it is already in the Base and never enters the view.

The [Lookup](../the-workspace-view-in-layerfs/index.md#pages) answers from the newest row with installed < generation ≤ active, and falls back to the Base when there is none. So a seal moves no data: it changes which number counts as live. And the view never holds more than two pages, the live one and at most one sealed or folding one, because a Capture is refused while either is pending. Beside the three integers sit a few more fields, all in memory and of fixed size:

| Field | What it holds | Why the Sealer needs it |
| --- | --- | --- |
| revision | how many jobs have published; each adds one | the seal records it, so a stale Capture is refused |
| dirty counters | rows the live page gained: one for inodes, one for names | "anything to commit?" in O(1) |
| reply tickets | published jobs whose reply is not yet sent | the seal waits for them |
| `base_readers` | reads of the Base in flight | an install waits for them |
| consolidating | a failed sealed page being folded back, or none | the next seal waits for it |

A dirty counter goes up only when the live page *gains* a row, so 1,000 writes to one file count 1. In the story, generation 1 ends with 108 inode rows and 107 name rows, most of them from `rm -rf build`, which leaves a removed-file row and a whiteout per file ([chapter 3](../names-serials-and-whiteouts-in-layerfs/index.md#six-operations-row-by-row)); the counters read 108 and 107 [model].

> **LayerFS calls it …** These fields are the `WorkspaceState`: `active`, `captured`, `captured_revision`, `installed`, `revision`, `dirty_inodes`, `dirty_directory_entries`, `base_readers`, `consolidating`. No row of the database holds them.

<a id="tickets"></a>
### Reply tickets: only answered writes

A write takes effect when its job commits, a short transaction under the Workspace's one lock that publishes at most 4 inodes, 2 names and one payload write and adds 1 to revision. The reply goes to the kernel after the lock is released, so for a moment the write is published but not answered. A **reply ticket** covers that moment: the job issues one when it commits (and withdraws it if it rolls back), and the replying thread settles it once the send was attempted, received or not.

Tickets live in a small sorted map, revision → generation, behind their own mutex, so settling one runs no SQL. It answers *more are pending*, *that was the last*, or *that was the last, and a Capture was watching*; only the third wakes anyone. Through FUSE a Workspace has 2 receive workers, and each runs its request to the end, reply attempt included, before taking the next, so at most 2 tickets from FUSE are pending; in the timeline they are b.o and c.o.

> **LayerFS calls it …** `ReplyTickets`, a `Mutex<BTreeMap>`; settling is `attempted`, which returns `Pending`, `Last` or `Watched`.

<a id="frontier"></a>
### The frontier: a wait that cannot grow

A Capture may seal only when no ticket is pending. Waiting alone could last forever under a busy build, each new write issuing a ticket before the last settles. So while a Capture waits, any *later* mutation waits too, before any effect; reads go on. The tickets it waits for can only shrink. The waits are on the Workspace's condition variable with the lock released: readiness waits, not retries. In the timeline, d.o and the rewrite of b.o stand behind the purple bar until the flip.

An install uses the same trick with `base_readers`: the new Base is laid down only when no read of the old one is in flight, and while a known install waits, later reads of the Base wait behind it.

> **LayerFS calls it …** The Workspace lock's `behind_frontier`, with the counts `captures_waiting` and `installs_waiting`.

<a id="capture"></a>
### Capture is a flip

When the last ticket settles, the Sealer runs one short job:

1. **Check.** No sealed page may be in flight, no failed page may still be folding back, and no ticket may be pending.
2. **Flip.** captured ← active; the sealed revision ← revision; active ← active + 1.
3. **Restart the counters.** Both dirty counters go to 0: the new live page has no rows yet.
4. **Hand out the seal.** The Commit gets a small token: the Workspace's identity, the sealed generation, its revision and the Base it sits on. Every later call checks it, so a token from an older seal is refused.

That is all. The job changes only memory, so it runs 0 SQL statements whether the page holds 10 rows or 100,000 [model]; it also clears a set of rows carried for time-only changes, usually empty. The seal holds exactly what was published when the Capture got its turn, every write in it answered; the line never falls between a write and its reply. Bytes still in the kernel's page cache, not yet sent as a write, are outside it.

The Commit reads the sealed page through a **captured reader**, in windows of at most 1,024 rows in key order on the generation-first index; later writes go to another generation and cannot change a window. In the story the sealed page is 108 inode rows, 107 name rows and 8 byte rows holding 38 cells: one window of inodes, one of names, then their bytes [model]. Turning them into stored objects is the [Publisher's work](../commit-and-install-in-layerfs/index.md#construct).

<a id="success-and-failure"></a>
### After the Commit: install, or fold back

The Sealer acts on two endings; an uncertain outcome keeps everything as it is ([chapter 6](../commit-and-install-in-layerfs/index.md#outcomes)).

**A known success.** The Base now holds everything in the sealed page. Once `base_readers` is 0, one job sets installed ← the sealed generation, points the Base at the new root, clears captured and queues *retire generation g*. The sealed rows drop below the floor, and the live page sits on the new Base unchanged, still right because the Base holds the values the sealed page did. (A merged root can make the Commit refuse first; [chapter 6](../commit-and-install-in-layerfs/index.md#install).)

**A definite failure.** Nothing was published, and the next Commit must include the changes. One job marks the sealed generation *consolidating*, clears captured and queues *fold generation g*. Until the fold runs, the dirty counters cover only rows written after the seal (3 and 2 in the story), so "anything to commit?" also counts a consolidating page. The next Capture waits for the fold; writes do not.

> **LayerFS calls it …** `install` and `resolve_failed_capture`, which queue `RETIRE` (kind 3) and `FOLD` (kind 1) rows in the `cleanup_task` table.

<a id="maintenance"></a>
### Maintenance, one page at a time

Both endings leave an item in a queue table inside the Notebook, worked off in **steps**, each one short job under the lock with a cursor saying where the next resumes. After a job, the caller's thread runs ready steps one hold at a time and lets waiting foreground jobs in between; a Commit's own releases leave their work for a daemon thread that drains it after the Commit has answered.

**Retiring** drops one page per step, at most 14 cells or 64 rows (a 32 KiB run counts as 8 cells), table by table in key order: byte rows, shrink staircase, names, inodes, then pieces if any were written. A step that finds nothing closes its table. In the story, retiring generation 1 takes 12 steps: three of cells (4, 2 and 2 rows), two of names (64 and 43), two of inodes (64 and 44) and five closing steps [model]. While the Commit's captured reader holds the generation, the item is parked until the reader is released.

**Folding** moves one name, byte row or inode per step into the live page. Where the live page has a row for the same name or file, the live row wins, and a sealed byte row under live bytes is dropped rather than moved: in the story, the rewrite of b.o beats b.o's sealed bytes. The fold takes 225 steps, then queues the retirement of the emptied generation, 5 more [model].

### Cost

Sizes: N rows in the sealed page (inodes, names and byte rows together), C the cells its byte rows hold, t reply tickets pending when the Capture arrives (at most 2 through FUSE), b reads of the Base in flight at install, M items in the maintenance queue. For overlayfs, U is the bytes in the upper directory and E its entries; F is the big file's size.

| Operation | LayerFS time | Space | Case | overlayfs, tar of the upper directory |
| --- | --- | --- | --- | --- |
| Seal | $O(1)$, 0 SQL statements | $O(1)$ | worst | no seal; the tar is $O(U)$ time and writes $O(U)$ bytes |
| Wait for answered writes | $t$ reply attempts, $O(\log t)$ each | $O(t)$ | worst | `docker commit` pauses the container for the whole tar: $O(U)$ |
| A write during the wait | waits for at most $t$ replies, then its usual cost | $O(1)$ | worst | paused for $O(U)$, or, unpaused, may be archived half-written |
| "Anything to commit?" | $O(1)$ | $O(1)$ | worst | walk the upper directory: $O(E)$ |
| Read the sealed page | $\lceil N/1024 \rceil$ windows, $O(N + \tfrac{N}{1024}\log N)$ in all | one window, $O(1024)$ rows | worst | read $U$ bytes |
| Install after success | $O(\log M)$, after $b$ reads end | $O(1)$ | worst | none (a new container starts on the image) |
| Resolve a definite failure | $O(\log M)$ | $O(1)$ | worst | nothing to undo: $O(1)$ |
| Fold a failed page back | $O(N)$ steps, $O(\log N)$ each | $O(1)$ a step | amortized: $O(\log N)$ per row | none |
| Retire after success | $\lceil C/14 \rceil + O(N/64)$ steps, $O(N \log N)$ in all | one page a step | amortized: $O(\log N)$ per row | delete the old upper: $O(E)$ |

- **Seal.** A few integer assignments in memory; nothing on disk depends on N (0 statements at 10, 1,000 and 100,000 rows [model]). overlayfs describes no snapshot, so the snapshot is the archive, and every upper byte goes into it.
- **Wait for answered writes.** Each ticket is one removal from a sorted map of at most t entries, and the frontier stops new ones, so the wait is t reply attempts, at most 2 through FUSE, however busy the build. `docker commit` pauses the container for the whole archive by default.
- **A write during the wait** waits before any effect, then runs into the new live page as usual. Unpaused, an archive can catch a file between two writes.
- **"Anything to commit?"** Two counters and two flags in memory; an upper directory has no such count and must be walked.
- **Read the sealed page.** Each window is one seek, $O(\log N)$, then up to 1,024 rows read in key order at $O(1)$ each; later writes cost the reader nothing. The tar reads at least the copied-up big file, F bytes, where the sealed page holds 4.5 KiB of it (a 4 KiB cell and its 512-byte mask).
- **Install** is a few fields and one queue insert; its only wait is for b reads, which the frontier stops from growing.
- **Resolve** is two fields and one queue insert. overlayfs just discards the archive: a tie.
- **Fold.** A step moves one row with a few B-tree seeks; merging under a live row touches at most one 32 KiB run. For n one-cell files that is $3n + 2$ steps [model, table below], paid once per failed Commit a row lives through.
- **Retire.** A full page of 14 cells or 64 rows a step plus one closing step per table [model, table below]. Each row is retired once, $O(\log N)$ per row ever written, paid after the Commit answers, with the build let in between steps.

![Bars on a log scale for a big file of 8 MiB, 24 MiB and 1 GiB. A tar of the overlayfs upper directory copies at least the whole copied-up file while writers are held: at least 8 MiB, 24 MiB and 1 GiB. LayerFS's seal copies 0 bytes, and its Commit later reads 4.5 KiB of that file, while writes go on.](assets/seal-cost.svg)

What dominates in practice is not the CPU: a seal costs nothing that grows, so a Commit's time goes to reading and storing the sealed rows ([chapter 6](../commit-and-install-in-layerfs/index.md#construct)), and a writer waits at most two reply sends. Retiring and folding are small transactions in the Notebook's SQLite file, which LayerFS never syncs.

### Where the numbers come from

Everything about LayerFS is from LayerFS 2.0, branch `layerfs_v2_0_0` at commit `8676948f10`.

- **State and keys:** `engine/crates/layerfs-overlay/src/contract/types.rs` (`WorkspaceState`, `COMPOUND_INODES` 4, `COMPOUND_DIRECTORY_ENTRIES` 2, `PAGE_ROWS` 1,024, `CELL_BYTES` 4,096, `MASK_BYTES` 512, `RUN_BYTES` 32,768), `src/lifetime/workspace.rs` (active starts at 1, installed at 0), `sql/schema.sql` (keys and the generation-first indexes); `docs/architecture/engine/overlay/lifetimes.md` and `README.md`.
- **Jobs and tickets:** `src/namespace/inode.rs` (`settle`), `src/database/connection.rs` (issue, withdraw), `src/lifetime/tickets.rs`, `src/lifetime/frontier.rs`.
- **Frontier:** `engine/crates/layerfs-store-service/src/overlay/state.rs` (`behind_frontier`) and `owner.rs` (the readiness loop, `reply_attempted`).
- **Capture, install, failure:** `src/lifetime/generation.rs`, `src/lifetime/composition.rs`, `src/lifetime/close.rs`; callers in `layerfs-store-service/src/store/commit.rs` and `settle.rs`.
- **Maintenance:** `src/maintenance/ready.rs` (`PAGE` 14 cells, 64 rows; `FOLD` 1, `RETIRE` 3), `garbage.rs`, `source_wait.rs`; `layerfs-store-service/src/overlay/lifetime_operations.rs`.
- **Two receive workers:** `engine/crates/layerfs-fuse/src/dispatch/types.rs` (`RECEIVE_SLOTS` 2), `session/startup.rs` (the FUSE session runs `RECEIVE_LOOPS` = `RECEIVE_SLOTS` threads), `dispatch/requests.rs` (`RequestOwner::serve` polls one request to completion on its receive thread), `request/mutate.rs` and `coherence/reply_order.rs` (the reply is sent, then the ticket settled).
- **The story:** `big.txt` is 24 MiB, the file of LayerFS's edit test (`core/crates/layerfs-content/tests/edit_localized.rs`), whose other file is 8 MiB; 1 GiB is added for scale. `build/` holds 100 files and `notes.md` is 4 KiB, as in the [first chapter](../layerfs-overlay-and-overlayfs/index.md#many-agents-one-repository).
- **overlayfs and Docker:** the kernel's `Documentation/filesystems/overlayfs.rst` (no snapshot of the upper layer; whole-file copy-up; no changes to the underlying filesystems while mounted); moby's `daemon/graphdriver/overlay2/overlay.go` (`Diff` tars the layer's `diff` directory, or falls back to a generic diff); Docker's `docker container commit` reference (paused by default).
- **Model.** The timeline, the story's row counts and every step count come from `math-zen/tools/figures/capture-in-layerfs.py --model`, which copies capture, tickets, the frontier, install, the fold and retirement row by row from the files above. The story's row shapes are illustrative (a create and its write drawn as one job); the algorithm is the code's. For n new files of one 4 KiB cell each:

| n | Seal: statements | Install: statements | Retire: steps | Fold: steps | Retire after the fold: steps |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 10 | 0 | 1 | 8 | 32 | 5 |
| 1,000 | 0 | 1 | 109 | 3,002 | 5 |
| 100,000 | 0 | 1 | 10,274 | 300,002 | 5 |

- The model took 2.1 to 2.2 s of CPU over three runs and 195 MiB peak RSS (Python 3.14.3, Apple M3 Max, macOS 26.4.1), almost all of it for the 100,000-file rows. It times nothing in LayerFS.

### Where it is used

- [Commit, Merge and Install, Seen From the Workspace in LayerFS](../commit-and-install-in-layerfs/index.md): what the Publisher and Installer do with the sealed page and the token.
- [The Workspace View: Base and Overlay in LayerFS](../the-workspace-view-in-layerfs/index.md): the view installed < generation ≤ active that a seal and an install move.
- [Why LayerFS Has Its Own Overlay: LayerFS and overlayfs](../layerfs-overlay-and-overlayfs/index.md): the snapshot comparison in the whole story.
<!-- recovered:end -->

## Items to Recheck

- Written by an agent on 23 November 2026 from the shared Overlay spec; the author has not reviewed it.
- Reviewed by a fresh reader on 23 November 2026: the story aligned with the other chapters (`big.txt`, `build/` of 100 files, `notes.md`, object files under a new `build/`) and the model re-run, so the sealed page is 108 inode and 107 name rows, retirement 12 steps and the fold 225; the two-ticket bound checked in the FUSE dispatch code; the Docker sentence checked against moby and the `docker commit` reference; section links added.
- NFS and SDK writes reach the overlay through other routes; their bound on pending tickets was not checked.
- The story's row shapes are illustrative: whether a rename writes the root directory's row, object files of 48 KiB as one 32 KiB run plus one 16 KiB run, and a create drawn together with its write. The algorithm over them is the code's.
- The model's fold drops a sealed byte row whenever the live page has a row at the same offset; the code (`transfer_row`) merges the sealed row's effective bytes under the live ones, which can keep some of its bytes. In the story the rewrite covers the whole file, so the two agree.
- The model omits orphans (rows an unlinked but still open file keeps) and pieces; both skip or add maintenance steps in the code.
- The install's wait for `base_readers` and the merged install's refusal are only named here; chapter 6 owns them.
- `assets/map.svg` is drawn by the shared `tools/figures/layerfs-overlay-map.py`.

## Used in / Applications

- [Commit, Merge and Install, Seen From the Workspace in LayerFS](../commit-and-install-in-layerfs/index.md)
- [Why LayerFS Has Its Own Overlay: LayerFS and overlayfs](../layerfs-overlay-and-overlayfs/index.md)

## Topic

[LayerFS, Overlay](../../topics/layerfs/index.md)
