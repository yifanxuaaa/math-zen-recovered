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

Myers' algorithm explores by cost. With 0 edits, slide down the diagonal as far as lines agree. With 1 edit, take one step right or down from there and slide again. With $D$ edits, start from the furthest points reached with $D - 1$. On each diagonal it keeps only the furthest point, so a round costs little, and it stops at the first $D$ that reaches the corner. Similar files have a small $D$, so the search stays in a narrow band around the main diagonal.

Step through it on Myers' own example, $A = abcabba$ and $B = cbabac$ (each letter stands for a line):

![The edit graph of abcabba across and cbabac down, with dashed diagonals where letters are equal. The furthest-reaching paths of the greedy search are drawn for D = 0 to 5: each is one rust step right or down followed by a green run of diagonals, ending in a circle labelled with D. The shortest edit script, 5 edits, is the black path from the top-left to the bottom-right corner.](assets/snakes.svg)

### The edit graph

Let $A = a_1 \cdots a_N$ and $B = b_1 \cdots b_M$. The **edit graph** has a vertex $(x, y)$ for $0 \le x \le N$, $0 \le y \le M$, a horizontal edge $(x-1, y) \to (x, y)$ that deletes $a_x$, a vertical edge $(x, y-1) \to (x, y)$ that inserts $b_y$, and a diagonal edge $(x-1, y-1) \to (x, y)$ whenever $a_x = b_y$. A maximal run of diagonal edges is a **snake**, and the points with $x - y = k$ form **diagonal** $k$.

