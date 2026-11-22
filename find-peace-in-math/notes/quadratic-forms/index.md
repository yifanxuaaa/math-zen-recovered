---
id: "note-quadratic-forms"
type: "note"
title: "Quadratic Forms and Positive Definiteness"
primary_topic: "mathematics"
status: "draft"
review_status: "unreviewed"
origin: "rewritten"
source_repository: "https://github.com/yifanxuaaa/ai-study-note"
source_commit: "cbec2c6634bbab56d94af7a3fae70121d02c1f50"
source_path: "math.md"
source_lines: [305, 378]
---

# Quadratic Forms and Positive Definiteness

> A quadratic form xᵀAx is a bowl, a trough, a saddle or a cap, and the signs of the eigenvalues of A say which. Moved by a linear term, ½xᵀAx − bᵀx + c is a bowl whose lowest point solves Ax = b.

## Source

[Archived original writing](../../archive/ai-study-note/math.md) · [Source at the recovered commit](https://github.com/yifanxuaaa/ai-study-note/blob/cbec2c6634bbab56d94af7a3fae70121d02c1f50/math.md#L305-L378)

## Prerequisites

- [Gradient and Level Curves](../gradient/index.md)
- [Eigenvalues and Eigenvectors](../eigenvalues-and-eigenvectors/index.md)

## Writing

<!-- recovered:start -->
### What it is

A quadratic form is the function $x \mapsto x^\top A x$ of a square matrix $A$. Every term has degree two; in two variables

$$
x^\top A x = a_{11} x_1^2 + (a_{12} + a_{21})\, x_1 x_2 + a_{22} x_2^2
$$

<a id="symmetric-part"></a>
**Only the symmetric part matters:** $a_{12}$ and $a_{21}$ enter only through their sum, so $A$ and $\frac{1}{2}(A + A^\top)$ give the same form. From here on $A$ is symmetric.

The cross term $x_1 x_2$ hides the shape. Turn the axes onto the eigenvectors $q_1, q_2$ of $A$, which are at right angles by the [spectral theorem](../eigenvalues-and-eigenvectors/index.md#spectral-theorem), and write $x = c_1 q_1 + c_2 q_2$. Since $A q_i = \lambda_i q_i$ and $q_i^\top q_j$ is $1$ for $i = j$ and $0$ otherwise, the cross term is gone:

$$
x^\top A x = \lambda_1 c_1^2 + \lambda_2 c_2^2
$$

So the graph is two parabolas at right angles. Along $q_i$ it is $\lambda_i c_i^2$: it opens upwards when $\lambda_i > 0$, downwards when $\lambda_i < 0$, and is flat when $\lambda_i = 0$. Everything else follows from this one line.

![The surface z = ½xᵀAx over the unit disc for four symmetric matrices with the same eigenvectors q₁ and q₂. A bowl for the eigenvalues 1.6 and 0.8, both curves along the eigenvectors green and opening upwards. A trough for 1.6 and 0, flat along q₂. A saddle for 1.6 and −1.2, green and upwards along q₁, rust and downwards along q₂. A cap for −1 and −1.6, both curves rust and opening downwards.](assets/shape.svg)

Press Play to change the two eigenvalues while the eigenvectors stay put, or move them yourself. Beside the surface are its level sets: ellipses for a bowl or a cap, hyperbolas for a saddle, parallel lines for a trough. The shape changes kind exactly when an eigenvalue changes sign.

<a id="definiteness"></a>
**Definiteness:** a symmetric $A$ is

- **positive definite** if $x^\top A x > 0$ for every $x \neq 0$: every eigenvalue is positive, a bowl;
- **positive semidefinite** if $x^\top A x \geq 0$ for every $x$: every eigenvalue is $\geq 0$, a bowl or a trough;
- **negative definite** or **semidefinite** if $-A$ is positive definite or semidefinite: a cap, or a ridge;
- **indefinite** if $x^\top A x$ takes both signs: eigenvalues of both signs, a saddle.

<a id="eigenvalue-test"></a>
The eigenvalue signs in each line are read off $\sum_i \lambda_i c_i^2$, in any dimension. On the unit eigenvector $q_i$ the form is $\lambda_i$, so a positive definite $A$ has every $\lambda_i > 0$; and if every $\lambda_i > 0$, the sum is positive unless every $c_i$ is $0$. This is [positive definite means positive eigenvalues](../eigenvalues-and-eigenvectors/index.md#positive-eigenvalues) in Eigenvalues and Eigenvectors. The same sum gives the Rayleigh bounds $\lambda_{\min} \lVert x \rVert^2 \leq x^\top A x \leq \lambda_{\max} \lVert x \rVert^2$, and shows that a positive definite $A$ has no eigenvalue $0$, so it is invertible.

### Moving the bowl

Add a linear term and a constant:

$$
f(x) = \tfrac{1}{2} x^\top A x - b^\top x + c
$$

The constant lifts the graph and the linear term moves it sideways; neither changes its shape. One identity says all of it.

> <a id="gradient"></a>
> **Gradient:** let $A$ be symmetric. For all $x$ and $e$
>
> $$
> f(x + e) = f(x) + (Ax - b)^\top e + \tfrac{1}{2} e^\top A e
> $$
>
> So $\nabla f(x) = Ax - b$, and the Hessian of $f$ is $A$ at every point.

**Idea.** Multiply out $f(x + e)$ and sort its terms by how many factors $e$ they have. The terms with none make $f(x)$, those with one the slope, those with two the curvature.

1. Multiply out the quadratic term. The two cross terms are equal, since $e^\top A x$ is a number and $A$ is symmetric: $e^\top A x = x^\top A e = (Ax)^\top e$.

   $$
   \begin{aligned}
   \tfrac{1}{2}(x + e)^\top A (x + e) &= \tfrac{1}{2} x^\top A x \\
   &\quad + (Ax)^\top e + \tfrac{1}{2} e^\top A e
   \end{aligned}
   $$

2. Subtract $b^\top x + b^\top e$, add $c$, and collect: the terms without $e$ are $f(x)$.

   $$
   f(x + e) = \textcolor{#2d6a4f}{f(x)} + (Ax - b)^\top e + \tfrac{1}{2} e^\top A e
   $$

3. What is left after the linear term, $\frac{1}{2} e^\top A e$, shrinks like $\lVert e \rVert^2$, faster than $e$. So the linear term is the [first-order part](../taylor-series/index.md#first-order) and its coefficient is the gradient. The quadratic term is the second-order part, $\frac{1}{2} e^\top \nabla^2 f\, e$, with nothing left over.

   $$
   \nabla f(x) = Ax - b, \qquad \nabla^2 f(x) = A \qquad \blacksquare
   $$

**So.** <a id="expansion"></a><a id="hessian"></a>The [second-order expansion](../taylor-series/index.md#second-order) of $f$ is exact, at every point. For a matrix that is not symmetric, the gradient is $\frac{1}{2}(A + A^\top) x - b$, not $Ax - b$: use the symmetric part, which gives the same $f$.

> <a id="minimizer"></a>
> **Minimizer:** let $A$ be symmetric positive definite. Then $Ax = b$ has exactly one solution $x^*$, and for every $e$
>
> $$
> f(x^* + e) = f(x^*) + \tfrac{1}{2} e^\top A e
> $$
>
> So $x^*$ is the only minimizer of $f$: $f(x) > f(x^*)$ for every $x \neq x^*$.

**Idea.** At the bottom of the bowl the slope is zero, and what is left is the bowl itself.

1. A positive definite $A$ has no eigenvalue $0$, so it is invertible, and $x^* = A^{-1} b$ is the one solution.

   $$
   A x^* = b
   $$

2. In the [gradient identity](#gradient) at $x^*$ the slope term vanishes.

   $$
   \begin{aligned}
   f(x^* + e) &= f(x^*) + \textcolor{#b2573f}{(A x^* - b)^\top e} + \tfrac{1}{2} e^\top A e \\
   &= f(x^*) + \tfrac{1}{2} e^\top A e
   \end{aligned}
   $$

3. Every $x \neq x^*$ is $x^* + e$ with $e \neq 0$, and the bowl is positive there.

   $$
   f(x) - f(x^*) = \tfrac{1}{2} e^\top A e > 0 \qquad \blacksquare
   $$

**So.** Minimizing $f$ and solving $Ax = b$ are one problem, and the height above the bottom is the quadratic form of the error $e = x - x^*$. In the eigenvector coordinates of $e$ the level set $f = f(x^*) + k$ is $\frac{1}{2} \sum_i \lambda_i c_i^2 = k$: an ellipse around $x^*$ with semi-axis $\sqrt{2k / \lambda_i}$ along $q_i$, long where the bowl is flat. The gradient $Ax - b = Ae$ points outwards, since $e^\top A e > 0$.

The example of [Steepest Descent](../steepest-descent/index.md) has $A = \begin{pmatrix} 3 & 2 \\ 2 & 6 \end{pmatrix}$ and $b = (2, -8)$, so $x^* = (2, -2)$ and $f(x^*) = -10$. Its eigenvalues are $7$ along $q_1 = (1, 2)/\sqrt{5}$ and $2$ along $q_2 = (-2, 1)/\sqrt{5}$:

![The level sets f = −9, −6 and −1 of the example: three nested ellipses around x* = (2, −2), tilted. The eigenvector q₁ of the eigenvalue 7 runs along their short axis and q₂ of the eigenvalue 2 along their long axis; on the middle ellipse the semi-axes are drawn, the green one along q₁ about half as long as the rust one along q₂. Arrows of the gradient Ax − b on the outer ellipse all point outwards, away from x*.](assets/ellipses.svg)

<a id="energy-inner-product"></a>
**Energy inner product:** for a symmetric positive definite $A$, $\langle u, v \rangle_A = u^\top A v$ is an inner product: linear in each argument, symmetric, and positive for $u = v \neq 0$. Its norm $\lVert e \rVert_A = \sqrt{e^\top A e}$ is the energy norm, and the minimizer identity reads

$$
f(x) - f(x^*) = \tfrac{1}{2} \lVert x - x^* \rVert_A^2
$$

So the ellipses in the picture are the circles of this norm. In the variables $y = A^{1/2} x$, with the [square root](../eigenvalues-and-eigenvectors/index.md#square-root) of $A$, they become ordinary circles.

<a id="not-positive-definite"></a>
### When A is not positive definite

The moving picture shows what can go wrong.

- **A cap or a saddle** ($e^\top A e < 0$ for some $e$): along the line $x + te$, $f = f(x) + t\, \nabla f(x)^\top e + \frac{1}{2} t^2\, e^\top A e$ falls without end. There is no minimum, and a solution of $Ax = b$ is a saddle point or a maximum.
- **A trough** (positive semidefinite, with an eigenvalue $0$): if $Ax = b$ has a solution $\hat{x}$, then $f(\hat{x} + e) = f(\hat{x}) + \frac{1}{2} e^\top A e \geq f(\hat{x})$, and the minimizers are the whole flat floor, $\hat{x} + e$ with $Ae = 0$. If it has none, the trough is tilted along its floor and $f$ has no minimum, as for $\frac{1}{2} x_1^2 - x_2$.

### Where it is used

- [Steepest Descent](../steepest-descent/index.md): the method minimizes $f$, with the [gradient](#gradient) $Ax - b$ and the [minimizer](#minimizer) $x^*$; the residual is $r = b - Ax = -Ae$, and its [energy norm](../steepest-descent/index.md#energy-norm) is the [energy inner product](#energy-inner-product) here.
- [Conjugate Directions](../conjugate-directions/index.md#a-orthogonal): conjugate means orthogonal in the [energy inner product](#energy-inner-product), and each exact line search uses $\nabla f = Ax - b$ and $d^\top A d > 0$.
- [Conjugate Gradient](../conjugate-gradient/index.md): its starting point is the identity $f(x^* + e) = f(x^*) + \frac{1}{2} e^\top A e$ of the [minimizer](#minimizer).
- [Local Minima and Saddle Points](../local-minima-and-saddle-points/index.md#classification): near a stationary point a function is the quadratic form of its Hessian, and its [definiteness](#definiteness) decides the kind of the point.
- [Taylor Series, second-derivative test](../taylor-series/index.md#second-derivative-test): a positive definite Hessian makes the second-order term positive in every direction, by the [definition](#definiteness).
<!-- recovered:end -->

## Items to Recheck

- Rewritten twice; the author has not reviewed either version. Status left at Draft; no tags.
- Kept from the original: the quadratic form and its $2 \times 2$ expansion with $(a_{12} + a_{21})\, x_1 x_2$; the definition of positive definite; $f(x) = \frac{1}{2} x^\top A x - b^\top x + c$ with gradient $Ax - b$ for a symmetric $A$ ($\frac{1}{2}(A + A^\top) x - b$ in general); setting it to zero gives $Ax = b$; the perturbation proof that the solution is the minimum.
- Notation: $f'$ is now $\nabla f$, transposes are $^\top$, the solution of $Ax = b$ is $x^*$, as in the Optimization notes.
- Fixed in the perturbation proof: the original grouped $\frac{1}{2}(x^\top A x - b^\top x + c)$, which halves $b^\top x$ and $c$, and used $x^\top A = b^\top$, which needs $A$ symmetric; the proof now goes through the gradient identity. Added that $Ax = b$ has exactly one solution and that the minimum is strict and global.
- Second rewrite (23 November, "confusing and too much"): the page now leads with the eigenvector coordinates and the moving surface (`shape.js`, two eigenvalue sliders, a tour through bowl, trough, saddle, ridge and cap). The proof that definiteness is read from the eigenvalue signs moved to Eigenvalues and Eigenvectors (`#positive-eigenvalues`), with only the one-line reason kept here. Cut: the five-step gradient proof for a non-symmetric $A$ (now three steps, symmetric only, with the general formula stated), the worked-example bullet list, the separate "Hessian" paragraph (`#hessian` and `#expansion` now sit on the "So" of the gradient identity), and the slices and gradient-field figures, merged into `ellipses.svg`.
- Figures, drawn by `math-zen/tools/figures/quadratic-forms.py`: `shape.svg` (the four shapes, the plain version of `shape.js`) and `ellipses.svg` (the example of the Optimization notes, $A = [[3, 2], [2, 6]]$, $b = (2, -8)$). The original had no pictures.
- The moving picture uses `color-mix()` for the face colours; it needs a browser from 2023 or later.

## Used in / Applications

- [Conjugate Directions](../conjugate-directions/index.md)
- [Conjugate Gradient](../conjugate-gradient/index.md)
- [Local Minima and Saddle Points](../local-minima-and-saddle-points/index.md)
- [Steepest Descent](../steepest-descent/index.md)
- [Trust Region Policy Optimization](../../papers/trust-region-policy-optimization/index.md)

## Reading Series

- [Mathematics Behind Policy Optimization](../../series/understanding-policy-optimization/index.md)

## Topic

[Mathematics, Probability & Statistics](../../topics/mathematics/index.md)
