---
id: "note-delta-compression"
type: "note"
title: "Delta Compression and Block Moves"
primary_topic: "strings"
status: "draft"
origin: "new"
tags: []
---

# Delta Compression and Block Moves

> Storing a new version as blocks copied from an old one: taking the longest match at each position gives the fewest copies, an index finds it in linear time, and a line diff can need far more.

## Prerequisites

## Writing

<!-- recovered:start -->
### The idea

A new version of a file is mostly old text, some of it moved, plus a little that is new. So store it as a short program that rebuilds it from the old version: "copy these bytes from there, then write these new bytes". A copy costs a few bytes however long the block is and wherever it came from. The question of this page is how to cut the new version into as few copied blocks as possible.

<a id="block-moves"></a>
**Block moves:** for a base string $B$ and a target $T$, a **delta** is a program of two kinds of instruction: $\mathrm{COPY}(o, \ell)$ outputs the block $B[o, o + \ell)$ of $\ell \ge 1$ symbols at offset $o$ of $B$, and $\mathrm{INSERT}(s)$ outputs a new string $s$. Run on $B$, the outputs spell $T$:

$$
\mathrm{apply}(B, \Delta) = w_1 w_2 \cdots w_m = T .
$$

A COPY is a **block move**. Copies may come from any offset, in any order, overlap and repeat. Tichy's **string-to-string correction problem with block moves** asks for a delta with the fewest block moves, where an INSERT may carry only symbols that do not occur in $B$ (otherwise $\mathrm{INSERT}(T)$ alone would win). When every symbol of $T$ occurs in $B$, that is a **cover**: a cutting of $T$ into pieces $T[c_{i-1}, c_i)$, each of which occurs somewhere in $B$, with as few pieces as possible.

### The greedy cover

The greedy cover starts at the beginning of $T$, takes the **longest prefix of the rest of $T$ that occurs in $B$**, and repeats from where that piece ends.

![The greedy cover of the target two fish red fish one fish by the base one fish two fish red fish, as two strips of bytes. Piece 1, two fish red fish, is a ribbon from base offset 9; piece 2, a space, from offset 3; piece 3, one fish, from offset 0. Under the target, the greedy cuts g1 = 17, g2 = 18 and g3 = 26 lie beside the cuts of the word-by-word cover, c1 = 8, c2 = 17, c3 = 18 and c4 = 26: each greedy cut is at or ahead of the cut with the same number, and the greedy cover has three pieces against four.](assets/greedy.svg)

Press Step to grow the next piece one byte at a time: it grows while the prefix still occurs in $B$ and stops at the byte that would make it fail. Under the target, each greedy cut lands at or ahead of the cut with the same number of another cover, here the one that cuts at the words.

> <a id="greedy-cover"></a>
> **Greedy cover (Tichy 1984):** if every symbol of $T$ occurs in $B$, no cutting of $T$ into strings that occur in $B$ has fewer pieces than the greedy cover. With symbols that do not occur in $B$, inserting each run of them and covering the stretches between greedily gives the fewest block moves.

Why: the greedy cuts are never behind. If another cover's $i$-th cut were ahead of the greedy's, its $i$-th piece would contain everything from the greedy's $(i - 1)$-th cut to that point, a longer prefix that occurs in $B$, so the greedy would have taken it; being ahead at every cut, the greedy reaches the end first.

**Fewest copies is not fewest bytes.** Tichy's rule makes the greedy copy even single letters, while a real format pays an opcode, an offset and a length for each COPY ([Delta Encoding](../delta-encoding/index.md) counts them). On the edits of that note, with bytes as symbols, the greedy has the fewest COPYs in every row, but the block-hash encoder [below](#block-hash), which inserts what it cannot match over $2b$ bytes, writes the smaller delta except where blocks were reordered:

| Edit | Target bytes | Greedy: COPY | Greedy: delta bytes | Block hash: COPY | Block hash: bytes inserted | Block hash: delta bytes |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Small change in a big file | 22,617 | 12 | 48 | 2 | 16 | 27 |
| Insert in the middle | 23,617 | 627 | 2,363 | 2 | 1,000 | 1,012 |
| Append | 24,617 | 1,234 | 4,632 | 1 | 2,000 | 2,008 |
| Reorder blocks | 22,617 | 8 | 41 | 11 | 9 | 67 |
| Rewrite everything | 11,862 | 3,264 | 12,783 | 35 | 11,132 | 11,364 |

The inserted text there is random letters, each of which occurs in the base, so the greedy copies it in scraps. Where the target is made of long blocks of the base, the greedy wins, and with lines as symbols (next section) scraps cannot happen.

### Block moves against a line diff

