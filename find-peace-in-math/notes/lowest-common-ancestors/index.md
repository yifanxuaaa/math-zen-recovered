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

- [Big-O and Cost: Worst, Expected and Amortized](../big-o-and-cost/index.md)

## Writing

<!-- recovered:start -->
### The idea

Follow two commits back in time until their histories meet: the newest commit they share is their **lowest common ancestor**. If every commit had one parent, the history would be a tree and the answer one commit. But a merge has two parents, so two commits can have several newest shared ancestors, none an ancestor of another.

![A criss-cross commit graph, older on the left. Ancestors of X have green rings, ancestors of Y a rust fill; R, a1 and b1 are struck grey; A and B, filled dark, are the lowest common ancestors.](assets/marking.svg)

In the picture, older commits are on the left. Two branches start at R; then A and B are each merged into the other, as M1 and M2: a **criss-cross merge**. Step through the search for X and Y: one walk marks X's ancestors, one marks Y's, and every parent of a common ancestor is struck. A and B are left. The pair A and B shows the ordinary case, one answer.

### What it is

In a directed acyclic graph, an edge from $u$ to $v$ means that $u$ is a **parent** of $v$: in a version history, commit $v$ names $u$ as a parent. The **ancestors** of $v$ are $v$ itself, its parents, their parents, and so on. A **common ancestor** of $x$ and $y$ is an ancestor of both, and a **lowest common ancestor** is a common ancestor that is not an ancestor of any other common ancestor: no newer commit is shared.

In a rooted tree every node but the root has one parent, the ancestors of a node form its path to the root, and two such paths share a beginning; its last node is the one lowest common ancestor, $\mathrm{lca}(x, y)$. In a graph with merges there can be several, or none when $x$ and $y$ have no common ancestor at all.

### In a DAG: two walks and a scan

> <a id="dag-lca"></a>
> **LCA in a DAG:** $x$ and $y$ can have more than one lowest common ancestor. All of them are found in $O(|V| + |E|)$ time and $O(|V|)$ space:
>
> 1. walk from $x$ along parent edges (breadth first) and mark every commit reached: the ancestors of $x$;
> 2. do the same from $y$; the commits with both marks are the common ancestors;
> 3. strike every parent of every common ancestor; the common ancestors that are not struck are the lowest ones.

**Why.** A parent of a common ancestor is itself common, so a common ancestor that has a newer common ancestor has one among its own children, and step 3 strikes exactly those. In the picture R, a1 and b1 are struck, while A and B, neither an ancestor of the other, are left (Bender, Farach-Colton, Pemmasani, Skiena and Sumazin 2005 study LCAs in DAGs in general).

Each walk and the scan read each commit and parent edge at most once. Unlike in a tree, no small table answers every pair quickly: there are $|V|^2$ pairs, so computing all answers takes at least quadratic time (Bender et al. 2005), and a single query is a walk.

### Git's merge base

<a id="merge-base"></a>
**Merge base:** Git calls a common ancestor of two commits *better* than another when the other is its ancestor, and a common ancestor with no better one a **best common ancestor**, or merge base: a lowest common ancestor in the sense above. `git merge-base x y` prints one of them, and `git merge-base --all x y` prints all of them; with criss-cross merges there can be more than one, and without `--all` it is unspecified which is printed.

