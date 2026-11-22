---
id: "note-myers-diff"
type: "note"
title: "Diff: the Myers Algorithm"
primary_topic: "strings"
status: "draft"
origin: "new"
tags: []
---

# Diff: the Myers Algorithm

> How diff and Git find a shortest list of deleted and inserted lines: a walk on a grid that pays only for edits and runs free along equal lines, explored greedily one edit at a time.

## Writing

<!-- recovered:start -->
### The idea

Put the old file $A$ along the top of a grid and the new file $B$ down its side. A step right deletes a line of $A$, a step down inserts a line of $B$, and where the two lines are equal a diagonal step keeps it, for free. Every path from the top-left to the bottom-right corner is an edit script, and the diff is a path with the fewest right and down steps.

![The edit graph of abcabba across and cbabac down. Each furthest point of the search is a circle labelled with its number of edits D, reached by one rust step and a green run of diagonals; the black path is the shortest script, 5 edits.](assets/snakes.svg)

The picture runs Myers' algorithm on his own example, $A = abcabba$ and $B = cbabac$ (each letter stands for a line). Number the diagonals of the grid by $k = x - y$: diagonal 0 runs from the top-left corner, and the labels at the edges show the others. The search goes by cost: with 0 edits, slide down diagonal 0 while the lines agree; with $D$ edits, take one step right or down from a point reached with $D - 1$ and slide again. It keeps only the furthest point on each diagonal and stops at the first $D$ that reaches the corner. Similar files have a small $D$, so the search stays in a narrow band.

