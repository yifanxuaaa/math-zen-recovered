---
id: "note-three-way-merge"
type: "note"
title: "Three-Way Merge"
primary_topic: "strings"
status: "draft"
origin: "new"
tags: []
---

# Three-Way Merge

> Merging two edited copies of a file against the version they both came from: how diff3 cuts the three into chunks, which chunks merge by themselves, and which of the promises one expects it actually keeps.

## Prerequisites

## Writing

<!-- recovered:start -->
### The idea

Two people start from the same file $O$ and edit their own copies, $A$ and $B$. Comparing $A$ with $B$ alone cannot tell who changed a line, so a merge also looks at the **base** $O$. Where only one side changed a region, take that side's version; where both changed the same region in different ways, stop and show a **conflict**. That is a three-way merge, and diff3 (Randy Smith, GNU diffutils, 1988) is the classic way to do it line by line; `git merge` uses the same idea.

### diff3

<a id="diff3"></a>
**diff3:** given the base $O$ and the versions $A$ and $B$ as lists of lines, diff3

1. computes a maximum matching $M_A$ of $O$ with $A$ and one $M_B$ of $O$ with $B$: pairs of equal lines, in order, never crossing, as many as possible (a longest common subsequence, from an ordinary two-way diff);
2. marks the **sync points**, the lines of $O$ matched in both, together with their partners $(o, a, b)$;
3. cuts the three lists into **chunks** around the sync points, classifies each chunk, and writes its output.

It never compares $A$ with $B$ directly. Press Step to watch the three steps on a recipe that both cooks edited.

![diff3 on a recipe. Base O: eggs 2, flour 200, milk 300, salt, bake 20. A changes flour to 250 and bake to 25. B adds sugar 50 before salt and changes bake to 30. The matchings of O with A and with B are drawn as lines between the columns. The rows are six chunks: stable eggs 2; changed in A, flour 250; stable milk 300; changed in B, sugar 50; stable salt; conflict, bake 25, 20 and 30. The merged file below takes flour 250 and sugar 50 and puts the three bake lines between conflict markers.](assets/diff3.svg)

<a id="stable-chunks"></a>
**Stable and unstable chunks:** a **stable chunk** is a maximal run of consecutive sync points $(o + i, a + i, b + i)$, $0 \le i < k$: the same $k$ lines, matched in all three. An **unstable chunk** $H$ is everything strictly between two neighbouring stable chunks (or before the first, or after the last); it is classified by comparing its three parts:

