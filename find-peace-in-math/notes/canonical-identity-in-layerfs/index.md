---
id: "note-canonical-identity-in-layerfs"
type: "note"
title: "Canonical Identity and Physical Representation in LayerFS"
primary_topic: "layerfs-storage"
status: "draft"
origin: "new"
tags: []
---

# Canonical Identity and Physical Representation in LayerFS

> Every piece LayerFS stores has a label computed from its contents and a box that holds it; the box can change in any way, the label never does, and every read checks the label again.

## Prerequisites

- [Content Addressing](../content-addressing/index.md)
- [Cryptographic Hash Functions and the Birthday Bound](../cryptographic-hash-functions/index.md)
- [Merkle Trees](../merkle-trees/index.md)
- [Delta Encoding](../delta-encoding/index.md)

## Writing

<!-- recovered:start -->
### One file, three ways to keep it

You save a small study plan, 2,144 bytes. The store could keep it as it is, squeeze it to 260 bytes, or write down only how it differs from last week's plan: 75 bytes. Weeks later you open the file. However it was kept, how does the system know that what it rebuilt is your plan, byte for byte?

Think of a **label** and a **box**. The label is computed from the contents and the way they are filed (as a whole file, as a chunk of one), written out in one fixed form: the same bytes filed the same way always get the same label. The box is how the bytes are kept: raw, compressed, or as changes against another box, in some file on disk. Changing the box never changes the label. And when you open the box, you compute the label again from what came out: if it matches, these are the right bytes.

![The eight parts of LayerFS storage as two rows. A save comes in at the File tree and runs right through the Chunker, Namer and Index; a name the Index already knows leaves upward, reused for 0 bytes; a new name turns down to the Base finder and runs left through the Encoder to Packs. Reads go dashed from Packs to the Reader and out as checked bytes. Highlighted here: Namer, Index, Packs and Reader.](assets/map.svg)

LayerFS storage, 3 of 3. Before: [Files as Ropes and Trees in LayerFS](../files-as-ropes-and-trees-in-layerfs/index.md). The overview of all eight parts is [CAS, CDC and Delta Encoding Together in LayerFS](../cas-cdc-and-delta-together-in-layerfs/index.md).

This page follows the four parts in colour: how a piece is named, where its name is kept, and how a read proves it got the right bytes back.

### Four parts pass one name

- **Namer** names each piece by the hash of its bytes.
- **Index** remembers every name and where it lives.
- **Packs** are append-only files that hold the records.
- **Reader** rebuilds bytes and checks the name.

Press Play, or Step, and follow the label of the study plan from the moment it is saved to the moment it is read back. Each step is one message: the part that speaks is in amber, with its words in a bubble, and the part it speaks to has a dashed dark outline. A failed check turns red.

![Four stations, Namer, Index, Packs and Reader, one per row, with what each knows beside it. Namer: label 92c94fcb, from 18 + 2,167 = 2,185 bytes hashed. Index: 92c94fcb lives in pack 3, record 7. Packs: record 7, 75 bytes, changes against cec1d99a. The Reader, speaking: base rebuilt, hash cec1d99a checks; the changes applied and the header and kind marker put back give 2,167 bytes with hash 92c94fcb, which matches.](assets/stations.svg)

Then try the choices. **Box** keeps the plan in 2,145, 260 or 75 bytes; the label stays 92c94fcb. **Filed as** a chunk of a bigger file, the same bytes get another label, 15790292 (imagine these bytes cut from a larger file: on its own, a file this small is kept whole). **Damaged** flips one byte of the stored record, and the Reader refuses the read: the rebuilt bytes no longer hash to the label, or a compressed record no longer unpacks.

Where the other byte counts come from: the Namer writes the 2,144-byte file out with a 13-byte header and a 10-byte kind marker in front, 2,167 bytes, and hashes them after the 18-byte fixed tag, 18 + 2,167 = 2,185 bytes in all. A record keeps only the file's own bytes plus 1 byte saying how they are kept, so the raw record is 2,145 bytes. As a chunk, the marker is 8 bytes (2,165 written out, 2,183 hashed) and the record also notes the length in 4 bytes (2,149).

