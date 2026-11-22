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

Typing into the middle of a large file kept as one array of characters means moving everything after the cursor, every time. A **rope** keeps the text as a binary tree whose leaves are short strings instead: read the leaves from left to right and you read the text. Each inner node stands for the two texts of its children joined together, and stores one number, its **weight**: the length of its left subtree. An edit then rebuilds a few nodes on one path, and the rest of the tree is reused as it is.

![Insert “own ” at position 10 by split and concat. Before: the rope of “Find your calm. Follow the idea.”, six leaves under nodes of weights 5, 10, 7, 11 and the root 16, with the walk to position 10 drawn in green and a cut before the leaf “calm. ”. After: a new root of weight 14 over a new node of weight 10 (the old node “Find your ” and the new leaf “own ”) and a new node of weight 6 (the old leaf “calm. ” and the old subtree “Follow the idea.”). The three new nodes and the new leaf are green.](assets/insert.svg)

Press Play, or Step through it: the movable picture inserts “own ” at position 10. The marker first walks down to position 10, carrying $i$; then the rope is split there, and two concatenations join the pieces with the new leaf. Green nodes are new; every other node is the old rope's, shared. Choose "index" to walk to any position with the slider.

<a id="rope-index"></a>**Index:** to find the character at position $i$, start at the root; where $i$ is less than the weight go left, otherwise go right and subtract the weight; at the leaf, $i$ is the position inside its string. The left subtree holds exactly the first "weight" characters, so this is always the right side, and the walk visits one node per level: $O(d)$ time for a rope of depth $d$ (Boehm, Atkinson and Plass, 1995).

### Concat, split and insert

- **Concat** two ropes: make one new node above them. $O(1)$, and nothing is copied.
- **Split** at position $i$: walk down as index does, cut the leaf there if $i$ falls inside it, and rebuild the nodes on the path into a left piece and a right piece. $O(d)$ new nodes, and neither piece is deeper than the rope.
- **Insert** a string at $i$: split at $i$, then concat the left piece, the new leaf and the right piece. **Delete** a range: two splits and one concat.

Ropes are never changed in place, so the old rope stays valid after an edit and shares everything but the rebuilt path with the new one. That is [path copying](../path-copying-and-fat-nodes/index.md#path-copying) on a tree indexed by position, and it makes undo nearly free.

### Keeping it shallow

Everything above costs $O(d)$, so the depth is what matters. Concatenation adds a level each time: a text built by appending $m$ pieces one at a time becomes a chain of depth $m$, no faster than a list.

<a id="balance-depth"></a>**Balance and depth:** call a rope of depth $d$ **balanced** when its length $L$ is at least the Fibonacci number $F_{d+2}$ (with $F_1 = F_2 = 1$). Since $F_{d+2} \ge \varphi^d$ for the golden ratio $\varphi \approx 1.618$, a balanced rope has depth at most $\log_\varphi L \approx 1.44 \log_2 L$, and index, split, insert and delete on it take $O(\log L)$ time (Boehm, Atkinson and Plass, 1995).

A concatenation does not rebalance by itself; it checks the depth of its result, and only when the depth passes a fixed bound does it rebuild the rope. The rebuild reads the leaves from left to right and keeps a short list of balanced ropes, one per length range $[F_n, F_{n+1})$, joining the shorter ones whenever a new leaf arrives, so it takes time linear in the number of leaves. Concatenating two short leaves simply copies them into one leaf, which keeps leaves from getting tiny when a text is typed one character at a time.

### Cost

Sizes: a text of $L$ characters in $m$ leaves, a string of $s$ characters to insert. A **flat array** keeps the text in one block. A **gap buffer**, the usual structure of text editors, keeps one block with a hole at the cursor, so typing fills the hole and moving the cursor a distance $g$ moves $g$ characters across it.

| Operation | Flat array | Gap buffer | Balanced rope |
| --- | --- | --- | --- |
| Character at $i$ | $O(1)$ | $O(1)$ | $O(\log L)$ |
| Insert $s$ characters at $i$ | $O(L + s)$: move the tail | $O(g + s)$: move the gap there | $O(\log L + s)$ |
| Delete a range | $O(L)$ | $O(g)$ | $O(\log L)$ |
| Concatenate two texts | $O(L)$ | $O(L)$ | $O(1)$ |
| Split, or take a substring | $O(L)$ | $O(L)$ | $O(\log L)$ |
| Read the whole text | $O(L)$ | $O(L)$ | $O(L)$ |
| Keep the old version after an edit | $O(L)$: copy | $O(L)$: copy | $O(\log L)$ new nodes |
| Space | $L$ | $L$ + the gap | $L + O(m)$ |

All times are worst case. The rope column holds for a balanced rope; each insert or concat can make it up to two levels deeper, and when the depth passes the bound a rebalance costs $O(m)$. This note claims no amortized bound for that.

A flat array is best for text that is read far more than it is edited, a gap buffer for edits that stay near one cursor, as typing does. A rope pays $O(\log L)$ for every access, but no edit, concatenation or saved version ever costs time proportional to the whole text.

Inserting 4 bytes in the middle of a text, median of 21 inserts, on this machine (Apple M3 Max, macOS 26.4.1, Python 3.14.3), by `tools/figures/ropes.py --measure`. The flat array is a `bytearray` slice assignment, which runs C `memmove`; the rope is plain Python with 512-byte leaves, so its time is mostly interpreter overhead. Memory was not measured.

| Text size $L$ | Flat array | Rope (depth) |
| --- | --- | --- |
| 1 MB | 12 µs | 4.6 µs (11) |
| 1,000 MB | 15,234 µs | 4.7 µs (21) |

The array's time grows with $L$; the rope's stays flat. Even in Python the rope is already faster at 1 MB, the smallest size measured, so where the two cross was not measured.

### Remarks

**Other balanced trees.** Any balanced search tree keyed by position gives the same bounds; Boehm, Atkinson and Plass mention B-trees and AVL trees.

**Leaves need not be strings.** A leaf can be a function that produces its characters, such as part of a file read only when needed, so a rope can stand for a huge file without loading it.

**History.** Boehm, Atkinson and Plass described ropes in 1995, from the Cedar system at Xerox PARC and their C library of "cords", whose concatenation nodes store the length of the left child.

### References

1. Hans-J. Boehm, Russ Atkinson and Michael Plass. "Ropes: an Alternative to Strings." *Software: Practice and Experience* 25(12), December 1995, pp. 1315–1330. [doi:10.1002/spe.4380251203](https://doi.org/10.1002/spe.4380251203)
<!-- recovered:end -->

## Items to Recheck

- Written by an agent; the author has not reviewed this version yet. Following the author's rule 12, the results are stated with citations and a short reason, without proofs.
- The paper (pages 1317 to 1321) was read for the definitions of depth, balance and the Fibonacci numbering ($F_2 = 1$, slots $[F_n, F_{n+1})$), the rebalancing procedure, the "length of left child" field of cords and the mention of B-trees and AVL trees. The bound $d \le \log_\varphi L$ is derived from the paper's definition, not quoted from it.
- The gap buffer column is standard editor knowledge and has no citation here.
- The measured table is one run of `ropes.py --measure` (23 November 2026; the script also prints 10 MB and 100 MB rows); the Python rope does not rebalance during the 21 inserts.
- "The rebuild takes time linear in the number of leaves" is my reading of the procedure; the paper does not state a bound in the pages read.
- "Each insert or concat can make it up to two levels deeper" follows the review; the exact growth per operation depends on the split and was not checked against the paper.
- No page on the site uses ropes yet, so the note has no written "Where it is used" section; the build fills it when pages link here.
