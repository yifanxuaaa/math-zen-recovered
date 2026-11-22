---
id: "note-edit-distance-and-lcs"
type: "note"
title: "Edit Distance and Longest Common Subsequence"
primary_topic: "strings"
status: "draft"
origin: "new"
tags: []
---

# Edit Distance and Longest Common Subsequence

> How many single-letter edits turn one string into another, what stays unchanged, and how one table answers both, in quadratic time and, with Hirschberg's trick, linear space.

## Writing

<!-- recovered:start -->
### The idea

Write one string above the other and line them up, letting a column hold a letter of each, or a letter against a gap. Equal letters in a column stay; unequal letters are a **substitution**; a letter over a gap is a **deletion** or an **insertion**.

![kitten written above sitting and aligned column by column. k is substituted by s, e by i, and g is inserted at the end; the letters i, t, t and n stay and are joined by solid lines.](assets/alignment.svg)

The **edit distance** (Levenshtein distance) $d(A, B)$ is the fewest such edits that turn $A$ into $B$: 3 for kitten and sitting. The letters that stay form a **common subsequence**, letters of both strings in the same order; the longest one, an **LCS**, has length $L(A, B)$, 4 here (ittn). Every way of lining up the strings is a sequence of edits, and Wagner and Fischer (1974) showed that the cheapest line-up costs exactly $d(A, B)$.

### The recurrence

Each prefix of one string against each prefix of the other is a smaller problem of the same kind. Let $D[i][j]$ be the distance between the first $i$ letters $a_1 \cdots a_i$ of $A$ and the first $j$ letters $b_1 \cdots b_j$ of $B$. The last column of the best line-up pairs $a_i$ with $b_j$, or deletes $a_i$, or inserts $b_j$; there is no fourth case.

<a id="recurrence"></a>
**Recurrence:** with $D[i][0] = i$ and $D[0][j] = j$,

$$
D[i][j] = \min \begin{cases} D[i-1][j-1] + [\,a_i \ne b_j\,] & \text{pair } a_i \text{ with } b_j \\ D[i-1][j] + 1 & \text{delete } a_i \\ D[i][j-1] + 1 & \text{insert } b_j \end{cases}
$$

Filling the table row by row gives $d(A, B) = D[n][m]$ in $O(nm)$ time (Wagner and Fischer 1974). The LCS table is filled the same way: equal last letters give the diagonal neighbour plus one; otherwise take the larger of the upper and left neighbours.

Step through both tables for kitten and sitting. Each cell comes from its three neighbours; at the end, walking back from the corner along the cells it came from builds the line-up, column by column.

![The Levenshtein table of kitten (rows) and sitting (columns), every cell filled, with one optimal path from the top-left to the bottom-right cell, which holds 3.](assets/table.svg)

### Only inserts and deletes: the LCS

If substitutions are not allowed, a line-up can only pair equal letters, so it is a common subsequence: every other letter of $A$ is deleted and every other letter of $B$ inserted. Keeping $k$ letters costs $(n - k) + (m - k)$, which is smallest for the longest common subsequence.

<a id="indel-lcs"></a>
**Indel distance and LCS:** the fewest insertions and deletions that turn $A$ into $B$ is

$$
d_{\mathrm{ID}}(A, B) = n + m - 2\,L(A, B),
$$

and an LCS gives a shortest such script (Wagner and Fischer 1974; Myers 1986, section 2). For kitten and sitting it is $6 + 7 - 8 = 5$: each substitution becomes a deletion and an insertion. A line diff only deletes and inserts lines, so it computes exactly this, and [the Myers algorithm](../myers-diff/index.md) finds it without filling the whole table.

### Hirschberg: the same answer in linear space

The distance alone needs only two rows of the table at a time. The alignment seems to need the whole table for the walk back, $nm$ numbers. Hirschberg's idea: find one cell where an optimal path crosses the middle row, then solve the two corners it cuts off.

