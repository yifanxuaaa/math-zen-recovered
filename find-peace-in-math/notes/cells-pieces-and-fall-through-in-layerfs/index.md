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

> Why changing one line of a 24 MiB file costs a Workspace one small row: the Overlay keeps only written bytes, in 4 KiB cells with a mask; every other byte falls through to the Base; and rewritten bytes that match committed ones become pieces, which store nothing.

## Prerequisites

- [The Workspace View: Base and Overlay in LayerFS](../the-workspace-view-in-layerfs/index.md)
- [B-Trees](../b-trees/index.md)
- [Binary Search and Sorted Keys](../binary-search/index.md)
- [Content-Defined Chunking](../content-defined-chunking/index.md)
- [Files as Ropes and Trees in LayerFS](../files-as-ropes-and-trees-in-layerfs/index.md)
- [B-Tree Pages: Cells, Leaves and Interior Pages](../building-sqlite-03-b-tree-pages/index.md)

## Writing

<!-- recovered:start -->
### One line in a big file

An agent working in its Workspace changes one line in the middle of a large file: 40 bytes at byte 9,000,000 of `big.txt`, 24 MiB, in the repository's `src/` (later renamed `lib/`). How much does the Workspace have to write?

With overlayfs, the whole file: the first write to a file of the read-only lower layer copies every byte of it into the writable upper layer, and only then changes the 40. LayerFS writes the line and nothing else, one small row in the Workspace's own database. Every other byte is still read from the Base, the shared, read-only snapshot that every Workspace on the Branch sees.

Some tools write just the changed bytes; many save by truncating the file and writing all of it again. LayerFS handles that too: most of the rewritten bytes equal committed ones, and it stores a pointer to them instead of the bytes.

