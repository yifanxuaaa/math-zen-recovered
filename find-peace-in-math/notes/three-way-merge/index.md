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

> Merging two edited copies of a file against the version they both came from: how diff3 cuts the three into chunks, which chunks merge by themselves, and when the result can surprise.

## Prerequisites

## Writing

<!-- recovered:start -->
### The idea

Two people start from the same file $O$ and edit their own copies, $A$ and $B$. Comparing $A$ with $B$ alone cannot tell who changed a line, so a merge also looks at the **base** $O$. Where only one side changed a region, take that side's version; where both changed it in different ways, stop and show a **conflict**. Press Step to watch diff3 do this on a recipe that two cooks edited.

![diff3 on a recipe. Base O: eggs 2, flour 200, milk 300, salt, bake 20. A changes flour to 250 and bake to 25. B adds sugar 50 before salt and changes bake to 30. Grey lines match equal lines of O with A and with B. The rows are six chunks: stable eggs 2; changed in A, flour 250; stable milk 300; changed in B, sugar 50; stable salt; conflict, bake 25, 20 and 30. The merged file below takes flour 250 and sugar 50 and puts the three bake lines between conflict markers.](assets/diff3.svg)

The second example in the picture is the warm-up example of Khanna, Kunal and Pierce (2007, Figure 1), with numbers for lines: $A$ moved `4 5` up and $B$ moved `3` down, and the two moves collide in one conflict.

### diff3

<a id="diff3"></a>
**diff3:** given the base $O$ and the versions $A$ and $B$ as lists of lines, diff3 (Randy Smith, GNU diffutils, 1988)

1. matches $O$ with $A$, and separately $O$ with $B$, by an ordinary two-way diff: as many pairs of equal lines as possible, in order, never crossing (a longest common subsequence);
2. marks the **sync points**, the lines of $O$ matched on both sides;
3. cuts the three lists into chunks around the sync points, classifies each chunk and writes its output.

It never compares $A$ with $B$ directly. `git merge` works the same way, line by line.

<a id="stable-chunks"></a>
**Stable and unstable chunks:** a **stable chunk** is a run of sync points in a row: the same lines, matched in all three, one after another. An **unstable chunk** is whatever lies between two stable chunks. Each unstable chunk is classified by comparing its three parts:

| Chunk | When | Output |
| --- | --- | --- |
| stable | matched in all three | the lines as they are |
| changed in A | $O$ and $B$ agree, $A$ differs | $A$'s lines |
| changed in B | $O$ and $A$ agree, $B$ differs | $B$'s lines |
| false conflict | $A$ and $B$ agree, $O$ differs | a conflict for Khanna et al.; `git merge-file` takes the common change |
| conflict | all three differ | all three, between markers |

The merged file is the outputs of the chunks one after another. In the recipe, flour changed only in $A$ and sugar appeared only in $B$, so both are taken; bake changed on both sides, so it becomes a conflict:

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

This is exactly what `git merge-file --diff3` prints for these three files.

### When it merges by itself

Khanna, Kunal and Pierce (2007) gave diff3 a formal description and tested the promises users expect from it. Two easy ones hold, and the most popular one holds only with a condition.

<a id="merge-properties"></a>
**Merge properties:** what diff3 guarantees.

| If | Then | Why |
| --- | --- | --- |
| one side is unchanged, $A = O$ | the merge is $B$, with no conflict | $O$ matches itself line for line, so in every unstable chunk only $B$ differs |
| both sides made the same change, $A = B$ | no true conflict, only false ones | both diffs see the same input, so $A$ and $B$ agree in every chunk |
| $A$ edits only the start and $B$ only the end | no conflict **if** a line between the edits occurs exactly once in each of $O$, $A$, $B$; otherwise a conflict is possible | the unique line is matched on both sides, a sync point no chunk can cross (Khanna et al., Theorem 4.1.1) |