Note when the Index learns the name: not when the Namer computes it, but when the whole save is published, at its end, after the records are sealed in packs. Until then, a second copy of the same piece in the same save is caught by comparing it with the save's own batch.

The Reader never trusts the Packs or the Index. It trusts one thing: the label it was asked for. That is why the box can be anything.

**LayerFS calls it:** the label is the *ObjectId*, a piece is a *canonical object*, the box is a *record* (stored raw, compressed alone, or as a *prefix delta* against a base), and the Index is a table of where each object lives (*object_location*, in SQLite).

### What goes into the label

The Namer does not hash the file's bytes alone: it hashes a fixed tag, a 13-byte header, a kind marker, then the bytes. Here is a real 23-byte file whose label LayerFS freezes in its tests, so any change to the recipe fails loudly. The header's two lengths count bytes: 37 is everything after that length field, 33 is the kind marker and the file together.

![What the Namer hashes for the 23-byte file "layerfs-stage02-fixture": the fixed tag layerfs/object/v2\0 (18 bytes); a header LFSO, kind 01, and two lengths, 37 bytes after it and 33 bytes of marker and file (13 bytes in all); the kind marker LFS5SML\0 with version 0001, meaning whole file; then the 23 file bytes. BLAKE3 of all of it gives the label 81bb74372b166542. Below, the same 23 bytes with the kind marker LFS4CHK\0, a chunk, give the label fe784f6f.](assets/label.svg)

Each part has a reason:

- **The tag** keeps these labels apart from every other use of the hash, and its "v2" leaves room for a future format.
- **The kind marker** is inside what is hashed, so the same bytes filed as a whole file and as a chunk are two different things with two labels.
- **The lengths** say exactly where the contents end, so nothing can hide after them.

