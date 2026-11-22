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

Write one string above the other and line them up, letting a column hold a letter of each, or a letter of one against a gap. Equal letters in a column stay; unequal letters are a **substitution**; a letter over a gap is a **deletion** or an **insertion**. The cheapest such line-up counts the fewest edits from one string to the other, and the letters that stay form a common subsequence.

![kitten written above sitting and aligned column by column. k is substituted by s, e by i, and g is inserted at the end; the letters i, t, t and n stay and are joined by solid lines.](assets/alignment.svg)

Every prefix of one string against every prefix of the other is a smaller problem of the same kind, and the answer for two prefixes depends only on the answers for three slightly shorter pairs. So a table of $(n+1)(m+1)$ numbers, filled row by row, solves the whole problem.

### Three measures

Let $A = a_1 \cdots a_n$ and $B = b_1 \cdots b_m$ be strings, and write $A_i = a_1 \cdots a_i$ for a prefix.

- The **Levenshtein distance** $d(A, B)$ is the fewest operations that turn $A$ into $B$, where an operation inserts one letter, deletes one letter, or substitutes one letter by another.
- A **common subsequence** is a string obtained from both $A$ and $B$ by deleting letters. $L(A, B)$ is the length of a longest one, an **LCS**.
- The **indel distance** $d_{\mathrm{ID}}(A, B)$ is the fewest insertions and deletions, with no substitutions, that turn $A$ into $B$.

For kitten and sitting, $d = 3$ (the picture), $L = 4$ (ittn), and $d_{\mathrm{ID}} = 5$: each of the two substitutions becomes a deletion and an insertion, and the $g$ is inserted as before.

An **alignment** is the picture above made exact: a set of pairs $(i, j)$, each $a_i$ and each $b_j$ in at most one pair, with pairs never crossing ($i < i'$ exactly when $j < j'$). Its cost counts the unequal pairs and the unpaired letters, and Wagner and Fischer (1974) show that the cheapest alignment costs exactly $d(A, B)$: any sequence of edits, however it moves letters about, can be redrawn as an alignment that costs no more.

### The recurrence

Let $D[i][j] = d(A_i, B_j)$ and $L[i][j] = L(A_i, B_j)$. Look at the last column of an optimal alignment of $A_i$ with $B_j$: it pairs $a_i$ with $b_j$, or leaves $a_i$ unpaired, or leaves $b_j$ unpaired, and two pairs cannot cross, so there is no fourth case.

> <a id="recurrence"></a>
> **Recurrence:** with $D[i][0] = i$, $D[0][j] = j$ and $L[i][0] = L[0][j] = 0$,
>
> $$
> D[i][j] = \min \begin{cases} D[i-1][j-1] + [\,a_i \ne b_j\,] & \text{pair } a_i \text{ with } b_j \\ D[i-1][j] + 1 & \text{delete } a_i \\ D[i][j-1] + 1 & \text{insert } b_j \end{cases}
> $$
>
> $$
> L[i][j] = \begin{cases} L[i-1][j-1] + 1 & a_i = b_j \\ \max\big(L[i-1][j],\ L[i][j-1]\big) & a_i \ne b_j \end{cases}
> $$
>
> Filling the table row by row computes $d(A, B) = D[n][m]$ and $L(A, B) = L[n][m]$ in $O(nm)$ time (Wagner and Fischer 1974).

Removing the last column leaves an optimal alignment of the shorter prefixes, which is why each case adds its own cost to an earlier cell. For the LCS, a pair of equal last letters can always be used: dropping one of them loses at most one letter of the subsequence.

**So.** One table of $(n + 1)(m + 1)$ numbers answers both questions, and walking back through it recovers an optimal alignment.

Step through both tables for kitten and sitting. Each cell is filled from its three neighbours; at the end, walking back from the corner along the cells it was computed from gives an alignment.

![The Levenshtein table of kitten (rows) and sitting (columns), every cell filled, with one optimal path from the top-left to the bottom-right cell, which holds 3.](assets/table.svg)

### Only inserts and deletes: the LCS

