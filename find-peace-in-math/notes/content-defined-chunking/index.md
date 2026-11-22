---
id: "note-content-defined-chunking"
type: "note"
title: "Content-Defined Chunking"
primary_topic: "layerfs-storage"
status: "draft"
origin: "new"
tags: []
---

# Content-Defined Chunking

> Where to cut a file into pieces so that an edit changes only the pieces it touches.

## Prerequisites

- [Cryptographic Hashes and Content Addressing](../content-addressing/index.md)
- [Rolling Hashes](../rolling-hashes/index.md)
- [Geometric Waiting Times](../geometric-waiting-times/index.md)
- [Hash Tables and Universal Hashing](../hash-tables-and-universal-hashing/index.md)

## Writing

<!-- recovered:start -->
### What it is

A store cuts each file into chunks and keeps every chunk once, under its [content ID](../content-addressing/index.md). Cut every $L$ bytes, and one byte inserted near the start shifts every later chunk by a byte, so all of them are new.

**Content-defined chunking** (CDC) lets the bytes choose the cuts: cut after any byte where a hash of the last $w$ bytes starts with $k$ zero bits. A cut then travels with the bytes around it, so an edit changes only the chunks it touches. Press Play to insert "calm " into the sentence below one byte at a time, or choose the deletion.

![A sentence after "calm " is inserted, cut two ways. Above, every 8 bytes: seven of eight chunks are new (rust). Below, by content: each cut has its 3-byte window boxed, with a hash starting 000; only the chunk holding "calm content sa" is new, the other seven are reused (green).](assets/resync.svg)

Each cut below is chosen by the boxed window before it. A window away from the edit keeps its bytes and its hash, so its cut stays; only the chunk at the dashed line is new. While "calm" is half typed, a window inside it can briefly hash to 000 and add a cut there.

**On real data.** The corpus is the Markdown and PDF files of the wiki's `archive/ai-study-note/` folder, minus one 34.5 MB PDF, joined in path order: 30 files, 34,101,580 bytes, cut into 4 KiB fixed-size chunks and into 2–16 KiB content-defined chunks (the rule below). *Reused* is the share of the new version's chunks whose SHA-256 was already stored; *new* is the bytes left to store.

| Edit | Fixed: reused | Fixed: new | CDC: reused | CDC: new |
| --- | ---: | ---: | ---: | ---: |
| Insert 1 byte at the start | 0.06 % | 33,282.3 KiB | 99.98 % | 2.0 KiB |
| Insert 64 bytes in the middle | 50.05 % | 16,634.4 KiB | 99.98 % | 14.7 KiB |
| Append 1 KiB at the end | 99.99 % | 3.3 KiB | 99.98 % | 13.4 KiB |

CDC stores exactly one new chunk in every row. Fixed-size chunks lose everything after an insertion (the 5 that survive at the start lie in a repeating 9-byte pattern) and win only when nothing shifts, as in the append, because their changed chunk is smaller.

### Where the cuts fall

