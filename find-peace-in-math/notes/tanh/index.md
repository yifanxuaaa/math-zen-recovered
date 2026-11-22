---
id: "note-tanh"
type: "note"
title: "Tanh"
primary_topic: "deep-learning"
status: "draft"
review_status: "unreviewed"
origin: "recovered"
source_repository: "https://github.com/yifanxuaaa/ai-study-note"
source_commit: "cbec2c6634bbab56d94af7a3fae70121d02c1f50"
source_path: "note.md"
source_lines: [304, 373]
---

# Tanh

> Recovered draft. The original writing is preserved below; its mathematical and implementation claims have not been rechecked during recovery.

## Source

[Archived original writing](../../archive/ai-study-note/note.md) · [Source at the recovered commit](https://github.com/yifanxuaaa/ai-study-note/blob/cbec2c6634bbab56d94af7a3fae70121d02c1f50/note.md#L304-L373)

## Prerequisites

- [Sigmoid](../sigmoid/index.md)

## Recovered Writing

<!-- recovered:start -->
**Define:**

$$
\begin{align*}
 \sigma(x) = sigmoid(x) = \frac{1}{1 + e^{-x}}
\\
\end{align*}
\\
$$

**Function:**

$$
\begin{align*}
f(x) &= 2 \cdot \sigma(2x) - 1  \\
&= \frac{e^x - e^{-x}}{e^x + e^{-x}}
\end{align*}
\\
$$

**Derivative:**

$$
\begin{align*}
f'(x) &= 4 \sigma'(2x) \\
&= 4[\frac{e^{-2x}}{(1 + e^{-2x})^2}] \\
\end{align*}
\\
$$

**Derivative Comparison against sigmoid:**

$$
\begin{array}{|c|c|c|}
\hline
x & \text{sigmoid}'(x) & \text{tanh}'(x) \\
\hline
-10 & 0.000045 & 0.000004 \\
-5 & 0.0067 & 0.0018 \\
-2 & 0.105 & 0.070 \\
-1 & 0.197 & 0.240 \\
0 & 0.250 & 1.000 \\
1 & 0.197 & 0.240 \\
2 & 0.105 & 0.070 \\
5 & 0.0067 & 0.0018 \\
10 & 0.000045 & 0.000004 \\
\hline
\end{array}
$$

**Why tanh is (slightly) better than sigmoid:**

Based on the derivative, we can see that tanh has a steeper gradient around 0, and the range of tanh derivative is larger than sigmoid ([0, 1] vs [0, 0.25]). Despite it has a worse gradient vanishing problem, tanh is still better than sigmoid for most cases.

**Issue of sigmoid and tanh:**

- Vanishing gradient problem (when the input is too large or too small)
- Sensitive to weight initialization (the initial weight has profound impact to the gradient due to its unbalanced gradient distribution)
- Computational Complexity (its derivative function is more complex than ReLU)
- Less Sparse Activation (Every neuron is activated at every layer, which might lead to overfitting)
<!-- recovered:end -->

## Items to Recheck

- Recheck the derivative and the claims comparing gradient behavior with sigmoid.

## Topic

[Deep Learning Foundations](../../topics/deep-learning/index.md)
