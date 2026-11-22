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

> The quadratic form xᵀAx and the quadratic f(x) = ½xᵀAx − bᵀx + c: its gradient and Hessian, definiteness read from the eigenvalues, and why for a symmetric positive definite A the solution of Ax = b is the one minimum of f.

## Source

[Archived original writing](../../archive/ai-study-note/math.md) · [Source at the recovered commit](https://github.com/yifanxuaaa/ai-study-note/blob/cbec2c6634bbab56d94af7a3fae70121d02c1f50/math.md#L305-L378)

## Prerequisites

- [Gradient and Level Curves](../gradient/index.md)
- [Eigenvalues and Eigenvectors](../eigenvalues-and-eigenvectors/index.md)

## Writing

<!-- recovered:start -->
### What it is

Let $A \in \mathbb{R}^{n \times n}$ with entries $a_{ij}$. The quadratic form of $A$ is the function

$$
x \mapsto x^\top A x = \sum_{i=1}^{n} \sum_{j=1}^{n} a_{ij}\, x_i x_j
$$

Every term has degree two. For $n = 2$:

$$
\begin{aligned}
x^\top A x &= a_{11} x_1^2 + a_{12} x_1 x_2 + a_{21} x_2 x_1 + a_{22} x_2^2 \\
&= a_{11} x_1^2 + (a_{12} + a_{21})\, x_1 x_2 + a_{22} x_2^2
\end{aligned}
$$

<a id="symmetric-part"></a>
**Only the symmetric part matters:** $x^\top A x$ is a number, so it equals its transpose $x^\top A^\top x$, and the average of the two is

$$
x^\top A x = x^\top S x, \qquad S = \tfrac{1}{2}(A + A^\top)
$$

In the example $a_{12}$ and $a_{21}$ enter only through their sum. Two matrices with the same symmetric part have the same quadratic form, so from here on $A$ is symmetric unless said otherwise; for $n = 2$ the form is then $a_{11} x_1^2 + 2a_{12} x_1 x_2 + a_{22} x_2^2$.

<a id="definiteness"></a>
**Definiteness:** a symmetric $A$ is

- **positive definite** if $x^\top A x > 0$ for every $x \neq 0$, and **positive semidefinite** if $x^\top A x \geq 0$ for every $x$;
- **negative definite** or **negative semidefinite** if $-A$ is positive definite or positive semidefinite;
- **indefinite** if $x^\top A x$ takes both positive and negative values.

The graph of $z = x^\top A x$ shows the kind. Each picture uses a diagonal matrix, whose eigenvalues are its diagonal entries; [the eigenvalues decide the kind](#eigenvalue-test) in general.

![The surface z = x² + 2y² over the unit disc, a bowl coloured green, with its lowest point at the origin. The curves along the x axis and the y axis are parabolas that open upwards, labelled λ = 1 and λ = 2.](assets/bowl.svg)
![The surface z = −x² − 2y² over the unit disc, a cap coloured rust, with its highest point at the origin. The curves along the x and y axes are parabolas that open downwards, labelled λ = −1 and λ = −2.](assets/cap.svg)

![The surface z = x² − 2y² over the unit disc, a saddle, green where it rises along the x axis and rust where it falls along the y axis. The parabola along x, labelled λ = 1, opens upwards; the one along y, labelled λ = −2, opens downwards.](assets/saddle.svg)
![The surface z = x² over the unit disc, a trough. The parabola along x, labelled λ = 1, opens upwards; along the y axis, labelled λ = 0, the surface is flat at height 0, so every point of the y axis is a lowest point.](assets/trough.svg)

The quadratic form is the second-order part of the function

$$
f(x) = \tfrac{1}{2} x^\top A x - b^\top x + c, \qquad b \in \mathbb{R}^n,\ c \in \mathbb{R}
$$

whose minimum is the subject of the [optimization notes](../steepest-descent/index.md). The constant $c$ moves the graph up or down and changes nothing else. Everything about $f$ follows from one identity, proved [below](#gradient) with the gradient.

<a id="expansion"></a>
**Exact expansion:** for symmetric $A$, all $x$ and all $e$ in $\mathbb{R}^n$,

$$
f(x + e) = f(x) + (Ax - b)^\top e + \tfrac{1}{2} e^\top A e
$$

The part linear in $e$ is the gradient term, $\nabla f(x) = Ax - b$. The part quadratic in $e$ is the quadratic form of $A$, with no remainder. At a point $x^*$ with $Ax^* = b$ the linear part vanishes and $f(x^* + e) = f(x^*) + \frac{1}{2} e^\top A e$: around $x^*$, $f$ is its own quadratic form, one of the four shapes. When $A$ is positive definite it is the bowl, and $x^*$ is the [minimizer](#minimizer).

### Why it holds

> <a id="gradient"></a>
> **Gradient:** let $A \in \mathbb{R}^{n \times n}$, not necessarily symmetric, and $f(x) = \frac{1}{2} x^\top A x - b^\top x + c$. Then for all $x$ and $e$
>
> $$
> \begin{aligned}
> f(x + e) &= f(x) + \nabla f(x)^\top e + \tfrac{1}{2} e^\top A e \\
> \nabla f(x) &= \tfrac{1}{2}(A + A^\top)\, x - b
> \end{aligned}
> $$
>
> If $A$ is symmetric, $\nabla f(x) = Ax - b$.

**Idea.** Multiply out $f(x + e)$. The terms with one factor $e$ are linear in $e$, and their coefficients are the partial derivatives.

1. Multiply out the quadratic term; the matrix product distributes over sums.

   $$
   \begin{aligned}
   (x + e)^\top A (x + e) &= x^\top A x + x^\top A e \\
   &\quad + e^\top A x + e^\top A e
   \end{aligned}
   $$

2. $e^\top A x$ is a number, so it equals its transpose $x^\top A^\top e$. Write $g = \frac{1}{2}(A + A^\top)\, x - b$; since $A + A^\top$ is symmetric, $x^\top (A + A^\top) e = \big((A + A^\top) x\big)^\top e$.

   $$
   \begin{aligned}
   &\tfrac{1}{2}\big(x^\top A e + e^\top A x\big) - b^\top e \\
   &\quad = \tfrac{1}{2}\, x^\top (A + A^\top)\, e - b^\top e = g^\top e
   \end{aligned}
   $$

3. Put steps 1 and 2 into $f(x + e) = \frac{1}{2}(x + e)^\top A (x + e) - b^\top x - b^\top e + c$. The terms without $e$ are $f(x)$.

   $$
   \begin{aligned}
   f(x + e) &= \textcolor{#2d6a4f}{\tfrac{1}{2} x^\top A x - b^\top x + c} \\
   &\quad + g^\top e + \tfrac{1}{2} e^\top A e \\
   &= f(x) + g^\top e + \tfrac{1}{2} e^\top A e
   \end{aligned}
   $$

4. Take $e = h u_k$, with $u_k$ the $k$-th standard basis vector, so that $g^\top e = h g_k$ and $e^\top A e = h^2 a_{kk}$. Divide by $h$ and let $h \to 0$.

   $$
   \begin{aligned}
   \frac{\partial f}{\partial x_k}(x) &= \lim_{h \to 0} \frac{f(x + h u_k) - f(x)}{h} \\
   &= \lim_{h \to 0} \big( g_k + \tfrac{1}{2} h\, a_{kk} \big) = g_k
   \end{aligned}
   $$

5. The partial derivatives are the components of the [gradient](../gradient/index.md#what-it-is), so $\nabla f(x) = g$, and step 3 is the expansion. If $A$ is symmetric, $A + A^\top = 2A$.

   $$
   \begin{aligned}
   \nabla f(x) &= \tfrac{1}{2}(A + A^\top)\, x - b \\
   &= Ax - b \qquad \blacksquare
   \end{aligned}
   $$

**So.** With a symmetric $A$ the [exact expansion](#expansion) holds, and setting the gradient to zero turns the minimization of $f$ into the linear system $Ax = b$. For a matrix that is not symmetric, $Ax - b$ is not the gradient; replace $A$ by its [symmetric part](#symmetric-part), which gives the same $f$.

<a id="hessian"></a>
**Hessian:** for symmetric $A$, the Hessian of $f$ is $A$ at every point, since $\frac{\partial}{\partial x_j} (Ax - b)_i = a_{ij}$. So the exact expansion is the [second-order expansion](../taylor-series/index.md#second-order) of $f$ with nothing left over, and the definiteness of $A$ is the definiteness of the Hessian, which [classifies a stationary point](../local-minima-and-saddle-points/index.md#classification). For a quadratic the answer holds on all of $\mathbb{R}^n$, not only near the point, as the [minimizer](#minimizer) theorem shows.

> <a id="eigenvalue-test"></a>
> **Definiteness by eigenvalues:** let $A$ be symmetric with eigenvalues $\lambda_1, \dots, \lambda_n$. Then $A$ is
>
> - positive definite if and only if every $\lambda_i > 0$, and positive semidefinite if and only if every $\lambda_i \geq 0$;
> - negative definite if and only if every $\lambda_i < 0$, and negative semidefinite if and only if every $\lambda_i \leq 0$;
> - indefinite if and only if some $\lambda_i > 0$ and some $\lambda_j < 0$.

**Idea.** In an orthonormal basis of eigenvectors the form has no cross terms: it is a sum of squares weighted by the eigenvalues.

1. $A$ is symmetric, so it has real eigenvalues and orthonormal eigenvectors $q_1, \dots, q_n$ (the spectral theorem, in [Eigenvalues and Eigenvectors](../eigenvalues-and-eigenvectors/index.md)). They are a basis, so every $x$ has coordinates $c_i = q_i^\top x$, and $A q_i = \lambda_i q_i$.

   $$
   x = \sum_i c_i q_i, \qquad Ax = \sum_i \lambda_i c_i q_i
   $$

2. Multiply out $x^\top A x$; $q_i^\top q_j$ is $1$ for $i = j$ and $0$ otherwise, so only the terms with $i = j$ are left.

   $$
   \begin{aligned}
   x^\top A x &= \sum_i \sum_j c_i \lambda_j c_j\, q_i^\top q_j \\
   &= \sum_i \lambda_i c_i^2
   \end{aligned}
   $$

3. If every $\lambda_i > 0$ and $x \neq 0$, some $c_i$ is not zero, so the sum in step 2 is positive. If every $\lambda_i \geq 0$, no term is negative.

   $$
   x^\top A x = \sum_i \lambda_i c_i^2 > 0
   $$

4. Conversely, $x = q_k$ has $c_k = 1$ and every other coordinate $0$, so the form takes the value $\lambda_k$. If $A$ is positive definite this value is positive, and if $A$ is positive semidefinite it is not negative. For the negative cases apply steps 3 and 4 to $-A$, whose eigenvalues are $-\lambda_i$.

   $$
   q_k^\top A q_k = \lambda_k
   $$

5. By step 4, a positive $\lambda_k$ and a negative $\lambda_j$ give values of both signs. If there is no positive eigenvalue, the sum in step 2 is never positive, and if there is no negative one, it is never negative; either way $A$ is not indefinite.

   $$
   q_k^\top A q_k = \lambda_k > 0 > \lambda_j = q_j^\top A q_j \qquad \blacksquare
   $$

**So.** In the eigenvector coordinates the graph of $x^\top A x$ is a sum of parabolas $\lambda_i c_i^2$, one along each eigenvector, opening upwards for $\lambda_i > 0$, downwards for $\lambda_i < 0$, and flat for $\lambda_i = 0$: the bowl, the cap, the saddle and the trough. Since $\sum_i c_i^2 = \lVert x \rVert^2$, step 2 also bounds the form by the extreme eigenvalues, $\lambda_{\min} \lVert x \rVert^2 \leq x^\top A x \leq \lambda_{\max} \lVert x \rVert^2$ (the Rayleigh bounds). A positive definite $A$ has no eigenvalue $0$, so it is invertible.

The pictures take the example of the [optimization notes](../steepest-descent/index.md#example), $A = \begin{pmatrix} 3 & 2 \\ 2 & 6 \end{pmatrix}$ and $b = (2, -8)$, with eigenvalues $7$ and $2$ and the minimizer $x^* = (2, -2)$. On every line $x^* + tu$ through $x^*$, with $\lVert u \rVert = 1$, the identity below reads $f(x^* + tu) - f(x^*) = \frac{1}{2} t^2\, u^\top A u$: a parabola with its lowest point at $t = 0$, steepest along the eigenvector of $\lambda_{\max}$ and flattest along that of $\lambda_{\min}$.

![Elliptical contours of the example f around x* = (2, −2). Three lines pass through x*: a green one along the eigenvector (1, 2) of the eigenvalue 7, across the ellipses' short axis; a rust one along the eigenvector (−2, 1) of the eigenvalue 2, along their long axis; and a dashed grey horizontal one, the direction (1, 0), with uᵀAu = 3.](assets/lines.svg)
![The height of f above f(x*) along the three lines, against the distance t from x*, for t from −2 to 2. All three curves are parabolas with their lowest point 0 at t = 0, which is x*: the green ½·7t² is the steepest, the rust ½·2t² the flattest, and the dashed ½·3t² lies between them.](assets/slices.svg)

> <a id="minimizer"></a>
> **Minimizer:** let $A$ be symmetric positive definite. Then $Ax = b$ has exactly one solution $x^*$, and for every $e \in \mathbb{R}^n$
>
> $$
> f(x^* + e) = f(x^*) + \tfrac{1}{2} e^\top A e
> $$
>
> So $x^*$ is the only global minimizer of $f$: $f(x) > f(x^*)$ for every $x \neq x^*$.

**Idea.** Expand $f$ around a solution of $Ax = b$. The linear term is the gradient there, which is zero, and what is left is the quadratic form, positive in every direction.

1. If $Ax = 0$, then $x^\top A x = 0$, and since $A$ is positive definite, $x = 0$. So $A$ is invertible and $Ax = b$ has exactly one solution.

   $$
   x^* = A^{-1} b
   $$

2. The [exact expansion](#expansion) at the point $x^*$.

   $$
   \begin{aligned}
   f(x^* + e) &= f(x^*) + (A x^* - b)^\top e \\
   &\quad + \tfrac{1}{2} e^\top A e
   \end{aligned}
   $$

3. $A x^* = b$, so the middle term is zero.

   $$
   \begin{aligned}
   f(x^* + e) &= f(x^*) + \textcolor{#b2573f}{(A x^* - b)^\top e} \\
   &\quad + \tfrac{1}{2} e^\top A e \\
   &= f(x^*) + \tfrac{1}{2} e^\top A e
   \end{aligned}
   $$

4. Every $x \neq x^*$ is $x^* + e$ with $e = x - x^* \neq 0$, and then $e^\top A e > 0$ because $A$ is positive definite.

   $$
   \begin{aligned}
   f(x) &= f(x^*) + \tfrac{1}{2} e^\top A e \\
   &> f(x^*) \qquad \blacksquare
   \end{aligned}
   $$

**So.** For a symmetric positive definite $A$, minimizing $f$ and solving $Ax = b$ are the same problem, and the height of $f$ above its minimum is the quadratic form of the error $e = x - x^*$. In the eigenvector coordinates $c_i$ of $e$ it is $\frac{1}{2} \sum_i \lambda_i c_i^2$, so the level set $f = f(x^*) + k$, for $k > 0$, is an ellipsoid centred at $x^*$ with semi-axis $\sqrt{2k / \lambda_i}$ along $q_i$: longest along the eigenvector of the smallest eigenvalue. The gradient is $\nabla f(x) = Ax - b = Ae$, and

$$
e^\top \nabla f(x) = e^\top A e > 0 \qquad (e \neq 0)
$$

so the gradient always makes an acute angle with the direction away from $x^*$, and the residual $b - Ax = -\nabla f(x) = -Ae$ an acute angle with the direction towards it.

![Elliptical contours of the example f around x* = (2, −2), at the levels −8, −2, 8 and 22, with green arrows of the gradient Ax − b at the points of a grid. Every arrow crosses its contour outwards, away from x*; the arrows are short near x* and long far from it, and longest across the narrow direction of the ellipses.](assets/field.svg)

### Example

Take $A = \begin{pmatrix} 3 & 2 \\ 2 & 6 \end{pmatrix}$, $b = (2, -8)$ and $c = 0$, as in the pictures.

- **The form.** $x^\top A x = 3x_1^2 + 4x_1 x_2 + 6x_2^2$, with $a_{12} = a_{21} = 2$.
- **Definiteness.** $\det(A - \lambda I) = (3 - \lambda)(6 - \lambda) - 4 = (\lambda - 7)(\lambda - 2)$, so the eigenvalues are $7$ and $2$, with eigenvectors $(1, 2)$ and $(-2, 1)$: $A(1, 2) = (7, 14)$ and $A(-2, 1) = (-4, 2)$. Both are positive, so $A$ is positive definite.
- **The minimizer.** $x^* = (2, -2)$, since $A x^* = (6 - 4,\ 4 - 12) = (2, -8) = b$. Its value is $f(x^*) = \frac{1}{2} x^{*\top} b - b^\top x^* = -\frac{1}{2} b^\top x^* = -10$.
- **The identity at a point.** At $x = (-2, -2)$: $f(x) = \frac{1}{2}(20 + 32) - 12 = 14$, and with $e = x - x^* = (-4, 0)$, $\frac{1}{2} e^\top A e = \frac{1}{2} \cdot 3 \cdot 16 = 24 = f(x) - f(x^*)$. The gradient is $Ax - b = (-12, -8)$, and $e^\top \nabla f(x) = 48 = e^\top A e > 0$.
- **A matrix that is not symmetric.** $A' = \begin{pmatrix} 3 & 4 \\ 0 & 6 \end{pmatrix}$ has the same form, $3x_1^2 + 4x_1 x_2 + 6x_2^2$, because its symmetric part is $A$. So $\frac{1}{2} x^\top A' x - b^\top x$ is the same $f$, with the gradient $Ax - b$. At $x = (1, 0)$ the formula $A'x - b$ would give $(3, 0) - b$ instead of the true $(3, 2) - b$.

### Remarks

<a id="energy-inner-product"></a>
**Energy inner product:** if $A$ is symmetric positive definite, $\langle u, v \rangle_A = u^\top A v$ is an inner product: it is linear in each argument, symmetric because $A$ is, and $\langle u, u \rangle_A > 0$ for $u \neq 0$. Its norm $\lVert e \rVert_A = \sqrt{e^\top A e}$ is the energy norm, and the minimizer identity reads $f(x) - f(x^*) = \frac{1}{2} \lVert x - x^* \rVert_A^2$. With the symmetric square root $A^{1/2}$ of [Eigenvalues and Eigenvectors](../eigenvalues-and-eigenvectors/index.md), $A^{1/2} A^{1/2} = A$, it is $\lVert e \rVert_A = \lVert A^{1/2} e \rVert$: in the variables $y = A^{1/2} x$ the ellipsoids become spheres.

<a id="not-positive-definite"></a>
**When A is not positive definite:** let $A$ be symmetric.

- If $e^\top A e < 0$ for some $e$ (the cap and the saddle), the exact expansion along the line $x + te$ gives $f(x + te) = f(x) + t\, \nabla f(x)^\top e + \frac{1}{2} t^2\, e^\top A e \to -\infty$ as $t \to \infty$: $f$ has no minimum. A solution of $Ax = b$ is still a stationary point, a saddle point or a maximum.
- If $A$ is positive semidefinite and $\hat{x}$ solves $Ax = b$, the expansion at $\hat{x}$ gives $f(\hat{x} + e) = f(\hat{x}) + \frac{1}{2} e^\top A e \geq f(\hat{x})$: every solution is a global minimizer. By step 2 of the [eigenvalue test](#eigenvalue-test), $e^\top A e = 0$ exactly when $c_i = 0$ for every $\lambda_i \neq 0$, that is when $Ae = 0$. For a singular $A$ the minimizers are the whole flat bottom $\hat{x} + \{e : Ae = 0\}$, the trough.
- If $Ax = b$ has no solution, $f$ has no minimum, because a minimizer has $\nabla f = 0$ by the [first-order condition](../local-minima-and-saddle-points/index.md#first-order-condition). For $f = \frac{1}{2} x_1^2 - x_2$ the trough tilts down along $x_2$.

### Where it is used

- [Steepest Descent, what it is](../steepest-descent/index.md#what-it-is): the background of the method is the [gradient](#gradient) $\nabla f = Ax - b$, the [minimizer](#minimizer) $x^*$ as the solution of $Ax = b$, and the identity $f(x^* + e) = f(x^*) + \frac{1}{2} e^\top A e$; the residual $r_i = -\nabla f(x_i) = -A e_i$.
- [Steepest Descent, exact line search, step 2](../steepest-descent/index.md#exact-line-search-step-2): the slope along the search line is computed with $\nabla f(x) = Ax - b$; in step 4, $r_i^\top A r_i > 0$ because $A$ is positive definite.
- [Steepest Descent, energy norm](../steepest-descent/index.md#energy-norm): $\lVert e \rVert_A$ is the norm of the [energy inner product](#energy-inner-product), and $f(x) - f(x^*) = \frac{1}{2} \lVert x - x^* \rVert_A^2$ is the minimizer identity; [step 1 of the convergence bound](../steepest-descent/index.md#convergence-bound-step-1) rests on it.
- [Steepest Descent, how fast it converges](../steepest-descent/index.md#how-fast-it-converges): the eigenvalues of $A$ are all positive by the [eigenvalue test](#eigenvalue-test), so $\kappa = \lambda_{\max} / \lambda_{\min}$ is defined.
- [Conjugate Directions, what it is](../conjugate-directions/index.md#what-it-is): $\nabla f = Ax - b$ and the one minimizer $x^* = A^{-1} b$; [A-orthogonality](../conjugate-directions/index.md#a-orthogonal) is orthogonality in the [energy inner product](#energy-inner-product), and $A^{1/2}$ turns it into ordinary orthogonality.
- [Conjugate Directions, exact line search, step 1](../conjugate-directions/index.md#exact-line-search-step-1): the derivative along the line uses $\nabla f(x) = Ax - b$, and step 3 uses $d_i^\top A d_i > 0$ for a positive definite $A$.
- [Conjugate Directions, conjugate direction theorem, step 2](../conjugate-directions/index.md#n-steps-step-2): $d_k^\top A d_k > 0$ because $A$ is positive definite and $d_k \neq 0$, which makes conjugate directions linearly independent.
- [Conjugate Directions, remarks](../conjugate-directions/index.md#remarks): "each iterate is the best one so far" writes $f(x) - f(x^*) = \frac{1}{2} e^\top A e$ in the conjugate directions.
- [Conjugate Gradient, what it is](../conjugate-gradient/index.md#what-it-is): the gradient $Ax - b$, the minimizer and the identity $f(x^* + e) = f(x^*) + \frac{1}{2} e^\top A e$ are its starting point.
- [Conjugate Gradient, Krylov subspace, step 5](../conjugate-gradient/index.md#krylov-subspace-step-5): $f(y)$ is expanded around $x^*$ with the error $e_i + v$, by the minimizer identity and the cross term of a symmetric $A$; step 6 uses $v^\top A v \geq 0$.
- [Local Minima and Saddle Points, curvature in the eigenbasis](../local-minima-and-saddle-points/index.md#curvature): $h^\top H h = \sum_i \lambda_i c_i^2$ is step 2 of the [eigenvalue test](#eigenvalue-test) for the Hessian, and the bounds $\lambda_{\min} \leq u^\top H u \leq \lambda_{\max}$ follow from it.
- [Local Minima and Saddle Points, classification](../local-minima-and-saddle-points/index.md#classification): "every $\lambda_i > 0$ ($H$ positive definite)" and the other cases are the [eigenvalue test](#eigenvalue-test).
- [Taylor Series, second-derivative test](../taylor-series/index.md#second-derivative-test): a positive definite Hessian makes the term $\frac{1}{2} h^\top \nabla^2 f(x^* + \tau h)\, h$ positive for every $h \neq 0$, by the [definition](#definiteness).
- [Gradient and Level Curves, remarks](../gradient/index.md#remarks): measuring the length of a step as $\sqrt{v^\top A v}$ for a positive definite $A$ is the [energy norm](#energy-inner-product).
<!-- recovered:end -->

## Items to Recheck

- Rewritten; the author has not reviewed this version yet. Status left at Draft; no tags.
- Kept from the original: the quadratic form and its $2 \times 2$ expansion with $(a_{12} + a_{21})\, x_1 x_2$, becoming $2a_{12}\, x_1 x_2$ for a symmetric $A$; the definition of positive definite; $f(x) = \frac{1}{2} x^\top A x - b^\top x + c$ with $f'(x) = \frac{1}{2}(A + A^\top) x - b$, which is $Ax - b$ for a symmetric $A$; setting it to zero gives $Ax = b$; the perturbation proof that the solution is the minimum.
- Notation: $f'$ is now $\nabla f$, transposes are $^\top$, the solution of $Ax = b$ is $x^*$, as in the Optimization notes.
- The derivative $\frac{1}{2}(A + A^\top) x - b$ was stated without proof; it is now the "Gradient" statement with a five-step proof, from the same multiplying-out as the original's perturbation proof.
- Fixed in the perturbation proof: the third line grouped $\frac{1}{2}(x^\top A x - b^\top x + c)$, which halves $b^\top x$ and $c$; the terms are now collected as $f(x)$ (step 3 of "Gradient"). The original used $x^\top A = b^\top$ and $x^\top A e = b^\top e$, which needs $A$ symmetric; the proof now goes through the gradient $(Ax^* - b)^\top e$. Added that $Ax = b$ has exactly one solution (positive definite implies invertible), and that the minimum is strict and global.
- Added: only the symmetric part matters; semidefinite, negative definite and indefinite; the characterization by the signs of the eigenvalues, with a proof that uses the spectral theorem from the Eigenvalues note (linked to the page, not an anchor, because that note was being rewritten at the same time); the Hessian is $A$; the level sets are ellipsoids along the eigenvectors; the gradient points away from $x^*$; the energy inner product and $A^{1/2}$; what happens when $A$ is not positive definite.
- Added seven figures, drawn by `math-zen/tools/figures/quadratic-forms.py`: the four shapes (`bowl.svg`, `cap.svg`, `saddle.svg`, `trough.svg`) for $\mathrm{diag}(1, 2)$, $\mathrm{diag}(-1, -2)$, $\mathrm{diag}(1, -2)$, $\mathrm{diag}(1, 0)$, and for the example of the Optimization notes ($A = [[3, 2], [2, 6]]$, $b = (2, -8)$) `lines.svg`, `slices.svg` and `field.svg`. The original had no pictures.
- The worked example with $A = [[3, 2], [2, 6]]$ and the non-symmetric $A' = [[3, 4], [0, 6]]$ is new.
- The Optimization notes still name this note "planned" in plain text; links to the anchors here are suggested to their authors, not made.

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