The hash is a [rolling hash](../rolling-hashes/index.md#rolling-update) $h_i$ of the window $x_{i-w+1} \cdots x_i$, updated in $O(1)$ as the window slides one byte: a [Rabin fingerprint](../rolling-hashes/index.md#rabin-fingerprints) in LBFS, with a 48-byte window and 13 bits, or a [Gear hash](../rolling-hashes/index.md#gear-window) in FastCDC, with a 64-byte window. Position $i$ is a **candidate** when $k$ chosen bits of $h_i$ are zero:

$$
\text{cut after } x_i \quad \text{when} \quad h_i \mathbin{\&} \mathit{mask} = 0,
$$

where $\mathit{mask}$ has $k$ bits set. The plain rule cuts at every candidate. In practice two bounds are added: no cut within $m$ bytes of the last one, and a forced cut once a chunk reaches $M$ bytes.

<a id="chunk-length"></a>
**Chunk length:** each position is a candidate with probability $2^{-k}$, so chunk lengths follow the [geometric law](../geometric-waiting-times/index.md#geometric-law) with mean $2^k$, as LBFS notes for random data (§3.1.1). A minimum and a maximum trim the two extremes: the mean becomes the [truncated mean](../geometric-waiting-times/index.md#truncated-mean) $m + (2^k - 1)\big(1 - (1 - 2^{-k})^{M-m}\big)$, and a share $(1 - 2^{-k})^{M-m}$ of the cuts is forced at $M$.

On the corpus, with a 64-bit Gear hash, $k = 12$ (mean $2^{12} = 4096$), $m = 2$ KiB and $M = 16$ KiB:

![Histogram of the 5,698 chunk lengths in 1 KiB bins: none below 2 KiB, bars following the curve of the law, and a separate bar of forced cuts at 16 KiB.](assets/lengths-bounded.svg)

| 2–16 KiB chunks | Measured | Law |
| --- | ---: | ---: |
| Mean | 5,982.6 | 6,019.4 |
| Median | 4,863 | 4,886 |
| Cut forced at 16 KiB | 3.1 % | 3.0 % |

**Data that is not random.** A stretch that repeats with a short period has few distinct windows, so it gets no cut (only the maximum cuts it) or a cut every period (only the minimum stops it). Without bounds the corpus's longest chunk, 62,071 bytes, holds an 8,490-byte run of a 9-byte pattern; the geometric law expects 0.0022 chunks that long among all 8,436.

### Why an edit costs one chunk

<a id="locality"></a>
**Locality:** a cut decision depends only on the last $w$ bytes, so the only decisions an edit can change are those whose window touches it: inside the edited bytes and in the $w - 1$ bytes after them, the dashed line in the picture. A chunk that lies wholly before the edit, or wholly after that zone, keeps its bytes and its ID (Muthitacharoen, Chen and Mazières 2001, §3.1.1).

An edit that replaces $e$ bytes by $e'$ has a zone of $\max(e, e') + w - 1$ bytes, so it loses about $1 + (\max(e, e') + w - 1)/2^k$ chunks: one, for a short edit. With a minimum the next cut also depends on the last one, so the versions can disagree for a chunk or two past the zone; every edit in the table above still lost exactly one chunk.

### Cost

Sizes: $n$ bytes of input, window $w$, mean chunk $2^k$, fixed chunk size $L$, maximum chunk $M$, an edit of $e$ bytes, $N$ chunks in the store.

| Operation | Time | Space | Case |
| --- | --- | --- | --- |
| Chunk $n$ bytes, hash rolled | $O(n)$ | $O(1)$ Gear, $O(w)$ Rabin, $+\,O(M)$ | worst |
| Chunk $n$ bytes, each window recomputed | $O(n w)$ | $O(w)$ | worst |
| Fixed-size chunking | $O(n/L)$ cuts | $O(L)$ | worst |
| Content ID of every chunk | $O(n)$ | $O(1)$ beyond the chunk | worst |
| Look up one chunk | $O(1)$ [hash table](../hash-tables-and-universal-hashing/index.md); $O(\log N)$ B-tree | — | expected; worst |
| Chunk index | — | $O(N)$, $N \approx n / 2^k$ | expected |
| Re-chunk after an edit, locally | $O(e + w + 2^k)$ | $O(M)$ | expected |

Rabin keeps the window to remove the byte that leaves; Gear does not. Halving the mean chunk size doubles the index and roughly halves the bytes an edit stores.

Measured by `tools/figures/content-defined-chunking-cost.py`: a plain C chunker with the same Gear table and 2–16 KiB rule (Apple clang 16.0.0, `-O2`; Apple M3 Max, macOS 26.4.1) over the 34,101,580-byte corpus, giving the same 5,699 chunks as the Python one. CPU time is the median of 3 runs, without reading the file; peak RSS is the whole process.

| Operation (C) | CPU time | Throughput | Peak RSS |
| --- | ---: | ---: | ---: |
| Gear chunking, hash rolled (O(1) per byte) | 0.029 s | 1,177.4 MB/s | 33.9 MiB |
| Gear chunking, each window recomputed (O(w) per byte) | 1.262 s | 27.0 MB/s | 33.9 MiB |
| Gear chunking, rolled, + SHA-256 of every chunk | 0.047 s | 719.3 MB/s | 33.9 MiB |

Rolling is about 43 times faster than recomputing each window; SHA-256 adds 0.018 s. The 33.9 MiB is mostly the 32.5 MiB corpus in memory. FastCDC's skipping of the first $m$ bytes of each chunk is not in this loop.

In practice chunking and hashing are not the bottleneck: a store waits on reading the input and on an index lookup and write per chunk, which become random disk reads once the index outgrows RAM.

### In LayerFS

From the CAS, CDC and Delta Encoding Handbook and the chunker `layerfs-content/src/file/cdc/gear.rs`:

- **When it runs.** Files of at least 128 KiB (the default cutoff) are chunked; smaller ones are stored whole.
- **The profile.** A Gear hash advanced two bytes at a time: no cut in the first 8 KiB, a 16-bit mask up to 16 KiB, a 12-bit mask after it, a forced cut at 32 KiB. This is FastCDC's normalized chunking, which pulls lengths towards the target. The profile is frozen; chunks are identified by BLAKE3.
- **No promise.** After an insertion later chunks *can* be reused, with no promise of immediate resynchronization: the bounded case above.
- **Localized edits.** An edit keeps the untouched extents and chunks only the replacement bytes, so the same bytes built from scratch may be cut differently.

### References

- Michael O. Rabin. *Fingerprinting by Random Polynomials*. Technical Report TR-15-81, Center for Research in Computing Technology, Harvard University, 1981. [Scanned copy (PDF)](http://www.xmailserver.org/rabin.pdf).
- Athicha Muthitacharoen, Benjie Chen and David Mazières. A Low-Bandwidth Network File System. *Proceedings of the 18th ACM Symposium on Operating Systems Principles (SOSP '01)*, pages 174–187, 2001. [doi:10.1145/502034.502052](https://doi.org/10.1145/502034.502052), [PDF](https://pdos.csail.mit.edu/papers/lbfs:sosp01/lbfs.pdf).
- Wen Xia, Yukun Zhou, Hong Jiang, Dan Feng, Yu Hua, Yuchong Hu, Qing Liu and Yucheng Zhang. FastCDC: a Fast and Efficient Content-Defined Chunking Approach for Data Deduplication. *2016 USENIX Annual Technical Conference (USENIX ATC 16)*, pages 101–114. [Paper page](https://www.usenix.org/conference/atc16/technical-sessions/presentation/xia), [PDF](https://files.usenix.org/s3fs-public/cdn/atc16-paper-xia.pdf).

### Where it is used

- [Delta Encoding, What it saves, compared with CAS and CDC](../delta-encoding/index.md#what-it-saves-compared-with-cas-and-cdc): CDC beside whole-object CAS and deltas for the same edits.
- CAS, CDC and Delta Encoding Together in LayerFS (planned): how the chunks are stored.
- Files as Ropes and Trees in LayerFS (planned): the chunks become the leaves of a file's mapping tree.
- A Low-Bandwidth Network File System and FastCDC (planned paper readings).
<!-- recovered:end -->

## Items to Recheck

- Written by an agent; the author has not reviewed this version yet.
- The Rabin report is linked through a third-party scanned copy (xmailserver.org); no official Harvard copy was found.
- The tables come from `tools/figures/content-defined-chunking-stats.py` and `content-defined-chunking-cost.py`; rerun them and the figure script if the archive folder or the parameters change. The cost numbers vary by a few percent between runs.
- "Where it is used" names only planned pages; link them once they are published.
