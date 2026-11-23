---
id: "note-cells-pieces-and-fall-through-in-layerfs"
type: "note"
title: "Bytes in the Overlay: Cells, Pieces and Fall-Through in LayerFS"
primary_topic: "layerfs-overlay"
status: "draft"
origin: "new"
tags: []
---

# Bytes in the Overlay: Cells, Pieces and Fall-Through in LayerFS

> Every Bash call starts with an empty Notebook, so an edit of a big file is new work on every call. LayerFS keeps only the written bytes, in 4 KiB cells with a mask, and lets every other byte fall through to the Base: changing a 40-byte line of a 24 MiB file costs one 1,269-byte row per call, where overlayfs copies the whole file each time.

## Prerequisites

- [The Workspace View: Base and Overlay in LayerFS](../the-workspace-view-in-layerfs/index.md)
- [B-Trees](../b-trees/index.md)
- [Binary Search and Sorted Keys](../binary-search/index.md)
- [Content-Defined Chunking](../content-defined-chunking/index.md)
- [Files as Ropes and Trees in LayerFS](../files-as-ropes-and-trees-in-layerfs/index.md)
- [B-Tree Pages: Cells, Leaves and Interior Pages](../building-sqlite-03-b-tree-pages/index.md)

## Writing

<!-- recovered:start -->
<a id="call-after-call"></a>
### One line, call after call

