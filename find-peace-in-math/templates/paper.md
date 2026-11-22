---
id: "paper-PAGE-NAME"
type: "paper"
title: "The Paper's Title"
primary_topic: "generative-models"
status: "draft"
origin: "new"
paper_url: "https://arxiv.org/abs/0000.00000"
paper_authors: ["First Author", "Second Author"]
tags: []
---

<!--
How to use this template
1. Copy it to papers/PAGE-NAME/index.md and put pictures in papers/PAGE-NAME/assets/.
2. Fill in the front matter. The year under the title is read from the arXiv link.
   status is reading, draft or complete. tags are the author's own words; leave the list empty until they give them.
3. Write the article between the two "recovered" marks. Only that part, the line under the title
   and the lists under Prerequisites and Related Papers are published.
4. Add "papers/PAGE-NAME" to tools/pages.json in the site, and turn the paper's row on its topic page into a link.
5. Delete every comment like this one.
The Generative Adversarial Nets page is the finished example of this layout.
-->

# The Paper's Title

> One or two sentences that say what the paper does and what it shows.

## Prerequisites

<!-- Papers listed here show as "Read first". Notes may be listed too; they are not shown. -->

- [A Paper to Read First](../another-paper/index.md)
- [A Note This Page Leans On](../../notes/a-note/index.md)

## Writing

<!-- recovered:start -->
### What it does

<!-- The idea in a few plain sentences. No formulas. -->

![A real description of the picture, for readers who cannot see it.](assets/idea.svg)

<!-- One friendly picture of the idea, then a few lines that walk through it. -->

**What was new.** <!-- What earlier work needed and this paper does without, in plain words. -->

### What I think

<!-- The author's own take, in the first person. Only the author writes this. Leave it empty until they do. -->

### The method

**Setup:**

- $x$: what it stands for.
- $f(x)$: what it stands for.

<a id="objective"></a>
**Objective:** one sentence that says what is optimized,

$$
\min_{\theta} L(\theta)
$$

<!-- Explain each term once, right here. -->

<a id="algorithm"></a>
**Algorithm:** the training loop in words, with the update that each part makes.

### Why it works

<!-- One or two sentences: what is claimed, and in how many results it is shown. -->

> <a id="theorem-1"></a>
> **Theorem 1: a short name.** The statement in words, then
>
> $$
> \text{the statement as a formula}
> $$

**Idea.** The route of the proof in a sentence or two.

**Steps 1 to 2: what this part does.**

1. The reason for the first move, with a link where it uses [the objective](#objective) or a note.

   $$
   A = B
   $$

2. One move per step. A line that continues starts with the equals sign. Colour only what the step changes.

   $$
   = \textcolor{#2d6a4f}{C}
   $$

**Steps 3 to 4: what this part does.**

3. The reason for the next move. Terms that cancel are coloured $\textcolor{#b2573f}{\text{rust}}$.

   $$
   = D
   $$

4. The reason for the last move.

   $$
   = E \qquad \blacksquare
   $$

**So.** What the result means for the method, in a sentence or two.

<!-- Repeat the block for Theorem 2. A short proof is one list with no "Steps" lines.
     A second proof starts with a bold line such as: **Second proof: by another route.** -->

### Problems and limitations

<!-- What the theory promises in the ideal case, with a picture or a computed run if there is one. -->

**The first problem, named.** The problem, one formula for why, and what was done about it.

**The second problem, named.** The same three things.

**What came next.** One line on the work that followed.
<!-- recovered:end -->

## Items to Recheck

<!-- Your own list. It is not published. -->

- Written; the author has not reviewed this version yet.

## Related Papers

- [A Related Paper](../another-paper/index.md)

## Topic

[Generative Models](../../topics/generative-models/index.md)
