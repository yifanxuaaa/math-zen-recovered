---
id: "note-sigmoid"
type: "note"
title: "Sigmoid"
primary_topic: "deep-learning"
status: "draft"
review_status: "unreviewed"
origin: "recovered"
source_repository: "https://github.com/yifanxuaaa/ai-study-note"
source_commit: "cbec2c6634bbab56d94af7a3fae70121d02c1f50"
source_path: "note.md"
source_lines: [282, 303]
coverage: "fragment"
---

# Sigmoid

> Recovered draft. The original writing is preserved below; its mathematical and implementation claims have not been rechecked during recovery.

## Source

[Archived original writing](../../archive/ai-study-note/note.md) · [Source at the recovered commit](https://github.com/yifanxuaaa/ai-study-note/blob/cbec2c6634bbab56d94af7a3fae70121d02c1f50/note.md#L282-L303)

## Prerequisites

This recovered page has no dedicated prerequisite pages linked yet.

## Recovered Writing

<!-- recovered:start -->
**Function:**

$$
\begin{align*}
f(x) = \frac{1}{1 + e^{-x}}
\end{align*}
\\
$$

**Derivative:**

$$
\begin{align*}
f'(x) &= \frac{e^{-x}}{(1 + e^{-x})^2} \\
&= f(x)(1 - f(x))
\end{align*}
\\
$$
<!-- recovered:end -->

## Items to Recheck

- The recovered material contains the function and its derivative.

## Used in / Applications

- [Distributed Representations of Words and Phrases and their Compositionality](../../papers/word2vec/index.md)
- [Tanh](../tanh/index.md)

## Reading Series

- [From Word Vectors to Attention](../../series/from-word-vectors-to-attention/index.md)

## Topic

[Deep Learning Foundations](../../topics/deep-learning/index.md)