Without substitutions, an unequal pair in an alignment is forbidden, so an alignment is exactly a common subsequence: the paired letters are equal and in the same order in both strings. Every letter of $A$ outside it is deleted and every letter of $B$ outside it is inserted.

> <a id="indel-lcs"></a>
> **Indel distance and LCS:** the fewest insertions and deletions that turn $A$ into $B$ is
>
> $$
> d_{\mathrm{ID}}(A, B) = n + m - 2\,L(A, B),
> $$
>
> and a longest common subsequence gives a shortest such script (Wagner and Fischer 1974; Myers 1986, section 2).

An alignment that keeps $k$ letters costs $(n - k) + (m - k)$, which is smallest when $k = L(A, B)$. A substitution can always be replaced by a deletion and an insertion, and every indel script is also a Levenshtein script, so the two distances are never far apart:

$$
d(A, B) \le d_{\mathrm{ID}}(A, B) \le 2\,d(A, B).
$$

**So.** A tool that only deletes and inserts, such as a line diff, is computing a longest common subsequence.

| $A$ | $B$ | $n$ | $m$ | $d$ | $L$ | $d_{\mathrm{ID}} = n + m - 2L$ |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| kitten | sitting | 6 | 7 | 3 | 4 | 5 |
| sunday | saturday | 6 | 8 | 3 | 5 | 4 |
| intention | execution | 9 | 9 | 5 | 5 | 8 |
| abcabba | cbabac | 7 | 6 | 4 | 4 | 5 |
| random DNA | random DNA | 1,000 | 1,000 | 525 | 654 | 692 |

The last row is two independent random strings over $\{A, C, G, T\}$; the numbers come from `math-zen/tools/figures/edit-distance-and-lcs.py`. Line-based `diff` computes $d_{\mathrm{ID}}$ with lines as letters; [the Myers algorithm](../myers-diff/index.md) finds it without filling the whole table.

### Hirschberg: the same answer in linear space

The distance or the LCS length needs only two rows of the table at a time: row $i$ is computed from row $i - 1$. Recovering the alignment itself seems to need the whole table for the walk back. Hirschberg's idea is to find just one cell that an optimal path passes through in the middle row, and to recurse on the two corners it cuts off.

