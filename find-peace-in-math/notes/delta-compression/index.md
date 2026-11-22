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

> Storing a new version as blocks copied from an old one: taking the longest match at each position gives the fewest copies, an index finds it fast, and a line diff can need far more.

## Prerequisites

## Writing

<!-- recovered:start -->
### The idea

A new version of a file is mostly old text, some of it moved, plus a little that is new. So store it as a short recipe that rebuilds it from the old version: "copy this block from there, then write these new bytes". A copy costs a few bytes however long the block is and wherever it moved. A line diff cannot do this: it only deletes and inserts lines, so a block that moved past another is deleted and written out again.

![Block moves: the base is four blocks b1 b2 b3 b4 and the target the same blocks in reverse order, b4 b3 b2 b1. Four ribbons cross from each base block to its place in the target: four COPY instructions and no new lines, whatever the block length k.](assets/moves.svg)
![A line diff of the same pair: it can keep only one block, b4, drawn as a ribbon. Blocks b1, b2 and b3 are struck out in the base as deleted, and appear in the target as inserted again, with all their lines.](assets/lcs.svg)

<a id="block-moves"></a>
**Block moves:** a **delta** of a target $T$ against a base $B$ is a list of instructions, each either $\mathrm{COPY}(o, \ell)$, which outputs the $\ell$ symbols of $B$ starting at offset $o$, or $\mathrm{INSERT}(s)$, which outputs the new text $s$. Run in order, the outputs spell $T$. A COPY is a **block move**: it may take any block of $B$, in any order, and the same block more than once.

Delta compression asks for a delta with as few block moves as possible. When every symbol of $T$ occurs somewhere in $B$, that means cutting $T$ into as few pieces as possible, each of which appears somewhere in $B$.

### The greedy cover

The answer is greedy: start at the beginning of $T$, take the **longest prefix of the rest of $T$ that occurs in $B$**, copy it, and repeat from where it ends.

![The greedy cover of the target two fish red fish one fish by the base one fish two fish red fish, as two strips of bytes. Piece 1, two fish red fish, is a ribbon from base offset 9; piece 2, a space, from offset 3; piece 3, one fish, from offset 0. The delta is COPY 9,17, COPY 3,1, COPY 0,8.](assets/greedy.svg)

Press Step to grow the next piece one byte at a time. It grows while the prefix still occurs in $B$; the red box marks the byte that would make it fail, and the piece's COPY joins the delta. Cutting at the words would take four pieces (`two fish`, `·red fish`, `·`, `one fish`); the greedy needs three.

> <a id="greedy-cover"></a>
> **Greedy cover (Tichy 1984):** if every symbol of $T$ occurs in $B$, no cutting of $T$ into pieces that occur in $B$ has fewer pieces than the greedy cover. Symbols that occur nowhere in $B$ are inserted, and the stretches between them are covered greedily.

Why: the greedy's cuts are never behind those of any other cutting. A piece of a string that occurs in $B$ also occurs in $B$, so if another cutting's piece starts at or before the greedy's last cut and ends further on, the greedy could have reached that far too; being ahead at every cut, it reaches the end first.

Fewest copies is not fewest bytes: a COPY written out costs an opcode, an offset and a length, so a practical encoder writes a match of a few bytes as new text instead of copying it ([Delta Encoding](../delta-encoding/index.md) counts the bytes).

### Against a line diff

