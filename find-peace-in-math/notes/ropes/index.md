---
id: "note-ropes"
type: "note"
title: "Ropes"
primary_topic: "trees"
status: "draft"
origin: "new"
tags: []
---

# Ropes

> A long text kept as a tree of short strings, so that an edit in the middle rebuilds one short path instead of moving the whole rest of the text.

## Prerequisites

- Binary trees, and the Fibonacci numbers.

## Writing

<!-- recovered:start -->
### What it is

A **rope** keeps a text as a binary tree whose leaves are short strings: read the leaves from left to right and you read the text. Each inner node stands for the concatenation of its two children and stores one number, its **weight**, the length of its left subtree. The weights are enough to find any position by walking down, and an edit only has to rebuild the nodes on one path.

![The rope of the text “Find your calm. Follow the idea.”. The leaves, drawn as one row of characters, are “Find ”, “your ”, “calm. ”, “Follow ”, “the ” and “idea.”. Above them, five concatenation nodes show their weights: 5 over “Find ” and “your ”, 10 over that and “calm. ”, 7 over “Follow ” and “the ”, 11 over that and “idea.”, and 16 at the root. The walk of index 20 is drawn in green: right at the root (20 ≥ 16, so i becomes 4), left at 11, left at 7, to character 4 of “Follow ”, the letter o.](assets/index.svg)

Click a character, then press Play or Step: the walk starts at the root with $i$ equal to the position asked for and goes down one node per step. Where $i$ is smaller than the weight it goes left; otherwise it goes right and subtracts the weight, because the left subtree holds exactly that many characters. At the leaf, $i$ is the position inside the leaf's string.

Formally, a **rope** is a binary tree in which every leaf holds a nonempty string and every inner node $v$ has two children. The text of a node is

$$
S(v) = \begin{cases} \text{the string of } v & v \text{ a leaf} \\ S(\operatorname{left} v)\, S(\operatorname{right} v) & v \text{ inner} \end{cases}
\qquad
w(v) = \lvert S(\operatorname{left} v) \rvert ,
$$

and the **depth** $d$ of a rope is $0$ for a leaf and one more than the larger depth of its children. Ropes are never changed in place: every operation builds new nodes and shares the old ones, so earlier versions stay valid. Boehm, Atkinson and Plass describe them in "Ropes: an Alternative to Strings" (1995), from the Cedar system at Xerox PARC and their C library of "cords", whose concatenation nodes store the length of the left child.

> <a id="rope-index"></a>
> **Index:** the character at position $i$ (counted from $0$) of $S(v)$ is
>
> $$
> \operatorname{index}(v, i) = \begin{cases}
> S(v)[i] & v \text{ a leaf} \\
> \operatorname{index}(\operatorname{left} v,\ i) & i < w(v) \\
> \operatorname{index}(\operatorname{right} v,\ i - w(v)) & i \ge w(v)
> \end{cases}
> $$
>
> It visits one node per level, $d + 1$ in all, so it takes $O(d)$ time (Boehm, Atkinson and Plass, 1995).

The left subtree spells the first $w(v)$ characters and the right subtree the rest, so position $i$ is in the left one exactly when $i < w(v)$, and in the right one at position $i - w(v)$.

### Concat, split and insert

![Insert “own ” at position 10 by split and concat. Before: the rope of “Find your calm. Follow the idea.”, with the split path from the root through the node of weight 10 to the leaf “calm. ” drawn in green. After: a new root of weight 14 joins a new node of weight 10, over the old node “Find your ” and the new leaf “own ”, with a new node of weight 6, over the old leaf “calm. ” and the old subtree “Follow the idea.”. Only the three new nodes and the new leaf are green; everything else is shared with the old rope.](assets/insert.svg)

