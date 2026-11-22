---
id: "note-quadratic-forms"
type: "note"
title: "Quadratic Forms and Positive Definiteness"
primary_topic: "mathematics"
status: "draft"
review_status: "unreviewed"
origin: "recovered"
source_repository: "https://github.com/yifanxuaaa/ai-study-note"
source_commit: "cbec2c6634bbab56d94af7a3fae70121d02c1f50"
source_path: "math.md"
source_lines: [305, 378]
---

# Quadratic Forms and Positive Definiteness

> Recovered draft. The original writing is preserved below; its mathematical and implementation claims have not been rechecked during recovery.

## Source

[Archived original writing](../../archive/ai-study-note/math.md) · [Source at the recovered commit](https://github.com/yifanxuaaa/ai-study-note/blob/cbec2c6634bbab56d94af7a3fae70121d02c1f50/math.md#L305-L378)

## Prerequisites

- [Gradient and Level Curves](../gradient/index.md)

## Recovered Writing

<!-- recovered:start -->
### Basic Form
$$
\begin{align*}
f(x) &= x^T A x, \text{ where }

A &= \begin{bmatrix}
a_{11} & a_{12} \\
a_{21} & a_{22}
\end{bmatrix} \text{ and }
x &= \begin{bmatrix}
x_1 \\ x_2
\end{bmatrix}
\end{align*}
$$

Then, we can expand the quadratic form as:

$$
\begin{align*}
f(x) &= x_1 a_{11} x_1  + x_1 a_{12} x_2 + x_2 a_{21} x_1 + x_2 a_{22} x_2 \\
&=  a_{11}x_1^2 + (a_{12} + a_{21}) x_1 x_2  + a_{22}x_2^2 \\
& = a_{11}x_1^2 + 2a_{12} x_1 x_2 + a_{22}x_2^2 \quad \text{if } A \text{ is symmetric}
\end{align*}
$$

### Positive Definite

A matrix $A$ is positive definite if for all $x \neq 0$, $x^T A x > 0$.

### Convert to Linear Form

Let $f(x) = \frac{1}{2} x^T A x - b^T x + c$, we can convert it to a linear form by differentiating with respect to $x$ and setting the gradient to 0.

$$
\begin{align*}
f'(x) &= \frac{1}{2} (A + A^T) x - b \\
\end{align*}
$$

If $A$ is symmetric, we have:

$$
\begin{align*}
f'(x) &= A x - b \\
\end{align*}
$$

Setting the gradient to 0, we get:

$$
\begin{align*}
A x &= b \\
\end{align*}
$$

#### Proof that $Ax=b$ is the minimum of $f(x)$ if $A$ is positive definite and symmetric

Let $x+e$ be a perturbation of $x$, we have:

$$
\begin{align*}
f(x+e) &= \frac{1}{2} (x+e)^T A (x+e) - b^T (x+e) + c \\
&= \frac{1}{2} (x^T A x + 2 x^T A e + e^T A e) - b^T x - b^T e + c \quad \text{since } A \text{ is symmetric} \\
&= \frac{1}{2} (x^T A x  -b^T x + c) + x^T A e + \frac{1}{2} e^T A e - b^T e \\
&= f(x) + b^T e + \frac{1}{2} e^T A e - b^T e  \quad \text{since } x^TA=b^T\\
&= f(x) + \frac{1}{2} e^T A e \\
\end{align*}
$$

Since $A$ is positive definite, $\frac{1}{2} e^T A e > 0$ for all $e \neq 0$. Therefore, $f(x+e) > f(x)$ for all $e \neq 0$. Hence, $x$ is the minimum of $f(x)$.
<!-- recovered:end -->

## Items to Recheck

- Recheck the algebra in the perturbation expansion, including the constants.

## Used in / Applications

- [Conjugate Directions](../conjugate-directions/index.md)
- [Local Minima and Saddle Points](../local-minima-and-saddle-points/index.md)
- [Steepest Descent](../steepest-descent/index.md)
- [Trust Region Policy Optimization](../../papers/trust-region-policy-optimization/index.md)

## Reading Series

- [Mathematics Behind Policy Optimization](../../series/understanding-policy-optimization/index.md)

## Topic

[Mathematics, Probability & Statistics](../../topics/mathematics/index.md)