![The last step of "Write the line": the Lookup asks the Base for one range of 131,072 bytes around the line. Below, the 24 MiB file, the 32 KiB slot around the line, its cell with 1,128 stored bytes of which 1,088 to 1,127 are written, the Notebook's two rows, and bars of bytes stored: 1,269 for LayerFS, 25,165,824 copied up by overlayfs.](assets/edit.svg)

Press Play or Step. Across the top, the part speaking has the Overlay's tone and the part spoken to a dashed outline. Below are the whole file, the 32 KiB around the line, the 4 KiB cell that holds it, and the rows the Workspace keeps for the file: orange is a stored row, green a piece (bytes named, none stored), grey the Base, dashed hatching what a truncate cut off or what is not yet written. Then pick "Rewrite the file".

### Who does what

![The eight parts of the LayerFS Overlay as two rows. A file call comes from the Kernel, outside LayerFS, and runs right through the Lookup and the Writer into the Notebook; the Notebook is sealed down to the Sealer, and the commit runs left through the Publisher and the Installer, which lays a new Base under the Notebook. The Lookup reads the Notebook and the Base (dashed). Highlighted here: the Lookup, the Writer, the Notebook and the Base.](assets/map.svg)

LayerFS Overlay, 4 of 6. Before: [Names Without Copy-Up: Serials, Whiteouts and Renames in LayerFS](../names-serials-and-whiteouts-in-layerfs/index.md). Next: [Capture: Sealing the Overlay While Writes Go On in LayerFS](../capture-in-layerfs/index.md).

[The Workspace View](../the-workspace-view-in-layerfs/index.md#lookup) shows how a file is found; this page is about its bytes. The Kernel asks (write 40 bytes here, read 128 KiB there) and four parts answer. The **Writer** turns a write into rows of the **Notebook**, the Workspace's private changes: cells for bytes it must keep, pieces for bytes that equal committed ones. The **Lookup** composes a read: the Notebook's rows decide what they can, and the **Base** supplies the rest.

> **LayerFS calls it …** The Notebook is the overlay database, one SQLite file per Workspace. A file's bytes are its *payload*: cells and dense runs in `fs_data`, pieces in `fs_data_ref`, shrink steps in `fs_truncate`, under the file's `fs_inode` row. Pieces come from `WriteClaims`; the Lookup's work is `compose_layers`.

<a id="cells"></a>
### Cells and their masks

A file is cut on a fixed grid of **cells** of 4,096 bytes: cell $c$ holds bytes $4096c$ to $4096c + 4095$. A cell is stored only when something was written in it. A cell written in part carries a **validity mask**: one bit per byte, 512 bytes for a whole cell. A set bit means "written here"; a clear bit means "not decided here, look below".

The mask is what lets a written zero differ from a hole. Written zeros have their bits set and hide what lies below; an unwritten byte inside a row is stored as a zero only to fill it, and a read passes over it. Each row is trimmed after its last written byte, and a row whose bytes were all written has no mask. The line sits 1,088 bytes into cell 2,197, so its row holds 1,128 bytes and a 141-byte mask: 1,269 bytes, where overlayfs copied 25,165,824.

<a id="runs"></a>
### Dense runs

A file written start to end would cost one row per cell, so the Writer also keeps **dense runs**: one row of several whole cells, all written, no mask. A row holds 1 to 32,768 bytes; a row wider than one cell is dense, a whole number of cells, and never crosses a **slot**, the 32 KiB-aligned window of 8 cells. Rows of one file in one generation never share a cell.

The slot rule makes lookups cheap. Rows sit in a [B-tree](../b-trees/index.md#b-plus-tree) keyed by (file, generation, cell offset), and any row that can hold byte $x$ starts in $x$'s slot. "Who holds this cell?" is one search for the last row at or before it inside its slot; "which rows touch this window?" is one range scan from the slot of its first byte. The cap also bounds a long row: SQLite keeps a long value on [overflow pages](../building-sqlite-03-b-tree-pages/index.md#overflow) of 4,092 usable bytes, and reaching byte $x$ of it walks about $x/4092$ of them, at most 8 here.

> **LayerFS calls it …** A row is `fs_data(inode, generation, cell_offset, epoch, data, validity)`, unique on the first three; the schema's checks enforce the shapes above (`CELL_BYTES`, `MASK_BYTES`, `RUN_BYTES`).

<a id="piece"></a>
### Pieces

A **piece** says: "bytes $a$ to $a + n$ of this file are committed bytes of that content, from that offset". It stores the content's 32-byte name and the numbers, no bytes. Pieces of one layer never overlap, and each starts on a cell boundary.

Before a write reaches the Notebook, its bytes are compared with the file's own committed version. The Base keeps a large file as [chunks of 8 to 32 KiB cut by content](../content-defined-chunking/index.md#in-layerfs), listed in [a tree of pages](../files-as-ropes-and-trees-in-layerfs/index.md); a chunk of the write matches when its name equals the committed chunk's. A matched range becomes a *claim*: its whole cells become one piece, or lengthen the piece just before it when the same content continues, and its ragged edges are stored as cells. A chunk cut by the end of one write is checked with the next; if it matches, the edge cells stored for it are replaced by the piece.

Writes under 8 KiB are not examined, nor files under 128 KiB (committed whole, not in chunks), and a file stops being examined after 1 MiB of writes in a row that matched nothing. A new file has no committed version: a tool that saves by writing a new file and renaming it over the old one stores every byte as cells.

> **LayerFS calls it …** `fs_data_ref(generation, inode, file_offset) → length, epoch, source, source_offset`. Matching is `WriteRun::recognize`; a write carries at most `WRITE_CLAIMS` (34) ranges; a layer whose `referenced` flag is 0 never asks for pieces.

<a id="cutoff"></a>
### The fall-through cutoff

A file's row in one generation is a **layer**: its size and a **cutoff**. When a generation first touches a file, the cutoff is the length of the view below, here the Base's 25,165,824 bytes. A byte below the cutoff that the layer does not decide is looked up in the layer below; a byte at or above it is a zero. So a file cut short and grown again reads zeros past the cut, never its old bytes.

![One layer of a file over the Base, 64 KiB: (1) a masked cell with 3,000 bytes stored, 1,500 to 2,999 written, the rest falling through; (2) a dense run of 16 KiB; (3) holes where the Base shows; (4) a piece of 24 KiB that stores nothing; (5) zeros past the cutoff.](assets/layer.svg)

Below the live page may be the sealed page, a layer of its own, then the Base. A read takes the file's layers newest first, at most two local ones over the Base, and each lower layer ends at its own size. [The Workspace View](../the-workspace-view-in-layerfs/index.md#pages) explains why that depth does not grow with history, and [Capture](../capture-in-layerfs/index.md#capture) how a page is sealed. One case reads three: a file unlinked while still open gets a layer of its own for later writes, over at most the two it had and the Base of that moment.

<a id="staircase"></a>
### The shrink staircase

A truncate must hide every byte above the new size at once, even a million rows of them. LayerFS leaves them in place and marks them stale by a rule that is cheap to check.

Each layer has an **epoch** that only a shrink raises, and every row is stamped with the epoch it was written in. Each shrink adds a **step**: the new size rounded up to a cell (its boundary) and the new epoch. A row is stale when its stamp is below the epoch of the newest step whose boundary is at or before the row's first cell. A step with boundary $b$ replaces every step at or above $b$, so the remaining steps rise in boundary and epoch together: a staircase.

![Three steps over 16 cells: at cell 3 with epoch 1, cell 7 with epoch 2, cell 11 with epoch 3. Each row is a square at the height of its stamp; the two below the staircase, cell 8 stamped 0 and cell 13 stamped 1, are stale.](assets/staircase.svg)

Because it rises, "the newest step at or before this cell" is a [binary search](../binary-search/index.md) by depth. A row stamped with the current epoch needs no search, and a layer never shrunk has height 0 and hides nothing.

> **LayerFS calls it …** `fs_inode` holds `size`, `inherited_cutoff`, `epoch` and `height`; steps are `fs_truncate(inode, generation, depth) → (cell_offset, epoch)` for depth 1 to `height`. Maintenance removes stale rows and abandoned steps later.

<a id="write"></a>
### Writing bytes

A write job carries at most 256 KiB; the Kernel sends at most 128 KiB. The Base is never read.

1. **Whole cells, one slot at a time.** The shapes of the rows ahead (offsets, stamps, lengths, never bytes) are read once. A live dense row covering exactly these cells is overwritten in place; otherwise the rows in the way go in one delete and the bytes become one new dense run. A never-shrunk file growing at its end has no rows there, so even the shapes are skipped.
2. **Part of a cell.** One point read finds the row holding the cell. A wide row takes the bytes in place; a one-cell row is expanded with its mask, the bytes and bits laid in, trimmed and stored again. The line: no row, so an empty cell, 40 bytes, 40 bits, one insert.
3. **Claimed ranges.** Their whole cells go to the piece, after any cells stored there are removed; the bytes between claims go through steps 1 and 2.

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

Sizes: $F$ file size; $k$ bytes of one write job ($\le$ 256 KiB); $\ell$ bytes of one read ($\le$ 128 KiB); $R$ payload rows and $P$ pieces in the Notebook; $h$ a file's staircase height; $S$ steps in the Notebook; $d$ committed chunks a rewrite changes; $N$ inode rows.

| Operation | LayerFS time | LayerFS space | overlayfs | Case |
| --- | --- | --- | --- | --- |
| First write of $k$ bytes to a Base file | $O(k + \lceil k/32\text{ KiB}\rceil \log R)$ | $O(k)$ | copy-up $O(F)$ time and space, then $O(k)$ | worst |
| Later write of $k$ bytes | $O(k + (k/4\text{ KiB} + 2)(\log R + \log h \log S))$ | $O(k)$ | $O(k)$ | worst |
| Rewrite all $F$ bytes, $d$ chunks changed | $O(F + (F/128\text{ KiB}) \log(R + P))$ | $O(d \cdot 32\text{ KiB})$ | $O(F)$ time and space | worst |
| Read $\ell$ bytes | $O(\ell + \log R + \log P + (\ell/4\text{ KiB} + 8) \log h \log S)$ per layer, $\le 2$ layers ($\le 3$ for an unlinked open file) | $O(\ell)$ | $O(\ell)$ | worst |
| Truncate | $O(\log R + \log P + \log h \log S + 32\text{ KiB})$ | $O(1)$ now | copy-up $O(F)$, then truncate | worst |
| Is a row stale? | $O(1)$ at the current epoch, else $O(\log h \log S)$ | — | — | worst |
| chmod of a Base file | $O(\log N)$ | $O(1)$ | copy-up $O(F)$; `metacopy=on`: metadata only | worst |

- **First write:** no Base byte read, no row in the way: one shape scan per window and one row per slot, each a B-tree search, plus one point read and one upsert per partial edge cell. overlayfs copies $F$ bytes first; `metacopy` does not help, since data is copied up as soon as the file is opened for writing.
- **Later write:** rows in the way are tested for staleness, at most one per cell plus two edge cells, each a binary search of $\log h$ step reads. A slot holds at most 8 rows and they go in one delete, so old fragmentation adds nothing.
- **Rewrite:** matching hashes each byte once; each of the $F/128$ KiB writes then does a constant number of piece and cell statements. What stays is one piece per unchanged stretch and, per changed chunk, a run of a chunk or two rounded out to whole cells.
- **Read:** per layer one scan of rows that starts up to a slot early, so at most $\ell/4$ KiB $+ 8$ rows, each maybe a staleness search, and one scan of at most 34 pieces; the decided map and the copy are $O(\ell)$. overlayfs reads the one file chosen at lookup.
- **Truncate:** one row cut, one piece shortened, two binary searches (the cut row's staleness, the first dominated step), one step written. Discarded rows are freed later by maintenance, $O(1)$ each: amortized $O(1)$ per row written.
- **chmod:** only the inode row changes. overlayfs copies the whole file up unless `metacopy=on`.

![Bytes stored for one changed 40-byte line, log scale, at 8 MiB, 24 MiB, 256 MiB and 1 GiB: written in place, 1,989, 1,269, 2,349 and 40; file rewritten, 40,960, 24,576, 24,576 and 24,576; overlayfs copy-up, the whole file.](assets/copied.svg)

In place, the bytes kept depend only on where the line falls in its cell: at 1 GiB it starts on a cell boundary, so its row is 40 bytes with no mask; at most it is one cell and its mask, 4,608 bytes. After a rewrite it is one run around the changed chunk; at 8 MiB the chunk after the line also crosses the end of a write, and a chunk is carried only right after a match, so the run doubles to 40,960 bytes.

The model counts statements too. The line written in place costs two (a point read, an insert); reading its window, one scan of rows and one Base read of 131,072 bytes, 131,032 used. Rewriting 24 MiB costs 1,730 payload statements over 192 writes, about nine a write; the same window then reads one scan of rows, one of pieces and two ranges of committed content, 73,728 and 32,768 bytes. Over 1,500 shrinks that each add a step, a shrink's step reads grow from 1 to 22.

The CPU does little. Writes pay for SQLite's page writes and the end of each job's transaction, reads for the Store, which may go to disk or the network.

### Where the numbers come from

Everything about LayerFS is from LayerFS 2.0, branch `layerfs_v2_0_0` at commit `8676948f10`.

- **Constants** (`engine/crates/layerfs-overlay/src/contract/types.rs`): `CELL_BYTES` 4,096, `MASK_BYTES` 512, `RUN_BYTES` 32,768 (its comment gives the 4,092-byte overflow walk), `WRITE_WINDOW` 256 KiB, `READ_WINDOW` 128 KiB, `WRITE_CLAIMS` = 256 KiB / 8,192 + 2 = 34, `READ_REFERENCES` = 128 KiB / 4,096 + 1 = 33; 34 pieces per window (`payload/pieces/rows.rs`); row shapes in `sql/schema.sql`. The view holds rows of at most two generations (`lifetime/generation.rs`, `composition.rs`); the layers query is capped at four rows (`LAYERS … LIMIT 4`, `database/statements.rs`), a bound in the query, not a layer that occurs; an orphan reads at most three (`lifetime/orphan.rs`).
- **Algorithms** (`engine/crates/layerfs-overlay/src/`): `payload/cells.rs`, `payload/runs.rs`, `payload/stream.rs` (`write_cells`, `compose_layers`), `payload/layers.rs` (`stale`, `shrink`), `payload/pieces/rows.rs` (`write_claimed`, `claim`, `compose_pieces`), `namespace/inode.rs` (a fresh layer's cutoff); `docs/architecture/engine/overlay/payload.md`.
- **Workspace** (`engine/crates/layerfs-workspace/src/operations/file/`): `write.rs` (no Base read), `read.rs` (one Base range, then reference ranges), `recognize.rs` (`RECOGNIZE_BYTES` 8 KiB, `UNMATCHED_BYTES` 1 MiB, `FOLLOW_MISSES` 2, carried chunks). Chunks of 8,192 to 32,768 bytes: `core/crates/layerfs-content/src/file/cdc/gear.rs`; whole files under 131,072 bytes: `contract/policy.rs`. FUSE `max_write` 128 KiB: `engine/crates/layerfs-fuse/src/mount/profile.rs`.
- **[test bound]** `engine/crates/layerfs-overlay/tests/payload.rs` asserts: a shrink discarding 2,048 cells takes the same statements as one discarding 2; one byte at 1 TiB adds at most 4 pages; a 100-byte file costs under 1,024 bytes; a dense 8 MiB file under 1.25 pages per cell; over 1,500 shrinks a shrink grows by at most two binary searches. No measured value is recorded.
- **`big.txt`**, 24 MiB, is the file of LayerFS's edit test (`core/crates/layerfs-content/tests/edit_localized.rs`), with the 40 bytes at byte 9,000,000 used on [Files as Ropes and Trees](../files-as-ropes-and-trees-in-layerfs/index.md); the name is the chapters' own.
- **overlayfs:** the kernel's `Documentation/filesystems/overlayfs.rst`, read 23 November 2026: a file accessed in a way that needs write access is copied up whole; `metacopy=on` copies only metadata on chown or chmod and the data when the file is opened for writing.
- **Model.** Pictures, bars, statement counts and the staircase come from `math-zen/tools/figures/cells-pieces-and-fall-through-in-layerfs.py --model`, which copies the code above in Python statement by statement and checks every composed read against a plain byte array: 3,000 random writes, claimed writes, shrinks, regrows and new generations over a 256 KiB Base, and every window of the 8 and 24 MiB files. The committed file is random bytes in chunks of exactly 19,418 bytes, the mean of LayerFS's 8 MiB test file, so chunk edges are illustrative: the line falls in chunk #464, bytes 8,990,534 to 9,009,952. Kernel writes are 128 KiB.
- The model took 12.4 s of CPU and 46 MiB peak RSS (Python 3.14.3, Apple M3 Max, macOS 26.4.1). It times nothing in LayerFS.

### Where it is used

- [Capture](../capture-in-layerfs/index.md#maintenance): a sealed page is read by the same composition; maintenance clears its stale rows and steps.
- [Commit, Merge and Install](../commit-and-install-in-layerfs/index.md#construct): a Commit walks a sealed file's cells, runs and pieces and stores only bytes not already committed.
- [Why LayerFS Has Its Own Overlay](../layerfs-overlay-and-overlayfs/index.md#three-costs-side-by-side): the bytes copied for a small edit in a big file.
<!-- recovered:end -->

## Items to Recheck

- Written by an agent to the author's direction of 23 November 2026; the author has not reviewed it.
- Reviewed by a fresh reader on 23 November 2026: the file is the story's `big.txt`; a read takes at most two local layers over the Base (three for an unlinked open file), checked in `generation.rs`, `composition.rs` and `orphan.rs`, where the page had said four; section anchors added and links pointed at them; the parts list and the carried-chunk sentence shortened.
- Chunk edges are illustrative (all 19,418 bytes); cells, slots, masks, cutoffs, steps and statement counts follow the code at `8676948f10`.
- The model's matching compares chunks only at their old place: the code's search for a shifted run and its backward-writer case (`search`, `Back`, `join`) are not modelled, so a line of a different length was not checked. It assumes every carried claim is honoured (`WriteClaims::after` equals the row's sequence).
- Statements are counted by name on the model's path; the inode row's own statements and `LAYERS` are not counted.
- The kernel document does not say whether `O_TRUNC` skips copying data up; the page says only that the upper file ends with all $F$ bytes. Truncate as a copy-up trigger follows from "requires write-access".
- $\log R$ counts a lookup in `fs_data`'s unique index and the row fetch as one search.
- `assets/map.svg` is drawn by the shared `tools/figures/layerfs-overlay-map.py`.

## Used in / Applications

- [Why LayerFS Has Its Own Overlay: LayerFS and overlayfs](../layerfs-overlay-and-overlayfs/index.md)
- [Capture: Sealing the Overlay While Writes Go On in LayerFS](../capture-in-layerfs/index.md)
- [Commit, Merge and Install, Seen From the Workspace in LayerFS](../commit-and-install-in-layerfs/index.md)

## Topic

[LayerFS, Overlay](../../topics/layerfs/index.md)