<a id="edit-graph"></a>
**Paths are edit scripts:** the diagonal steps of a path keep a common subsequence, and the right and down steps delete and insert the other lines, so a path that keeps $L$ lines has $D = N + M - 2L$ edits, and a shortest script keeps a longest common subsequence: the [indel distance](../edit-distance-and-lcs/index.md#indel-lcs) of $A$ and $B$ (Myers 1986, section 2).

### One round of the search

A run of free diagonal steps is a **snake**; each circle in the picture is the furthest point $D$ edits reach on one diagonal.

<a id="furthest-reaching"></a>
**Furthest-reaching paths:** each round, on each diagonal, keep only the furthest point. It comes from a neighbouring diagonal's furthest point of the round before, plus one step right or down, plus the longest free slide (Myers 1986, Lemma 2). Starting the slide further along can only end it further along, so no other point is worth extending.

One step moves to a neighbouring diagonal, so after $D$ edits the reachable diagonals are $-D, -D + 2, \dots, D$, one more on each side per round. The search keeps one number per diagonal, the $x$ of its furthest point:

```text
V[1] = 0
for D = 0 to N + M:
  for k = -D to D step 2:
    # one edit from a neighbour
    if k == -D or (k != D and
                   V[k-1] < V[k+1]):
      x = V[k+1]          # down: insert
    else:
      x = V[k-1] + 1      # right: delete
    y = x - k
    # the snake: free diagonals
    while x < N and y < M and
          A[x+1] == B[y+1]:
      x, y = x + 1, y + 1
    V[k] = x
    if x >= N and y >= M:
      return D
```

The values for the example, one row per round, as the animation fills them in:

| $D$ | $k=-5$ | $-4$ | $-3$ | $-2$ | $-1$ | $0$ | $1$ | $2$ | $3$ | $4$ |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 0 | | | | | | 0 | | | | |
| 1 | | | | | 0 | | 1 | | | |
| 2 | | | | 2 | | 2 | | 3 | | |
| 3 | | | 3 | | 4 | | 5 | | 5 | |
| 4 | | 3 | | 4 | | 5 | | 7 | | 7 |
| 5 | 3 | | 4 | | 5 | | 7 | | | |

Round 5 reaches the corner $(7, 6)$ on diagonal $1 = N - M$. (Entries such as $3$ on diagonal $-4$ lie below the grid and can never return to the corner.) Tracing the choices back gives five edits that keep $caba$:

```text
- a
- b
  c
+ b
  a
  b
- b
  a
+ c
```

### The O(ND) bound

<a id="ond-bound"></a>
**O(ND) time:** the search finds a shortest edit script of length $D$ in $O((N + M)\,D)$ time, because each round touches at most $2D + 1$ diagonals and each free diagonal step is taken once. It needs $O(N + M)$ space for the length, and $O(D^2)$ to keep each round for the trace back (Myers 1986, section 3).

The cost follows the size of the change, not the size of the files. Work counted by `math-zen/tools/figures/myers-diff.py` for a file of 2,000 distinct lines and an edited copy (Myers work: free diagonal steps plus round–diagonal pairs):

| Change | $D$ | Myers work | Table cells $N \cdot M$ |
| --- | ---: | ---: | ---: |
| 10 random line edits | 10 | 2,056 | 3,996,000 |
| 1,000 random line edits | 894 | 402,066 | 3,928,000 |
| an unrelated file | 4,000 | 8,004,001 | 4,000,000 |

Ten changed lines cost about two thousand steps where the [dynamic-programming table](../edit-distance-and-lcs/index.md#recurrence) fills four million cells; unrelated files cost about twice the table.

### Linear space, diff and Git

Myers' refinement runs the search from both corners at once until a forward and a backward path overlap; the overlap holds the **middle snake** of an optimal path, and the algorithm recurses on the rectangles before and after it, as [Hirschberg](../edit-distance-and-lcs/index.md#hirschberg) does with the middle row. It finds the script in $O((N + M)\,D)$ time and $O(N + M)$ space (Myers 1986, section 4b).

GNU `diff` and Git both use this variation on lines, after giving equal lines equal numbers. Both cap the search on large, very different files and then accept a script that may not be the shortest; `--minimal` removes the cap. Git's default algorithm is `myers`; its alternatives `patience` and `histogram` first anchor on lines that occur rarely, which often reads better when a block moved or many lines are `}`.

### Cost

Sizes: $N$ and $M$ lines, $D$ the length of a shortest edit script ($D \le N + M$). Space does not count the two files.

| Method | Time | Space | Case |
| --- | --- | --- | --- |
| Full dynamic-programming table | $O(NM)$ | $O(NM)$ | worst |
| [Hirschberg](../edit-distance-and-lcs/index.md#hirschberg) | $O(NM)$ | $O(N + M)$ | worst |
| Myers, length only | $O((N + M)\,D)$; expected $O(N + M + D^2)$ | $O(N + M)$ | worst; random files |
| Myers, script, middle snake | $O((N + M)\,D)$ | $O(N + M)$ | worst |
| Myers with a cost cap (`diff`, Git default) | capped | $O(N + M)$ | may not be the shortest |

The tables always cost $NM$; Myers costs what the change costs. A diff keeps lines in order, so a moved block is a deletion and an insertion; copying from anywhere is [delta compression](../delta-compression/index.md#block-moves)'s job.

### References

1. E. W. Myers. [An O(ND) Difference Algorithm and Its Variations](https://doi.org/10.1007/BF01840446). *Algorithmica* 1, 251–266, 1986.
2. E. Ukkonen. [Algorithms for Approximate String Matching](https://doi.org/10.1016/S0019-9958(85)80046-2). *Information and Control* 64, 100–118, 1985.
3. GNU gnulib. [`lib/diffseq.h`](https://git.savannah.gnu.org/cgit/gnulib.git/tree/lib/diffseq.h), the comparison code of GNU diffutils.
4. Git. [`xdiff/xdiffi.c`](https://github.com/git/git/blob/master/xdiff/xdiffi.c) and the [`git diff` documentation](https://git-scm.com/docs/git-diff).

### Where it is used

- [Delta Encoding, What it is](../delta-encoding/index.md#what-it-is): a line diff copies only in increasing order, so a moved block is deleted and inserted again; a delta copies from anywhere.
- [Three-Way Merge, diff3](../three-way-merge/index.md#diff3): diff3 matches the base with each side by an ordinary two-way diff before cutting the files into chunks.
<!-- recovered:end -->

## Items to Recheck

- Written by an agent; the author has not reviewed this version yet.
- Following rule 12, results are stated with citations and short reasons, without proofs.
- The diff and Git paragraph follows the gnulib `diffseq.h` and Git `xdiff/xdiffi.c` source comments and the `git diff` documentation, read 23 November 2026; `diffseq.h` also credits Ukkonen (1985) with finding the basic algorithm independently, which is why his paper is listed.
- "Myers work" adds the free diagonal steps and the round–diagonal pairs counted by `math-zen/tools/figures/myers-diff.py` (fixed seed, about 35 s to run).