In [chapter 1's story](../layerfs-overlay-and-overlayfs/index.md#the-story), call 1 changes the 40-byte line at byte 9,000,000 of `src/big.txt`, a 24 MiB file (25,165,824 bytes), and calls 5 onwards each change a line of `lib/big.txt` again. Every call mounts a fresh Workspace, an empty **Notebook** over the latest commit, its **Base**, so every call meets its edit as new work in its run step (mount, run, commit, unmount).

overlayfs pays with the whole file: its upper directory is empty at every mount, and the first write to a lower file copies all of it up. LayerFS pays with the change: one 1,269-byte row for the 4 KiB cell that holds the line; every other byte is read from the Base when asked for.

![Call 5 edits big.txt again: overlayfs's upper fills red with all 24 MiB once more; LayerFS's Notebook holds one orange cell row, shown up close with its mask, and the rest falls through to the Base.](assets/calls.svg)

Press Play or Step. Here every later call changes the same line, so each row is as big as call 1's; a line elsewhere costs at most 4,608 bytes, one cell and its mask. The counters add up `big.txt`'s edits alone: by call 130, 3,196,059,648 bytes copied up; [chapter 1](../layerfs-overlay-and-overlayfs/index.md#cost)'s 3.54 GB by call 130 also counts `mv src lib`'s copy and the tree extracted for agent B.

### Who does what

![The eight parts of the LayerFS Overlay in two rows: a file call runs from the Kernel through the Lookup and the Writer into the Notebook; the commit runs back through the Sealer, the Publisher and the Installer, which lays a new Base under the Notebook. Highlighted: the Lookup, the Writer, the Notebook and the Base.](assets/map.svg)

LayerFS Overlay, 4 of 6. Before: [Names Without Copy-Up: Serials, Whiteouts and Renames in LayerFS](../names-serials-and-whiteouts-in-layerfs/index.md). Next: [Capture: Sealing the Overlay While Writes Go On in LayerFS](../capture-in-layerfs/index.md).

[Chapter 2](../the-workspace-view-in-layerfs/index.md#lookup) finds a file; this page is about its bytes. The **Kernel** asks (write 40 bytes here, read 128 KiB there) and four parts answer. The **Writer** turns a write into rows of the **Notebook**, the Workspace's private changes: cells for bytes it must keep, pieces for bytes that equal committed ones. The **Lookup** composes a read: the Notebook's rows decide what they can, and the **Base** supplies the rest.

> **LayerFS calls it …** The Notebook is the overlay database, one SQLite file per Workspace. A file's bytes are its *payload*: cells and dense runs in `fs_data`, pieces in `fs_data_ref`, shrink steps in `fs_truncate`, under the file's `fs_inode` row. Pieces come from `WriteClaims`; the Lookup's work is `compose_layers`.

<a id="cells"></a>
### Cells and their masks

A file is cut on a fixed grid of **cells** of 4,096 bytes: cell $c$ holds bytes $4096c$ to $4096c + 4095$. A cell is stored only when something was written in it. A cell written in part carries a **validity mask**: one bit per byte, 512 bytes for a whole cell. A set bit means "written here"; a clear bit means "not decided here, look below".

The mask is what lets a written zero differ from a hole. Written zeros have their bits set and hide what lies below; an unwritten byte inside a row is stored as a zero only to fill it, and a read passes over it. Each row is trimmed after its last written byte, and a row whose bytes were all written has no mask. The line sits 1,088 bytes into cell 2,197, so its row holds 1,128 bytes and a 141-byte mask: 1,269 bytes, the orange sliver above.

<a id="runs"></a>
### Dense runs

A file written start to end would cost one row per cell, so the Writer also keeps **dense runs**: one row of several whole cells, all written, no mask. A row holds 1 to 32,768 bytes; a row wider than one cell is a whole number of cells and never crosses a **slot**, the 32 KiB-aligned window of 8 cells. Rows of one file in one generation never share a cell.

The slot rule makes lookups cheap. Rows sit in a [B-tree](../b-trees/index.md#b-plus-tree) keyed by (file, generation, cell offset), and any row that can hold byte $x$ starts in $x$'s slot. "Who holds this cell?" is one search for the last row at or before it inside its slot; "which rows touch this window?" is one range scan from the slot of its first byte. The cap also bounds a long row: SQLite keeps it on [overflow pages](../building-sqlite-03-b-tree-pages/index.md#overflow) of 4,092 usable bytes, so reaching byte $x$ of it walks about $x/4092$ of them, at most 8.

> **LayerFS calls it …** A row is `fs_data(inode, generation, cell_offset, epoch, data, validity)`, unique on the first three; the schema's checks enforce the shapes above (`CELL_BYTES`, `MASK_BYTES`, `RUN_BYTES`).

<a id="piece"></a>
### Pieces: arrows into the Base

Many tools save by truncating the file and writing all of it again. Most of those bytes equal committed ones; a **piece** points at them instead of copying them: "bytes $a$ to $a + n$ of this file are committed bytes of that content, from that offset". It stores the content's 32-byte name and the numbers, no bytes. Pieces of one layer never overlap, and each starts on a cell boundary.

Before a write reaches the Notebook, its bytes are compared with the file's own committed version. The Base keeps a large file as [chunks of 8 to 32 KiB cut by content](../content-defined-chunking/index.md#in-layerfs), listed in [a tree of pages](../files-as-ropes-and-trees-in-layerfs/index.md); a chunk of the write matches when its name equals the committed chunk's. A matched range becomes a *claim*: its whole cells become one piece, or lengthen the piece just before it when the same content continues, and its ragged edges are stored as cells. A chunk cut by the end of one write is checked with the next; if it matches, the edge cells stored for it are replaced by the piece.

Writes under 8 KiB are not examined, nor files under 128 KiB (committed whole, not in chunks), and a file stops being examined after 1 MiB of writes in a row that matched nothing. A new file has no committed version: a tool that saves by writing a new file and renaming it over the old one stores every byte as cells.

> **LayerFS calls it …** `fs_data_ref(generation, inode, file_offset) → length, epoch, source, source_offset`. Matching is `WriteRun::recognize`; a write carries at most `WRITE_CLAIMS` (34) ranges; a layer whose `referenced` flag is 0 never asks for pieces.

<a id="cutoff"></a>
### The fall-through cutoff

A file's row in one generation is a **layer**: its size and a **cutoff**. When a generation first touches a file, the cutoff is the length of the view below, here the Base's 25,165,824 bytes. Think of it as a wall: left of it, a byte the layer does not decide is looked up in the layer below; right of it, such a byte is a zero. So a file cut short and grown again reads zeros past the cut, never its old bytes.

![A read looks down through one layer: a masked cell, a dense run, holes where the Base shows, a piece pointing at committed bytes, and zeros past the cutoff.](assets/layer.svg)

Below the live page may be the sealed page, a layer of its own, then the Base. A read takes the file's layers newest first, at most two local ones over the Base, and each lower layer ends at its own size. [The Workspace View](../the-workspace-view-in-layerfs/index.md#pages) explains why that depth does not grow with history. One case reads three: a file unlinked while still open gets a layer of its own for later writes, over at most the two it had and the Base of that moment.

<a id="staircase"></a>
### The shrink staircase

A truncate must hide every byte above the new size at once, even a million rows of them. LayerFS leaves them in place and marks them stale by a rule that is cheap to check.

Each layer has an **epoch** that only a shrink raises, and every row is stamped with the epoch it was written in. Each shrink adds a **step**: the new size rounded up to a cell (its boundary) and the new epoch. A row is stale when its stamp is below the epoch of the newest step whose boundary is at or before the row's first cell. A step with boundary $b$ replaces every step at or above $b$, so the remaining steps rise in boundary and epoch together: a staircase.

![Rows as squares at the height of the epoch they were written in, after three shrinks: steps at cell 6 (epoch 2) and cell 8 (epoch 3); rows under the staircase are stale, cell 13's among them.](assets/staircase.svg)

Press Play or Step: a stale row is one under the line, so a shrink stales a million rows by drawing one step. Because the steps rise, "the newest step at or before this cell" is a [binary search](../binary-search/index.md) by depth. A row stamped with the current epoch needs no search, and a layer never shrunk has height 0 and hides nothing.

> **LayerFS calls it …** `fs_inode` holds `size`, `inherited_cutoff`, `epoch` and `height`; steps are `fs_truncate(inode, generation, depth) → (cell_offset, epoch)` for depth 1 to `height`. Maintenance removes stale rows and abandoned steps later.

<a id="up-close"></a>
### One call, up close

![The line written in place: the 128 KiB around it as 32 cells over the Base's chunks, one masked cell row, the rest falling through to one Base read; bars of bytes kept, 1,269 against overlayfs's 25,165,824.](assets/edit.svg)

Press Play or Step for call 1's write and a read around it; then pick "Rewrite the file": the same change saved by truncating and writing all 24 MiB, where pieces grow as green arrows into the Base while overlayfs's upper fills with every byte.

<a id="write"></a>
### Writing bytes

A write job carries at most 256 KiB; the Kernel sends at most 128 KiB. The Base is never read.

1. **Whole cells, one slot at a time:** the shapes of the rows ahead (offsets, stamps, lengths, never bytes) are read once. A live dense row covering exactly these cells is overwritten in place; otherwise the rows in the way go in one delete and the bytes become one new dense run. A never-shrunk file growing at its end has no rows there, so even the shapes are skipped.
2. **Part of a cell:** one point read finds the row holding the cell. A wide row takes the bytes in place; a one-cell row is expanded with its mask, the bytes and bits laid in, trimmed and stored again. The line: no row, so an empty cell, 40 bytes, 40 bits, one insert.
3. **Claimed ranges:** their whole cells go to the piece, after any cells stored there are removed; the bytes between claims go through steps 1 and 2.

<a id="read"></a>
### Reading bytes

A read window is at most 128 KiB. The Lookup keeps, for each byte, whether it is decided yet.

1. **Layers:** one query for the file's rows in view, newest first: at most two.
2. **Rows:** per layer, one range scan from the slot of the window's first byte. Stale rows are skipped; a dense row over undecided bytes is copied in one move; a masked row gives only the bytes whose bits are set.
3. **Pieces:** if the layer ever had one, one query. Each piece decides its open bytes as a *reference range*, a run of whole cells; at most 33 in a window, since no two share a cell.
4. **Cutoff:** open bytes at or above it become zeros; then the next layer, whose bytes past its own size are zeros.
5. **The Base:** what is still open is inherited. The Workspace reads it from the Base as one range spanning all of it, however scattered, and each reference range from the committed content it names.

A file with one layer, no piece and a cutoff at or below the window skips the decided map; if that layer never shrank, the staleness checks go too.

<a id="truncate"></a>
### Truncating and shrinking

A shrink to size $s$ visits no discarded row:

1. It cuts the one row that holds byte $s$ (at most 32 KiB) and the one piece that crosses it.
2. A binary search finds the first step whose boundary is at or above $s$ rounded up to a cell; the new step, with the next epoch, goes at that depth, and the steps above are abandoned with the old height.
3. The cutoff drops to $s$, and the stale rows are queued for maintenance.

`O_TRUNC` is a shrink to 0: no row to cut, one step at boundary 0. If the file grows again, the bytes from $s$ up read as zeros.

### Cost

Sizes: $F$ file size; $k$ bytes of one write job ($\le$ 256 KiB); $\ell$ bytes of one read ($\le$ 128 KiB); $R$ payload rows and $P$ pieces in the Notebook; $h$ a file's staircase height; $S$ steps in the Notebook; $d$ committed chunks a rewrite changes; $N$ the call number in the story; $M$ inode rows.

| Operation | LayerFS time | Space | Case | overlayfs |
| --- | --- | --- | --- | --- |
| First write of $k$ bytes to a Base file | $O(k + \lceil k/32\text{ KiB}\rceil \log R)$ | $O(k)$ | worst | copy-up $O(F)$ time and space, then $O(k)$ |
| The same 40-byte edit on call $N$ | $O(\log R)$ for this call's $R$ rows: $O(1)$ in $F$ and $N$ | 1,269 B here, $\le$ 4,608 B | worst | copy-up $O(F)$ again on every call: $O(NF)$ over $N$ calls |
| Later write of $k$ bytes | $O(k + (k/4\text{ KiB} + 2)(\log R + \log h \log S))$ | $O(k)$ | worst | $O(k)$ |
| Rewrite all $F$ bytes, $d$ chunks changed | $O(F + (F/128\text{ KiB}) \log(R + P))$ | $O(d \cdot 32\text{ KiB})$ | worst | $O(F)$ time and space |
| Read $\ell$ bytes | $O(\ell + \log R + \log P + (\ell/4\text{ KiB} + 8) \log h \log S)$ per layer, $\le 2$ layers ($\le 3$ for an unlinked open file) | $O(\ell)$ | worst | $O(\ell)$ |
| Truncate | $O(\log R + \log P + \log h \log S + 32\text{ KiB})$ | $O(1)$ now | worst | copy-up $O(F)$, then truncate |
| Is a row stale? | $O(1)$ at the current epoch, else $O(\log h \log S)$ | — | worst | — |
| chmod of a Base file | $O(\log M)$ | $O(1)$ | worst | copy-up $O(F)$; `metacopy=on`: metadata only |

- **First write:** no Base byte read, no row in the way: one shape scan per window and one row per slot, each a B-tree search, plus one point read and one upsert per partial edge cell. overlayfs copies $F$ bytes first; `metacopy` does not help, since data is copied up as soon as the file is opened for writing.
- **The same edit on call $N$:** each call's Notebook starts empty, so call $N$'s write meets no row: one point read and one insert, whatever $F$ and $N$ are, and the Base it falls through to already holds the earlier calls' edits. overlayfs's upper starts empty too, but its lower holds the file whole, so each call copies $F$ bytes again: 25,165,824 B a call in chapter 1's model, 460 times the 54,761 B a LayerFS commit stores.
- **Later write:** rows in the way are tested for staleness, at most one per cell plus two edge cells, each a binary search of $\log h$ step reads. A slot holds at most 8 rows and they go in one delete, so old fragmentation adds nothing.
- **Rewrite:** matching hashes each byte once; each of the $F/128$ KiB writes then does a constant number of piece and cell statements. What stays is one piece per unchanged stretch and, per changed chunk, a run of a chunk or two rounded out to whole cells.
- **Read:** per layer one scan of rows that starts up to a slot early, so at most $\ell/4$ KiB $+ 8$ rows, each maybe a staleness search, and one scan of at most 34 pieces; the decided map and the copy are $O(\ell)$. overlayfs reads the one file chosen at lookup.
- **Truncate:** one row cut, one piece shortened, two binary searches (the cut row's staleness, the first dominated step), one step written. Discarded rows are freed later by maintenance, $O(1)$ each: amortized $O(1)$ per row written.
- **chmod:** only the inode row changes. overlayfs copies the whole file up unless `metacopy=on`.

![Bytes stored for one changed 40-byte line in files of 8 MiB to 1 GiB, log scale: a few kilobytes in place, 24 to 40 KiB after a rewrite, the whole file for overlayfs's copy-up.](assets/copied.svg)

In place, the bytes kept depend only on where the line falls in its cell: at 1 GiB it starts on a cell boundary, so its row is 40 bytes with no mask; at most it is one cell and its mask, 4,608 bytes. After a rewrite it is one run around the changed chunk; at 8 MiB the chunk after the line also crosses the end of a write, and a chunk is carried only right after a match, so the run doubles to 40,960 bytes.

The model counts statements too. The line written in place costs two (a point read, an insert); reading its window, one scan of rows and one Base read of 131,072 bytes, 131,032 used. Rewriting 24 MiB costs 1,730 payload statements over 192 writes, about nine a write; the same window then reads one scan of rows, one of pieces and two ranges of committed content, 73,728 and 32,768 bytes. Over 1,500 shrinks that each add a step, a shrink's step reads grow from 1 to 22.

The CPU does little: writes pay for SQLite's page writes and the end of each job's transaction, reads for the Store, which may go to disk or the network.

### Where the numbers come from

Everything about LayerFS is from LayerFS 2.0, branch `layerfs_v2_0_0` at commit `8676948f10`.

- **Constants:** in `engine/crates/layerfs-overlay/src/contract/types.rs`, `CELL_BYTES` 4,096, `MASK_BYTES` 512, `RUN_BYTES` 32,768 (its comment gives the 4,092-byte overflow walk), `WRITE_WINDOW` 256 KiB, `READ_WINDOW` 128 KiB, `WRITE_CLAIMS` = 256 KiB / 8,192 + 2 = 34, `READ_REFERENCES` = 128 KiB / 4,096 + 1 = 33; 34 pieces per window (`payload/pieces/rows.rs`); row shapes in `sql/schema.sql`. The view holds rows of at most two generations (`lifetime/generation.rs`, `composition.rs`); the layers query is capped at four rows (`LAYERS … LIMIT 4`, `database/statements.rs`), a bound in the query, not a layer that occurs; an orphan reads at most three (`lifetime/orphan.rs`).
- **Algorithms:** in `engine/crates/layerfs-overlay/src/`, `payload/cells.rs`, `payload/runs.rs`, `payload/stream.rs` (`write_cells`, `compose_layers`), `payload/layers.rs` (`stale`, `shrink`), `payload/pieces/rows.rs` (`write_claimed`, `claim`, `compose_pieces`), `namespace/inode.rs` (a fresh layer's cutoff); `docs/architecture/engine/overlay/payload.md`.
- **Workspace:** in `engine/crates/layerfs-workspace/src/operations/file/`, `write.rs` (no Base read), `read.rs` (one Base range, then reference ranges), `recognize.rs` (`RECOGNIZE_BYTES` 8 KiB, `UNMATCHED_BYTES` 1 MiB, `FOLLOW_MISSES` 2, carried chunks). Chunks of 8,192 to 32,768 bytes: `core/crates/layerfs-content/src/file/cdc/gear.rs`; whole files under 131,072 bytes: `contract/policy.rs`. FUSE `max_write` 128 KiB: `engine/crates/layerfs-fuse/src/mount/profile.rs`.
- **Tests [test bound]:** `engine/crates/layerfs-overlay/tests/payload.rs` asserts these bounds. A shrink discarding 2,048 cells takes the same statements as one discarding 2; one byte at 1 TiB adds at most 4 pages; a 100-byte file costs under 1,024 bytes; a dense 8 MiB file under 1.25 pages per cell; over 1,500 shrinks a shrink grows by at most two binary searches. No measured value is recorded.
- **The story:** `big.txt`, 24 MiB, is the file of LayerFS's edit test (`core/crates/layerfs-content/tests/edit_localized.rs`), edited at byte 9,000,000 as on [Files as Ropes and Trees](../files-as-ropes-and-trees-in-layerfs/index.md); the calls are the chapters' own, with a fresh Notebook per call ([chapter 2](../the-workspace-view-in-layerfs/index.md#one-call-mounts)). Per call, overlayfs's 25,165,824 bytes copied and LayerFS's commit of at most 54,761 bytes *[modelled, upper bound]* are chapter 1's (`layerfs-overlay-stack.py --model`, `layerfs-overlay-layerfs.py --model`); the counters multiply them by the 127 edits of calls 1 and 5 to 130.
- **overlayfs:** the kernel's `Documentation/filesystems/overlayfs.rst`, read 23 November 2026: a file accessed in a way that needs write access is copied up whole; `metacopy=on` copies only metadata on chown or chmod and the data when the file is opened for writing.
- **Model:** pictures, bars, statement counts and the staircase's step reads come from `math-zen/tools/figures/cells-pieces-and-fall-through-in-layerfs.py --model`, which copies the code above in Python statement by statement and checks every composed read against a plain byte array: 3,000 random writes, claimed writes, shrinks, regrows and new generations over a 256 KiB Base, and every window of the 8 and 24 MiB files. The committed file is random bytes in chunks of exactly 19,418 bytes, the mean of LayerFS's 8 MiB test file, so chunk edges are illustrative: the line falls in chunk #464, bytes 8,990,534 to 9,009,952. Kernel writes are 128 KiB. The same script draws the stills of the three movable pictures by running each picture's own drawing at one step.
- The model took 12.4 s of CPU and 47 MiB peak RSS (Python 3.14.3, Apple M3 Max, macOS 26.4.1). It times nothing in LayerFS.

### Where it is used

- [Capture](../capture-in-layerfs/index.md#maintenance): a sealed page is read by the same composition; maintenance clears its stale rows and steps.
- [Commit, Merge and Install](../commit-and-install-in-layerfs/index.md#construct): a Commit walks a sealed file's cells, runs and pieces and stores only bytes not already committed.
- [Why LayerFS Has Its Own Overlay](../layerfs-overlay-and-overlayfs/index.md#cost): the bytes copied for a small edit in a big file, call after call.
<!-- recovered:end -->

## Items to Recheck

- Written by an agent to the author's direction of 23 November 2026; the author has not reviewed it.
- Rebuilt 24 November 2026 around the per-call frame: opens with calls 1 and 5 to 130, each in an empty Notebook, and a new `calls` picture (copy-up sweeping the whole file every call against one cell row); `edit` rebuilt as "One call, up close"; the staircase moves; `layer.svg` redrawn; a Cost row for the same edit on call $N$; stills drawn from the pictures' own scripts.
- The calls picture has calls 5 to 130 change the same line, so every row is 1,269 B; chapter 1's model takes the worst case, 4,608 B, for later edits. Its counters multiply chapter 1's per-call figures; the commit's 54,761 B is chapter 1's modelled upper bound, not recomputed here.
- Reviewed by a fresh reader on 24 November 2026: the counters now say they count `big.txt`'s edits alone (chapter 1's 3.54 GB adds the `mv` copy and B's extraction); colliding labels in three pictures moved; captions and alt text trimmed.
- Reviewed by a fresh reader on 23 November 2026: a read takes at most two local layers over the Base (three for an unlinked open file), checked in `generation.rs`, `composition.rs` and `orphan.rs`.
- Chunk edges are illustrative (all 19,418 bytes); cells, slots, masks, cutoffs, steps and statement counts follow the code at `8676948f10`. The staircase picture's cells and epochs are illustrative; its rules follow `layers.rs`.
- The model's matching compares chunks only at their old place: the code's search for a shifted run and its backward-writer case (`search`, `Back`, `join`) are not modelled, so a line of a different length was not checked. It assumes every carried claim is honoured (`WriteClaims::after` equals the row's sequence).
- Statements are counted by name on the model's path; the inode row's own statements and `LAYERS` are not counted.
- The kernel document does not say whether `O_TRUNC` skips copying data up; the page says only that the upper file ends with all $F$ bytes. Truncate as a copy-up trigger follows from "requires write-access".
- $\log R$ counts a lookup in `fs_data`'s unique index and the row fetch as one search.

## Used in / Applications

- [Why LayerFS Has Its Own Overlay: LayerFS and overlayfs](../layerfs-overlay-and-overlayfs/index.md)
- [Capture: Sealing the Overlay While Writes Go On in LayerFS](../capture-in-layerfs/index.md)
- [Commit, Merge and Install, Seen From the Workspace in LayerFS](../commit-and-install-in-layerfs/index.md)

## Topic

[LayerFS, Overlay](../../topics/layerfs/index.md)
