---
id: "note-lowest-common-ancestors"
type: "note"
title: "Lowest Common Ancestors in a DAG"
primary_topic: "trees"
status: "draft"
origin: "new"
tags: []
---

# Lowest Common Ancestors in a DAG

> Where two lines of descent last met: one answer in a tree, possibly several in a history with merges.

## Prerequisites

None beyond rooted trees, directed acyclic graphs and breadth-first search.

## Writing

<!-- recovered:start -->
### The idea

Follow two people's family lines back in time until they meet: the first shared ancestor is their **lowest common ancestor** (LCA). In a tree, where everyone has one parent, the two lines are paths to the root, and they merge for good at one node. A version history is not a tree: a merge commit has two parents, so lines can split and rejoin. Two commits can then have several common ancestors none of which is below the others, and "the" last meeting point is a set.

The picture is a small history, oldest commit on the left. Two branches start at R; A and B are then each merged into the other, as M1 and M2: a **criss-cross merge**. Step through the search for the lowest common ancestors of X and Y. A walk from X back along parent edges marks X's ancestors (green ring), a walk from Y marks Y's (rust fill), and the commits marked by both are common. Every parent of a common commit is struck out (grey), because something common lies below it. What is left is the answer: A and B. Choose the pair A and B to see the ordinary case with one answer.

![A commit graph with nine commits: R on the left; a1 and A on an upper branch, b1 and B on a lower one; M1 above with parents A and B, then X; M2 below with parents B and A, then Y. The ancestors of X have green rings, the ancestors of Y a rust fill. The common ancestors R, a1, b1, A and B are marked by both; R, a1 and b1 are greyed out as parents of common ancestors; A and B, filled green, are the two lowest common ancestors of X and Y.](assets/marking.svg)

### What it is

In a directed acyclic graph $G = (V, E)$ an edge $u \to v$ means that $u$ is a **parent** of $v$; in a version history, $v$ is a commit that names $u$ as a parent. A node $u$ is an **ancestor** of $v$, written $u \preceq v$, when there is a directed path from $u$ to $v$, of length 0 or more, so every node is its own ancestor. For two nodes $x, y$, the **common ancestors** and the **lowest common ancestors** are

$$
\begin{aligned}
\mathrm{CA}(x, y) &= \{\, w : w \preceq x \text{ and } w \preceq y \,\}, \\
\mathrm{LCA}(x, y) &= \{\, w \in \mathrm{CA}(x, y) : \text{no other } w' \in \mathrm{CA}(x, y) \text{ has } w \preceq w' \,\}.
\end{aligned}
$$

A rooted tree is the case where every node but the root has exactly one parent. There the ancestors of a node form the path from the root to it, two such paths share a prefix, and the last node of the shared prefix is the single LCA, written $\mathrm{lca}(x, y)$. In a DAG the set can have several elements, or none when $x$ and $y$ have no common ancestor (two histories with different roots).

### In a tree: binary lifting

Walking up from both nodes one parent at a time finds the LCA in $O(n)$ steps on a tree of height $n$. **Binary lifting** stores, for every node $v$, its ancestors $2^0, 2^1, 2^2, \dots$ levels up, $\mathrm{up}_j(v)$ (the root where there are fewer levels), so that a climb of any length takes one jump per binary digit.

![A tree drawn by depth, 0 to 9. Node a at depth 2 has two branches: on the left one goes down to u at depth 9, on the right one goes down to v at depth 6. Black arcs show u climbing 2 levels and then 1, to depth 6. Rust arcs show both nodes then jumping 2 levels together, to depth 4, and 1 level, to depth 3, on their own branches. A jump of 4 would have reached depth 2, where the two branches meet, so it is not taken. The parent of the last nodes is a, filled green.](assets/lifting.svg)

> <a id="binary-lifting"></a>
> **Binary lifting:** with $\mathrm{up}_0(v) = \mathrm{parent}(v)$, $\mathrm{up}_{j}(v) = \mathrm{up}_{j-1}(\mathrm{up}_{j-1}(v))$ and depths $d(v)$, computed for $j < \lceil \log_2 n \rceil$ in $O(n \log n)$ time and space, a query $\mathrm{lca}(u, v)$ takes $O(\log n)$ time:
>
> 1. If $d(u) < d(v)$, swap them. Lift $u$ by $d(u) - d(v)$ levels, one jump $\mathrm{up}_j$ for each 1 bit $j$ of that number. If now $u = v$, answer $u$.
> 2. For $j$ from high to low: if $\mathrm{up}_j(u) \ne \mathrm{up}_j(v)$, set $u \leftarrow \mathrm{up}_j(u)$ and $v \leftarrow \mathrm{up}_j(v)$.
> 3. Answer $\mathrm{parent}(u)$.

