---
id: "note-cas-cdc-and-delta-together-in-layerfs"
type: "note"
title: "CAS, CDC and Delta Encoding Together in LayerFS"
primary_topic: "layerfs-storage"
status: "draft"
origin: "new"
tags: []
---

# CAS, CDC and Delta Encoding Together in LayerFS

> What happens inside LayerFS when you save a file: the parts that cut it into pieces, recognize the pieces it already has, and store the rest as small changes, and what each of them saves.

## Prerequisites

- [Content Addressing](../content-addressing/index.md)
- [Content-Defined Chunking](../content-defined-chunking/index.md)
- [Delta Encoding](../delta-encoding/index.md)

## Writing

<!-- recovered:start -->
### Six saves of one notes project

You keep study notes in a small project: one long file of chapters and two short ones. You revise one chapter, nine lines of a 171 KiB file, and press save. A good store should keep about nine lines' worth, not another 171 KiB. Under LayerFS's rules, run here on a model, that save costs 506 bytes. Getting there takes several small parts, each with one job, handing the file along and asking each other short questions.

![The storage machine: six saves of one notes project pass through the Chunker, Namer, Index, Base finder, Encoder and Packs; the end shows every version built from shared stored records and the bytes each mechanism saved.](assets/machine.svg)

Press Play and watch six saves go down one line: First save, Chapter revised, Paragraph added, Saved via temp file + rename (how editors save), Backup copy, and Brand-new file. A piece's tint comes from its bytes, so the same tint means the same bytes, and a piece the Index already knows is easy to spot. A piece that is already stored leaves by the green route and costs nothing; a new piece is underlined, and Δ marks one stored as changes against an older piece. In the totals, solid means bytes stored and pale means bytes saved: green by names, orange by compression, blue by changes. Of 884.2 KiB saved in all, 135.7 KiB is stored, in 25 records. At the end, tap a stored record to see every version that uses it, or a version to see its records. The pieces and byte counts come from a small model that runs LayerFS's own cutting rule and record formats over real edits of this site's notes (see [where the numbers come from](#where-the-numbers-come-from)).

### The parts and what they say

![The eight parts of LayerFS storage as two rows. A save comes in at the File tree and runs right through the Chunker, Namer and Index; a name the Index already knows leaves upward, reused for 0 bytes; a new name turns down to the Base finder and runs left through the Encoder to Packs. Reads go dashed from Packs to the Reader and out as checked bytes. Highlighted here: Chunker, Namer, Index, Base finder, Encoder and Packs.](assets/map.svg)

LayerFS storage, 1 of 3: this page shows all the parts at work. Next, [Files as Ropes and Trees in LayerFS](../files-as-ropes-and-trees-in-layerfs/index.md) opens the File tree, then [Canonical Identity and Physical Representation in LayerFS](../canonical-identity-in-layerfs/index.md) the names and records.

