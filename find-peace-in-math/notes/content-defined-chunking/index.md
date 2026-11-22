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

## Writing

<!-- recovered:start -->
### What it is

A file is a string of bytes $x = x_1 x_2 \cdots x_n$. A **chunking** of $x$ is a list of cut positions

$$
0 = c_0 < c_1 < \cdots < c_r = n,
$$

where a cut at $i$ falls between $x_i$ and $x_{i+1}$, and chunk $j$ is $x_{c_{j-1}+1} \cdots x_{c_j}$. Each chunk is stored under its [content ID](../content-addressing/index.md), so a chunk that is already stored, in this file, an older version or another file, is not stored again. How many chunks survive an edit therefore decides how much a new version costs.

**Fixed-size chunking** cuts every $L$ bytes, $c_j = jL$. It fails on the most common edit. Insert $\delta$ bytes at position $a$, with $0 < \delta < L$. Every chunk of the new file that starts after $a$ is the old bytes shifted by $\delta$:

$$
x'_{(j-1)L+1} \cdots x'_{jL} \;=\; x_{(j-1)L+1-\delta} \cdots x_{jL-\delta},
$$

which straddles an old cut, and equals an old chunk only by coincidence. One byte inserted near the start makes almost the whole file new. This is the **boundary-shift problem**.

**Content-defined chunking** (CDC) lets the bytes choose the cuts. A rolling hash $h_i$ is computed at every position from a window of the last $w$ bytes, $h_i = H(x_{i-w+1} \cdots x_i)$, and $i$ is a **candidate** when $k$ chosen bits of $h_i$ are all zero:

$$
C(x) = \{\, i : h_i \mathbin{\&} M = 0 \,\},
$$

where the mask $M$ has $k$ bits set.

The **plain rule** cuts at every candidate, and at $n$. Since a candidate depends only on the $w$ bytes before it, the cuts move with the content: shift the content and the cuts shift with it.

Two [rolling hashes](../rolling-hashes/index.md) are in common use; both update $h_i$ from $h_{i-1}$ in constant time.

- **Rabin fingerprint.** Read the window as a polynomial over $\mathrm{GF}(2)$ (each byte supplies 8 coefficients) and reduce it modulo an irreducible polynomial $P(t)$ chosen at random. Sliding the window multiplies by $t^8$, removes the term of the byte that leaves and adds the byte that enters, all modulo $P$. The Low-Bandwidth Network File System uses a 48-byte window and cuts where the low 13 bits of the fingerprint equal a fixed value: chunks of 8 KiB on average.
- **Gear hash.** Take a table $G$ of 256 random 64-bit numbers, one per byte value, and roll by a shift and an add:

  $$
  \begin{gathered}
  h_i = (h_{i-1} \ll 1) + G[x_i] \bmod 2^{64}, \\
  \text{so} \quad h_i = \sum_{j=0}^{63} 2^j\, G[x_{i-j}] \bmod 2^{64}.
  \end{gathered}
  $$

  A byte is shifted out after 64 more, so the window is $w = 64$ and nothing has to be subtracted. Bit $b$ of $h_i$ depends only on the last $b+1$ bytes, so the mask bits are taken from the high end. FastCDC builds on this hash.

In practice the rule gets two bounds: no cut within $m$ bytes of the previous one, and a forced cut after $M$ bytes. From a cut $c_j$, the next cut is

$$
\begin{gathered}
c_{j+1} = \min\big(c^*,\; c_j + M,\; n\big), \\
c^* = \min\{\, i \in C(x) : i \ge c_j + m \,\}.
\end{gathered}
$$

The plain rule is the case $m = 1$, $M = \infty$.

### Chunk lengths are geometric

> <a id="chunk-length"></a>
> **Chunk length:** if the masked bits $h_i \mathbin{\&} M$ behave like independent uniform random bits, each position is a candidate with probability $p = 2^{-k}$, and under the plain rule the length $L$ of a chunk is geometric,
>
> $$
> \begin{gathered}
> \Pr[L = \ell] = (1-p)^{\ell-1}\, p, \\
> \mathbb{E}[L] = 2^k, \qquad \operatorname{sd}(L) = \sqrt{1-p}\; 2^k.
> \end{gathered}
> $$
>
> With a minimum $m$ and a maximum $M$, $\mathbb{E}[L] = m + \frac{1-p}{p}\big(1 - (1-p)^{M-m}\big)$, and a share $(1-p)^{M-m}$ of the cuts is forced at $M$.