A line diff, such as the [Myers algorithm](../myers-diff/index.md), only deletes and inserts lines. The lines it keeps appear in both versions in the same order, a [common subsequence](../edit-distance-and-lcs/index.md#indel-lcs), so a block that moved past another must be deleted and inserted again, with all its text.

![Block moves: the base is four blocks b1 b2 b3 b4 and the target the same blocks in reverse order, b4 b3 b2 b1. Four ribbons cross from each base block to its place in the target: four COPY instructions and no new lines, whatever the block length k.](assets/moves.svg)
![A line diff of the same pair: a longest common subsequence keeps only one block, b4, drawn as a ribbon. Blocks b1, b2 and b3 are struck out in the base as deleted, and appear in the target as inserted again, with all their lines: 2(m − 1)k line operations and (m − 1)k lines carried.](assets/lcs.svg)

> <a id="reversed-blocks"></a>
> **Reversed blocks:** if $B = b_1 b_2 \cdots b_m$ is made of $m$ blocks of $k$ lines, all different, and $T = b_m \cdots b_2 b_1$, then $m$ block moves rebuild $T$, while every line diff makes at least $2(m - 1)k$ line operations and carries $(m - 1)k$ lines.

Why: two lines from different blocks come in one order in $B$ and in the other in $T$, so a common subsequence uses one block at most, $k$ lines; everything else is deleted from $B$ and inserted into $T$.

**Measured** on the 812 lines of `math.md` at commit a282b44, lines as symbols. The line diff columns use a longest common subsequence, the best any line diff can do; the block moves are the greedy cover.

| Edit | What changed | Line diff: lines deleted + inserted | Line diff: lines carried | Block moves: COPY | Block moves: lines carried |
| --- | --- | ---: | ---: | ---: | ---: |
| One line changed | line 407 replaced | 2 | 1 | 2 | 1 |
| Block moved | lines 101 to 140 moved to the end | 80 | 40 | 3 | 0 |
| Halves swapped | second half first | 812 | 406 | 2 | 0 |
| Blocks reversed | 8 blocks of about 101 lines, last first | 790 | 395 | 8 | 0 |
| Block repeated | lines 101 to 140 copied to the end too | 40 | 40 | 2 | 0 |

For one changed line they agree. Whenever text moves or repeats, the block moves carry nothing new and the line diff carries up to half the file. (The reversed row is below the box's 1,414 because a real file repeats blank lines, which a common subsequence can take from several blocks.)

### Finding the longest match

The greedy asks one question at each cut: how far does the rest of $T$ match somewhere in $B$? Trying every offset of $B$ costs $O(|B| \cdot |T|)$ in all. An index of $B$, built once, answers in time proportional to the answer.

> <a id="index"></a>
> **Index:** with the suffix tree of $B$, built in $O(|B|)$ time and space (McCreight 1976, Ukkonen 1995), each greedy piece of length $\ell$ is found, with an offset, in $O(\ell + 1)$ time, so the whole greedy cover takes $O(|B| + |T|)$ for an alphabet of constant size.

Why: every substring of $B$ is spelled by a path from the root of the tree, so walking down along $T[g], T[g+1], \dots$ until the path ends spells exactly the longest prefix that occurs in $B$, one step per symbol; any leaf below where the walk stops gives an offset. Tichy also gives a linear-time version; a suffix array or suffix automaton does the same job (the figure script uses a suffix automaton).

Practical encoders use a **block-hash index** instead, in the way of Bentley and McIlroy: the blocks $B[jb, jb + b)$ at offsets $0, b, 2b, \dots$ go in a hash table, and a scan of $T$ looks up each window of $b$ symbols, extends any hit both ways and inserts what lies between hits.

> <a id="block-hash"></a>
> **Block index finds long matches:** every common substring of $T$ and $B$ of length at least $2b - 1$ contains a whole indexed block, so the scan finds it.

Why: a match starting at offset $o$ of $B$ reaches the next multiple of $b$ within $b - 1$ symbols, and then has at least $b$ more symbols, one full block.

### Formats and tools

- **VCDIFF** (RFC 3284) is the standard delta format: ADD (new bytes), COPY and RUN (one byte repeated). A COPY may also address the part of the target already written, as LZ77 does, and address caches and a code table make common instructions short.
- **xdelta**, by Josh MacDonald, began as a delta storage system (his Berkeley thesis, 2000); its version xdelta3 reads and writes VCDIFF.
- **bsdiff**, by Colin Percival, is made for executables, where a small change shifts addresses everywhere. It indexes the old file by suffix sorting, grows exact matches into approximate ones, and stores the bytewise differences of those, mostly zeros, beside the extra bytes, all compressed with bzip2.

### Cost

Sizes: $|B|$ and $|T|$ symbols of base and target, $k$ pieces in the greedy cover, $b$ the block length of a block-hash index, $|\Delta|$ instructions in a delta; the alphabet has constant size.

| Operation | Time | Space | Case | Finds |
| --- | --- | --- | --- | --- |
| Greedy cover, trying every offset of $B$ | $O(\lvert B \rvert \cdot \lvert T \rvert)$ | $O(1)$ beyond the input | worst | fewest block moves |
| Build a suffix tree of $B$ | $O(\lvert B \rvert)$ | $O(\lvert B \rvert)$ | worst | |
| Greedy cover with the suffix tree | $O(\lvert T \rvert)$ | $O(k)$ for the delta | worst | fewest block moves |
| Build a block-hash index of $B$ | $O(\lvert B \rvert)$ | $O(\lvert B \rvert / b)$ | expected | |
| Encode with the block-hash index | $O(\lvert B \rvert + b \lvert T \rvert)$ | index $+\ O(\lvert \Delta \rvert)$ | expected | every match of $\ge 2b - 1$ |
| Line diff by the LCS table | $O(\lvert B \rvert \cdot \lvert T \rvert)$ | $O(\lvert B \rvert \cdot \lvert T \rvert)$ | worst | no moves at all |
| Apply a delta | $O(\lvert \Delta \rvert + \lvert T \rvert)$ | $O(\lvert T \rvert)$ | worst | |

A [rolling hash](../rolling-hashes/index.md) brings the block-hash scan to $O(1)$ per position. Applying a delta writes each output symbol once and can stream its output if $B$ can be read at any offset.

### Remarks

**Each block once is hard.** Tichy's problem is easy because a block of $B$ may be copied any number of times or not at all. If every symbol of $B$ must be used exactly once, so that $T$ is $B$ cut into blocks and reordered, the fewest blocks is the minimum common string partition problem, which is NP-hard (Goldstein, Kolman and Zheng 2005).

**A delta is compression with a dictionary.** A COPY is a back-reference into $B$ and an INSERT a literal, as in LZ77 with $B$ placed in front of $T$.

### References

1. W. F. Tichy. [The String-to-String Correction Problem with Block Moves](https://doi.org/10.1145/357401.357404). *ACM Transactions on Computer Systems* 2(4), 309–321, 1984.
2. E. M. McCreight. [A Space-Economical Suffix Tree Construction Algorithm](https://doi.org/10.1145/321941.321946). *Journal of the ACM* 23(2), 262–272, 1976.
3. E. Ukkonen. [On-Line Construction of Suffix Trees](https://doi.org/10.1007/BF01206331). *Algorithmica* 14(3), 249–260, 1995.
4. E. W. Myers. [An O(ND) Difference Algorithm and Its Variations](https://doi.org/10.1007/BF01840446). *Algorithmica* 1, 251–266, 1986.
5. J. Bentley and D. McIlroy. [Data Compression Using Long Common Strings](https://doi.org/10.1109/DCC.1999.755678). *Proceedings of the Data Compression Conference (DCC '99)*, 287–295, 1999.
6. D. Korn, J. MacDonald, J. Mogul and K. Vo. [The VCDIFF Generic Differencing and Compression Data Format](https://www.rfc-editor.org/rfc/rfc3284). RFC 3284, 2002.
7. J. P. MacDonald. *File System Support for Delta Compression*. Master's thesis, University of California at Berkeley, 2000.
8. C. Percival. [Naive Differences of Executable Code](https://www.daemonology.net/papers/bsdiff.pdf). Unpublished paper, 2003.
9. A. Goldstein, P. Kolman and J. Zheng. [Minimum Common String Partition Problem: Hardness and Approximations](https://doi.org/10.37236/1947). *The Electronic Journal of Combinatorics* 12, R50, 2005.

### Where it is used

- [Delta Encoding, Greedy cover](../delta-encoding/index.md#greedy-cover): the LayerFS note states the same result and cites Tichy; this page shows it at work.
- [Delta Encoding, Finding a short delta](../delta-encoding/index.md#finding-a-short-delta): its encoder is the block-hash encoder of this page, which finds every match of at least $2b - 1$ bytes.
<!-- recovered:end -->

## Items to Recheck

- Written by an agent; the author has not reviewed this version yet.
- Tichy (1984) was not read in full (the ACM and Purdue copies refused automated download). The problem, the minimal covering set and "a version linear in time and space" are from the paper's abstract. The one-paragraph reason for the greedy cover is written here, not taken from the paper; the name "greedy cover" follows the Delta Encoding note.
- Tichy's "covering set" constraint (every symbol that occurs in B is copied) is phrased here as "an INSERT may carry only symbols that do not occur in B"; check that this matches the paper.
- The xdelta history (a storage system in MacDonald's thesis; xdelta3 writes VCDIFF) is from the RFC's author list, Percival's reference to the thesis and general knowledge; the thesis itself was not read.
- The tables come from `math-zen/tools/figures/delta-compression.py`, which reuses the edits and the block-hash encoder of `delta-encoding-stats.py`.

## Used in / Applications

- [Delta Encoding](../delta-encoding/index.md)

## Topic

[Algorithms & Data Structures, Strings and Differences](../../topics/algorithms/index.md)
