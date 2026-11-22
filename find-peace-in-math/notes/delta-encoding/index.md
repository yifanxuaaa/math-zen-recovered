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

> Storing a new version as instructions that copy ranges of an old one: what such a delta costs, how a short one is found, and what a chain of them costs to read.

## Prerequisites

- [Cryptographic Hashes and Content Addressing](../content-addressing/index.md)
- [Content-Defined Chunking](../content-defined-chunking/index.md)

## Writing

<!-- recovered:start -->
### What it is

Let $B$ (the base) and $T$ (the target) be byte strings, and write $B[o, o + \ell)$ for the $\ell$ bytes of $B$ that start at offset $o$. A **delta** of $T$ against $B$ is a program $\Delta = (\mathrm{op}_1, \dots, \mathrm{op}_m)$ of two kinds of instruction:

- $\mathrm{COPY}(o, \ell)$, with $o + \ell \le |B|$, outputs $B[o, o + \ell)$;
- $\mathrm{INSERT}(s)$, for a nonempty byte string $s$, outputs $s$.

Running the program on $B$ outputs the pieces one after another, and $\Delta$ is a delta of $T$ when that output is $T$:

$$
\mathrm{apply}(B, \Delta) = w_1 w_2 \cdots w_m = T
$$

$$
w_j = \begin{cases} B[o_j, o_j + \ell_j) & \text{for } \mathrm{COPY}(o_j, \ell_j) \\ s_j & \text{for } \mathrm{INSERT}(s_j) \end{cases}
$$

A store that already holds $B$ can keep the pair (identity of $B$, $\Delta$) instead of $T$. Exact duplicates are [content addressing](../content-addressing/index.md)'s job; a delta is for a $T$ that is new but **related** to something stored. The copies may come from any offset, in any order, overlap, and repeat. That is the difference from a line diff, which copies only in increasing order, so a block that moved has to be deleted and inserted again.

The **size** of a delta is the number of bytes it takes when written out. In the format used on this page, an instruction is one byte of opcode followed by its numbers as base-128 variable-length integers, and an INSERT carries its bytes:

$$
\begin{align*}
|\Delta| &= \sum_{\mathrm{COPY}(o, \ell)} \big(1 + L(o) + L(\ell)\big) \\
&+ \sum_{\mathrm{INSERT}(s)} \big(1 + L(|s|) + |s|\big)
\end{align*}
$$

where $L(x) = \max\big(1, \lceil \log_{128}(x + 1) \rceil\big)$ is the number of bytes of $x$ as a base-128 integer.

So a delta costs **the new bytes it carries, plus a few bytes per instruction**; a COPY costs the same however long its range is. VCDIFF (RFC 3284) is the standard format built on the same idea, with ADD, COPY and RUN instructions, the same base-128 integers, and caches that make recent addresses shorter.

![A 26-byte base, one fish two fish red fish, and a 26-byte target, red fish one fish new fish, as strips of bytes. Five instructions rebuild the target: COPY 18,8 takes red fish from the end of the base to the start of the target; INSERT adds a space; COPY 0,9 takes one fish and a space; INSERT adds new; COPY 12,5 takes a space and fish. The ribbons of the first and second copies cross, because a block moved. Copied 22 bytes, inserted 4; the delta is 17 bytes for a 26-byte target.](assets/program.svg)

Press Step to apply the delta one instruction at a time, or Play to run it. The ribbons cross where a block moved. The base's "two" is never copied, which is how a delta deletes, while the " fish" after it is reused for "new fish".

> <a id="cover-bound"></a>
> **Cover bound:** if $T = w_1 \cdots w_m$, where $p$ of the pieces occur in $B$ and the other $q$ are new strings of total length $e$, then $T$ has a delta against $B$ with
>
> $$
> |\Delta| \le e + q\,\big(1 + L(|T|)\big) + p\,\big(1 + 2L(|B|)\big)
> $$

Copy each piece that occurs in $B$ and insert each other piece: every COPY costs at most $1 + 2L(|B|)$ bytes and every INSERT its bytes plus at most $1 + L(|T|)$. On the file of the tables below, $|B| = 22{,}617$ bytes gives $L(|B|) = 3$, so one 16-byte change is bounded by $16 + 4 + 2 \cdot 7 = 34$ bytes, and the encoder of this page wrote 27.

So the size of a delta depends on how $T$ was made from $B$, not on how long $T$ is:

- **$k$ edits** at separate places, each replacing a range of $B$ (possibly empty) by new bytes, $e$ new bytes in all: $T = U_0 N_1 U_1 \cdots N_k U_k$ with each $U_j$ a range of $B$, so $p \le k + 1$, $q \le k$ and $|\Delta| = e + O(k \log |B|)$.
- **Moving blocks:** $T$ made of $m$ blocks of $B$ in another order has $p = m$, $q = e = 0$: a move costs no more than an unchanged range.
- **Nothing in common:** $p = 0$, $q = 1$, $e = |T|$: the delta is $T$ plus $1 + L(|T|)$ bytes, never much worse than storing $T$.

### Finding a short delta

The cover bound is for a cutting of $T$ that is given. An encoder has to find one, and the number of COPY instructions is what it can control.

> <a id="greedy-cover"></a>
> **Greedy cover (Tichy):** suppose every byte of $T$ occurs in $B$. Cut $T$ greedily: from position $0$, take the longest prefix of the rest of $T$ that occurs in $B$, and repeat. No cutting of $T$ into strings that occur in $B$ has fewer pieces.

If another cutting had a cut ahead of the greedy one, the piece ending there would contain a longer prefix at the greedy cut that occurs in $B$, so the greedy cuts are never behind and the greedy reaches the end of $T$ in no more pieces. Tichy (1984) proves this, and [Delta Compression](../delta-compression/index.md#greedy-cover) shows it at work; it gives the fewest COPY instructions, though not always the fewest bytes, since a match of a few bytes is cheaper to insert than to copy.

**A practical encoder** finds long matches with a hash table instead, in the way of Bentley and McIlroy:

- index the blocks of $b$ bytes of $B$ at offsets $0, b, 2b, \dots$ by their contents;
- scan $T$; where its next $b$ bytes equal an indexed block, extend the match forwards and backwards, write the new bytes waiting before it as one INSERT and the match as one COPY; otherwise move one byte on.

Every common substring of length at least $2b - 1$ is found: if it starts at base offset $o$, it contains the indexed block at $q = b \lceil o / b \rceil \le o + b - 1$, which ends at $q + b \le o + 2b - 1$. Shorter matches are missed, which costs little, since a COPY costs $1 + L(o) + L(\ell)$ bytes. The encoder in `math-zen/tools/figures/delta-encoding-stats.py` is this one, with $b = 16$ for the tables (and $b = 4$ for the picture). It checks every delta by applying it. `xdelta3` was not installed, so it is not used.

### What it saves, compared with CAS and CDC

The three ways of storing a new version reuse different things. [Whole-object CAS](../content-addressing/index.md) reuses an object only when it is byte for byte the same. [CDC with CAS](../content-defined-chunking/index.md) splits files at content-defined boundaries and reuses identical chunks, wherever they are. A delta reuses any range of **one chosen base**.

| Edit | Whole-object CAS | CDC + CAS | Delta encoding |
| --- | --- | --- | --- |
| Small change in a big file | nothing; stores the whole file | every chunk but the one or two around the change | two COPYs and the changed bytes |
| Insert in the middle | nothing | the chunks away from the insert; boundaries realign after it | two COPYs and the inserted bytes |
| Append | nothing | every chunk but the last; stores the last chunk again with the new bytes | one COPY and the new bytes |
| Reorder blocks | nothing | chunks inside blocks much longer than a chunk; chunks across each block boundary are new | one COPY per block, no bytes |
| Rewrite everything | nothing | nothing | nothing; the new bytes and a few more |
| Many similar files | only exact duplicates | identical chunks shared among all the files, with no base to choose | only what each file shares with the base chosen for it |

An identical file is the one case where CAS and CDC store nothing and a delta still stores a few bytes, so CAS runs first. The other cost of a delta is not in the table: a read of the target needs the base, which the next section counts.

**Measured.** The base is `find-peace-in-math/archive/ai-study-note/math.md` at commit a282b44 (22,617 bytes); the first five targets are edits generated from it with a seeded random generator, and the last row is the 15 built note pages of the same commit. The CDC column uses a gear-hash chunker scaled to these small files (chunks of at least 256 bytes, about 1.3 KB on average, at most 4,096; the base has 18 chunks) and counts the bytes of chunks not stored before, without the chunk lists. All numbers are from `delta-encoding-stats.py`.

| Edit | What changed | Target bytes | Whole-object CAS stores | CDC + CAS stores | Delta size | Delta / target |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Small change in a big file | 16 bytes overwritten in the middle | 22,617 | 22,617 | 3,354 | 27 | 0.1% |
| Insert in the middle | 1,000 new bytes at the middle | 23,617 | 23,617 | 4,354 | 1,012 | 4.3% |
| Append | 2,000 new bytes at the end | 24,617 | 24,617 | 2,163 | 2,008 | 8.2% |
| Reorder blocks | its 8 blocks of lines permuted | 22,617 | 22,617 | 16,939 | 67 | 0.3% |
| Rewrite everything | a different file, note.md | 11,862 | 11,862 | 11,862 | 11,364 | 95.8% |
| Many similar files | 15 built note pages, each later one against the first | 1,573,044 | 1,573,044 | 1,531,400 | 367,763 | 23.4% |

The deltas follow the cover bound: the small change is 2 COPY and 1 INSERT of 16 bytes, the insert 2 COPY and 1,000 inserted bytes, the append 1 COPY and 2,000 bytes. The reorder took 11 COPY and 2 INSERT of 9 bytes, a little more than the ideal 8 COPY, because the encoder misses matches shorter than $2b - 1$ at the block edges. The blocks there are about 2.8 KB, only two or so chunks each, which is why CDC stores most of the file again. The rewrite still found 730 bytes to copy in 35 short pieces. The built pages range from 3,437 to 376,389 bytes and share only their layout; the delta row stores the first page whole (66,188 bytes) and the other 14 as deltas against it.

**Real versions.** Consecutive versions of files of this site, read from its git history:

| File | Commits | Base bytes | Target bytes | Delta size | Delta / target | COPY / INSERT | Bytes inserted |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Lagrange note (wiki) | c8d8100 → 5594b5c | 8,116 | 8,160 | 75 | 0.9% | 5 / 2 | 50 |
| AGENTS.md | 039e58a → a282b44 | 8,887 | 9,384 | 502 | 5.3% | 2 / 1 | 490 |
| tools/build.mjs | 5594b5c → a282b44 | 35,272 | 35,326 | 61 | 0.2% | 2 / 1 | 49 |
| styles.css | c8d8100 → 5594b5c | 51,437 | 54,313 | 1,657 | 3.1% | 60 / 38 | 1,299 |
| README.md | 75d714d → c8d8100 | 10,248 | 12,791 | 2,893 | 22.6% | 18 / 17 | 2,773 |
| tools/build.mjs | 75d714d → c8d8100 | 30,992 | 35,390 | 5,009 | 14.2% | 76 / 57 | 4,503 |

In every row most of the delta is inserted bytes; the instructions cost the rest.

### Chains of deltas

A delta is read by first reading its base, and the base may itself be a delta. Let $V_0, V_1, \dots, V_n$ be versions, and store each $V_i$ either **whole** or as a delta against $V_{i-1}$. The **depth** of a version is the number of deltas a read applies. A **depth cap** $d$ stores $V_i$ whole exactly when $i$ is a multiple of $d + 1$, a full copy at regular intervals; $d = 0$ stores everything whole.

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

Version $i$ is whole when $d + 1$ divides $i$, so a read starts from a whole version at most $d$ steps back; each delta copies from the version before it, so every step rebuilds a whole version. Raising the cap divides the storage of the whole versions by $d + 1$, flattening out towards $(n+1)\delta$, while the read work grows linearly in $d$, as the two figures show.

![Stored bytes of 17 versions against the depth cap d, measured, with the formula as a dashed curve: from 380,136 bytes at d = 0 to 201,829 at d = 1, 90,387 at d = 4 and 23,641 at d = 16.](assets/chain-stored.svg)
![The worst read against the depth cap d: the bytes rebuilt grow in a straight line from 22,617 at d = 0 to 380,136 at d = 16, along (d + 1) times the largest version, while the bytes fetched stay between 22,617 and 23,641.](assets/chain-read.svg)

**Measured.** 17 versions of `math.md`, each one random edit after the last (a change of 8 to 64 bytes, an insert or a delete of 20 to 200), all stored whole take 380,136 bytes; the versions are 22,223 to 22,617 bytes and the deltas 9 to 212 bytes, 64.0 on average. The dashed curve is the formula with these averages.

| Depth cap d | Stored bytes | Of all-full | Worst read: deltas applied | Worst read: bytes fetched | Worst read: bytes rebuilt | Mean bytes rebuilt |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 0 | 380,136 | 100.0% | 0 | 22,617 | 22,617 | 22,361 |
| 1 | 201,829 | 53.1% | 1 | 22,639 | 45,095 | 32,886 |
| 2 | 134,895 | 35.5% | 2 | 22,648 | 67,403 | 43,433 |
| 4 | 90,387 | 23.8% | 4 | 22,753 | 112,044 | 63,178 |
| 8 | 45,895 | 12.1% | 8 | 23,019 | 201,053 | 106,634 |
| 16 | 23,641 | 6.2% | 16 | 23,641 | 380,136 | 201,247 |

With small deltas the fetched bytes hardly change. The cost of depth is the rebuilding: at $d = 16$ the last version is read by rebuilding all 17.

### Cost

Sizes: $|B|$ and $|T|$ bytes of base and target, $b$ the block length of the index (16 here), $k$ the candidates tried per block (8 here), $|\Delta|$ the delta's size, and for chains $n + 1$ versions of at most $S$ bytes, deltas of at most $\delta$ bytes and depth cap $d$.

| Operation | Time | Space | Case |
| --- | --- | --- | --- |
| Index $B$ | $O(\lvert B \rvert)$ | $O(\lvert B \rvert / b)$ | expected |
| Encode with the index | $O(\lvert B \rvert + b k \lvert T \rvert)$ | index $+ \, O(\lvert \Delta \rvert)$ | expected |
| Encode, naive search | $O(\lvert B \rvert \cdot \lvert T \rvert)$ | $O(\lvert \Delta \rvert)$ | worst |
| Apply $\Delta$ | $O(\lvert \Delta \rvert + \lvert T \rvert)$ | $O(\lvert T \rvert)$ | worst |
| Read at depth $\le d$ | $O((d + 1) S)$ | $O(S)$ | worst |
| Store $n + 1$ versions | | $\approx (n+1)\big(\delta + \frac{S - \delta}{d+1}\big)$ | as stated |
| Choose among $c$ bases | $c$ encodes | one index | worst |

The indexed encoder is expected linear because a hash lookup is expected $O(b)$ and every candidate is extended at most as far as the best one, which the scan then skips; the naive encoder searches all of $B$ for the longest match at each position. Applying can stream its output with $O(1)$ extra space if $B$ can be read at any offset. A read at depth $d$ applies at most $d$ deltas, fetches at most $S + d\delta$ bytes and rebuilds at most $(d+1)S$ ([chain cost](#chain-cost)), holding the previous and the current version. LayerFS tries one base ($c = 1$).

**Measured.** CPU time and peak RAM of this page's encoder and decoder, from `math-zen/tools/figures/delta-encoding-cost.py`, on an Apple M3 Max with macOS 26.4.1 and Python 3.14.3. The inputs are `math.md` (22 KB) and seeded random text of 1 MB and 16 MB, each with two targets: the base with 16 bytes overwritten in the middle, and an unrelated text of the same length. Each operation runs in its own process; CPU time is `time.process_time()` around the operation (repeated until 0.2 s and averaged when faster), and peak RAM is `ru_maxrss`, shown beside the peak with only the inputs loaded. The code is pure Python, so these numbers show relative cost, not the speed of a production delta tool.

| Input | Target | Delta size | Encode CPU | Encode MB/s | Peak RAM | RAM with inputs only |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| 22 KB | small change | 27 | 0.0032 s | 7.0 | 25.2 MB | 25.2 MB |
| 22 KB | unrelated | 22,621 | 0.0053 s | 4.2 | 24.9 MB | 24.8 MB |
| 1 MB | small change | 30 | 0.1524 s | 6.9 | 48.4 MB | 30.6 MB |
| 1 MB | unrelated | 1,048,580 | 0.2825 s | 3.7 | 45.3 MB | 29.1 MB |
| 16 MB | small change | 33 | 2.6186 s | 6.4 | 382.2 MB | 93.1 MB |
| 16 MB | unrelated | 16,777,221 | 6.2219 s | 2.7 | 369.3 MB | 94.3 MB |

| Input | Target | Apply CPU | Apply MB/s | Peak RAM | RAM with inputs only |
| --- | --- | ---: | ---: | ---: | ---: |
| 22 KB | small change | 0.004 ms | 6,052 | 25.0 MB | 25.0 MB |
| 22 KB | unrelated | 0.002 ms | 14,522 | 25.4 MB | 25.4 MB |
| 1 MB | small change | 0.086 ms | 12,228 | 31.4 MB | 28.5 MB |
| 1 MB | unrelated | 0.057 ms | 18,373 | 33.6 MB | 29.5 MB |
| 16 MB | small change | 5.381 ms | 3,117 | 107.0 MB | 93.3 MB |
| 16 MB | unrelated | 1.022 ms | 16,417 | 111.4 MB | 94.6 MB |

Encoding is the expensive side: it is linear in the input, slower when nothing matches (every position is looked up and fails), and its index costs about 290 MB above the inputs for a 16 MB base, about 280 bytes per indexed block in Python. Applying a delta is a few large copies and runs near memory speed. In a store, what dominates is neither: it is reading through long chains, where each read fetches and rebuilds up to $d + 1$ versions from disk, which is why the depth and work budgets exist.

### How LayerFS uses it

LayerFS, the file system of this corner, uses all three mechanisms in one save: CDC chooses the pieces, CAS reuses identical ones, and delta encoding stores a new piece compactly against a related one. From its handbook on CAS, CDC and delta encoding:

- **CAS first.** An object whose canonical bytes are already stored is reused, never delta-encoded.
- **Payload deltas are compression with a prefix.** A new whole-file or chunk payload may be stored as a PREFIX record: the base's identity and a Zstandard frame compressed with the base's raw payload supplied as a prefix. Matches into the prefix play the part of COPY; there is no stored COPY/INSERT program. Other kinds of object (trees, directories, roots) do not use it.
- **One base, one trial.** A whole file is offered a declared predecessor, or failing that a candidate from a bounded index of content signatures. A chunk is offered the base chunk that covers the same byte range, either from an edit of a file the base holds or from a file that an editor saved by writing a new file and renaming it over the old one. The encoder makes one PREFIX trial and keeps it only if the record is strictly smaller than the independent one (compressed, or stored raw); a tie keeps the independent record.
- **Inode metadata** has its own COPY/INSERT program against the previous leaf body, a program of the kind on this page, with a default depth of eight.
- **Chains are capped twice.** By depth, 16 edges for whole files and 8 for chunks by default (configurable from 0 to 50, where 0 turns deltas off), and by work: for a store whose chunking cutoff is $T_c$, the decoded bytes of the base chain plus the target must stay within $4T_c$, and the encoded bytes plus the target within $2T_c$ (512 KiB and 256 KiB at the default 128 KiB cutoff). The first budget bounds the rebuilt bytes of the chain cost directly, instead of through $d$.

Its worked example: a file of chunks $[A][B][C][D]$ becomes $[A][B^*][C][E]$. $A$ and $C$ are reused by CAS, $B^*$ may be stored as a PREFIX record against $B$ if that is smaller, and $E$, with no base offered, is stored independently. The planned page "CAS, CDC and Delta Encoding Together in LayerFS" will cover this in full.

### Remarks

**A delta is compression with a dictionary.** COPY is a back-reference into $B$ and INSERT a literal, as in LZ77 compression with $B$ placed before $T$. That is why LayerFS can make its payload deltas with an ordinary compressor and a prefix. The sizes on this page are of uncompressed instruction streams; VCDIFF allows a second compressor on top, and a compressor would shrink the inserted text as well.

**The base is a choice.** CAS and CDC look up a hash and need no choice. A delta needs a base, and finding a good one among many stored objects is a similarity search; it is also a dependency that the base must stay readable while the delta exists.

**CDC and deltas together.** CDC confines an edit to one or two chunks, and a delta of the changed chunk against the old one stores little more than the edit. Each covers the other's weak rows in the matrix.

### References

1. W. F. Tichy. [The String-to-String Correction Problem with Block Moves](https://doi.org/10.1145/357401.357404). *ACM Transactions on Computer Systems* 2(4), 309–321, 1984.
2. J. J. Hunt, K.-P. Vo and W. F. Tichy. [Delta Algorithms: An Empirical Analysis](https://doi.org/10.1145/279310.279321). *ACM Transactions on Software Engineering and Methodology* 7(2), 192–214, 1998.
3. J. Bentley and D. McIlroy. [Data Compression Using Long Common Strings](https://doi.org/10.1109/DCC.1999.755678). *Proceedings of the Data Compression Conference (DCC '99)*, 287–295, 1999.
4. D. Korn, J. MacDonald, J. Mogul and K. Vo. [The VCDIFF Generic Differencing and Compression Data Format](https://www.rfc-editor.org/rfc/rfc3284). RFC 3284, 2002.

### Where it is used

- CAS, CDC and Delta Encoding Together in LayerFS (planned): how a save combines the three, with the PREFIX records and the chain budgets above.
<!-- recovered:end -->

## Items to Recheck

- Written by an agent; the author has not reviewed this version yet.
- The LayerFS part follows the LayerFS handbook on CAS, CDC and delta encoding (sections 1, 5, 6 and 8, written 2026-10-05); recheck it when that handbook changes.
- The tables come from `math-zen/tools/figures/delta-encoding-stats.py` with its own small encoder and chunker, not from xdelta3 or LayerFS; the CDC parameters are scaled down for 22 KB files.
- The Greedy cover statement is attributed to Tichy (1984) from the paper's abstract as quoted in search results, not from the paper itself.
- The Cost section's timings are one run each on a shared machine; rerunning `delta-encoding-cost.py` gives slightly different times.