- **Concat**$(a, b)$ makes one new node with left child $a$, right child $b$ and weight $\lvert S(a) \rvert$: $O(1)$, and nothing is copied.
- **Split**$(r, i)$ cuts the text before position $i$. It walks down as [index](#rope-index) does, cuts the leaf it reaches if $i$ falls inside it, and on the way back up joins the pieces left of the path into one rope and those right of it into another. It makes $O(d)$ new nodes, and neither piece is deeper than $r$.
- **Insert**$(r, i, s)$ is a split at $i$ and two concatenations, $\operatorname{concat}(\operatorname{concat}(A, s), B)$; **delete** of the characters $[i, j)$ is two splits and one concatenation.

The picture inserts “own ” into the example: three new inner nodes and one new leaf, and the old rope is still there, sharing everything else. This is [path copying](../path-copying-and-fat-nodes/index.md#path-copying) on a tree indexed by position.

### Keeping it shallow

Every operation above costs $O(d)$, so everything depends on the depth. Concatenation adds a level each time it is used: a text built by appending $m$ pieces one at a time becomes a chain of depth $m$, and index on it is no faster than walking a list. Boehm, Atkinson and Plass fix the depth with a condition on length, in which $F_1 = F_2 = 1$ and $F_{n+2} = F_{n+1} + F_n$ are the Fibonacci numbers.

![The smallest balanced rope of depth 4: eight leaves of one character, a to h, under nodes labelled with their lengths. The root, of length 8, joins a rope of length 5 and depth 3 with one of length 3 and depth 2; each of those joins the smallest balanced ropes one and two levels lower, down to lengths 2 and 1. Caption: each node joins the smallest ropes of depths d − 1 and d − 2, so its length is F(d + 1) + F(d) = F(d + 2).](assets/fibonacci.svg)

> <a id="balance-depth"></a>
> **Balance and depth:** a rope of depth $d$ is **balanced** when its length is at least $F_{d+2}$. A balanced rope of length $L$ has depth
>
> $$
> d \;\le\; \log_\varphi L \;\approx\; 1.44 \log_2 L, \qquad \varphi = \tfrac{1 + \sqrt 5}{2},
> $$
>
> so index, split, insert and delete on it take $O(\log L)$ time (Boehm, Atkinson and Plass, 1995).

The picture is the shortest balanced rope of each depth: it joins the shortest ones of depths $d - 1$ and $d - 2$, so the lengths grow like the Fibonacci numbers, and $F_{d+2} \ge \varphi^d$. Turned around, a balanced rope of length $L$ cannot be deeper than $\log_\varphi L$.

In practice a concatenation does not rebalance. It checks the depth of its result, and only when that exceeds a fixed bound does it **rebalance** the rope: it reads the leaves from left to right and keeps a short list of balanced ropes, one for each length range $[F_n, F_{n+1})$, joining the shorter ones together whenever a new leaf arrives, so the whole rebuild is linear in the number of leaves. Concatenating two short leaves also simply copies them into one flat leaf, which keeps leaves from getting tiny when a text is typed one character at a time.

### Cost

Sizes: a text of $L$ characters in $m$ leaves, a rope of depth $d$ ($d = O(\log L)$ when balanced), a string of $s$ characters to insert, and for the gap buffer, an editor's usual structure, the distance $g$ from the previous edit. The flat array keeps the text in one block; the gap buffer keeps one block with a hole at the cursor.

| Operation | Flat array | Gap buffer | Balanced rope | Case |
| --- | --- | --- | --- | --- |
| Character at $i$ | $O(1)$ | $O(1)$ | $O(\log L)$ | worst |
| Insert $s$ characters at $i$ | $O(L + s)$: move the tail | $O(g + s)$: move the gap there | $O(\log L + s)$ | worst; rope without rebalancing |
| Delete the characters $[i, j)$ | $O(L)$ | $O(g)$ | $O(\log L)$ | worst; rope without rebalancing |
| Concatenate two texts | $O(L)$ | $O(L)$ | $O(1)$ | worst; rope without rebalancing |
| Split at $i$, or take a substring | $O(L)$ | $O(L)$ | $O(\log L)$ | worst |
| Rebalance | | | $O(m)$ | worst, and rare |
| Read the whole text in order | $O(L)$ | $O(L)$ | $O(L)$ | worst |
| Keep the old version after an edit | $O(L)$: copy | $O(L)$: copy | $O(\log L)$ new nodes | worst |
| Space | $L$ | $L$ + the gap | $L + O(m)$ | worst |

A flat array is best when the text is read far more than it is edited. A gap buffer is fast for edits that stay near one cursor, as typing does. A rope pays $O(\log L)$ for every access, but no edit, concatenation or saved version ever costs time proportional to the whole text.

Inserting 4 bytes in the middle of a text of $L$ bytes, measured on this machine (Apple M3 Max, macOS 26.4.1, Python 3.14.3) by `tools/figures/ropes.py --measure`: a `bytearray` slice assignment, which moves the tail with `memmove`, against a rope of 512-byte leaves written in plain Python. Median of 21 inserts near the middle:

| Text size $L$ | Flat array: bytes moved | Flat array, time | Rope: depth | Rope, time |
| --- | --- | --- | --- | --- |
| 1 MB | 500,000 | 12 µs | 11 | 4.6 µs |
| 10 MB | 5,000,000 | 121 µs | 15 | 5.0 µs |
| 100 MB | 50,000,000 | 1,325 µs | 18 | 4.2 µs |
| 1,000 MB | 500,000,000 | 15,234 µs | 21 | 4.7 µs |

The array's time grows with $L$, 30 to 40 GB/s of `memmove`; the rope's stays flat, because its depth grows by about 3 levels per factor of 10, and at this size the Python overhead of a few dozen new nodes is the whole cost. Even with that overhead the rope wins from about 1 MB on.

### Remarks

**Other balanced trees.** Any balanced search tree indexed by position gives the same bounds, with the weight as the key; Boehm, Atkinson and Plass mention B-trees and AVL trees. Their Fibonacci condition is chosen because it is cheap to check from the length and depth alone and lets most concatenations skip rebalancing.

**Leaves need not be strings.** A leaf can be a function that computes its characters, for instance a part of a file read only when needed, so a rope can stand for a huge file without loading it.

### References

1. Hans-J. Boehm, Russ Atkinson and Michael Plass. "Ropes: an Alternative to Strings." *Software: Practice and Experience* 25(12), December 1995, pp. 1315–1330. [doi:10.1002/spe.4380251203](https://doi.org/10.1002/spe.4380251203)
<!-- recovered:end -->

## Items to Recheck

- Written by an agent; the author has not reviewed this version yet. Following the author's rule 12, the results are stated with citations and a short reason, without proofs.
- The paper (pages 1317 to 1321) was read for the definitions of depth, balance and the Fibonacci numbering ($F_2 = 1$, slots $[F_n, F_{n+1})$), the rebalancing procedure, the "length of left child" field of cords and the mention of B-trees and AVL trees. The bound $d \le \log_\varphi L$ is derived from the paper's definition, not quoted from it.
- The gap buffer column is standard editor knowledge and has no citation here.
- The measured table is one run of `ropes.py --measure` (23 November 2026); the Python rope does not rebalance during the 21 inserts.
- No page on the site uses ropes yet, so the note has no written "Where it is used" section; the build fills it when pages link here.
