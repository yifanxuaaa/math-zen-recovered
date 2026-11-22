---
id: "note-momentum"
type: "note"
title: "Gradient Descent with Momentum"
primary_topic: "deep-learning"
status: "draft"
review_status: "unreviewed"
origin: "recovered"
source_repository: "https://github.com/yifanxuaaa/ai-study-note"
source_commit: "cbec2c6634bbab56d94af7a3fae70121d02c1f50"
source_path: "note.md"
source_lines: [112, 132]
---

# Gradient Descent with Momentum

> Recovered draft. The original writing is preserved below; its mathematical and implementation claims have not been rechecked during recovery.

## Source

[Archived original writing](../../archive/ai-study-note/note.md) · [Source at the recovered commit](https://github.com/yifanxuaaa/ai-study-note/blob/cbec2c6634bbab56d94af7a3fae70121d02c1f50/note.md#L112-L132)

## Prerequisites

- [Gradient and Level Curves](../gradient/index.md)
- [Steepest Descent](../steepest-descent/index.md)

## Recovered Writing

<!-- recovered:start -->
<img src="assets/1738948191244.png" alt="1738948191244" style="zoom:50%;" />

In the phyiscal world, momentum is the inertia of an object. In the picture above, the ball will continue to roll down the hill, and the momentum will overcome the slight upward slope and continue to roll down.

### Gradient Descent with Momentum

$$
\begin{align*}
\text{Starting at } \theta^0 \\
\text{Compute Gradient } g^0 \\
\text{Update Movement } m^0 &=  \eta g^0  \\
\text{Update Parameter } \theta^1 &= \theta^0 - m^0 \\
\text{Compute Gradient } g^1 \\
\text{Update Movement } m^1 &=  \eta g^1 - \lambda m^0   \\
\text{Update Parameter } \theta^2 &= \theta^1 - m^1  \\
\end{align*}
$$
<!-- recovered:end -->

## Items to Recheck

- Recheck the signs and conventions in the update equations.

## Used in / Applications

- [Adam: A Method for Stochastic Optimization](../../papers/adam/index.md)

## Topic

[Deep Learning Foundations](../../topics/deep-learning/index.md)
