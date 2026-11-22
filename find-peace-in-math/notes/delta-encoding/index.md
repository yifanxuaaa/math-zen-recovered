---
id: "note-delta-encoding"
type: "note"
title: "Delta Encoding"
primary_topic: "layerfs-storage"
status: "draft"
origin: "new"
tags: []
---

# Delta Encoding

> Storing a new version as copies from an old one plus the new bytes: what that costs in bytes, what it saves next to CAS and CDC, and what a chain of versions costs to read.

## Prerequisites

- [Delta Compression and Block Moves](../delta-compression/index.md)
- [Cryptographic Hashes and Content Addressing](../content-addressing/index.md)

## Writing

<!-- recovered:start -->
### What it is

Store the new version as "copy these ranges of the old version, and write these new bytes".

![The base one fish two fish red fish and the target red fish one fish new fish as strips of bytes. Five instructions rebuild the target: COPY 18,8, INSERT a space, COPY 0,9, INSERT new, COPY 12,5. The ribbons of the first two copies cross because a block moved. The delta is 17 bytes for a 26-byte target.](assets/program.svg)

Press Step to apply it one instruction at a time. The ribbons cross where a block moved, and the base's "two" is never copied, which is how a delta deletes.

The instructions are the [block moves](../delta-compression/index.md#block-moves) of Delta Compression: COPY a range of the base $B$, INSERT new bytes, and the outputs spell the target $T$. Copies may come from any offset, in any order; a line diff copies only in increasing order, so a moved block is deleted and inserted again. A store that holds $B$ keeps (identity of $B$, delta) instead of $T$. An identical $T$ is [content addressing](../content-addressing/index.md)'s job; a delta is for a $T$ that is new but related.

**Size in bytes.** Written out, each instruction is one opcode byte followed by its numbers as variable-length integers, seven bits to a byte, and an INSERT also carries its bytes. So a COPY costs 3 to 7 bytes for files up to 2 MB, however long its range, and an INSERT costs its bytes plus 2 or so. VCDIFF and the other [formats](../delta-compression/index.md#formats-and-tools) work the same way, with shorter codes for common instructions. Let $\lambda$ be the length of the longest number, $\lambda = \lceil \log_{128}(\max(|B|, |T|) + 1) \rceil$.

> <a id="cover-bound"></a>
> **Cover bound:** if $T$ is cut into $c$ ranges of $B$ and $i$ new strings of $e$ bytes in all, then $|\Delta| \le e + c\,(1 + 2\lambda) + i\,(1 + \lambda)$.

Each piece becomes one instruction, and no number in it is longer than $\lambda$ bytes. For the 22,617-byte `math.md` below, $\lambda = 3$, so one 16-byte change (two copies around one insert) is bounded by $16 + 14 + 4 = 34$ bytes, and this page's encoder wrote 27.

So a delta's size follows the edit, not the file: moved blocks cost only their copies, and an unrelated file costs about itself.

### Finding a short delta

Finding the cut is the subject of [Delta Compression](../delta-compression/index.md).

<a id="greedy-cover"></a>
**Greedy cover:** taking the longest match at every point gives the fewest COPY instructions ([Tichy 1984](../delta-compression/index.md#greedy-cover)), though not always the fewest bytes, since a match of a few bytes is cheaper to insert.

The encoder of this page, in `math-zen/tools/figures/delta-encoding-stats.py`, uses a [block-hash index](../delta-compression/index.md#block-hash) of the base with 16-byte blocks (4 in the picture), so it finds every common substring of at least 31 bytes. It checks every delta by applying it; Hunt, Vo and Tichy (1998) compare encoders of this kind on real files. `xdelta3` was not installed, so it is not used.

### What it saves, compared with CAS and CDC

Whole-object CAS reuses only identical objects, [CDC with CAS](../content-defined-chunking/index.md) identical chunks wherever they are, and a delta any range of one chosen base. Each cell: what is reused, then the bytes stored.

| Edit of `math.md` (22,617 bytes) | Whole-object CAS | CDC + CAS | Delta |
| --- | --- | --- | --- |
| Small change: 16 bytes overwritten | nothing: 22,617 | all but two chunks: 3,354 | 2 copies, 16 new bytes: 27 |
| Insert 1,000 bytes in the middle | nothing: 23,617 | the chunks away from it: 4,354 | 2 copies, 1,000 new bytes: 1,012 |
| Append 2,000 bytes | nothing: 24,617 | all but the last chunk: 2,163 | 1 copy, 2,000 new bytes: 2,008 |
| Reorder its 8 blocks of lines | nothing: 22,617 | chunks inside the blocks: 16,939 | 11 copies, 9 new bytes: 67 |
| Rewrite: a different file, 11,862 bytes | nothing: 11,862 | nothing: 11,862 | 730 bytes in short copies, the rest new: 11,364 |
| 15 similar built pages, 1,573,044 bytes | nothing (no two identical): 1,573,044 | shared chunks: 1,531,400 | each against the first: 367,763 |

From `delta-encoding-stats.py`: seeded edits of `math.md` at commit a282b44, and the 15 built note pages of that commit. CDC uses a gear-hash chunker scaled to small files (chunks of 256 to 4,096 bytes, about 1.3 KB on average) and counts new chunk bytes only.

The reorder's blocks of about 2.8 KB are only two or so chunks each, which is why CDC stores most of the file again. For an identical file CAS stores nothing and a delta still a few bytes, so CAS runs first. What the table leaves out: a delta needs a base, found by a similarity search, and reading the target needs that base.

### Chains of deltas

The base may itself be a delta. Let $V_0, \dots, V_n$ be versions, each stored either whole or as a delta against the one before. A **depth cap** $d$ stores $V_j$ whole exactly when $d + 1$ divides $j$, a full copy at regular intervals, so no read applies more than $d$ deltas.

> <a id="chain-cost"></a>
> **Chain cost:** with depth cap $d$, versions of at most $S$ bytes and deltas of at most $\delta$ bytes, $N = \lceil \frac{n+1}{d+1} \rceil$ versions are whole and
>
> $$
> \begin{align*}
> \text{stored} &\le N S + (n + 1 - N)\,\delta \\
> &\approx (n+1)\Big(\delta + \frac{S - \delta}{d + 1}\Big),
> \end{align*}
> $$
>
> and a read of any version applies at most $d$ deltas, fetches at most $S + d\delta$ bytes and rebuilds at most $(d+1)S$ bytes.

A read starts from the whole version at most $d$ steps back, and each delta copies from the version before it, so every step rebuilds a whole version. Raising the cap divides the storage of the whole versions by $d + 1$, while the read work grows linearly in $d$.

![Stored bytes of 17 versions against the depth cap d, measured and by the formula: 380,136 at d = 0, 90,387 at d = 4, 23,641 at d = 16.](assets/chain-stored.svg)
![The worst read against d: bytes rebuilt grow linearly from 22,617 to 380,136, along (d + 1) times the largest version; bytes fetched stay near 23,000.](assets/chain-read.svg)

The figures measure 17 versions of `math.md`, each one random edit after the last (deltas of 64 bytes on average; dashed, the formula). The fetched bytes hardly change; the cost of depth is the rebuilding: at $d = 16$ the last version is read by rebuilding all 17.

### Cost

Sizes as above, with $b$ the block length of the index.

| Operation | Time | Space | Case |
| --- | --- | --- | --- |
| Encode with a block-hash index | $O(\lvert B \rvert + b \lvert T \rvert)$ | $O(\lvert B \rvert / b + \lvert \Delta \rvert)$ | expected |
| Encode, longest match by naive search | $O(\lvert B \rvert \cdot \lvert T \rvert)$ | $O(\lvert \Delta \rvert)$ | worst |
| Apply a delta | $O(\lvert \Delta \rvert + \lvert T \rvert)$ | $O(\lvert T \rvert)$ | worst |
| Read through a chain | $O((d + 1) S)$ | $O(S)$ | worst |
| Try $m$ candidate bases | $m$ encodes | one index | worst |

Applying can stream with $O(1)$ extra space if $B$ can be read at any offset. LayerFS tries one base.

**Measured** by `math-zen/tools/figures/delta-encoding-cost.py` on an Apple M3 Max, macOS 26.4.1, Python 3.14.3, one process per operation: CPU by `time.process_time()`, peak RAM by `ru_maxrss` (in brackets, with only the inputs loaded). Pure Python, so relative cost, not production speed.

| Input | Target | Delta size | Encode CPU | Encode peak RAM | Apply CPU | Apply peak RAM |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| 22 KB | small change | 27 | 3.18 ms | 24.9 MB (24.9) | < 0.01 ms | 24.9 MB (24.9) |
| 22 KB | unrelated | 22,621 | 5.29 ms | 25.0 MB (25.0) | < 0.01 ms | 25.2 MB (25.2) |
| 16 MB | small change | 33 | 2.51 s | 381.8 MB (93.0) | 4.92 ms | 107.3 MB (93.6) |
| 16 MB | unrelated | 16,777,221 | 6.59 s | 368.7 MB (94.2) | 0.83 ms | 111.0 MB (94.1) |

Encoding is the expensive side, and its index takes about 290 MB above the inputs for a 16 MB base; applying is a few large copies. In a store neither dominates: reads through long chains do, each fetching and rebuilding up to $d + 1$ versions from disk.

### How LayerFS uses it

LayerFS uses all three in one save: CDC chooses the pieces, CAS reuses identical ones, and a delta stores a new piece against a related one. From its handbook on CAS, CDC and delta encoding:

- **CAS first:** an object already stored is reused, never delta-encoded.
- **Payload deltas are compression with a prefix:** a PREFIX record holds the base's identity and a Zstandard frame compressed with the base's payload as a prefix, whose matches play the part of COPY, as in LZ77 with the base placed before the target. Only inode metadata has a COPY/INSERT program of the kind on this page.
- **One base, one trial:** a whole file is offered its predecessor or a similar file, a chunk the old chunk at the same byte range, and the PREFIX record is kept only if strictly smaller than the independent one.
- **Chains are capped twice:** by depth (16 for whole files, 8 for chunks by default) and by the bytes a read rebuilds, at most four times the store's chunking cutoff (512 KiB at the default 128 KiB), which bounds the $(d+1)S$ term directly.

So when chunks $[A][B][C][D]$ become $[A][B^*][C][E]$, $A$ and $C$ are reused by CAS, $B^*$ may be a PREFIX record against $B$, and $E$ is stored whole. The planned page "CAS, CDC and Delta Encoding Together in LayerFS" will cover this in full.

### References

1. W. F. Tichy. [The String-to-String Correction Problem with Block Moves](https://doi.org/10.1145/357401.357404). *ACM Transactions on Computer Systems* 2(4), 309–321, 1984.
2. J. J. Hunt, K.-P. Vo and W. F. Tichy. [Delta Algorithms: An Empirical Analysis](https://doi.org/10.1145/279310.279321). *ACM Transactions on Software Engineering and Methodology* 7(2), 192–214, 1998.
3. D. Korn, J. MacDonald, J. Mogul and K. Vo. [The VCDIFF Generic Differencing and Compression Data Format](https://www.rfc-editor.org/rfc/rfc3284). RFC 3284, 2002.

### Where it is used

- CAS, CDC and Delta Encoding Together in LayerFS (planned): how a save combines the three, with the PREFIX records and the chain budgets above.
<!-- recovered:end -->

## Items to Recheck

- Written by an agent; the author has not reviewed this version yet.
- The LayerFS part follows the LayerFS handbook on CAS, CDC and delta encoding (sections 1, 5, 6 and 8, written 2026-10-05); recheck it when that handbook changes.
- The tables come from `math-zen/tools/figures/delta-encoding-stats.py` with its own small encoder and chunker, not from xdelta3 or LayerFS; the CDC parameters are scaled down for 22 KB files.
- The Greedy cover statement is attributed to Tichy (1984) from the paper's abstract as quoted in search results, not from the paper itself.
- The Cost section's timings are one run each on a shared machine; rerunning `delta-encoding-cost.py` gives slightly different times.
