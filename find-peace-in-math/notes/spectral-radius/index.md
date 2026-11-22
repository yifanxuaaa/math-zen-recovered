---
id: "note-spectral-radius"
type: "note"
title: "Spectral Radius"
primary_topic: "mathematics"
status: "draft"
review_status: "unreviewed"
origin: "recovered"
source_repository: "https://github.com/yifanxuaaa/ai-study-note"
source_commit: "cbec2c6634bbab56d94af7a3fae70121d02c1f50"
source_path: "math.md"
source_lines: [165, 184]
---

# Spectral Radius

> Recovered draft. The original writing is preserved below; its mathematical and implementation claims have not been rechecked during recovery.

## Source

[Archived original writing](../../archive/ai-study-note/math.md) · [Source at the recovered commit](https://github.com/yifanxuaaa/ai-study-note/blob/cbec2c6634bbab56d94af7a3fae70121d02c1f50/math.md#L165-L184)

## Prerequisites

- [Eigenvalues and Eigenvectors](../eigenvalues-and-eigenvectors/index.md)

## Recovered Writing

<!-- recovered:start -->
The spectral radius of a matrix $A$ is the largest eigenvalue of $A$ in magnitude.

$$
\rho(A) = \max_{\lambda \in \sigma(A)} \left|\lambda\right|
$$

Suppose that $v_1, v_2, \cdots, v_n$ of $A$ form the basis of $R^n$. And let $x = \sum_{i=1}^n  v_i$. Then:

$$
\begin{align*}
A^{k} x &= A^{k} v_1 + A^{k} v_2 + \cdots + A^{k} v_n \\
&= \lambda_1^k v_1 + \lambda_2^k v_2 + \cdots + \lambda_n^k v_n \\
\end{align*}
$$

So, if $\left|\lambda_i\right| < 1$ for all $i$, then $A^k x$ will converge to 0. However, if $\left|\lambda_i\right| > 1$ for some $i$, then $A^k x$ will diverge to infinity.
<!-- recovered:end -->

## Items to Recheck

- Distinguish a general vector from the particular eigenvector expansion used in the recovered example.

## Used in / Applications

- [Jacobi Iteration](../jacobi-iteration/index.md)

## Topic

[Mathematics, Probability & Statistics](../../topics/mathematics/index.md)