![Hirschberg's split for kitten and sitting. A forward pass fills the LCS table down to row 3, a backward pass fills it up from the bottom to the same row, and their sums along row 3 peak at 4 in column 3: the LCS length. Two smaller problems remain, the top-left and bottom-right rectangles.](assets/hirschberg.svg)

<a id="hirschberg"></a>
**Hirschberg's algorithm:** a forward pass to the middle row of $A$ and a backward pass from the end meet there; the column where their sum is largest splits the problem in two, and recursing gives an LCS (or an optimal alignment) in $O(nm)$ time and $O(n + m)$ space (Hirschberg 1975).

The two corners together have half the area of the table, so the total work is at most $nm + nm/2 + nm/4 + \dots \le 2nm$. At $n = m = 2{,}000$ the full table keeps four million numbers and Hirschberg four thousand, for twice the arithmetic (counted by `math-zen/tools/figures/edit-distance-and-lcs.py`).

### Cost

Sizes: $n$ and $m$ letters, $d_{\mathrm{ID}}$ the indel distance. Space does not count the two strings.

| Operation | Time | Space | Case |
| --- | --- | --- | --- |
| Distance or LCS length, full table | $O(nm)$ | $O(nm)$ | worst |
| Distance or LCS length, two rows | $O(nm)$ | $O(\min(n, m))$ | worst |
| Alignment or LCS, full table and walk back | $O(nm)$ | $O(nm)$ | worst |
| Alignment or LCS, Hirschberg | $O(nm)$, about $2nm$ cells | $O(n + m)$ | worst |
| Indel script, [Myers](../myers-diff/index.md#ond-bound) | $O((n + m)\,d_{\mathrm{ID}})$ | $O(n + m)$ | worst |

Quadratic time is the price; Hirschberg fixes memory, and Myers wins when the strings are close. Doing much better in general is unlikely: a strongly subquadratic algorithm for edit distance would refute the Strong Exponential Time Hypothesis (Backurs and Indyk 2015).

The same table works with any non-negative costs for insertion, deletion and substitution, and then finds the cheapest line-up; that is how biologists align sequences.

### References

1. V. I. Levenshtein. Binary Codes Capable of Correcting Deletions, Insertions, and Reversals. *Soviet Physics Doklady* 10(8), 707–710, 1966.
2. R. A. Wagner and M. J. Fischer. [The String-to-String Correction Problem](https://doi.org/10.1145/321796.321811). *Journal of the ACM* 21(1), 168–173, 1974.
3. D. S. Hirschberg. [A Linear Space Algorithm for Computing Maximal Common Subsequences](https://doi.org/10.1145/360825.360861). *Communications of the ACM* 18(6), 341–343, 1975.
4. E. W. Myers. [An O(ND) Difference Algorithm and Its Variations](https://doi.org/10.1007/BF01840446). *Algorithmica* 1, 251–266, 1986.
5. A. Backurs and P. Indyk. [Edit Distance Cannot Be Computed in Strongly Subquadratic Time (unless SETH is false)](https://arxiv.org/abs/1412.0348). *STOC 2015*, 51–58, 2015.

### Where it is used

- [Diff: the Myers Algorithm, The edit graph](../myers-diff/index.md#edit-graph): a shortest edit script has $D = N + M - 2L$ edits, the indel relation on this page.
- [Delta Encoding, What it is](../delta-encoding/index.md#what-it-is): a line diff, which keeps a common subsequence of lines and copies only in increasing order, is contrasted with a delta that may copy from anywhere.
<!-- recovered:end -->

## Items to Recheck

- Written by an agent; the author has not reviewed this version yet.
- Following rule 12, results are stated with citations and short reasons, without proofs. "The cheapest line-up costs exactly the edit distance" is attributed to Wagner and Fischer (1974) from the abstract and textbook treatments.
- Levenshtein (1966) was checked against bibliographic records only; no DOI was found. The journal version of Backurs and Indyk is in *SIAM Journal on Computing* 47(3), 2018; its DOI was not found.
- The Hirschberg numbers come from `math-zen/tools/figures/edit-distance-and-lcs.py`, which also prints a table of d, L and n + m − 2L for five pairs that the page no longer shows.