![Hirschberg's split for kitten and sitting. The forward pass fills the LCS table down to row 3 of kitten, the backward pass fills it up from the bottom to the same row; adding the two rows gives 4 at j = 3, the LCS length, and leaves two smaller problems, the top-left and bottom-right rectangles.](assets/hirschberg.svg)

Let $h = \lfloor n/2 \rfloor$. A forward pass gives $F(j) = L(A_h, B_j)$ for every $j$, keeping one row. A backward pass, the same recurrence on both strings reversed, gives $G(j) = L(a_{h+1} \cdots a_n,\ b_{j+1} \cdots b_m)$. An optimal path crosses row $h$ somewhere, so

$$
L(A, B) = \max_{0 \le j \le m} \big( F(j) + G(j) \big),
$$

and at a $j^\ast$ that attains it, an LCS of $A_h$ and $B_{j^\ast}$ followed by an LCS of the two remaining suffixes is an LCS of $A$ and $B$.

> <a id="hirschberg"></a>
> **Hirschberg's algorithm:** an LCS of $A$ and $B$ is found in $O(nm)$ time and $O(n + m)$ space by splitting $A$ in half, choosing $j^\ast$ as above, and recursing on the two pairs; the length alone takes $O(\min(n, m))$ space (Hirschberg 1975). The same scheme gives an optimal edit-distance alignment.

The time stays $O(nm)$ because the two halves together have half the area of the table: the work is at most $nm + nm/2 + nm/4 + \dots \le 2nm$. The space is two rows and a recursion of depth $\log_2 n$.

**So.** Memory, not time, is what the full table runs out of first, and Hirschberg removes that limit for twice the arithmetic. Counted on random strings, the factor 2 is exact:

| $n = m$ | Cells, full table | Cells, Hirschberg | Ratio | Numbers kept, full table | Numbers kept, Hirschberg |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 250 | 62,500 | 124,408 | 1.99 | 63,001 | 502 |
| 500 | 250,000 | 498,893 | 2.00 | 251,001 | 1,002 |
| 1,000 | 1,000,000 | 1,997,790 | 2.00 | 1,002,001 | 2,002 |
| 2,000 | 4,000,000 | 7,995,374 | 2.00 | 4,004,001 | 4,002 |

At $n = m = 2{,}000$ the full table keeps four million numbers and Hirschberg four thousand, for twice the arithmetic.

### Cost

Sizes: $n$ and $m$ letters, $n \ge m$ where it matters; $d$ is the distance. All bounds are for the worst case; the space does not count the two input strings.

| Operation | Time | Space | Notes |
| --- | --- | --- | --- |
| $d$ or $L$, full table | $O(nm)$ | $O(nm)$ | also gives the alignment by walking back |
| $d$ or $L$, two rows | $O(nm)$ | $O(\min(n, m))$ | the value only |
| Alignment or LCS, Hirschberg | $O(nm)$, about $2nm$ cells | $O(n + m)$ | divide and conquer on the middle row |
| Indel distance, from $L$ | $O(nm)$ | as above | $n + m - 2L$ |
| Indel distance, [Myers](../myers-diff/index.md#ond-bound) | $O((n + m)\,d_{\mathrm{ID}})$ | $O(n + m)$ | fast when the strings are close |

### Remarks

**Quadratic is probably the truth.** Backurs and Indyk (2015) show that an algorithm computing edit distance in time $O(n^{2 - \varepsilon})$ for some $\varepsilon > 0$ would refute the Strong Exponential Time Hypothesis. Faster methods exploit small distances (as Myers does) or small alphabets, not the general case.

**Other costs.** The recurrence and Hirschberg's split work for any costs of insertion, deletion and substitution, as long as a substitution costs no more than going through a third letter. Biology uses such weighted versions to align sequences.

### References

1. V. I. Levenshtein. Binary Codes Capable of Correcting Deletions, Insertions, and Reversals. *Soviet Physics Doklady* 10(8), 707–710, 1966.
2. R. A. Wagner and M. J. Fischer. [The String-to-String Correction Problem](https://doi.org/10.1145/321796.321811). *Journal of the ACM* 21(1), 168–173, 1974.
3. D. S. Hirschberg. [A Linear Space Algorithm for Computing Maximal Common Subsequences](https://doi.org/10.1145/360825.360861). *Communications of the ACM* 18(6), 341–343, 1975.
4. E. W. Myers. [An O(ND) Difference Algorithm and Its Variations](https://doi.org/10.1007/BF01840446). *Algorithmica* 1, 251–266, 1986.
5. A. Backurs and P. Indyk. [Edit Distance Cannot Be Computed in Strongly Subquadratic Time (unless SETH is false)](https://arxiv.org/abs/1412.0348). *Proceedings of the 47th ACM Symposium on Theory of Computing (STOC 2015)*, 51–58, 2015.

### Where it is used

- [Diff: the Myers Algorithm, The edit graph](../myers-diff/index.md#edit-graph): a shortest edit script has $D = N + M - 2\,L$ edits, the indel relation on this page.
- [Delta Encoding, What it is](../delta-encoding/index.md#what-it-is): a line diff, which keeps a common subsequence of lines and copies only in increasing order, is contrasted with a delta that may copy from anywhere.
<!-- recovered:end -->

## Items to Recheck

- Written by an agent; the author has not reviewed this version yet.
- Following rule 12, results are stated with citations and short reasons, without proofs. The statement that the cheapest alignment equals the edit distance is attributed to Wagner and Fischer (1974) from the paper's abstract and the standard textbook treatment, not checked against the paper's own lemma numbering.
- The Levenshtein (1966) reference was checked against bibliographic records only; no DOI was found for the English translation.
- The Backurs–Indyk citation gives the STOC pages (51–58); the journal version is in *SIAM Journal on Computing* 47(3), 2018, whose DOI was not found.
- The tables come from `math-zen/tools/figures/edit-distance-and-lcs.py` with a fixed seed.

## Used in / Applications

- [Diff: the Myers Algorithm](../myers-diff/index.md)
- [Delta Encoding](../delta-encoding/index.md)