| Chunk $H$ | When | Output, in every version |
| --- | --- | --- |
| stable | matched in all three | $O[H]$ |
| changed in A | $O[H] = B[H] \ne A[H]$ | $A[H]$ |
| changed in B | $O[H] = A[H] \ne B[H]$ | $B[H]$ |
| false conflict | $O[H] \ne A[H] = B[H]$ | left as it is, or $A[H]$ (see [below](#same-change)) |
| conflict | $A[H]$, $O[H]$, $B[H]$ all different | all three, between markers |

The merged file is the outputs of the chunks one after another. In the recipe, the flour line changed only in $A$ and the sugar line was added only in $B$, so both are taken; the bake line changed on both sides, so it becomes a conflict:

```
eggs 2
flour 250
milk 300
sugar 50
salt
<<<<<<< A
bake 25
||||||| O
bake 20
=======
bake 30
>>>>>>> B
```

This is exactly what `git merge-file --diff3` prints for these three files. An unstable chunk is never unchanged in all three: if it were, the maximum matchings would have matched its lines, and they would be sync points.

### What diff3 promises

Khanna, Kunal and Pierce (2007) gave diff3 the formal description above (their Figure 2 computes the same chunks) and checked the promises one would expect of it. Few survive in general.

<a id="merge-properties"></a>
**Merge properties:** what holds and what fails, for any maximum matchings unless a row says otherwise.

| Property | Holds? | Where |
| --- | --- | --- |
| One side unchanged ($A = O$): the merge is $B$, with no conflict | yes | [one side unchanged](#one-side-unchanged) |
| Same change on both sides ($A = B$): no true conflict | yes, only false conflicts | [same change](#same-change) |
| Edits at the two ends, separated by a line that occurs once in each of $O$, $A$, $B$: no conflict | yes | Khanna et al., Theorem 4.1.1; [locality](#locality) |
| Edits at the two ends, separated by a long untouched region, or one whose text occurs nowhere else | no | Khanna et al., Section 4.1; [picture](#locality) |
| Edits in several regions, each separated by a unique line | no | Khanna et al., Section 4.1 |
| Idempotence: merging the output again changes nothing | no | Khanna et al., Fact 4.2.2; [table](#idempotence) |
| Similar $A$ and $B$ give similar outputs, however far both are from $O$ | no | Khanna et al., Fact 4.3.2 |
| Stability: similar inputs give similar outputs | no, even without conflicts | Khanna et al., Fact 4.4.2 |

> <a id="one-side-unchanged"></a>
> **One side unchanged:** if $A = O$, diff3 returns $B$ with no conflict; if $B = O$, it returns $A$.

Why: $O$ is matched with itself line for line, so in every unstable chunk $A[H] = O[H]$, and since a chunk is never unchanged in all three, $B[H]$ differs: every unstable chunk is changed in $B$. A merge that ended without conflict is therefore stable under a second merge, the only form of idempotence that holds.

> <a id="same-change"></a>
> **Same change:** if $A = B$, every unstable chunk is a false conflict: $A$ and $B$ agree and differ from $O$, so no chunk is a true conflict.

Why: a deterministic diff gives $M_A = M_B$, so the chunks of $A$ and $B$ are the same lines. Khanna et al. leave false conflicts unmerged; `git merge-file` takes the common change.

> <a id="locality"></a>
> **Locality with a unique line (Khanna, Kunal and Pierce, Theorem 4.1.1):** let $O = O_1 O_2 O_3$, $A = A_1 O_2 O_3$ and $B = O_1 O_2 B_3$: $A$ edits only the start and $B$ only the end. If $O_2$ holds a line that occurs exactly once in each of $O$, $A$ and $B$, then diff3 returns $A_1 O_2 B_3$ with no conflict, whatever maximum matchings it uses.

Why: every maximum matching must match that line (a matching that skips it can be made longer), so it is a sync point, a wall no chunk crosses; above it only $A$ changed and below it only $B$.

Without the unique line, the same edits can conflict. In the paper's example $O$ is `1 2` repeated $n + 1$ times, $A$ adds one more `1 2` at the front, and $B$ replaces the last `1 2` with `3`. The untouched middle can be as long as one likes, but because it repeats, $O$ can be matched with $A$ in several equally long ways, and the outcome depends on which one the diff picks:

![The locality counterexample with n = 3, matching O with the first eight elements of A, as git merge-file and diff3 do. A is 1 2 five times, O four times, B three times followed by 3. The matchings run straight down; the first six elements form one stable chunk, and the rest, A's 1 2 1 2, O's 1 2 and B's 3, form one conflict.](assets/locality-conflict.svg)
![The same lists, matching O with the last eight elements of A, an equally long matching: the matching lines slant. The chunks are changed in A (A's first 1 2), stable, and changed in B (O's last 1 2 against B's 3), so the merge succeeds.](assets/locality-clean.svg)

`git merge-file` (git 2.47) and the `diff3` of macOS both report the conflict on these files.

<a id="idempotence"></a>
**Not idempotent.** A merge with conflicts keeps propagating changes when it is run again on its own output (the paper's Fact 4.2.2; each maximum matching here is unique):

| Run | A | O | B | Chunks |
| --- | --- | --- | --- | --- |
| input | 1 2 4 6 8 | 1 2 3 4 5 5 5 6 7 8 | 1 4 5 5 5 6 2 3 4 8 | stable, conflict, stable, changed in A, stable, conflict, stable |
| after run 1 | 1 2 4 6 8 | 1 2 3 4 6 7 8 | 1 4 6 2 3 4 8 | stable, changed in B, stable, changed in A, stable, conflict, stable |
| after run 2 | 1 4 6 2 4 6 8 | 1 4 6 2 4 6 7 8 | 1 4 6 2 4 8 | |

Here the outputs of the model keep $O[H]$ in the base and each side's own lines in a conflicting chunk, and the new base is what both sides agreed on so far. The second run merges the `4 6` that the first one could not.

### Line by line or last writer wins

A merge that knows the base keeps both people's work where it does not overlap. A **last-writer-wins** policy, which a file synchronizer or a file system uses when it keeps whole files and no base, keeps the version saved last and drops the other, without saying so. For the recipe, with $B$ saved last:

| Policy | Result | A's flour 250 | B's sugar 50 | The bake line |
| --- | --- | --- | --- | --- |
| Three-way merge, line by line | merged file with one conflict | kept | kept | conflict: a person picks 25 or 30 |
| Last writer wins, whole file | $B$ | lost, silently | kept | 30, A's 25 lost silently |

Last writer wins never stops for a person and needs only timestamps; the price is that a concurrent edit can vanish. The three-way merge needs the base, which is why version control keeps history: `git merge` takes as base a [common ancestor](../lowest-common-ancestors/index.md#merge-base) of the two commits.

### Cost

Sizes: $|O|$, $|A|$, $|B|$ lines, $N = |O| + |A| + |B|$; $D_A$ and $D_B$ the number of lines inserted or deleted between $O$ and $A$, and between $O$ and $B$.

| Operation | Time | Space | Case |
| --- | --- | --- | --- |
| Matching $M_A$ by the LCS table | $O(\lvert O \rvert \cdot \lvert A \rvert)$ | $O(\lvert O \rvert \cdot \lvert A \rvert)$ | worst |
| Matching $M_A$ by the Myers algorithm | $O((\lvert O \rvert + \lvert A \rvert)\, D_A)$ | $O(\lvert O \rvert + \lvert A \rvert)$ | worst |
| Sync points, chunks and their classes | $O(N)$ | $O(N)$ | worst |
| Write the merged file | $O(N)$ | $O(N)$ | worst |
| Whole diff3, with Myers | $O(N (D_A + D_B + 1))$ | $O(N)$ | worst |
| Last writer wins, whole file | $O(1)$ to choose, $O(\lvert B \rvert)$ to copy | $O(1)$ | worst |

The two diffs dominate. When the edits are small ($D$ much smaller than $N$), diff3 is close to linear; comparing each chunk's three parts costs at most the lengths of the parts, which add up to $N$.

### Remarks

**The matching is a choice.** diff3 treats the two-way diff as a black box that returns some maximum matching. When there are several, as in repetitive text, the merge can succeed or conflict depending on which one is returned, which is why the unique line of the [locality](#locality) result matters. Khanna et al. suggest matching all three lists jointly as a direction for future work.

**False conflicts.** Counting a change made identically on both sides as a conflict is the conservative reading of diff3; tools usually take the common change, as `git merge-file` does.

### References

1. S. Khanna, K. Kunal and B. C. Pierce. [A Formal Investigation of Diff3](https://doi.org/10.1007/978-3-540-77050-3_40). *FSTTCS 2007: Foundations of Software Technology and Theoretical Computer Science*, LNCS 4855, 485–496, 2007. [Preprint](https://www.cis.upenn.edu/~bcpierce/papers/diff3-short.pdf).
2. E. W. Myers. [An O(ND) Difference Algorithm and Its Variations](https://doi.org/10.1007/BF01840446). *Algorithmica* 1, 251–266, 1986.
3. D. MacKenzie, P. Eggert and R. Stallman. [Comparing and Merging Files with GNU diff and patch](https://www.gnu.org/software/diffutils/manual/). The GNU diffutils manual; the chapter on `diff3`.
4. [git-merge-file](https://git-scm.com/docs/git-merge-file). Git documentation.

### Where it is used

- Three-Way Merge and Last-Writer-Wins in LayerFS (planned): how LayerFS reconciles concurrent edits, against the line-level merge of this page.
<!-- recovered:end -->

## Items to Recheck

- Written by an agent; the author has not reviewed this version yet.
- The brief asked to say that idempotence holds; the paper says it does not (Fact 4.2.2), and the counterexample was rerun with the script and holds, each matching unique. The page says what the paper says; only the conflict-free case is idempotent.
- "One side unchanged" and "Same change" are short consequences of the definitions written for this page, not results stated in the paper. "An unstable chunk is never unchanged in all three" is likewise argued here (the paper's classification lists four cases and assumes it).
- In the locality counterexample the paper says the matching of O with B is unique; for n = 3 there are 7 maximum matchings of O with B and 9 of O with A. The figure uses the front-aligned ones, which give the conflict git merge-file 2.47.1 and the macOS diff3 (FreeBSD diff3 20220517) report.
- The near-success counterexample (Fact 4.3.2) has two maximum matchings of O with A, not one as the paper says; with the other one the result differs. The stability counterexample (Fact 4.4.2) could not be reproduced as printed in the preprint (the runs conflict under every maximum matching tried, for n = 2 and with X, Y as single lines). Both are cited, not shown.
- The diff3 origin (Randy Smith, 1988) is from the paper's reference list.
- The figure data come from `math-zen/tools/figures/three-way-merge.py`, which also checks the chunking against the paper's Figure 2 on random inputs and reruns the idempotence counterexample.

## Used in / Applications

## Topic

[Algorithms & Data Structures, Strings and Differences](../../topics/algorithms/index.md)