**Why.** Two nodes at the same depth have the same ancestor $t$ levels up exactly when that ancestor is at or above the LCA, so step 2 takes a jump only while it stays strictly below the LCA; the jumps it takes spell, in binary, the distance to the level just below the LCA, as in the picture (2 + 1 = 3). The jump table is the "jump pointer" method of the level-ancestor problem (Bender and Farach-Colton 2004).

### In a tree: Euler tour and range minimum

![A tree of seven nodes: r with children a and b; a with children c and d; d with child e; b with child f. Below it, the Euler tour r a c a d e d a r b f b r with a dot for the depth of each entry. The stretch of the tour from the first c to the first e, c a d e, is shaded, and its shallowest entry, a, is green: lca(c, e) = a.](assets/euler.svg)

> <a id="euler-tour"></a>
> **Euler tour and range minimum:** write down the nodes in the order a depth-first walk visits them, a node again each time the walk returns to it ($2n - 1$ entries). Then $\mathrm{lca}(u, v)$ is the shallowest entry between the first visit of $u$ and the first visit of $v$. With a range-minimum structure over the depths, queries take $O(1)$ time after $O(n)$ preprocessing (Bender and Farach-Colton 2000).

**Why.** Between its first visits of $u$ and $v$ the walk goes up from $u$ to the LCA and down to $v$, and never above the LCA, since it does not leave the LCA's subtree before visiting $v$. Bender and Farach-Colton get $O(n)$ preprocessing because neighbouring depths differ by exactly 1, which makes the range-minimum problem small enough to tabulate in blocks; a plain sparse table gives $O(n \log n)$ preprocessing and $O(1)$ queries. The first method with $O(n)$ preprocessing and $O(1)$ queries, by Harel and Tarjan (1984), was much more involved.

### In a DAG: two walks and a scan

> <a id="dag-lca"></a>
> **LCA in a DAG:** $\mathrm{LCA}(x, y)$ can have more than one element. It is found in $O(|V| + |E|)$ time and $O(|V|)$ space:
>
> 1. walk from $x$ along parent edges (breadth-first) and mark every node reached: the ancestors of $x$;
> 2. do the same from $y$; the nodes with both marks form $C = \mathrm{CA}(x, y)$;
> 3. strike out every parent of every node of $C$; the nodes of $C$ that are not struck form $\mathrm{LCA}(x, y)$.

**Why.** A parent of a common ancestor is a common ancestor too, so a common ancestor with anything common below it has a child in $C$, which is exactly what step 3 strikes; a node is struck only if something common lies below it. In the criss-cross picture, $C = \{R, a_1, b_1, A, B\}$, and only A and B survive: neither is an ancestor of the other, so the two lowest common ancestors of X and Y are A and B (Bender, Farach-Colton, Pemmasani, Skiena and Sumazin 2005 study LCAs in DAGs in general).

Each walk visits a node and its parent edges at most once, and the scan reads each parent edge of $C$ once, which gives the bound. Unlike in a tree, the walks may have to read most of the history; the next section shows how Git stops early.

### Git's merge base

<a id="merge-base"></a>
**Merge base:** Git calls one common ancestor of two commits *better* than another when the other is its ancestor, and a common ancestor with no better one a **best common ancestor**, or merge base. That is exactly an element of $\mathrm{LCA}(x, y)$ above. `git merge-base x y` prints one of them, and `git merge-base --all x y` prints all; the documentation notes that with criss-cross merges there can be more than one, and that without `--all` it is unspecified which one is printed.

The history of the picture, built with Git 2.47.1 (commits R, A on one branch, B on another, M1 merging B into A, M2 merging A into B, then X after M1 and Y after M2), gives:

| Command | Output |
| --- | --- |
| `git merge-base X Y` | A |
| `git merge-base --all X Y` | A, B |
| `git merge-base --all A B` | R |
| `git merge-base --all M1 M2` | A, B |