**Why.** A chunk ends at the first candidate after its start, so its length is the waiting time for a coin that lands heads with probability $2^{-k}$, which is the standard [geometric law](../geometric-waiting-times/index.md#geometric-law); LBFS states the mean $2^{13}$ for its 13-bit rule "assuming random data" (Muthitacharoen, Chen and Mazières 2001, §3.1.1). With bounds, the first $m - 1$ positions are skipped and the wait is cut off at $M$, which gives the [truncated mean](../geometric-waiting-times/index.md#truncated-mean) above; the table below checks it against real data.

The mask sets the mean, $2^k$, but the plain rule has a spread as large as the mean: many tiny chunks and a long tail. The minimum removes the tiny ones and adds about $m$ to the mean; the maximum caps the tail at the price of a spike of forced cuts with mass $(1-p)^{M-m} \approx e^{-(M-m)/2^k}$, and a forced cut is placed by position, not by content.

The model is tested on real data: every Markdown and PDF file in the wiki's `archive/ai-study-note/` folder, except the one 34.5 MB PDF, joined in path order into one stream of 30 files (10 Markdown, 20 PDF) and 34,101,580 bytes. The hash is a 64-bit Gear hash with the top $k = 12$ bits as the mask, so $2^k = 4096$. The stream has 8,436 candidates, one in 4,042.4 bytes against one in 4,096 in theory. The last chunk, cut by the end of the stream, is left out.

![Histogram of the 8,436 chunk lengths of the plain rule, in bins of 1 KiB from 0 to 24 KiB, with the expected count of the geometric law drawn as a curve. The bars fall from about 1,800 in the first bin and follow the curve closely.](assets/lengths.svg)
![Histogram of the 5,698 chunk lengths with a 2 KiB minimum and a 16 KiB maximum. Nothing is shorter than 2 KiB, the bars fall along the curve of the law from there, and a separate bar at 16 KiB counts the cuts forced by the maximum.](assets/lengths-bounded.svg)

| | Plain rule | Law | 2–16 KiB | Law |
| --- | ---: | ---: | ---: | ---: |
| Chunks | 8,436 | | 5,698 | |
| Mean | 4,040.9 | 4,096 | 5,982.6 | 6,019.4 |
| Standard deviation | 4,137.7 | 4,095.5 | 3,627.8 | 3,635.1 |
| Smallest | 2 | 1 | 2,048 | 2,048 |
| 10th percentile | 433 | 432 | 2,436 | 2,479 |
| Median | 2,724 | 2,839 | 4,863 | 4,886 |
| 90th percentile | 9,245 | 9,431 | 11,327 | 11,478 |
| 99th percentile | 18,508 | 18,861 | 16,384 | 16,384 |
| Largest | 62,071 | ∞ | 16,384 | 16,384 |
| Cut forced at 16 KiB | | | 3.1 % | 3.0 % |

The columns *Plain rule* and *2–16 KiB* are measured, each followed by its law from the statement above. Lengths are in bytes; a percentile is the smallest length with at least that share of chunks at or below it. The independence in the model is not literally true, since neighbouring windows share bytes, but the measured law matches the geometric one closely.

### An edit moves only nearby cuts

The picture shows a sentence of 54 bytes cut two ways, into fixed-size chunks of 8 bytes and by content, with a toy hash of the last 3 bytes that makes a candidate with probability $1/8$. Press Play to insert "calm " one byte at a time, or choose the deletion. After each byte both strips are cut again from scratch, and a chunk is green when exactly these bytes were already a chunk before the edit.

![A sentence of 54 bytes after "calm " has been inserted before the word "content", shown as two strips of cells, three lines each. Above, cut every 8 bytes: only the first chunk, which lies before the edit, is green; the other seven are rust, new. Below, cut by content: the chunk that now holds "calm content sa" is rust and the other seven chunks are green, reused, with the same cuts as before the edit. A dashed line marks the inserted bytes and the two bytes after them.](assets/resync.svg)

> <a id="locality"></a>
> **Locality:** let $x = A\,E\,B$ and $x' = A\,E'\,B$, where the edit replaces $E$ by $E'$ (an insertion has $E$ empty, a deletion $E'$ empty), with $|A| = a$, $|E| = e$ and $\delta = |E'| - |E|$. Under the plain rule with window $w$,
>
> $$
> \begin{aligned}
> i \in C(x) &\Leftrightarrow i \in C(x') \;\; (i \le a) \\
> i \in C(x) &\Leftrightarrow i + \delta \in C(x') \;\; (i \ge a + e + w)
> \end{aligned}
> $$
>
> So every chunk of $x$ is a chunk of $x'$, with the same ID, unless it meets the zone of positions $a < i < a + e + w$: the edited bytes and the $w - 1$ bytes after them.

**Why.** Whether $i$ is a candidate is decided by the $w$ bytes before it alone, so a window that lies wholly before the edit, or wholly after the edit and its next $w - 1$ bytes, sees the same bytes as before (shifted by $\delta$ in the second case) and makes the same decision. A chunk whose two ends are such decisions, with none in between, therefore reappears byte for byte with the same ID; this is the argument of LBFS (Muthitacharoen, Chen and Mazières 2001, §3.1.1 and Figure 1).

An edit costs the chunks that meet a zone of $e + w - 1$ bytes. On average about $(e + w - 1)/2^k$ cuts lie inside the zone, so an edit much shorter than a chunk loses one chunk, or two when it falls near a cut, wherever it is in the file. Fixed-size chunking loses every chunk after the edit.

The same corpus, edited five ways. Fixed-size chunks are 4 KiB; content-defined chunks use the same hash with a 2 KiB minimum and a 16 KiB maximum. In each pair of columns, *reused* is the share of the new version's chunks that are reused and *new* is the bytes that have to be stored. A chunk is reused when its SHA-256 is among the chunks of the stream before the edit; the new bytes are those of the distinct chunks that are not. The middle is byte 17,050,790, and the paragraph, the longest in `generative-paper.md`, starts at byte 21,179,781 and is rewritten as the same words in reverse order.

| Edit | Fixed: reused | Fixed: new | CDC: reused | CDC: new |
| --- | ---: | ---: | ---: | ---: |
| Insert 1 byte at the start | 0.06 % | 33,282.3 KiB | 99.98 % | 2.0 KiB |
| Insert 64 bytes in the middle | 50.05 % | 16,634.4 KiB | 99.98 % | 14.7 KiB |
| Delete 64 bytes in the middle | 50.05 % | 16,634.3 KiB | 99.98 % | 14.6 KiB |
| Append 1 KiB at the end | 99.99 % | 3.3 KiB | 99.98 % | 13.4 KiB |
| Rewrite a paragraph (2,258 bytes) | 99.98 % | 8.0 KiB | 99.98 % | 11.6 KiB |

Before the edit there are 8,326 fixed-size chunks and 5,699 content-defined ones. In every row exactly one content-defined chunk is new (5,698 of 5,699 reused). The fixed-size chunks lose everything after an insertion or deletion; the 5 chunks that survive the insertion at the start lie in a stretch of one PDF where a 9-byte pattern repeats, so a shifted chunk happens to equal another old one. Where nothing shifts, at the end or in a rewrite of the same length, fixed-size chunks do as well or better, since their changed chunk is the 4 KiB around the edit while a content-defined chunk averages 6 KiB.

**With a minimum and a maximum.** Locality is stated for the plain rule. With a minimum, the next cut depends on where the last one fell, so the two versions can disagree for a while after the zone; they agree again for good at the first candidate past the zone that has no candidate and no forced cut in the $m$ positions before it, which under the model holds for a candidate with probability about $e^{-m/2^k}$ ($0.61$ for $m = 2^{k-1}$). In the table above every edit lost exactly one chunk.

### Cost

Sizes: $n$ bytes of input, window $w$, mask of $k$ bits (mean chunk $2^k$), fixed chunk size $L$, maximum chunk $M$, edit of $e$ bytes, $N$ chunks in the store.

| Operation | Time | Space | Case |
| --- | --- | --- | --- |
| Chunk a stream with a rolling hash | $O(n)$, $O(1)$ per byte | $O(1)$ Gear, $O(w)$ Rabin, $+\,O(M)$ | worst |
| Recompute each window's hash from scratch | $O(n w)$ | $O(w)$ | worst |
| Fixed-size chunking | $O(n/L)$ cuts | $O(L)$ buffer | worst |
| Content ID of every chunk (SHA-256, BLAKE3) | $O(n)$ | $O(1)$ beyond the chunk | worst |
| Dedup lookup of one chunk | $O(1)$ in a hash index; $O(\log N)$ in a B-tree | — | expected; worst |
| Chunk index | — | $O(N)$ entries, $N \approx n / 2^k$ | expected |
| Re-chunk after an edit, locally | $O(e + w + 2^k)$: from the cut before the edit until the cuts agree again | $O(M)$ | expected |
| Re-chunk after an edit, from scratch | $O(n)$ | $O(M)$ | worst |

Rabin keeps the window to remove the byte that leaves it, Gear does not need to, and both hold the current chunk, at most $M$ bytes, to hash it. The mean chunk size $2^k$ is the dial between the last rows: halving it doubles the index, $N \approx n/2^k$ entries of an ID and a location each, while an edit then stores about one chunk, so smaller chunks waste fewer bytes per edit and find more shared content.

Measured CPU time and peak RAM by `tools/figures/content-defined-chunking-cost.py` on an Apple M3 Max (arm64) with macOS 26.4.1, Python 3.14.3, numpy 2.4.3 and Apple clang 16.0.0, over the same 34,101,580-byte corpus. Each row runs in a fresh process; CPU time is the median of 3 runs and covers the operation only; peak RSS is `ru_maxrss` of the whole process (interpreter, numpy and the corpus held in memory), so the first row is the baseline. The C rows are a plain byte-at-a-time Gear chunker the script writes and compiles with `cc -O2`, using the same table and mask; their chunk counts agree with the Python ones. MB/s counts $10^6$ bytes.

| Operation | Bytes | CPU time | Throughput | Peak RSS | Result |
| --- | ---: | ---: | ---: | ---: | ---: |
| Read the corpus only (baseline) | 34,101,580 |  |  | 98.5 MiB | 34,101,580 bytes |
| Fixed-size cuts, 4 KiB (Python) | 34,101,580 | 0.009 s | 3,781.5 MB/s | 141.0 MiB | 8,326 chunks |
| Gear, plain rule (Python + numpy, whole window per position) | 34,101,580 | 1.887 s | 18.1 MB/s | 296.3 MiB | 8,437 chunks |
| Gear, 2–16 KiB (Python + numpy, whole window per position) | 34,101,580 | 1.793 s | 19.0 MB/s | 295.9 MiB | 5,699 chunks |
| Gear rolled one byte at a time (pure Python, first 4 MiB) | 4,194,304 | 0.571 s | 7.3 MB/s | 99.0 MiB | 997 candidates |
| SHA-256 of every 2–16 KiB chunk + hash index (Python, hashlib) | 34,101,580 | 0.022 s | 1,579.7 MB/s | 136.9 MiB | 5,621 distinct IDs |
| Gear, plain rule (C, rolled) | 34,101,580 | 0.081 s | 422.7 MB/s | 33.9 MiB | 8,437 chunks |
| Gear, 2–16 KiB (C, rolled) | 34,101,580 | 0.081 s | 423.5 MB/s | 33.9 MiB | 5,699 chunks |
| Gear, plain rule (C, whole window per position) | 34,101,580 | 1.294 s | 26.4 MB/s | 33.9 MiB | 8,437 chunks |

The Python rows show relative cost, not production speed: the numpy version computes all 64 terms of every window, which is the $O(nw)$ row of the table, and costs about 200 MiB of temporary arrays above the baseline. Compiled, rolling the hash is 16 times faster than recomputing each window (0.081 s against 1.294 s), and the chunker's own state is a few words: the 33.9 MiB is the 32.5 MiB corpus held in memory. This simple C loop tests every byte; FastCDC's skipping of the first $m$ bytes and its other optimizations are not in it, and the numbers vary by a few percent between runs. Hashing the chunks with SHA-256 runs at 1,579.7 MB/s, and the 5,621 distinct IDs among 5,699 chunks show 78 chunks shared inside the corpus itself.

In practice neither chunking nor hashing at hundreds of MB/s or more is the bottleneck: a store is bound by reading the input from disk and by the index lookups and writes for every chunk, which become random disk reads once the index no longer fits in RAM.

### In LayerFS

LayerFS uses content-defined chunking to split large files before content addressing; the CAS, CDC and Delta Encoding Handbook in the LayerFS repository describes it, and the chunker is `layerfs-content/src/file/cdc/gear.rs`.

- **When it runs.** An empty file has its own representation, a file below the cutoff is one whole-file value, and a file at or above it is chunked. The default cutoff is 128 KiB; it is a power of two from 128 KiB to 1 MiB, fixed in the Store's policy.
- **The profile.** A Gear hash advanced two bytes at a time. No boundary is searched in the first 8 KiB of a chunk, a mask of 16 bits is used up to 16 KiB and a mask of 12 bits after it, and a cut is forced at 32 KiB. This is FastCDC's normalized chunking: a harder test below the target and an easier one above it pull lengths towards the target. The hash restarts at every cut and forgets a byte after 64 more.
- **Frozen.** The sizes, the shift, the seed, the masks and the Gear table are hashed into a profile identity. Changing any of them changes every cut, and with it every chunk ID. The Gear value only picks boundaries; chunks are identified by BLAKE3.
- **No promise.** The handbook says that after an insertion later chunks *can* be reused exactly, with no promise of immediate resynchronization, of a fixed number of changed chunks or of a reuse percentage. That is the remark on a minimum and a maximum above: resynchronization is likely, not certain.
- **Localized edits.** An edit to a stored file need not run the chunker over the unchanged bytes: untouched extents are kept, only the replacement bytes are chunked, and the tree is rebuilt around them. The same bytes built from scratch may be cut differently, so the two routes are not promised the same root.

### Remarks

**Choosing $k$.** Smaller chunks find more shared content but cost one index entry and one ID each; the expected size $2^k$ is the dial. LBFS chose 8 KiB, LayerFS 16 KiB as its target.

**Data that is not random.** The model fails on repetitive data. Where the bytes repeat with period $q$, there are only $q$ different windows, so the stretch has either no candidate at all, and only the maximum cuts it, or candidates every $q$ bytes, and only the minimum keeps the chunks from being tiny. The plain rule's two longest chunks in the table, 62,071 and 60,762 bytes, lie in one PDF where a 9-byte pattern repeats for 8,490 and 18,421 bytes; under the geometric law a chunk of 62,071 bytes has probability about $e^{-62070/4096} \approx 3 \times 10^{-7}$. The short end is as predicted: five chunks of 2 bytes and none of 1, where the law expects about four of at most 2 bytes.

**Where the mask sits.** For the Gear hash the window is set by the highest mask bit: bits $0$ to $b$ of $h_i$ depend only on the last $b+1$ bytes. A mask on the low $k$ bits would make the window only $k$ bytes long. FastCDC spreads the mask bits upwards, padding them with zeros, to get a longer window from the same fast hash.

### References

- Michael O. Rabin. *Fingerprinting by Random Polynomials*. Technical Report TR-15-81, Center for Research in Computing Technology, Harvard University, 1981. [Scanned copy (PDF)](http://www.xmailserver.org/rabin.pdf).
- Athicha Muthitacharoen, Benjie Chen and David Mazières. A Low-Bandwidth Network File System. *Proceedings of the 18th ACM Symposium on Operating Systems Principles (SOSP '01)*, pages 174–187, 2001. [doi:10.1145/502034.502052](https://doi.org/10.1145/502034.502052), [PDF](https://pdos.csail.mit.edu/papers/lbfs:sosp01/lbfs.pdf).
- Wen Xia, Yukun Zhou, Hong Jiang, Dan Feng, Yu Hua, Yuchong Hu, Qing Liu and Yucheng Zhang. FastCDC: a Fast and Efficient Content-Defined Chunking Approach for Data Deduplication. *2016 USENIX Annual Technical Conference (USENIX ATC 16)*, pages 101–114. [Paper page](https://www.usenix.org/conference/atc16/technical-sessions/presentation/xia), [PDF](https://files.usenix.org/s3fs-public/cdn/atc16-paper-xia.pdf).

### Where it is used

- [Delta Encoding, What it saves, compared with CAS and CDC](../delta-encoding/index.md#what-it-saves-compared-with-cas-and-cdc): CDC with content addressing is set beside whole-object CAS and deltas for the same edits; it keeps every chunk but the one or two around a small change.
- CAS, CDC and Delta Encoding Together in LayerFS (planned): how chunks from this note are recognized by content ID and stored, alone or against a base.
- Files as Ropes and Trees in LayerFS (planned): the chunks become the leaves of a file's mapping tree.
- A Low-Bandwidth Network File System and FastCDC (planned paper readings): the two systems whose chunking rules are described here.
<!-- recovered:end -->

## Items to Recheck

- Written by an agent; the author has not reviewed this version yet.
- The Rabin report is linked through a third-party scanned copy (xmailserver.org); no official Harvard copy was found.
- The tables come from `tools/figures/content-defined-chunking-stats.py` and `content-defined-chunking-cost.py`; rerun them and the figure script if the archive folder or the parameters change. The cost numbers vary by a few percent between runs.
- "Where it is used" names only planned pages; link them once they are published.
