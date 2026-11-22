---
id: "note-files-as-ropes-and-trees-in-layerfs"
type: "note"
title: "Files as Ropes and Trees in LayerFS"
primary_topic: "layerfs-storage"
status: "draft"
origin: "new"
tags: []
---

# Files as Ropes and Trees in LayerFS

> Why changing one sentence in a huge file costs LayerFS a handful of small pages: a file is a list of pieces kept in a tree, and a change rebuilds only the path to it.

## Prerequisites

- [Ropes](../ropes/index.md)
- [B-Trees](../b-trees/index.md)
- [Merkle Trees](../merkle-trees/index.md)
- [Path Copying and Fat Nodes](../path-copying-and-fat-nodes/index.md)
- [Content-Defined Chunking](../content-defined-chunking/index.md)
- [Content Addressing](../content-addressing/index.md)

## Writing

<!-- recovered:start -->
### One sentence in a big file

You change one sentence, 40 bytes, in the middle of a 24 MiB file and save. How much does LayerFS touch?

Not the whole file. LayerFS never changes anything it has stored. It keeps a large file as many small pieces, and a tree of small pages that lists them in order. A change replaces a few pages on the way down to the edit and one new piece; every other page and piece is shared, unchanged, between the old version and the new one.

![The 24 MiB file after the 40-byte change, at the last step: the Packs tell the Index that the save is published, with 7 new names and where they live. Below, the File tree after the change: a new file root and root page, 4 new leaf pages in orange, the other 8 faded as shared, and one new 40-byte piece between two slices of the old piece #464, 9,466 and 9,912 bytes.](assets/edit.svg)

Press Play or Step. Across the top are the parts of LayerFS that take part; each step is a short conversation, who asks whom for what and what comes back. The part speaking is amber and the part spoken to has a dashed dark outline; a solid, thick dark outline means a page is read; new pages and pieces are orange, dashed while built and solid once stored; the 40 edited bytes are hatched; a page that goes over its limit turns red. Pages and pieces are counted from 1, from the left. Then try the other sizes: from 8 MiB to 1 GiB the file grows 128 times, and at the story's place the pages read and written go only from 4 and 5 to 7 and 9.

### Who does what

![The eight parts of LayerFS storage as two rows. A save comes in at the File tree and runs right through the Chunker, Namer and Index; a name the Index already knows leaves upward, reused for 0 bytes; a new name turns down to the Base finder and runs left through the Encoder to Packs. Reads go dashed from Packs to the Reader and out as checked bytes. Highlighted here: the File tree.](assets/map.svg)

LayerFS storage, 2 of 3. Before: [CAS, CDC and Delta Encoding Together in LayerFS](../cas-cdc-and-delta-together-in-layerfs/index.md). Next: [Canonical Identity and Physical Representation in LayerFS](../canonical-identity-in-layerfs/index.md).

Eight parts of LayerFS store and read a file, each with one job:

- **File tree** maps a file to its pieces.
- **Chunker** cuts new bytes where the content says.
- **Namer** names each piece by the hash of its bytes.
- **Index** remembers every name and where it lives.
- **Base finder** suggests an older piece to compare with.
- **Encoder** stores a piece alone or as changes, whichever is smaller.
- **Packs** are append-only files that hold the records.
- **Reader** rebuilds bytes and checks the name.

This page is about the first, the File tree, which hands new bytes on to the others. The overview follows a new piece from the [Chunker](../content-defined-chunking/index.md) down to the Packs; the next page shows how the Namer's names stay true however a piece is stored.

### A file is a rope of pieces

A file under 128 KiB is kept as one piece. A larger one is cut by the Chunker into pieces of 8 to 32 KiB, about 16 to 19 KiB on average (19 KiB in LayerFS's test file), and the File tree lists them; an edit's leftover bytes can also make a smaller piece, as the 40 bytes of the story do. Each entry is a **slice**: the name of a piece, where to start in it and how many bytes to take. An entry usually takes a whole piece, but after an edit it may take part of one, as the picture's two slices of the old piece do.

Entries sit in pages, and pages are listed by higher pages up to one root page. Next to each child, a page writes how many bytes lie under it, so to find byte $i$ the File tree picks the child that holds $i$, subtracts the bytes before it and goes down: [indexing a rope](../ropes/index.md#rope-index). A file is a rope whose leaves are slices of pieces.

A page lists 64 to 128 entries, so the tree is a [B+ tree](../b-trees/index.md#b-plus-tree) of fan-out 64 to 128, and it gets [one level taller](../b-trees/index.md#height-bound) each time the file grows about 128 times: one level of pages up to about 2.4 MiB, two up to about 300 MiB, three up to about 38 GiB, four up to about 4.7 TiB.

> **LayerFS calls it …** The file root is a `FileState` (93 bytes: the length, the tree's height, the chunking profile and the root page). Pages are *extent pages*, at most 8 KiB, with leaf entries of 40 bytes and branch entries of 48. An entry is an *extent*, a slice of a *chunk*: chunk ID, offset and length. A file under the cutoff is one `WholeFile` object.

### A filesystem is a tree of trees

![The trees of one filesystem: a filesystem root over a table of files; one row per file holds its kind and content; a folder maps names to file numbers, a small file is one piece, a large file is a File tree of pages over pieces.](assets/layers.svg)

The same shape runs up the whole filesystem. One root names a table of files, itself a tree keyed by file number. Each row says what the file is and names its content: a File tree for a large file, one piece for a small one, and for a folder, a tree of pages mapping names to file numbers.

Every page names its children by hash, so the root is a [Merkle root](../merkle-trees/index.md#update-path) for everything. Because a folder maps a name to a file number, not to content, the sentence you changed rebuilds the File tree's path, then the row of the file and the path above it in the table, then the root. No folder page changes. A rename does the opposite: folder pages change, the file's content does not.

> **LayerFS calls it …** The root is the `FilesystemRoot`; the table of files is the *inode table*, keyed by *serial*, with a 73-byte value per inode; a folder's content is a *directory tree* of name → serial.

### The change, step by step

1. **Compare.** The File tree first reads the old bytes and checks that the new ones differ. Saving a file without changing it writes nothing.
2. **Walk down** to the edit: one page per level.
3. **Slice.** The pieces at the edges are kept as slices, and the replaced bytes are dropped. Nothing is copied.
4. **Cut the new bytes**, and only those: the Chunker returns the new pieces (here one piece of 40 bytes).
5. **Join.** One entry has become three (slice, new piece, slice), so the page that held it now lists 130 entries, over the limit of 128. It splits, and its neighbours are read and rebalanced with it, so every page keeps 64 to 128 entries; if the split gives its parent too many children, the parent splits the same way. The pages above point to the new ones. This is [path copying](../path-copying-and-fat-nodes/index.md#path-copying): new pages on a few paths, everything else shared by name.
6. **Store.** The new pages, the new piece and the new file root (it is stored too, under its own name) go to the Namer, which asks the Index whether it knows any of the names, and then, through the Base finder and Encoder, to the Packs. The Index, a table of where each object lives, records the new names only when the save is published, at its end; a repeat inside the same save is caught by comparing with the save's own batch. The file's row in the table of files and the filesystem root above it get new pages too (next section).

![Bars on a log scale for five file sizes from 8 MiB to 64 GiB: pages in the file grow from 5 to 27,867; at the worst of 200 random places, the 40-byte change reads 4 to 10 pages and writes 6 to 13.](assets/touched.svg)

The bars give the worst of 200 random places for the change, so they sit a little above the animation, which makes the change at one place, 36 % into the file.

**The file's name depends on its history.** An edited file keeps its old slices, so its root is in general not the root that the same bytes would get if written fresh. LayerFS therefore compares two files by their bytes, skipping slices they share, not by their roots ([Canonical Identity and Physical Representation in LayerFS](../canonical-identity-in-layerfs/index.md)).

**Saving by rename is not an edit.** Many editors, git and package managers write a whole new file and rename it over the old one. The File tree never sees a change, only a new file, so the Chunker cuts all of it again. Pieces equal to old ones are stored once, and the Base finder offers the old file's pieces to the Encoder for the rest.

### Cost

Sizes: $n$ bytes in the file, $E$ pieces, $f$ entries per page (64 to 128), $h \approx \log_f E$ levels, $r$ changed bytes.

| Operation | Pages read | Written | Time | Case |
| --- | --- | --- | --- | --- |
| Read $\ell$ bytes anywhere | $h$, then the pieces under $\ell$ | nothing | $O(\log_f E + \ell)$ | worst |
| Change or append $r$ bytes | the paths and seams: $O(\log_f E)$ | $O(\log_f E)$ pages, about $r$ / (16 to 19 KiB) pieces | $O(\log_f E + r)$ | worst |
| Save without a change | the compared bytes | nothing | $O(r)$ | worst |
| Save by rename | the old file's pages, only to suggest bases | every piece and page | $O(n)$ | worst |
| Space of the tree | — | 40 bytes per piece, 0.2 % of the file | $O(E)$ | fresh file |

An edit keeps a few 8 KiB pages per level in memory, never the file. In practice the CPU work is small: what costs is fetching pages from the store, and storing the new pieces; a rename pays to cut and name the whole file again.

### Where the numbers come from

Everything about LayerFS is from LayerFS 2.0, `origin/layerfs_v2_0_0` at commit `04e55a7f4c`.

- **Constants:** the 128 KiB cutoff (`contract/policy.rs`), pages of 64 to 128 entries and at most 8,192 bytes (`file/mapping/types.rs`), chunks of at most 32 KiB, the 93-byte `FileState`, 40- and 48-byte entries (`docs/architecture/core/files/edits.md`), the 73-byte inode value (`docs/architecture/core/objects/README.md`).
- **[measured, test]** `core/crates/layerfs-content/tests/edit_localized.rs` counts the objects one edit asks for and emits (not time). Random content, 3 whole extents replaced from extent $E/4$:

| File | Pages in the file | Extents | Pages read | Pieces read | Pages written |
| --- | ---: | ---: | ---: | ---: | ---: |
| 8 MiB | 5 | 432 | 3 | 3 | 4 |
| 24 MiB | 12 | 1,293 | 4 | 3 | 5 |

- **Model.** The picture, the bars and the heights come from `math-zen/tools/figures/files-as-ropes-and-trees-in-layerfs.py --model`, which copies LayerFS's page builder and its split and join (`file/mapping/build.rs`, `file/edit/tree.rs`, `file/edit/apply.rs`) page for page. It gives exactly the test's rows above. Pieces average 19,418 bytes (the test's 8 MiB / 432, about 19 KiB; the Chunker's cuts cluster from 16 KiB, its normalization point). The animation draws every piece at exactly 19,418 bytes, so its slices add up: at byte 9,000,000 of 24 MiB the change falls in piece #464 (counting from 1), which starts at byte 463 × 19,418 = 8,990,534, so 9,466 bytes come before the 40 changed ones and 9,912 after (8 MiB: #155, 9,628 + 40 + 9,750; 1 GiB: #19,776, 9,050 + 40 + 10,328). Real pieces vary in size, so these slice sizes are illustrative. For the 40-byte change at 200 random places (the bars):

| File | Levels | Pages in the file | Pages read | Pages written |
| --- | ---: | ---: | ---: | ---: |
| 8 MiB | 2 | 5 | 3 to 5 | 3 to 6 |
| 24 MiB | 2 | 12 | 3 to 5 | 3 to 6 |
| 256 MiB | 2 | 109 | 3 to 4 | 4 to 6 |
| 1 GiB | 3 | 437 | 5 to 8 | 7 to 10 |
| 64 GiB | 4 | 27,867 | 8 to 10 | 10 to 13 |

- **The animation's place** is 36 % into the file (byte 9,000,000 of 24 MiB): there the page holding the piece (leaf page 4 of 11) is full (128 entries) and becomes 130, and the model reads 4 pages and writes 5 at 8 and 24 MiB, 7 and 9 at 1 GiB.
- **When the Index learns a name:** LayerFS's storage research notes (§3, §7), reading `core/crates/layerfs-storage/src/save/wave.rs` and `save/publication.rs`: records are sealed into packs first; the Index, a table of where each object lives, is insert-only and written when the save publishes; and a repeat inside one save is compared with the save's own batch.
- **The new file root is stored** as its own object (a `FileState`, role 5 in `docs/architecture/core/objects/README.md`), so it is among the 7 new names; the model's page counts leave it out.
- The model took 20.5 s of CPU and 126 MiB peak RSS (Python 3.14.3, Apple M3 Max, macOS 26.4.1), mostly building the 64 GiB tree. It times nothing in LayerFS.

### Where it is used

- [Content-Defined Chunking, In LayerFS](../content-defined-chunking/index.md#in-layerfs): the pieces this page arranges.
- [Canonical Identity and Physical Representation in LayerFS](../canonical-identity-in-layerfs/index.md): what names each page and piece.
- [CAS, CDC and Delta Encoding Together in LayerFS](../cas-cdc-and-delta-together-in-layerfs/index.md): how an edit's new pieces and pages are stored.
<!-- recovered:end -->

## Items to Recheck

- Written by an agent and rewritten to the author's direction of 23 November (story first, plain component names, provenance at the end); the author has not reviewed it.
- All numbers are cited at `origin/layerfs_v2_0_0` `04e55a7f4c`. The research notes cite `8cfb6e2734`; the files used here (content crate `src/file`, `src/filesystem`, `src/contract`, `tests/`, and `docs/architecture/core/{files,filesystem-trees,objects}`) do not differ between the two.
- The brief suggested fan-outs of 8192/40 ≈ 204 and 8192/48 ≈ 170; LayerFS caps pages at 128 entries (`MAX_MAPPING_ENTRIES`), minimum 64 for a non-root page, so the page uses 64–128.
- The 40-byte story is a model case, not a LayerFS test: one extent replaced by slice + new chunk + slice. The model matches the test only for the test's own edit (3 whole extents). Its join rules were read from `edit/tree.rs`; the singleton-prefix/suffix cases make an edit merge with up to two neighbours per level, which is why the 8 MiB story reads 4 of 5 pages.
- "Pieces read: 3" in the test is credited to the compare pass (one 64 KiB window covers the three ~19 KiB extents); the test comment speaks of eligible candidates, which may also mean the Aligner.
- Heights ("one level up to about 2.4 MiB, two to about 300 MiB, three to about 38 GiB, four to about 4.7 TiB") assume full pages of 128 and 19,418-byte extents; edited trees with pages of 64 can be one level taller.
- Inode-table and directory facts come from `filesystem-trees/README.md` and `objects/README.md`, not from code; "no folder page changes on a content edit" follows from names binding serials and was not traced through Commit.
- The animation's storing steps (Namer → Index → Packs, then the Index at publication) are drawn from the research notes' reading of the save path, not from a trace of this edit; the Base finder and Encoder are left out of the picture (the caption describes their choice without naming them), the file's row and the filesystem root are not drawn, and a save may publish in several parts.
- touched.svg's bars are the worst of 200 random places, the same runs as the model table; the animation's counts are one place (36 %), so they are lower.
- Reading order of the three storage pages: CAS, CDC and Delta (overview) → this page → Canonical Identity.
- `assets/map.svg` is drawn by the shared `tools/figures/layerfs-storage-map.py` (shared by the three LayerFS storage pages); rerun it if the parts change.

## Used in / Applications

- [CAS, CDC and Delta Encoding Together in LayerFS](../cas-cdc-and-delta-together-in-layerfs/index.md)
- [Canonical Identity and Physical Representation in LayerFS](../canonical-identity-in-layerfs/index.md)

## Topic

[LayerFS, Storage](../../topics/layerfs/index.md)