- **File tree** maps a file to its pieces. On a save it hands the new bytes to the Chunker.
- **Chunker** cuts new bytes where the content says. A cut depends only on the few bytes just before it, so after an insert the cuts further on move with their bytes and the pieces there come out the same ([why](../content-defined-chunking/index.md#locality)). A file under 128 KiB is kept as one piece: one small object is cheaper to keep track of than several tiny ones. Larger files are cut into pieces of 8 to 32 KiB.
- **Namer** names each piece by the hash of its bytes, so the same bytes, filed the same way, always get the same name ([content addressing](../content-addressing/index.md)).
- **Index** remembers every name and where it lives. If it knows the name, the piece is already stored and costs nothing: it leaves early. This is asked first because it is the cheapest answer there is. New names are added when the save is published, at its end; a piece repeated within one save is caught by comparing it with the rest of that save.
- **Base finder** suggests an older piece to compare with. It does not search the store; it listens to what the filesystem saw: the old piece at the same place in an edited file, the file that a rename replaced, the file that used to live at the same path. Only a small whole file with none of these gets a fallback search for similar files.
- **Encoder** stores a piece alone or as changes, whichever is smaller. It compresses the piece on its own, then tries exactly once as changes against the suggestion ([delta encoding](../delta-encoding/index.md)), and keeps the changes only if they are strictly smaller. One try, because this runs during every save; strictly, because changes make a later read depend on the base, and a tie would buy that dependence for nothing.
- **Packs** are append-only files that hold the records. A record is added at the end and never rewritten.
- **Reader** rebuilds bytes and checks the name when a file is opened again.

A base can itself be stored as changes, so a read may have to follow a chain. LayerFS caps the chain, so a read stays bounded however long the history; how the Reader walks it, and the caps, are on the [Canonical Identity](../canonical-identity-in-layerfs/index.md) page, and the trade-off is drawn in [chain cost](../delta-encoding/index.md#chain-cost).

<details>
<summary>LayerFS calls it …</summary>

File tree: the file state and its extent tree. Chunker: the frozen FastCDC-style Gear chunker. Namer: the ObjectId, a BLAKE3 hash of the object's canonical bytes. Index: the object locator table in the Store's SQLite database. Base finder: the localized-edit Aligner, rename-over and same-path predecessors, and the similarity index. Encoder: representation selection, with records FULL (zstd), STORED (raw) and PREFIX (zstd with the base as a prefix). Packs: packs. Reader: the chain resolver.

</details>

How a name is framed and checked is in [Canonical Identity and Physical Representation in LayerFS](../canonical-identity-in-layerfs/index.md); how the File tree is shaped, and why an edit touches only a few of its pages, is in [Files as Ropes and Trees in LayerFS](../files-as-ropes-and-trees-in-layerfs/index.md).

### Which part catches which change

Now take the parts away and add them back one at a time. The figure replays the same six saves three times: first with every file kept whole, named by its bytes and compressed; then with the Chunker cutting large files into pieces; then with the Encoder allowed to store changes. Each lens keeps what the one before caught and adds one catch of its own.

![Three lenses on one history: the same six saves stored three ways. Whole files, named and compressed: 224.0 KiB of the 884.2 KiB saved. With pieces: 158.1 KiB. With changes: 135.7 KiB. Backup copy is caught by names; Chapter revised and Paragraph added by pieces and changes; Saved via temp file + rename by changes; Brand-new file by compression only. Compression shrinks what is new; names catch copies, pieces catch unchanged text, changes catch edits.](assets/lenses.svg)

- **Backup copy** (save 5) is caught by names alone. Same bytes, same names: 0 bytes in every lens, whatever the copy is called.
- **Chapter revised** (save 2): kept whole, the edited file costs 54,884 bytes again. Cut into pieces, only the pieces around the edit are new: 14,418. Stored as changes against their old selves, those two pieces take 159 and 347 bytes: 506 in all.
- **Paragraph added** (save 3): 55,069 bytes whole, 6,163 as pieces, 390 as changes. The Chunker's cuts after the insert move with their bytes, so only the piece that grew is new. Cut every 16 KiB instead, the insert would shift every later boundary: 11 of 11 pieces new, against 1 of 10.
- **Saved via temp file + rename** (save 4): the file is 8 KiB, under the 128 KiB cutoff, so it stays one piece and pieces cannot help: 3,300 bytes either way. Editors, git and package managers save like this, writing a new file and renaming it over the old one, so the result looks brand new. Only because the rename was recorded can the Base finder offer the replaced file as a base: 106 bytes.
- **Brand-new file** (save 6) has nothing to reuse and nothing to compare with; only compression helps. Pieces even cost a little here: compressed one by one, they take 65,914 bytes against 55,170 for the whole file at once, about a fifth more, because each piece starts its compression from scratch.

Of the 884.2 KiB saved in all, compression saves the most (488.7 KiB) and names catch the copy (171.5 KiB); pieces then save a net 66.0 KiB more (new text costs a little extra as pieces), and changes 22.3 KiB. Those last two are small in bytes but they are what makes an edit cost about what it changed.

The machine above splits the same 884.2 KiB differently (461.1 KiB already stored, 265.1 KiB saved by compression, 22.3 KiB by changes), because it asks a different question: what happened to each piece on its way through. Here the question is what each part saves when it is added, in order; compression comes first, so it gets credit for bytes that pieces and names would later have caught anyway. Both end at the same 135.7 KiB.

### Cost

Sizes: $n$ bytes saved, $p$ pieces (8 to 32 KiB each, about 16 to 19 KiB on average), $N$ pieces in the store, chain cap $d$, cutoff $T$ = 128 KiB.

| Step | Time | Space | Case |
| --- | --- | --- | --- |
| Cut and name every piece | $O(n)$ | one 32 KiB piece at a time | worst |
| Ask the Index | $p$ lookups, $O(\log N)$ each | $O(1)$ | worst |
| Encode a new piece | one compression, plus at most one try as changes, which reads a chain of $\le d + 1$ records | $O(T)$ | worst |
| Read a piece back | $\le d + 1$ records; $\le 2T$ = 256 KiB rebuilt for a piece, $\le 4T$ = 512 KiB for a whole file | $O(T)$ | worst |

So a save is one pass over the bytes plus, for each new piece only, one extra read and one extra compression; a read is bounded by the cap, not by how much history there is.

**In LayerFS's own benchmarks.** One round of work on LayerFS storage changed only how bases are chosen, not the compression itself. On three ways of saving the same edits (25 files of 16 to 64 KiB, each edited 12 times: rewritten in place, saved by renaming a temporary file over the old one, or saved under a new name each time), the file content it stored fell like this:

![Bytes of file content stored before and after LayerFS's storage round. Rewritten in place: 606,688 before, 436,551 after, 28 percent less. Saved by renaming: 808,429 before, 436,551 after, 46 percent less. A new name each time: 808,429 before, 449,377 after, 44 percent less.](assets/history.svg)

Saving by renaming had cost a third more than editing in place, because each new version was compared with the first version rather than the previous one; once the rename was recorded the two cost the same. Earlier, teaching the Base finder to follow an edit took an insert near the start of a 1 MiB file from 37,029 to 3,941 bytes stored, and recording renames took a replayed git workload from 1,463,988 to 297,095 bytes.

The two halves split cleanly. For the small text files above, pieces are never identical, and changes plus compression shrink what is new 27.5 times. For a 32 MiB file of random bytes edited five times, reuse shrinks it 5.8 times, while changes and compression gain nothing, because random bytes neither compress nor resemble each other.

The model behind the two figures took about 2.2 s of CPU and 29 MB of peak memory to read the texts and store the six saves three ways (905,439 bytes each time) on an Apple M3 Max; it is pure Python, so this is not LayerFS's speed.

In practice file content is not what grows a store most: on a 500-commit history of a 9,404-file project, each commit added 2,990 bytes of packs, 1,957 of them bookkeeping (the File tree, directories and file details) and only 1,033 file content.

### Where the numbers come from

- **The two figures**: `math-zen/tools/figures/cas-cdc-and-delta-together-in-layerfs-machine.py` and `-lenses.py`, over the model in `cas-cdc-and-delta-together-in-layerfs.py`. The model ports LayerFS's frozen Gear chunker (`file/cdc/gear.rs`, 8/16/32 KiB) and uses its 131,072-byte cutoff, its record forms (zstd level 3, a 1 KiB probe for raw storage, 32-byte base name in a PREFIX record) and its rule of one trial kept only if strictly smaller, all read from `origin/layerfs_v2_0_0` at `04e55a7f4c` [constant]. Simplified: the Base finder is "the old piece with the most bytes in common through the edit", or the file a rename replaced; names are SHA-256 of the bytes; File tree pages are not counted. The six saves are real edits of this site's notes, read with `git show` at the commits named in the lenses script (the P vs NP chapters `a282b44` → `ecbc64d` → `8feaa08`, Lagrange multipliers `5594b5c` → `38e2960`). Both scripts regenerate their figure's data and plain picture; the two agree to the byte. Cost measured with `/usr/bin/time -l` over the lenses script, three runs, on macOS 26.4.1, Python 3.14.3.
- **When the Index learns a name**: records are encoded and sealed into packs first; the new locator rows are inserted when the save is published, and a repeat within one save is caught against the save's own batch (`docs/research/paper/notes/C-core-storage.md` §3 and §7, `save/wave.rs`, `save/publication.rs`) [design].
- **Chain caps**: depth 16 for whole files and 8 for pieces, budgets 4 × and 2 × the cutoff; at a cap the base becomes the full record at the root of its chain (layerfs-project#89, `27f72e3823`) [constant].
- **Before and after**: payload bytes of cases Q2, Q3 and Q4 of fs-storage-quick, Phase 0 `b4fa173e40` and final `7691ac20b0` (layerfs-benchmark `e628da3`, `result/2026-11-06/fs-storage-quick/`), the storage round layerfs-project#84 with #88 and #89 [measured, one sample per row, Docker]. "Compared with the first version" is #88's own diagnosis.
- **Edit and rename fixes**: #352 F-005 `48ad603b14` and F-063 `2de43d0a02`, from their commit messages [measured].
- **27.5× and 5.8×**: the "delta + zstd" and "exact dedup" factors of Q2 and Q5 in the final fs-storage-quick report [measured].
- **Per commit**: H01 of fs-storage-history at `7691ac20b0` [measured]. Wall times in these reports are diagnostics and are not quoted.

### Where it is used

- [Files as Ropes and Trees in LayerFS](../files-as-ropes-and-trees-in-layerfs/index.md): the pieces here are the leaves of the File tree, and an edit there is where the Base finder's suggestion comes from.
- [Canonical Identity and Physical Representation in LayerFS](../canonical-identity-in-layerfs/index.md): how a name is framed, why a record can change form without changing its name, and how the Reader walks a chain.
- Packs, Codecs and Prefetching in LayerFS (planned): where the records chosen here are packed and read.
<!-- recovered:end -->

## Items to Recheck

- Written by an agent; the author has not reviewed this version yet. Rewritten on 23 November after "not intuitive enough", and again after "so hard to watch": the two figures were chosen from three competing prototypes.
- The model's chunker is a Python port of `file/cdc/gear.rs`; it was not checked against LayerFS's own output (no test vector with chunk lengths was found, and nothing was run in LayerFS).
- The model's Base finder is a simplification of the Aligner; names are SHA-256, not ObjectIds; zstd is Python's `compression.zstd` (zstd 1.5.7), not LayerFS's pinned build, so record sizes may differ by a few bytes.
- The machine shows one publication per save; a large save can publish in several batches.
- The Index lookup cost assumes the SQLite locator B-tree; the locator cache is ignored.
- Left out: the losing-base backoff (`82d22cdced`, `66b9a73c67`), the incompressibility probe's details, and the similarity index's sizing.
- The before/after percentages are payload only; #84's per-mechanism attributions are inferred on one integrated build, one sample per row, on Docker Desktop.
- "A replayed git workload" paraphrases F-063's "r42 sealed clone, 25 lane steps"; "metadata" in H01 is called "bookkeeping (the File tree, directories and file details)" here.
- Sources read on 2026-11-23: LayerFS `origin/layerfs_v2_0_0` at `04e55a7f4c`, `docs/research/paper/notes/C-core-storage.md` (2026-11-14), the CAS/CDC/delta handbook on 2.0, layerfs-project#88 and #89.

## Used in / Applications

- [Files as Ropes and Trees in LayerFS](../files-as-ropes-and-trees-in-layerfs/index.md)
- [Canonical Identity and Physical Representation in LayerFS](../canonical-identity-in-layerfs/index.md)
- Packs, Codecs and Prefetching in LayerFS

## Topic

[LayerFS, Storage](../../topics/layerfs/index.md)