Built in Git 2.47.1, the history of the picture gives `A` for `git merge-base X Y`, and `A` and `B` with `--all`. A [three-way merge](../three-way-merge/index.md#diff3) compares both sides with their merge base; when there are several, Git's default strategy, `ort`, first merges them into one tree and uses that as the base.

Git does not mark the whole history. Its `paint_down_to_common` walks back from both commits at once, newest first, and stops as soon as every commit still waiting is an ancestor of a commit already found to be common; a last pass drops found commits that are ancestors of others.

### In a tree: binary lifting

In a tree, walking up from both nodes one parent at a time costs up to the height of the tree. **Binary lifting** stores, for every node $v$, its ancestors $1, 2, 4, 8, \dots$ levels towards the root, $\mathrm{up}_j(v)$ for $2^j$ levels (or the root, if there are fewer), so that a climb of any length takes one jump per binary digit.

![A tree by depth with a at depth 2, u at depth 9 and v at depth 6. Arcs show u climbing 2 and 1 levels, then both jumping 2 and 1; one more step gives a.](assets/lifting.svg)

> <a id="binary-lifting"></a>
> **Binary lifting:** with $\mathrm{up}_0(v) = \mathrm{parent}(v)$, $\mathrm{up}_{j}(v) = \mathrm{up}_{j-1}(\mathrm{up}_{j-1}(v))$ and the depth $d(v)$ of every node, computed in $O(n \log n)$ time and space, a query $\mathrm{lca}(u, v)$ takes $O(\log n)$ time:
>
> 1. If $d(u) < d(v)$, swap them. Lift $u$ by $d(u) - d(v)$ levels, one jump $\mathrm{up}_j$ for each 1 bit $j$ of that number. If now $u = v$, answer $u$.
> 2. For $j$ from high to low: if $\mathrm{up}_j(u) \ne \mathrm{up}_j(v)$, set $u \leftarrow \mathrm{up}_j(u)$ and $v \leftarrow \mathrm{up}_j(v)$.
> 3. Answer $\mathrm{parent}(u)$.

**Why.** In the picture, $u$ first climbs $3 = 2 + 1$ levels to the depth of $v$. Then a jump of 4 would land both on the same node, at or above the answer, so it is skipped; jumps of 2 and 1 keep them apart and are taken. They end one level short of the answer, and their parent is $a$ (Bender and Farach-Colton 2004 use these "jump pointers").

<a id="euler-tour"></a>
**Euler tour.** A faster method lists the nodes in the order a depth-first walk passes them, $2n - 1$ entries; $\mathrm{lca}(u, v)$ is then the shallowest entry between the first visits of $u$ and $v$, and a range-minimum structure finds it in $O(1)$ time after $O(n)$ preprocessing (Bender and Farach-Colton 2000).

### Cost

Sizes: $n$ nodes and height $h$ of a tree, $q$ queries; $|V|$ commits and $|E|$ parent edges of a DAG, of which a query reads the $a$ ancestors of $x$ and $y$ with their edges.

| Method | Preprocessing | Space | Query | Case |
| --- | --- | --- | --- | --- |
| Tree: walk up both nodes | $O(n)$ for depths | $O(n)$ | $O(h)$, up to $O(n)$ | worst |
| Tree: [binary lifting](#binary-lifting) | $O(n \log n)$ | $O(n \log n)$ | $O(\log n)$ | worst |
| Tree: [Euler tour](#euler-tour) + range minimum | $O(n)$ | $O(n)$ | $O(1)$ | worst |
| Tree: all $q$ queries offline (Tarjan, union–find) | — | $O(n + q)$ | $O((n + q)\,\alpha(n))$ in total | worst |
| DAG: [two walks and a scan](#dag-lca) | — | $O(\lvert V\rvert)$ marks | $O(a) \le O(\lvert V\rvert + \lvert E\rvert)$ | worst |
| DAG: Git's `paint_down_to_common` | generation numbers in the commit-graph file | $O(\lvert V\rvert)$ flags | reads back only to the merge bases | typical |

In a tree, binary lifting is the simplest to write and also finds "the ancestor $t$ levels up"; the Euler tour wins when there are many queries on a fixed tree. In a history with merges each query is a walk, and Git keeps it short by stopping at the merge bases.

### References

- Michael A. Bender and Martín Farach-Colton. The LCA Problem Revisited. *LATIN 2000: Theoretical Informatics*, Lecture Notes in Computer Science 1776, pages 88–94. Springer, 2000. [doi:10.1007/10719839_9](https://doi.org/10.1007/10719839_9).
- Michael A. Bender and Martín Farach-Colton. The Level Ancestor Problem simplified. *Theoretical Computer Science* 321(1), pages 5–12, 2004. [doi:10.1016/j.tcs.2003.05.002](https://doi.org/10.1016/j.tcs.2003.05.002).
- Michael A. Bender, Martín Farach-Colton, Giridhar Pemmasani, Steven Skiena and Pavel Sumazin. Lowest common ancestors in trees and directed acyclic graphs. *Journal of Algorithms* 57(2), pages 75–94, 2005. [doi:10.1016/j.jalgor.2005.08.001](https://doi.org/10.1016/j.jalgor.2005.08.001).
- Git documentation: [git-merge-base](https://git-scm.com/docs/git-merge-base) (best common ancestors, criss-cross merges, `--all`) and [merge-strategies](https://git-scm.com/docs/merge-strategies) (`ort` and several common ancestors). Source: [`commit-reach.c`](https://github.com/git/git/blob/v2.47.1/commit-reach.c) of Git 2.47.1.

### Where it is used

- [Three-Way Merge, diff3](../three-way-merge/index.md#diff3): the base $O$ of a three-way merge of two versions is their [merge base](#merge-base), and a criss-cross history gives more than one.
<!-- recovered:end -->

## Items to Recheck

- Written by an agent, revised after an educational review; not reviewed by the author.
- Merge bases run on a fresh repository with Git 2.47.1 (also `--all A B` gives R); not kept as a script. The `paint_down_to_common` summary is from reading `commit-reach.c`.
- Tarjan's offline row is from memory, without a citation (J. ACM 1979, not checked).
- Bender et al. 2005 on all-pairs DAG LCA: running times not checked; the page only says "at least quadratic", true for any all-pairs output.
- Jump pointers are older than Bender and Farach-Colton 2004 (Berkman and Vishkin); not checked.

## Used in / Applications

- [Three-Way Merge](../three-way-merge/index.md)
