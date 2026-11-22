---
id: "note-conjugate-directions"
type: "note"
title: "Conjugate Directions"
primary_topic: "mathematics"
status: "draft"
review_status: "unreviewed"
origin: "rewritten"
source_repository: "https://github.com/yifanxuaaa/ai-study-note"
source_commit: "cbec2c6634bbab56d94af7a3fae70121d02c1f50"
source_path: "math.md"
source_lines: [581, 672]
---

# Conjugate Directions

> Stretch space by the square root of A and the contours of a quadratic become circles. Directions that are perpendicular there are called conjugate, and one step along each of n of them reaches the minimum.

## Source

[Archived original writing](../../archive/ai-study-note/math.md) · [Source at the recovered commit](https://github.com/yifanxuaaa/ai-study-note/blob/cbec2c6634bbab56d94af7a3fae70121d02c1f50/math.md#L581-L672)

## Prerequisites

- [Quadratic Forms and Positive Definiteness](../quadratic-forms/index.md)
- [Eigenvalues and Eigenvectors](../eigenvalues-and-eigenvectors/index.md)
- [Steepest Descent](../steepest-descent/index.md)
- [Gradient and Level Curves](../gradient/index.md)

## Writing

<!-- recovered:start -->
### What it is

We minimize $f(x) = \frac{1}{2} x^\top A x - b^\top x$ with $A$ symmetric positive definite, which is the same as solving $Ax = b$: the [gradient](../quadratic-forms/index.md#gradient) is $Ax - b$ and the [one minimizer](../quadratic-forms/index.md#minimizer) is $x^* = A^{-1} b$. [Steepest descent](../steepest-descent/index.md) zigzags towards $x^*$ and searches the same directions again and again. A better plan: choose $n$ directions, take one step along each, and never come back. That works when the directions are conjugate.

<a id="a-orthogonal"></a>
**A-orthogonal:** two vectors $u, v$ are A-orthogonal, or conjugate, if $u^\top A v = 0$.

The picture says what this means. Write $u^\top A v = (A^{1/2} u)^\top (A^{1/2} v)$ with the [symmetric square root](../eigenvalues-and-eigenvectors/index.md#square-root) $A^{1/2}$: conjugate vectors are vectors that become perpendicular once space is stretched by $A^{1/2}$. In the same stretched coordinates $y = A^{1/2} x$ the function is $f = f(x^*) + \frac{1}{2} \lVert y - y^* \rVert^2$, so the elliptical contours become circles.

![The plane of x: elliptical contours of f with A = [[3, 2], [2, 6]] and b = (2, −8), and a faint square grid. From x₀ = (−2, −2) a green step along a direction at 30° stops at x₁, where its dashed line touches a contour; a second green step along the conjugate direction ends at x* = (2, −2). The two steps meet at 113°.](assets/stretch.svg)
![The same picture in y = A^(1/2) x. The contours are circles, the grid is sheared, and the two steps meet at a right angle: the first stops where its line touches a circle, the second goes along the radius to the centre.](assets/stretch-round.svg)

Press Play to stretch the plane, and turn the first direction with the second slider. On circles the plan is plain geometry. The lowest point of a line is where it touches a circle, the foot of the perpendicular from the centre; from there the perpendicular direction runs straight through the centre. Back in the plane of $x$, the first step still ends where its line touches an ellipse, and the conjugate direction is the one that points from there to $x^*$.

### The step

The step along a direction $d_i$ goes to the lowest point of $f$ on that line. It can be computed without knowing $x^*$. Write the error $e_i = x_i - x^*$, which we cannot compute, and the residual $r_i = b - A x_i = -A e_i$, which we can.

> <a id="exact-line-search"></a>
> **Exact line search:** for any point $x_i$ and direction $d_i \neq 0$, $f(x_i + \alpha d_i)$ is smallest at
>
> $$
> \alpha_i = \frac{d_i^\top r_i}{d_i^\top A d_i}
> $$
>
> and at $x_{i+1} = x_i + \alpha_i d_i$ the new residual is orthogonal to the line: $d_i^\top r_{i+1} = 0$.

**Idea.** Along a line, $f$ is a parabola that opens upwards; its lowest point is where its slope is zero.

1. Write $\varphi(\alpha) = f(x_i + \alpha d_i)$ and differentiate with the chain rule and $\nabla f(x) = Ax - b$.

   $$
   \begin{aligned}
   \varphi'(\alpha) &= d_i^\top \big( A (x_i + \alpha d_i) - b \big) \\
   &= -d_i^\top r_i + \alpha\, d_i^\top A d_i
   \end{aligned}
   $$

2. The slope grows with $\alpha$ at the rate $d_i^\top A d_i > 0$, so the parabola opens upwards, and it is flat at $\alpha_i$. At that point the slope $-d_i^\top r_{i+1}$ is zero.

   $$
   \alpha_i = \frac{d_i^\top r_i}{d_i^\top A d_i}, \quad d_i^\top r_{i+1} = 0 \qquad \blacksquare
   $$

**So.** Each step stops where its line [touches a contour](../gradient/index.md#normal-to-level-set). Since $r_{i+1} = -A e_{i+1}$, the new error is A-orthogonal to the direction just used, $d_i^\top A e_{i+1} = 0$. That is why conjugacy is the right notion: asking for an ordinary right angle, $d_i^\top e_{i+1} = 0$, would need the unknown error.

### Why n steps are enough

> <a id="n-steps"></a>
> **Conjugate direction theorem:** let $d_0, \dots, d_{n-1}$ be nonzero and mutually A-orthogonal, start anywhere at $x_0$, and step $x_{k+1} = x_k + \alpha_k d_k$ by exact line search. Then after $k$ steps the residual is orthogonal to every direction used, $d_j^\top r_k = 0$ for $j < k$, and $x_k$ is the lowest point of $f$ on $x_0 + \operatorname{span}\{d_0, \dots, d_{k-1}\}$. In particular $x_n = x^*$.

**Idea.** Work in the stretched picture, where the contours are circles and the directions are perpendicular. Each step removes one coordinate of the error, for good.

1. Stretch. With $y = A^{1/2} x$ and $p_j = A^{1/2} d_j$, the contours are circles around $y^*$ and the directions are perpendicular.

   $$
   \begin{aligned}
   f &= f(x^*) + \tfrac{1}{2} \lVert y - y^* \rVert^2 \\
   p_i^\top p_j &= d_i^\top A d_j = 0 \quad (i \neq j)
   \end{aligned}
   $$

2. None of the $p_j$ is zero, because $A$ is positive definite. So they are $n$ perpendicular axes, and the first error has a coordinate $c_j$ on each.

   $$
   \begin{aligned}
   \lVert p_j \rVert^2 &= d_j^\top A d_j > 0 \\
   y_0 - y^* &= \textstyle\sum_{j=0}^{n-1} c_j p_j
   \end{aligned}
   $$

3. Step $k$ moves along $p_k$ only, so it leaves the other coordinates alone. It stops at the foot of the perpendicular from the centre, where the error has nothing left along $p_k$. So it clears coordinate $k$, and no later step brings it back.

   $$
   y_k - y^* = \sum_{j=k}^{n-1} c_j p_j
   $$

4. After $k$ steps the error is perpendicular to $p_0, \dots, p_{k-1}$, which reads $d_j^\top A e_k = -d_j^\top r_k = 0$. The coordinates that the first $k$ directions can change are all zero, so no point of $x_0 + \operatorname{span}\{d_0, \dots, d_{k-1}\}$ is closer to the centre. After $n$ steps nothing is left.

   $$
   y_n = y^*, \qquad x_n = x^* \qquad \blacksquare
   $$

**So.** The method never revisits a direction, and in at most $n$ steps it is done. [Conjugate Gradient](../conjugate-gradient/index.md#one-term) uses the fact that $d_j^\top r_k = 0$ to make its directions cheap.

### Where the directions come from

Any basis can be turned into conjugate directions, by the Gram–Schmidt process done in the stretched picture.

> <a id="gram-schmidt-conjugation"></a>
> **Gram–Schmidt conjugation:** let $u_0, \dots, u_{n-1}$ be linearly independent. Set $d_0 = u_0$ and, for $i \geq 1$,
>
> $$
> d_i = u_i + \sum_{j=0}^{i-1} \beta_{ij} d_j, \qquad \beta_{ij} = -\frac{u_i^\top A d_j}{d_j^\top A d_j}
> $$
>
> Then $d_0, \dots, d_{n-1}$ are nonzero and mutually A-orthogonal, and $\operatorname{span}\{d_0, \dots, d_k\} = \operatorname{span}\{u_0, \dots, u_k\}$ for every $k$.

**Idea.** After stretching, $-\beta_{ij} p_j$ is the ordinary projection of $A^{1/2} u_i$ on $p_j$. Subtracting the projections on all earlier directions leaves the part of $u_i$ that is perpendicular to them, exactly as in ordinary Gram–Schmidt. It is not zero, because $u_i$ is not a combination of the earlier vectors.

**So.** The method can start from any basis, but step $i$ needs all $i$ earlier directions: about $n^3$ operations and $n^2$ numbers of memory for a dense $A$, no better than elimination. [Conjugate Gradient](../conjugate-gradient/index.md#one-term) conjugates the residuals instead, and then only the last direction is needed.

### Remarks

**Eigenvectors are conjugate.** Orthonormal eigenvectors of $A$ satisfy $v_i^\top A v_j = \lambda_j v_i^\top v_j = 0$ for $i \neq j$, so they are both perpendicular and conjugate: they are the axes of the ellipses. Finding them, however, costs more than solving $Ax = b$.

**Each iterate is the best so far.** In the theorem, $x_k$ is the lowest point not only on the last line but on the whole plane, or subspace, spanned by the steps so far. This is what makes Conjugate Gradient optimal among methods that use the same information.

**Rounding.** The $n$-step promise holds in exact arithmetic. In floating point, rounding slowly spoils conjugacy, and in practice the method is stopped when the residual is small.

### Where it is used

- [Conjugate Gradient, why one correction is enough](../conjugate-gradient/index.md#one-term): conjugate gradient is this method with the residuals as the vectors to conjugate. Step 1 there uses $d_j^\top r_k = 0$ from the conjugate direction theorem, and Gram–Schmidt conjugation keeps the span of the residuals.
- [Conjugate Gradient, what it minimizes](../conjugate-gradient/index.md#krylov-subspace): "the lowest point of $x_0 + \operatorname{span}\{d_0, \dots, d_{k-1}\}$" becomes the lowest point of a Krylov subspace.
<!-- recovered:end -->

## Items to Recheck

- Rewritten a second time (23 November 2026) for rule 6: the stretched picture first, shorter proofs tied to it. The author has not reviewed this version. Status left at Draft.
- Notation: $d_i, e_i, r_i, \alpha_i$ for the archive's $d_{(i)}, e_{(i)}, r_{(i)}, \alpha_{(i)}$; the minimizer is $x^*$; the archive's constant $c$ is dropped.
- The archive's "Orthogonal Direction" and "Conjugacy" sections are now the "So" of the exact line search: the orthogonal step needs $e_i$, the A-orthogonal one only $r_i$.
- The archive's proof of the $n$-step result (expand $e_0$ in the conjugate basis, $\delta_k = -\alpha_k$) is now four steps in the stretched coordinates $y = A^{1/2} x$; the coordinates $c_j$ there are the archive's $\delta_j$, and step 3 is $\delta_k = -\alpha_k$ seen as "the step clears coordinate $k$". The theorem now also states $d_j^\top r_k = 0$ and that $x_k$ is the best point of $x_0 + \operatorname{span}\{d_0, \dots, d_{k-1}\}$.
- Gram–Schmidt conjugation is stated with the archive's formulas and justified by its picture (ordinary Gram–Schmidt after stretching), not by an induction. The cost is given as about $n^3$ operations without the exact count.
- The example is the shared one ($A = [[3, 2], [2, 6]]$, $b = (2, -8)$, $x^* = (2, -2)$, $x_0 = (-2, -2)$, as in Steepest Descent), with the first direction at 30°. The worked numbers and the Gram–Schmidt picture of the first rewrite were dropped; the movable picture shows the numbers instead.
- Pictures: `stretch.svg` and `stretch-round.svg`, drawn by `math-zen/tools/figures/conjugate-directions.py`; `stretch.js` is the movable version (Play stretches the plane; a slider turns the first direction).
- Anchors kept for other pages: `what-it-is`, `a-orthogonal`, `exact-line-search` (and its step 1), `n-steps` (and its step 2, now "the $p_j$ are nonzero because $A$ is positive definite"), `gram-schmidt-conjugation`, `remarks`. Removed: `step-size` and `main-fact`, which no other page linked to.
- The remark on floating point is stated without proof. Spelling of the archive fixed ("guareenee", "Orthognal").

## Used in / Applications

- [Conjugate Gradient](../conjugate-gradient/index.md)

## Reading Series

- [Mathematics Behind Policy Optimization](../../series/understanding-policy-optimization/index.md)

## Topic

[Mathematics, Probability & Statistics](../../topics/mathematics/index.md)
