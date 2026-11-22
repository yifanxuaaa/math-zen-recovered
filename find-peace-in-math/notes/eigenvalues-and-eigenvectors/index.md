---
id: "note-eigenvalues-and-eigenvectors"
type: "note"
title: "Eigenvalues and Eigenvectors"
primary_topic: "mathematics"
status: "draft"
review_status: "unreviewed"
origin: "recovered"
source_repository: "https://github.com/yifanxuaaa/ai-study-note"
source_commit: "cbec2c6634bbab56d94af7a3fae70121d02c1f50"
source_path: "math.md"
source_lines: [137, 164]
---

# Eigenvalues and Eigenvectors

> Recovered draft. The original writing is preserved below; its mathematical and implementation claims have not been rechecked during recovery.

## Source

[Archived original writing](../../archive/ai-study-note/math.md) · [Source at the recovered commit](https://github.com/yifanxuaaa/ai-study-note/blob/cbec2c6634bbab56d94af7a3fae70121d02c1f50/math.md#L137-L164)

## Prerequisites

This recovered page has no dedicated prerequisite pages linked yet.

## Recovered Writing

<!-- recovered:start -->
### Intuition

An eigenvector $v$ of a matrix $A$ is a vector that is scaled by a scalar $\lambda$ when it is multiplied by $A$. $v$ might be changed in direction and/or magnitude when it is multiplied by $A$, but the rotation will be the same.

$$
A v = \lambda v
$$

### Why do we care?

Eigenvectors can be important for iterative methods. For example, iterative methods often depend on applying a matrix $A$ repeatedly. If $A$ has an eigenvector $v$ with eigenvalue $\lambda$, then $A^k v = \lambda^k v$. This can be very useful for understanding the behavior of the iterative method.

If $\left|\lambda\right| < 1$, the iterative method will converge to 0.

<img src="assets/math-eigenvalue-shrink.png" alt="eigenvector shrink" style="zoom:50%;" />

If $\left|\lambda\right| > 1$, the iterative method will diverge.

<img src="assets/math-eigenvalue-diverge.png" alt="eigenvector diverge" style="zoom:50%;" />

### Properties

- For any symmetric matrix $A$ of $R^{n \times n}$, there exists an orthonormal basis of $R^n$ consisting of eigenvectors of $A$.

- If $A$ is a positive-definite matrix, then all the eigenvalues of $A$ are positive.
<!-- recovered:end -->

## Used in / Applications

- [Spectral Radius](../spectral-radius/index.md)

## Topic

[Mathematics, Probability & Statistics](../../topics/mathematics/index.md)