There is exactly one way to write a piece out: padding, an unknown kind or a trailing byte is refused, never repaired. Otherwise one value could be written two ways, get two labels, and be stored twice without anyone noticing. Two different pieces sharing a label by accident is as unlikely as the [birthday bound](../cryptographic-hash-functions/index.md#birthday-bound) says for 256 bits: negligible.

**LayerFS calls it:** the label is $\operatorname{BLAKE3}(\texttt{layerfs/object/v2\textbackslash 0} \,\Vert\, c)$, 32 bytes, where $c$ is the *canonical bytes*; the header is the *envelope*; the kind is the *role*; and refusing every other spelling is *strict decoding*.

### The box can change, the label cannot

Once the Namer has a label, the Encoder chooses a box: raw, compressed, or changes against an older piece the Base finder suggested. The Packs keep the record, and when the save is published the Index records its place: which pack, which record, what kind, how long. None of this is hashed; a record does not even keep the header, which the Reader writes back each time. The Base finder's suggestions travel beside a piece in the same way, outside its label: they can change the box, never the name.

When a record holds changes, its base may itself be changes against an older base. The Reader walks that chain down to a record that stands alone, then rebuilds upward, checking each piece's label on the way. Left alone, a file saved a thousand times would make every read rebuild a thousand records, so LayerFS caps the chain: at most 16 steps and 512 KiB of rebuilt bytes for whole files, and 8 steps and 256 KiB for chunks. The cap counts bytes as well as steps because a few large steps cost a read as much as many small ones. When a chain is full, the next changes start again from the chain's oldest piece ([chain cost](../delta-encoding/index.md#chain-cost); the measured price is under Cost).

The other side of the trade is at saving time. When a label is already in the Index with the same kind and length, LayerFS keeps the stored copy without reading it back; the next read will check it anyway.

**LayerFS calls it:** the suggestions are *advisory predecessors*, at most four per piece; the Index's rows are insert-only, written when the save is *published*.

### Same bytes, two labels

A file is more than one piece: a large file is a tree of pieces, and its label is the label of the tree's top ([Merkle trees](../merkle-trees/index.md#root-authenticates)). Built from scratch, the same bytes always give the same tree. But an edit keeps the untouched pieces and cuts only the new bytes, so a file changed and then changed back can hold the same bytes in a differently shaped tree.

This happened to a 234,915-byte file in LayerFS's own testing: it was overwritten, then given its old bytes back, and its two versions had the labels ee055170 and 40ba3671. A diff reported a change that was not there.

![Two trees over the same bytes. Version 1, label ee055170, has pieces a, b, c, d. Version 2, edited and put back, label 40ba3671, has pieces a, b, c1, c2, d, where c1 and c2 together hold the bytes of c. Below, the comparison skips a, b and d, which both versions take from the same stored piece, and compares only the bytes under c: equal.](assets/same-bytes.svg)

So equal labels mean equal bytes, filed the same way; different labels prove nothing. To ask "same content?", LayerFS compares: equal labels, yes; different lengths, no; otherwise it walks both trees side by side, skips every piece both take from the same place, and compares the remaining bytes 256 KiB at a time. Diffs and merges ask this way.

**LayerFS calls it:** the comparison is *same_file_bytes*.

### Cost

Sizes: a piece of $n$ canonical bytes, $N$ pieces in the Index, a chain of $d$ records of $n_1, \dots, n_d$ bytes, the cutoff $T$ (128 KiB by default), two files of $L$ bytes. Fixed per piece: a 13-byte header plus a 10-byte (whole file) or 8-byte (chunk) kind marker, a 32-byte label, 32 more when a record names its base.

| Operation | Time | Space | Case |
| --- | --- | --- | --- |
| Name a piece (Namer) | $O(n)$ | $O(n)$; the hash itself keeps $O(\log n)$ | worst |
| Check the header | $O(1)$, no copy | $O(1)$ | worst |
| Save a label already stored | $O(\log N)$ [B-tree](../b-trees/index.md) lookup, no read-back | $O(1)$ | worst |
| Save a new piece | $O(\log N + n)$, plus choosing the box | $O(n)$ | worst |
| Read a raw or compressed record | $O(\log N + n)$ | $O(n)$ | worst |
| Read through a chain | $O(d \log N + \sum n_i)$, $\sum n_i \le 4T$ (whole files) or $2T$ (chunks) | $O(\sum n_i)$ at most | worst |
| Same content? | $O(1)$ for equal labels, else $O(L)$ less shared pieces | 256 KiB per side | worst |

**Takeaway:** a label costs one pass over the bytes, on save and on every read; boxes kept as changes make reads walk a chain, and LayerFS caps that walk in bytes, not only in steps.

Measured by LayerFS:

- Starting the next changes from a full chain's oldest piece, instead of storing the piece alone, cut the pack bytes of an offline test from 2,585,612 to 1,201,562 (−53.5 %), and made reads rebuild more bytes:

![Two bars: bytes one read rebuilds, on average. Storing the piece alone when the chain is full: 212,662 bytes. Starting the changes from the chain's oldest piece: 260,555 bytes, 22.5 % more. The largest read, 520,575 bytes, stays under the 524,288-byte cap.](assets/chain.svg)

- Reading back every reused piece at save time, before LayerFS trusted the label, cost 50,183 read-backs and 396 MB read in one profiled run.

The figure script, a model and not LayerFS, takes 0.05 s of CPU and about 19 MB of peak memory.

In practice the hash is not what a read waits for: it waits for the Index lookup and the pack fetch of each record in its chain.

### Where the numbers come from

- **LayerFS version.** LayerFS 2.0, `origin/layerfs_v2_0_0` at `04e55a7f4c`. The research notes this page started from read `8cfb6e2734`; between the two, the header, the label, the frozen test labels and the same-content comparison are unchanged. The newer head adds a Store compaction that may copy records into new packs (the box moves, the label does not) and an optional memo that lets a metadata read stop at a piece it already checked.
- **The label recipe** is in `core/crates/layerfs-content/src/object/codec.rs` and `object/id.rs`; the boxes in `docs/architecture/core/physical-storage/encoding.md`; the comparison in `src/compare/bytes.rs`. The 23-byte example and its label `81bb7437…` are frozen in `tests/object_identity.rs` [constant]; its chunk label `fe784f6f…` is computed by the figure script only.
- **The 234,915-byte file** is finding F-073 of LayerFS issue #352 (`core/docs/issues/352/RESULTS.md` at `97a48a646b`).
- **When the Index learns a name**: `core/crates/layerfs-storage/src/save/wave.rs` and `save/publication.rs`, as summarized in LayerFS's storage research notes (§3, §7: records are sealed into packs before the publication step; the Index's rows are insert-only and written when the save publishes; a repeat inside one save is compared with the save's own batch).
- **Chain reads** [measured] (the bars, and the pack bytes 2,585,612 → 1,201,562): layerfs-project#89, commit `27f72e3823`, its offline M03 diagnostic, as summarized in LayerFS's storage research notes (§8.2 and the table of changes). The read-back counts below are quoted without their wall times, which are a profile, not a LayerFS speed claim.
- **Read-back at save** [measured]: the message of commit `abc3eb7721`, pnpm-first run s689; one profile, not a speed claim.
- **The pictures** come from `tools/figures/canonical-identity-in-layerfs.py` (the animation's last step is `stations.svg`): a pure-Python BLAKE3 that reproduces LayerFS's frozen labels, and zstd at level 3 from Python 3.14.3's `compression.zstd` (zstd 1.5.7), so a frame may differ from LayerFS's by a few bytes [illustrative]. The study plan, the pack and record numbers, and the pieces a to d in the two trees are made up; the two labels over them are the real file's. Run on an Apple M3 Max, macOS 26.4.1.

### References

1. Jack O'Connor, Jean-Philippe Aumasson, Samuel Neves and Zooko Wilcox-O'Hearn. *BLAKE3: one function, fast everywhere*. Specification, 2020. [github.com/BLAKE3-team/BLAKE3-specs](https://github.com/BLAKE3-team/BLAKE3-specs/blob/master/blake3.pdf)
2. Yann Collet and Murray Kucherawy. *Zstandard Compression and the 'application/zstd' Media Type*. RFC 8878, 2021. [doi:10.17487/RFC8878](https://doi.org/10.17487/RFC8878)
3. Git. *Git pack format*: the same split between an object's hash and how a pack stores it. [git-scm.com/docs/pack-format](https://git-scm.com/docs/pack-format)

### Where it is used

- [Files as Ropes and Trees in LayerFS](../files-as-ropes-and-trees-in-layerfs/index.md): the File tree's pieces are named by these labels, and its edits are why equal bytes can have two labels.
- [CAS, CDC and Delta Encoding Together in LayerFS](../cas-cdc-and-delta-together-in-layerfs/index.md): the Encoder picks the box for a piece whose label is already fixed.
<!-- recovered:end -->

## Items to Recheck

- Written by an agent and redesigned after the author's "not intuitive enough" review; the author has not read this version.
- Checked against `04e55a7f4c`: the envelope, ID, fixtures and `compare/bytes.rs` are unchanged since `8cfb6e2734`. The compaction (`pack/repack.rs`) and the pooled-read chain memo (`encoding/pool/memo.rs`) were read only in the architecture docs.
- The damage outcomes come from the model: a flipped byte in a STORED record gives another hash; in a zstd frame, Python's zstd refuses it (checksum or corruption). Which LayerFS error a damaged frame raises (codec error or `Integrity`) was not traced.
- The picture's sizes come from Python's zstd 1.5.7, not LayerFS's build. The toy file, pack 3 and record 7 are made up.
- The space of a chain read, $O(\sum n_i)$, is an upper bound; whether the resolver frees each base after use was not read.
- The #89 numbers come through the research notes; the issue comment itself was not opened. The notes list the largest read (520,575 B) with #89's read-amplification figures, next to the M03 averages; that it comes from the same run was not checked.
- "The hash is not what a read waits for" is a reading of the design, not a LayerFS measurement.
- The timing of the Index (records sealed first, the Index's rows written at publication) comes from the research notes' reading of `save/wave.rs` and `save/publication.rs`; the code was not reread for this revision. A save may publish in several parts (split before 8,191 rows), which the animation shows as one.
- Reading order of the three storage pages: CAS, CDC and Delta (overview) → Files as Ropes and Trees → this page.
- `map.svg` is written by `tools/figures/layerfs-storage-map.py` (shared by the three LayerFS storage pages); recheck the caption if the map changes.

## Used in / Applications

- [Files as Ropes and Trees in LayerFS](../files-as-ropes-and-trees-in-layerfs/index.md)
- [CAS, CDC and Delta Encoding Together in LayerFS](../cas-cdc-and-delta-together-in-layerfs/index.md)