A three-way merge of X and Y compares both with their base (the [three-way merge](../three-way-merge/index.md#diff3) note shows how), so the base matters. Git's default strategy, `ort`, handles several merge bases by first merging them into one tree and using that as the base: a "virtual" merge base.

Git does not mark the whole history. Its `paint_down_to_common` (in `commit-reach.c`) walks both sides at once from a priority queue ordered by generation number and commit date, marks commits reached from $x$ and from $y$, records a commit reached from both as a candidate and marks everything below a candidate as stale, and stops as soon as only stale commits are queued. A last pass removes candidates that are ancestors of other candidates. The result is the same set; the walk only reads the history down to the merge bases.

### Cost

Sizes: $n$ nodes of a tree; $|V|$ nodes and $|E|$ parent edges of a DAG; $h$ the height of a tree; $a$ the number of ancestors of $x$ and $y$ together, with their parent edges.

| Method | Preprocessing | Space | Query | Case |
| --- | --- | --- | --- | --- |
| Tree: walk up both nodes with depths | $O(n)$ | $O(n)$ | $O(h)$, up to $O(n)$ | worst |
| Tree: [binary lifting](#binary-lifting) | $O(n \log n)$ | $O(n \log n)$ | $O(\log n)$ | worst |
| Tree: [Euler tour](#euler-tour) + sparse table | $O(n \log n)$ | $O(n \log n)$ | $O(1)$ | worst |
| Tree: Euler tour + ±1 range minimum (Bender and Farach-Colton) | $O(n)$ | $O(n)$ | $O(1)$ | worst |
| Tree: all queries offline (Tarjan, union–find) | — | $O(n + q)$ | $O((n + q)\,\alpha(n))$ for $q$ queries | worst |
| DAG: [two walks and a scan](#dag-lca) | — | $O(\lvert V\rvert)$ marks | $O(a) \le O(\lvert V\rvert + \lvert E\rvert)$ | worst |
| DAG: Git's `paint_down_to_common` | commit-graph file (generation numbers) | $O(\lvert V\rvert)$ flags | reads the history down to the merge bases | typical |

Binary lifting is the simplest to write and also answers "the ancestor $t$ levels up" in $O(\log n)$. The Euler tour methods win when there are many queries on a fixed tree. In a DAG nothing like these tables is known to be cheap for all pairs, so each query is a walk.

### Remarks

**A tree is a DAG.** In a tree the walks of the DAG method give the root paths of $x$ and $y$, the scan strikes everything above the deepest shared node, and one node is left, the LCA.

### References

- Michael A. Bender and Martín Farach-Colton. The LCA Problem Revisited. *LATIN 2000: Theoretical Informatics*, Lecture Notes in Computer Science 1776, pages 88–94. Springer, 2000. [doi:10.1007/10719839_9](https://doi.org/10.1007/10719839_9).
- Michael A. Bender and Martín Farach-Colton. The Level Ancestor Problem simplified. *Theoretical Computer Science* 321(1), pages 5–12, 2004. [doi:10.1016/j.tcs.2003.05.002](https://doi.org/10.1016/j.tcs.2003.05.002).
- Michael A. Bender, Martín Farach-Colton, Giridhar Pemmasani, Steven Skiena and Pavel Sumazin. Lowest common ancestors in trees and directed acyclic graphs. *Journal of Algorithms* 57(2), pages 75–94, 2005. [doi:10.1016/j.jalgor.2005.08.001](https://doi.org/10.1016/j.jalgor.2005.08.001).
- Dov Harel and Robert Endre Tarjan. Fast Algorithms for Finding Nearest Common Ancestors. *SIAM Journal on Computing* 13(2), pages 338–355, 1984. [doi:10.1137/0213024](https://doi.org/10.1137/0213024).
- Git documentation: [git-merge-base](https://git-scm.com/docs/git-merge-base) (best common ancestors, criss-cross merges, `--all`) and [merge-strategies](https://git-scm.com/docs/merge-strategies) (`ort` and several common ancestors). Source: [`commit-reach.c`](https://github.com/git/git/blob/v2.47.1/commit-reach.c) of Git 2.47.1.

### Where it is used

- [Three-Way Merge, diff3](../three-way-merge/index.md#diff3): the base $O$ of a three-way merge of two versions is their [merge base](#merge-base), and a criss-cross history gives more than one.
<!-- recovered:end -->

## Items to Recheck

- Written by an agent; the author has not reviewed this version yet. Written without proofs, under rule 12.
- Anchors other pages may use: `binary-lifting`, `dag-lca`, `merge-base`; the page adds `euler-tour`.
- The merge-base table was run on a fresh repository with Git 2.47.1 on 23 November 2026; the commands are not kept as a script.
- The summary of `paint_down_to_common` is from reading the flags and the queue in `commit-reach.c` (Git 2.47.1), not from documentation.
- Tarjan's offline algorithm (union–find) is in the cost table from memory, without its own citation (Tarjan, "Applications of path compression on balanced trees", J. ACM 1979, not checked).
- Attributing the jump table to Bender and Farach-Colton 2004 follows that paper's "jump pointer" algorithm; the method is older (Berkman and Vishkin), not checked here.

## Used in / Applications

- [Three-Way Merge](../three-way-merge/index.md)
