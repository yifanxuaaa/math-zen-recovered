---
id: "note-PAGE-NAME"
type: "note"
title: "The Note's Title"
primary_topic: "mathematics"
status: "draft"
origin: "new"
tags: []
---

<!--
How to use this template
1. Copy it to notes/PAGE-NAME/index.md and put pictures in notes/PAGE-NAME/assets/.
2. Fill in the front matter. status is reading, draft, formula (the note is only its formula) or complete.
   tags are the author's own words; leave the list empty until they give them.
3. Write the article between the two "recovered" marks. Only that part and the line under the title are published.
4. Add "notes/PAGE-NAME" to tools/pages.json in the site, and turn the note's row on its topic page into a link.
5. Delete every comment like this one.
The Lagrange Multipliers note is the finished example of this layout.

A note is for readers who know the prerequisites. Do not explain them here; link to them.
State the object formally, put the central formula at the centre, and show why it works with a picture.
-->

# The Note's Title

> One sentence that says what the note covers.

## Prerequisites

- [A Note to Know First](../another-note/index.md)

## Writing

<!-- recovered:start -->
### What it is

<!-- The formal definition or the formal statement of the problem, with the central formula. -->

$$
\text{the definition}
$$

<!-- Then what it is for: the question it answers or the problem it solves. -->

<a id="main-fact"></a>
**Main fact:** the property or formula that other pages will use, stated so that it can be linked to. The words before the colon are how it is listed.

$$
\text{the central formula}
$$

### Why it holds

<!-- The argument, stated once. Put the picture that shows it first, and the algebra after. -->

![A real description of the picture, for readers who cannot see it.](assets/why.svg)

### Example

<!-- One example, worked with numbers, that makes the main fact visible. -->

### Remarks

**A short name for the remark.** A limit, a special case, or a link to a neighbouring idea.

### Where it is used

<!-- One bullet per use. Start with a link to the exact place, then say how the note is used there.
     The build adds a row for any page that links here and is not named in this list. -->

- [A Paper, Theorem 1, step 4](../../papers/a-paper/index.md#theorem-1-step-4): how this note is used at that step.
<!-- recovered:end -->

## Items to Recheck

<!-- Your own list. It is not published. -->

- Written; the author has not reviewed this version yet.

## Used in / Applications

<!-- Pages that use this note, including ones not published yet. Those show as muted rows. -->

- [A Paper](../../papers/a-paper/index.md)

## Topic

[Mathematics, Probability & Statistics](../../topics/mathematics/index.md)