A line diff such as the [Myers algorithm](https://doi.org/10.1007/BF01840446) keeps the lines of a common subsequence of $B$ and $T$, in their old order, and deletes and inserts the rest. In the pictures above, two lines of different blocks come in opposite orders in $B$ and $T$, so a line diff keeps one block and rewrites the other three: with $m$ blocks of $k$ lines, $2(m - 1)k$ line operations against $m$ COPYs.

On edits of a real file, the 812 lines of `math.md` (commit a282b44), with lines as symbols, the best possible line diff against the greedy cover:

| Edit | Line diff: lines deleted + inserted | Block moves: instructions |
| --- | ---: | ---: |
| One line changed | 2 | 3 (2 COPY, 1 INSERT) |
| Lines 101 to 140 moved to the end | 80 | 3 COPY |
| 8 blocks of about 101 lines reversed | 790 | 8 COPY |

For a changed line the two agree; as soon as text moves, the line diff writes it out again and the block moves do not.

### Finding the longest match

At each cut the greedy asks how far the rest of $T$ matches somewhere in $B$. Trying every offset costs $O(|B| \cdot |T|)$ in all; an index of $B$, built once, answers in time proportional to the answer.

<a id="index"></a>
**Index:** walking down the suffix tree of $B$ (built in $O(|B|)$ time, McCreight 1976, Ukkonen 1995) along $T[g], T[g+1], \dots$ until the path ends spells exactly the longest prefix that occurs in $B$, one step per symbol, so the whole greedy cover takes $O(|B| + |T|)$.

Practical encoders use a **block-hash index** instead, in the way of Bentley and McIlroy: the blocks of $b$ symbols of $B$ at offsets $0, b, 2b, \dots$ go into a hash table, and a scan of $T$ looks up each window of $b$ symbols, extends a hit both ways, and inserts what lies between hits.

> <a id="block-hash"></a>
> **Block index finds long matches:** every common substring of $T$ and $B$ of length at least $2b - 1$ contains a whole indexed block, so the scan finds it.

Why: a match that starts at offset $o$ of $B$ reaches the next multiple of $b$ within $b - 1$ symbols, and still has at least $b$ symbols left, one full block.

### Formats and tools

- **VCDIFF** (RFC 3284) is the standard delta format, with ADD, COPY and RUN instructions; a COPY may also copy from the part of the target already written.
- **xdelta** (Josh MacDonald) reads and writes VCDIFF.
- **bsdiff** (Colin Percival) is made for executables: it stores approximate matches as bytewise differences, mostly zeros, which compress well.

### Cost

Sizes: $|B|$ and $|T|$ symbols of base and target, $b$ the block length of a block-hash index, $|\Delta|$ instructions in a delta, $D$ the lines a line diff inserts or deletes; the alphabet has constant size.

| Operation | Time | Space | Case | Finds |
| --- | --- | --- | --- | --- |
| Greedy cover, trying every offset of $B$ | $O(\lvert B \rvert \cdot \lvert T \rvert)$ | $O(1)$ beyond the input | worst | fewest block moves |
| Greedy cover with a suffix tree, tree included | $O(\lvert B \rvert + \lvert T \rvert)$ | $O(\lvert B \rvert)$ | worst | fewest block moves |
| Block-hash encoder, rolling hash | $O(\lvert B \rvert + \lvert T \rvert)$ | $O(\lvert B \rvert / b)$ | expected | every match of length $\ge 2b - 1$ |
| Line diff, Myers | $O((\lvert B \rvert + \lvert T \rvert) \cdot D)$ | $O(\lvert B \rvert + \lvert T \rvert)$ | worst | no moves: a moved block costs all its lines |
| Apply a delta | $O(\lvert \Delta \rvert + \lvert T \rvert)$ | $O(\lvert T \rvert)$ | worst | |

Takeaway: with an index, the fewest block moves cost no more than reading both files; the block-hash encoder, with a [rolling hash](../rolling-hashes/index.md) to update each window in $O(1)$, is as fast in expectation. A line diff is cheap when few lines change but pays for every moved line.

### Remarks

**Each block once is hard.** The greedy works because a block of $B$ may be copied any number of times or not at all. If every symbol of $B$ must be used exactly once, so that $T$ is $B$ cut into blocks and reordered, finding the fewest blocks is the minimum common string partition problem, which is NP-hard (Goldstein, Kolman and Zheng 2005).

**Tichy's rule.** In Tichy's exact problem, the string-to-string correction problem with block moves, INSERT may carry only symbols that occur nowhere in $B$; otherwise $\mathrm{INSERT}(T)$ alone would be a delta with no block move at all.

### References

1. W. F. Tichy. [The String-to-String Correction Problem with Block Moves](https://doi.org/10.1145/357401.357404). *ACM Transactions on Computer Systems* 2(4), 309–321, 1984.
2. E. M. McCreight. [A Space-Economical Suffix Tree Construction Algorithm](https://doi.org/10.1145/321941.321946). *Journal of the ACM* 23(2), 262–272, 1976.
3. E. Ukkonen. [On-Line Construction of Suffix Trees](https://doi.org/10.1007/BF01206331). *Algorithmica* 14(3), 249–260, 1995.
4. E. W. Myers. [An O(ND) Difference Algorithm and Its Variations](https://doi.org/10.1007/BF01840446). *Algorithmica* 1, 251–266, 1986.
5. J. Bentley and D. McIlroy. [Data Compression Using Long Common Strings](https://doi.org/10.1109/DCC.1999.755678). *Proceedings of the Data Compression Conference (DCC '99)*, 287–295, 1999.
6. D. Korn, J. MacDonald, J. Mogul and K. Vo. [The VCDIFF Generic Differencing and Compression Data Format](https://www.rfc-editor.org/rfc/rfc3284). RFC 3284, 2002.
7. C. Percival. [Naive Differences of Executable Code](https://www.daemonology.net/papers/bsdiff.pdf). Unpublished paper, 2003.
8. A. Goldstein, P. Kolman and J. Zheng. [Minimum Common String Partition Problem: Hardness and Approximations](https://doi.org/10.37236/1947). *The Electronic Journal of Combinatorics* 12, R50, 2005.

### Where it is used

- [Delta Encoding, Greedy cover](../delta-encoding/index.md#greedy-cover): the LayerFS note states the same result and cites Tichy; this page shows it at work.
- [Delta Encoding, Finding a short delta](../delta-encoding/index.md#finding-a-short-delta): its encoder is the block-hash encoder of this page, which finds every match of at least $2b - 1$ bytes.
<!-- recovered:end -->

## Items to Recheck

- Written by an agent; the author has not reviewed this version yet.
- Tichy (1984) was not read in full (the ACM and Purdue copies refused automated download). The problem, the minimal covering set and a linear-time version are from the paper's abstract; the one-paragraph reason is written here. The footnote's phrasing of Tichy's rule ("INSERT only for symbols that occur nowhere in B") should be checked against the paper.
- The block-hash encoder row assumes a constant number of candidates per window and a rolling hash; the Delta Encoding note's encoder hashes each window from scratch, $O(|B| + b|T|)$.
- "xdelta reads and writes VCDIFF" is true of xdelta3; earlier xdelta versions had their own format (from general knowledge; MacDonald's 2000 thesis was not read).
- The Edit Distance and LCS and Myers diff notes of this chapter were not published when this was written; link them from "Against a line diff" once they are.
- The table comes from `math-zen/tools/figures/delta-compression.py`.

## Used in / Applications

- [Delta Encoding](../delta-encoding/index.md)

## Topic

[Algorithms & Data Structures, Strings and Differences](../../topics/algorithms/index.md)