The third row is where intuition fails. Edits far apart, separated by a long untouched region, can still conflict when that region is repetitive: then the two-way diff has several equally long matchings to choose from, and the choice decides. In the paper's example, $O$ is `1 2` repeated four times, $A$ adds a `1 2` at the front and $B$ replaces the last `1 2` with `3`:

![The locality counterexample, matching O with the first eight elements of A, as git merge-file and diff3 do. A is 1 2 five times, O four times, B three times followed by 3. The grey matching lines run straight down; the first six elements form one stable chunk, and the rest, A's 1 2 1 2, O's 1 2 and B's 3, form one conflict.](assets/locality-conflict.svg)
![The same lists, matching O with the last eight elements of A, an equally long matching: the matching lines slant. The chunks are changed in A (A's first 1 2), stable, and changed in B (O's last 1 2 against B's 3), so the merge succeeds.](assets/locality-clean.svg)

`git merge-file` (git 2.47) and the `diff3` of macOS both report the conflict on these files. The same paper shows that diff3 is not idempotent (merging a result that still has conflicts again can change it) and not stable (similar inputs can give very different outputs).

### Line by line or last writer wins

A file synchronizer or file system that keeps whole files and no base usually resolves concurrent edits by **last writer wins**: it keeps the version saved last and drops the other, without asking. For the recipe, with $B$ saved last:

| Policy | Result | A's flour 250 | B's sugar 50 | The bake line |
| --- | --- | --- | --- | --- |
| Three-way merge, line by line | merged file with one conflict | kept | kept | conflict: a person picks 25 or 30 |
| Last writer wins, whole file | $B$ | lost, silently | kept | 30; A's 25 lost silently |

Last writer wins never stops for a person and needs only timestamps; the price is that a concurrent edit can vanish. The three-way merge needs the base, which is why version control keeps history: `git merge` takes as base a [common ancestor](../lowest-common-ancestors/index.md) of the two commits.

### Cost

Sizes: $|O|$, $|A|$, $|B|$ lines, $N = |O| + |A| + |B|$; $D_A$ and $D_B$ the lines inserted or deleted between $O$ and $A$, and between $O$ and $B$.

| Operation | Time | Space | Case |
| --- | --- | --- | --- |
| Match $O$ with $A$ (Myers diff) | $O((\lvert O \rvert + \lvert A \rvert)\, D_A)$ | $O(\lvert O \rvert + \lvert A \rvert)$ | worst |
| Sync points, chunks and their kinds | $O(N)$ | $O(N)$ | worst |
| Write the merged file | $O(N)$ | $O(N)$ | worst |
| Whole diff3 | $O(N (D_A + D_B + 1))$ | $O(N)$ | worst |
| Last writer wins, whole file | $O(1)$ to choose, $O(\lvert B \rvert)$ to copy | $O(1)$ | worst |

The two diffs dominate; when the edits are small, diff3 is close to linear in the size of the files.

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
- The first two rows of the properties table are short consequences of the definitions, written for this page, not results stated in the paper. The third is the paper's Theorem 4.1.1 (with "edits the start / the end" as its τ-respecting configuration).
- The paper says diff3 is not idempotent (Fact 4.2.2; its counterexample was rerun with the script and holds, each matching unique) and not stable (Fact 4.4.2). The stability example could not be reproduced as printed in the preprint; it is cited, not shown.
- In the locality example the paper says the matching of O with B is unique; for n = 3 there are 7 maximum matchings of O with B and 9 of O with A. The figure uses the front-aligned ones, which give the conflict git merge-file 2.47.1 and the macOS diff3 (FreeBSD diff3 20220517) report.
- The warm-up example has two maximum matchings of O with A; the animation uses the one the paper draws in its Figure 1.
- The diff3 origin (Randy Smith, 1988) is from the paper's reference list.
- The figure data come from `math-zen/tools/figures/three-way-merge.py`, which also checks the chunking against the paper's Figure 2 on random inputs.

## Used in / Applications

## Topic

[Algorithms & Data Structures, Strings and Differences](../../topics/algorithms/index.md)