> <a id="edit-graph"></a>
> **Paths are edit scripts:** the paths from $(0, 0)$ to $(N, M)$ are the alignments of $A$ and $B$ without substitutions. A path with $L$ diagonal edges keeps a common subsequence of length $L$ and has $D = N + M - 2L$ horizontal and vertical edges, so a shortest edit script has
>
> $$
> D = N + M - 2\,L(A, B)
> $$
>
> edits, the [indel distance](../edit-distance-and-lcs/index.md#indel-lcs) of $A$ and $B$ (Myers 1986, section 2).

The diagonals along a path have increasing $x$ and $y$, so they spell a common subsequence; the $N - L$ unkept lines of $A$ are horizontal edges and the $M - L$ unkept lines of $B$ vertical ones. Finding the diff is a shortest-path problem in which diagonal edges cost 0 and the others 1.

### Furthest-reaching paths

A **$D$-path** starts at $(0, 0)$ and has exactly $D$ horizontal or vertical edges. Each such edge moves one diagonal over and a snake stays on its diagonal, so a $D$-path ends on one of the diagonals $k \in \{-D, -D+2, \dots, D\}$: one more round of the search reaches only one diagonal further on each side. Write $V_D[k]$ for the largest $x$ at which a $D$-path ends on diagonal $k$, and $\mathrm{slide}_k(x)$ for the end of the snake that starts at $(x, x - k)$.

> <a id="furthest-reaching"></a>
> **Furthest-reaching paths:** a furthest-reaching $D$-path on diagonal $k$ is a furthest-reaching $(D-1)$-path on diagonal $k - 1$ followed by a horizontal edge, or one on diagonal $k + 1$ followed by a vertical edge, and then the longest snake:
>
> $$
> V_D[k] = \mathrm{slide}_k\big(\max(V_{D-1}[k-1] + 1,\ V_{D-1}[k+1])\big),
> $$
>
> with only the second term for $k = -D$ and only the first for $k = D$, and $V_0[0] = \mathrm{slide}_0(0)$ (Myers 1986, Lemma 2).

The last edit of a $D$-path comes from a $(D-1)$-path on a neighbouring diagonal, and starting the final snake further along can only end it further along, so the furthest $(D-1)$-paths are the only ones worth extending. This is what the circles in the picture are: each is $V_D[k]$, built from a circle of the round before.

**So.** A round needs only the previous round's furthest points, one number per diagonal.

The search computes these values round by round and stops at the first $D$ whose path reaches $(N, M)$. It keeps one array $V$ indexed by the diagonal, because round $D$ writes only the diagonals of $D$'s parity and reads only the other parity:

```text
V[1] = 0
for D = 0 to N + M:
    for k = -D to D step 2:
        if k == -D or (k != D and V[k-1] < V[k+1]):  x = V[k+1]        # down: insert
        else:                                          x = V[k-1] + 1    # right: delete
        y = x - k
        while x < N and y < M and A[x+1] == B[y+1]:  x, y = x+1, y+1   # the snake
        V[k] = x
        if x >= N and y >= M:  return D
```

The values for the example, one row per round. Points past the edge of the grid are allowed (there are no diagonals there): on diagonal $-4$ the 4-path ends at $(3, 7)$, below the last line of $B$, and can never come back to $(7, 6)$.

| $D$ | $k=-5$ | $-4$ | $-3$ | $-2$ | $-1$ | $0$ | $1$ | $2$ | $3$ | $4$ |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 0 | | | | | | 0 | | | | |
| 1 | | | | | 0 | | 1 | | | |
| 2 | | | | 2 | | 2 | | 3 | | |
| 3 | | | 3 | | 4 | | 5 | | 5 | |
| 4 | | 3 | | 4 | | 5 | | 7 | | 7 |
| 5 | 3 | | 4 | | 5 | | 7 | | | |

Round 5 stops at diagonal $1 = N - M$, at $x = 7$: the point $(7, 6)$. Tracing the choices back gives the script below, five edits keeping $caba$, a longest common subsequence.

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

> <a id="ond-bound"></a>
> **O(ND) time:** the greedy search finds the length $D$ of a shortest edit script in $O((N + M)\,D)$ time and $O(N + M)$ space, and in $O(N + M + D^2)$ expected time when the files are random apart from the edits. Storing $V$ after each round, $O(D^2)$ space, lets it trace the script back (Myers 1986, section 3 and section 4a).

All paths of the first $D$ rounds stay within the $2D + 1$ diagonals from $-D$ to $D$, and on each diagonal the snakes of successive rounds start where the previous furthest point left off, so each diagonal step inside the grid is taken at most once: at most $(2D + 1)\min(N, M)$ of them. Everything else is $O(1)$ per pair of round and diagonal, $(D+1)(D+2)/2$ pairs in all.

**So.** The cost follows the size of the change, not the size of the files.

The bound is good when $D$ is small, and twice the full table when the files have nothing in common. Work counted by `math-zen/tools/figures/myers-diff.py` for a file of $N = 2{,}000$ distinct lines and copies of it with random line insertions and deletions:

| Edits made | $D$ | Diagonal steps | Round–diagonal pairs | Full table $N \cdot M$ |
| ---: | ---: | ---: | ---: | ---: |
| 0 | 0 | 2,000 | 1 | 4,000,000 |
| 10 | 10 | 1,994 | 62 | 3,996,000 |
| 100 | 100 | 1,952 | 5,099 | 4,008,000 |
| 1,000 | 894 | 1,535 | 400,531 | 3,928,000 |
| unrelated file | 4,000 | 0 | 8,004,001 | 4,000,000 |

With ten changed lines the search does about 2,000 steps where the [dynamic-programming table](../edit-distance-and-lcs/index.md#recurrence) fills four million cells. With 1,000 random edits ($D = 894$, some edits cancel) it is still about ten times cheaper. For unrelated files, $D = N + M$ and the search visits every diagonal in every round, about $D^2/2$ pairs.

### Linear space

Myers' refinement runs the search from both corners at once, forwards from $(0, 0)$ and backwards from $(N, M)$, until a forward and a backward furthest-reaching path overlap on a diagonal. The overlap contains the **middle snake** of an optimal path; the algorithm outputs it and recurses on the two rectangles before and after it, as Hirschberg does with the middle row. It finds the script in $O((N + M)\,D)$ time and $O(N + M)$ space (Myers 1986, section 4b, Lemma 3). This is the variation GNU `diff` and Git implement.

### How diff and Git use it

Both work on lines: each line is first replaced by a number, equal lines getting equal numbers, so $A$ and $B$ are arrays of integers and "$a_x = b_y$" is one comparison.

- **GNU diff** compares the line numbers with the code in gnulib's `diffseq.h`, whose comment names Myers' paper and its section 4b variation, and Ukkonen's independent 1985 discovery of the same algorithm. Unless `--minimal` is given, a heuristic (`TOO_EXPENSIVE`) cuts the search short on large inputs with many differences and accepts a script that may not be the shortest.
- **Git** uses its `xdiff` library, whose `xdl_split` finds the middle snake from both corners with Myers' algorithm. `myers` is the default of `git diff --diff-algorithm`; it too gives up on the shortest script when the cost passes a limit that grows with the square root of the file size, and `--minimal` turns that off. The other choices, `patience` and `histogram`, first match lines that occur once, to make diffs that read better, not shorter.

Shortest is not always clearest. When several scripts are equally short, the greedy search takes whichever its tie-breaking finds first, and a moved block or a repeated line such as `}` can make the diff look scattered; this is why the alternative algorithms and Git's indent heuristic exist.

### Cost

Sizes: $N$ and $M$ lines, $D$ the length of a shortest edit script ($D \le N + M$), $L = (N + M - D)/2$ the length of an LCS. Space does not count the two inputs.

| Method | Time | Space | Case |
| --- | --- | --- | --- |
| Full dynamic-programming table | $O(NM)$ | $O(NM)$ | worst |
| [Hirschberg](../edit-distance-and-lcs/index.md#hirschberg) | $O(NM)$ | $O(N + M)$ | worst |
| Myers, length $D$ only | $O((N + M)\,D)$ | $O(N + M)$ | worst |
| Myers, length only | $O(N + M + D^2)$ | $O(N + M)$ | expected, random files |
| Myers, script, $V$ kept per round | $O((N + M)\,D)$ | $O(D^2)$ | worst |
| Myers, script, middle snake | $O((N + M)\,D)$ | $O(N + M)$ | worst |
| Myers with a cost limit (`diff`, Git default) | below $O((N + M)\,D)$ on large inputs | $O(N + M)$ | the script may not be the shortest |

### Remarks

**The same algorithm twice.** `diffseq.h` credits Ukkonen (1985) with discovering the basic algorithm independently. Myers' paper presents it as a greedy search on the edit graph and adds the expected-time bound and the linear-space refinement.

**Diff is not delta compression.** A diff keeps lines only in their original order, so a moved block costs a deletion and an insertion. A delta may copy any range from anywhere; that is the subject of [Delta Compression and Block Moves](../delta-compression/index.md#block-moves).

### References

1. E. W. Myers. [An O(ND) Difference Algorithm and Its Variations](https://doi.org/10.1007/BF01840446). *Algorithmica* 1, 251–266, 1986.
2. E. Ukkonen. [Algorithms for Approximate String Matching](https://doi.org/10.1016/S0019-9958(85)80046-2). *Information and Control* 64, 100–118, 1985.
3. W. Miller and E. W. Myers. A File Comparison Program. *Software: Practice and Experience* 15(11), 1025–1040, 1985.
4. GNU gnulib. [`lib/diffseq.h`](https://git.savannah.gnu.org/cgit/gnulib.git/tree/lib/diffseq.h), the comparison code of GNU diffutils.
5. Git. [`xdiff/xdiffi.c`](https://github.com/git/git/blob/master/xdiff/xdiffi.c) and the [`git diff` documentation](https://git-scm.com/docs/git-diff) (`--diff-algorithm`, `--minimal`).

### Where it is used

- [Delta Encoding, What it is](../delta-encoding/index.md#what-it-is): a line diff copies only in increasing order, so a moved block is deleted and inserted again; a delta copies from anywhere.
- [Three-Way Merge, diff3](../three-way-merge/index.md#diff3): diff3 matches the base with each side by an ordinary two-way diff before cutting the files into chunks.
<!-- recovered:end -->

## Items to Recheck

- Written by an agent; the author has not reviewed this version yet.
- Following rule 12, results are stated with citations and short reasons, without proofs.
- The description of GNU diff and Git is from the current source comments (gnulib `diffseq.h`, Git `xdiff/xdiffi.c`, read 23 November 2026) and the `git diff` documentation; the claim that Git's cost limit grows with the square root of the file size reads `xenv.mxcost = xdl_bogosqrt(ndiags)` with a floor of 256.
- Miller and Myers (1985) is cited from the reference list of Myers (1986); its DOI was not checked.
- The "Diagonal steps" column counts successful snake comparisons and "Round–diagonal pairs" the passes of the inner loop, from `math-zen/tools/figures/myers-diff.py` with a fixed seed; a run takes about 35 s, almost all of it the unrelated-file row.
- The Ukkonen remark follows the `diffseq.h` comment; Ukkonen's paper itself was not read.

## Used in / Applications

- [Delta Encoding](../delta-encoding/index.md)
- [Edit Distance and Longest Common Subsequence](../edit-distance-and-lcs/index.md)
