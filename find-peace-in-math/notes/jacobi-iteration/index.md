---
id: "note-jacobi-iteration"
type: "note"
title: "Jacobi Iteration"
primary_topic: "mathematics"
status: "draft"
review_status: "unreviewed"
origin: "recovered"
source_repository: "https://github.com/yifanxuaaa/ai-study-note"
source_commit: "cbec2c6634bbab56d94af7a3fae70121d02c1f50"
source_path: "math.md"
source_lines: [185, 304]
---

# Jacobi Iteration

> Recovered draft. The original writing is preserved below; its mathematical and implementation claims have not been rechecked during recovery.

## Source

[Archived original writing](../../archive/ai-study-note/math.md) · [Source at the recovered commit](https://github.com/yifanxuaaa/ai-study-note/blob/cbec2c6634bbab56d94af7a3fae70121d02c1f50/math.md#L185-L304)

## Prerequisites

- [Spectral Radius](../spectral-radius/index.md)

## Recovered Writing

<!-- recovered:start -->
**We want to split a square matrix $A$ into parts that has a smaller spectral radius, so that the iteration will converge.**


Consider splitting a square matrix $A$ into two parts:

$$
A = D + E, \text{ where } D \text{ is a diagonal matrix and } E \text{ is a strict upper triangular matrix} 
$$

Then:

$$
\begin{align*}
A x &= b \\
(D + E) x &= b \\
D x &= b - E x \\
x &= D^{-1} (b - E x)
\end{align*}
$$

Let $B = -D^{-1} E$ and $z = D^{-1} b$, we have:

$$
x = Bx + z, \quad \text{stationary point}
$$


Let $x^{(k)}$ be the $k$-th iteration of $x$, we have:

$$
x_{(k+1)} = B x_{(k)} + z, \quad \text{iteration before convergence}
$$

Let $e_{(i)} = x_{(i)} - x$ to indicate the error of $x$ at the $i$-th iteration to the stationary point $x$, we have:

$$
\begin{align*}
x_{(i+1)} &= B x_{(i)} + z \\
x_{(i+1)} &= B (e_{(i)} + x) + z\\
x_{(i+1)} &= B e_{(i)} + Bx + z\\
x_{(i+1)} &= B e_{(i)} + x \quad \text{since } Bx + z = x \\
x_{(i+1)} - x &= B e_{(i)} \\
e_{(i+1)} &= B e_{(i)}
\end{align*}
$$

Based on the above derivation, we can see that the number of iterations for take for the error to converge is dependent on the spectral radius of $B$.

### Concrete Example

Consider the following matrix:

$$
A = \begin{bmatrix}
3 & 2 \\
2 & 6
\end{bmatrix},
b = \begin{bmatrix}
2 \\
-8
\end{bmatrix}
$$

We can split $A$ into $D$ and $E$ as follows:

$$
D = \begin{bmatrix}
3 & 0 \\
0 & 6
\end{bmatrix} \implies D^{-1} = \begin{bmatrix}
\frac{1}{3} & 0 \\
0 & \frac{1}{6}
\end{bmatrix},
E = \begin{bmatrix}
0 & 2 \\
-2 & 0
\end{bmatrix}
$$

The  values for $A$ are:

$$
\lambda_1 = 7, \quad \lambda_2 = 2
$$

However, the eigenvalues  for $B=-D^{-1}E$ are:

$$
\lambda_1 = -\frac{\sqrt{2}}{3}, \quad \lambda_2 = \frac{\sqrt{2}}{3}
$$


As we can see, applying the Jacobi iteration method, we can reduce the spectral radius of $B$ from 7 to $\frac{\sqrt{2}}{3}$, which is a significant reduction.
<!-- recovered:end -->

## Items to Recheck

- Recheck the matrix decomposition and the signs in the worked example.

## Topic

[Mathematics, Probability & Statistics](../../topics/mathematics/index.md)
