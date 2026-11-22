---
id: "note-conjugate-gradient"
type: "note"
title: "Conjugate Gradient"
primary_topic: "mathematics"
status: "draft"
review_status: "unreviewed"
origin: "rewritten"
source_repository: "https://github.com/yifanxuaaa/ai-study-note"
source_commit: "cbec2c6634bbab56d94af7a3fae70121d02c1f50"
source_path: "math.md"
source_lines: [673, 812]
---

# Conjugate Gradient

> Steepest descent, with each new direction bent by one correction along the last one. The bent directions are conjugate, so the method reaches the minimum of a quadratic in at most n steps, at the cost of one product with the matrix per step.

## Source

[Archived original writing](../../archive/ai-study-note/math.md) · [Source at the recovered commit](https://github.com/yifanxuaaa/ai-study-note/blob/cbec2c6634bbab56d94af7a3fae70121d02c1f50/math.md#L673-L812)

## Prerequisites

- [Quadratic Forms and Positive Definiteness](../quadratic-forms/index.md)
- [Eigenvalues and Eigenvectors](../eigenvalues-and-eigenvectors/index.md)
- [Steepest Descent](../steepest-descent/index.md)
- [Conjugate Directions](../conjugate-directions/index.md)

## Writing

<!-- recovered:start -->
### What it is

Conjugate gradient minimizes $f(x) = \frac{1}{2} x^\top A x - b^\top x$ for a symmetric positive definite $A$, that is, it solves $Ax = b$. It is the [method of conjugate directions](../conjugate-directions/index.md) with directions made on the way. The first direction is the residual $r_0 = b - Ax_0 = -\nabla f(x_0)$, so the first step is a [steepest descent](../steepest-descent/index.md#iteration) step. Every later direction is the new residual, where steepest descent would go, bent by one multiple of the direction before:

$$
d_{k+1} = r_{k+1} + \beta_{k+1} d_k
$$

That one correction is enough to make the new direction conjugate to all the earlier ones. So conjugate gradient inherits the $n$-step promise of conjugate directions, while it keeps only the last direction in memory.

![Elliptical contours of f with A = [[3, 2], [2, 6]] and b = (2, −8), and two paths from x₀ = (−2, −2). Both first step to x₁ = (0.08, −0.61). Steepest descent, in rust, then zigzags at right angles towards x* = (2, −2) and is still 0.013 away in the A-norm after nine steps. Conjugate gradient, in green, goes straight from x₁ to x*: its direction is the residual r₁, drawn in rust as the direction steepest descent takes, plus the dashed correction β₁d₀, and both are drawn scaled by α₁ so that they end at x*.](assets/race.svg)

Press Play. Both methods leave $x_0$ along $r_0$ and stop at the same $x_1$, where the line touches a contour. There steepest descent turns a right angle along $r_1$. Conjugate gradient adds a little of its old direction to $r_1$, and the bent direction points straight at $x^*$: two steps, and $n = 2$.

### The algorithm

<a id="definition"></a>
**Conjugate gradient:** from any $x_0$, with $r_0 = b - A x_0$ and $d_0 = r_0$, repeat until $\lVert r_k \rVert$ is small:

$$
\begin{aligned}
\alpha_k &= r_k^\top r_k \,/\, d_k^\top A d_k \\
x_{k+1} &= x_k + \alpha_k d_k \\
r_{k+1} &= r_k - \alpha_k A d_k \\
\beta_{k+1} &= r_{k+1}^\top r_{k+1} \,/\, r_k^\top r_k \\
d_{k+1} &= r_{k+1} + \beta_{k+1} d_k
\end{aligned}
$$

The step $\alpha_k$ is the [exact line search](../conjugate-directions/index.md#exact-line-search) along $d_k$, written with $r_k^\top r_k$ in place of $d_k^\top r_k$ (they are equal, step 4 below), and $r_{k+1}$ is $b - A x_{k+1}$ multiplied out. A step costs one product $A d_k$, two inner products and three vector updates, and only four vectors are kept: $x$, $r$, $d$ and $A d$. With $m$ nonzero entries in $A$ a step costs $O(m + n)$.

### Why one correction is enough

[Gram–Schmidt conjugation](../conjugate-directions/index.md#gram-schmidt-conjugation) of the residuals would subtract from $r_{k+1}$ a multiple of every earlier direction. All of those multiples but the last turn out to be zero.

> <a id="one-term"></a>
> **One term:** conjugating the residuals needs only the last direction. While the residuals are nonzero, $r_{k+1}^\top A d_j = 0$ for every $j < k$, and the one remaining coefficient is
>
> $$
> \beta_{k+1} = -\frac{r_{k+1}^\top A d_k}{d_k^\top A d_k} = \frac{r_{k+1}^\top r_{k+1}}{r_k^\top r_k}
> $$

**Idea.** The residuals are mutually orthogonal, and $A$ turns an old direction $d_j$ into a difference of two consecutive residuals, $r_j - r_{j+1}$. A new residual is orthogonal to both unless $r_{j+1}$ is itself.

1. The residuals are orthogonal. Up to step $k$ the directions are conjugate, so by the [conjugate direction theorem](../conjugate-directions/index.md#n-steps) $r_{k+1}$ is orthogonal to $d_0, \dots, d_k$. These span the same space as $r_0, \dots, r_k$, because each $d_j$ is $r_j$ plus earlier directions.

   $$
   r_{k+1}^\top r_j = 0 \qquad (j \leq k)
   $$

2. Solve the residual update of step $j$ for $A d_j$.

   $$
   A d_j = \frac{1}{\alpha_j} \big( r_j - r_{j+1} \big)
   $$

3. Multiply by $r_{k+1}^\top$. For $j < k$ both residuals on the right are old ones, and both products vanish by step 1. For $j = k$ only the second survives.

   $$
   \begin{aligned}
   r_{k+1}^\top A d_j &= 0 \quad (j < k) \\
   r_{k+1}^\top A d_k &= -\frac{r_{k+1}^\top r_{k+1}}{\alpha_k}
   \end{aligned}
   $$

4. Put this into the coefficient. By the line search, $\alpha_k\, d_k^\top A d_k = d_k^\top r_k$, and $d_k^\top r_k = r_k^\top r_k$ because $r_k$ is orthogonal to $d_{k-1}$.

   $$
   \beta_{k+1} = \frac{r_{k+1}^\top r_{k+1}}{\alpha_k\, d_k^\top A d_k} = \frac{r_{k+1}^\top r_{k+1}}{\textcolor{#2d6a4f}{r_k^\top r_k}} \qquad \blacksquare
   $$

**So.** Older directions can be forgotten: the new direction only needs the last one. Each $d_{k+1}$ is conjugate to all earlier directions, so step 1 holds again at the next step, and the conjugate direction theorem gives $x_n = x^*$.

### What it minimizes

Each step multiplies by $A$ once more, so after $k$ steps everything the method has built lies in the Krylov subspace

$$
\mathcal{K}_k = \operatorname{span}\{r_0, A r_0, \dots, A^{k-1} r_0\}
$$

> <a id="krylov-subspace"></a>
> **Krylov subspace:** while the residuals are nonzero, $\operatorname{span}\{d_0, \dots, d_{k-1}\} = \mathcal{K}_k$, and $x_k$ is the point of $x_0 + \mathcal{K}_k$ where $f$ is smallest.

**Idea.** The directions grow one power of $A$ at a time; and conjugate directions always give the best point of the space they span.

1. $d_0 = r_0$ lies in $\mathcal{K}_1$. The update $r_{k+1} = r_k - \alpha_k A d_k$ adds at most one more power of $A$, and $d_{k+1} = r_{k+1} + \beta_{k+1} d_k$ adds nothing new. So the first $k$ directions lie in $\mathcal{K}_k$; they are conjugate and nonzero, hence independent, and $\mathcal{K}_k$ is spanned by $k$ vectors, so the two spaces are equal.

   $$
   \operatorname{span}\{d_0, \dots, d_{k-1}\} = \mathcal{K}_k
   $$

2. The [conjugate direction theorem](../conjugate-directions/index.md#n-steps) says $x_k$ is the lowest point of $x_0 + \operatorname{span}\{d_0, \dots, d_{k-1}\}$: any $v$ in $\mathcal{K}_k$ adds $\frac{1}{2} v^\top A v \geq 0$ to $f$, because the error $e_k$ is A-orthogonal to it.<a id="krylov-subspace-step-5"></a>

   $$
   \begin{aligned}
   f(x_k + v) &= f(x_k) + \tfrac{1}{2} v^\top A v \\
   &\geq f(x_k) \qquad \blacksquare
   \end{aligned}
   $$

**So.** Steepest descent searches the same spaces, since its residuals also gain one power of $A$ per step, but it does not find their best points. From the same start, conjugate gradient is never behind at any step. In terms of polynomials: the error after $k$ steps is $e_k = p(A)\, e_0$ for a polynomial $p$ of degree at most $k$ with $p(0) = 1$, and conjugate gradient picks the best such $p$. If $A$ has only $m$ distinct eigenvalues, the polynomial with roots at all of them removes the error entirely, so the method finishes in $m$ steps.

![The error ‖x_k − x*‖_A relative to the start, on a log scale from 1 down to 10⁻¹⁶, against the step k, for a diagonal system with n = 20 eigenvalues spread evenly from 1 to 100. The green conjugate gradient curve lies below the rust steepest descent curve at every step, falls to about 10⁻⁵ at step 19, and drops to rounding error at step 20 = n. Steepest descent is still at about 0.5 after 25 steps.](assets/error.svg)

On a larger system the picture is the same. Play draws both runs step by step; the switches change the size $n$ and the eigenvalues. With eigenvalues spread out, conjugate gradient falls slowly and then drops to rounding error at step $n$. With only three distinct eigenvalues, it is done after three steps, however large $n$ is.

<details>
<summary>The example in numbers</summary>

$A = \begin{pmatrix} 3 & 2 \\ 2 & 6 \end{pmatrix}$, $b = (2, -8)$, $x^* = (2, -2)$, $x_0 = (-2, -2)$, as in the race above and in [Steepest Descent](../steepest-descent/index.md).

- **Step 0.** $r_0 = d_0 = (12, 8)$, $A d_0 = (52, 72)$, so $\alpha_0 = \frac{208}{1200} = \frac{13}{75}$ and $x_1 = (0.08, -0.613)$. Then $r_1 = (2.987, -4.48)$, at a right angle to $r_0$.
- **The bend.** $\beta_1 = \frac{r_1^\top r_1}{r_0^\top r_0} = \frac{28.99}{208} \approx 0.139$, so $d_1 = r_1 + 0.139\, d_0 = (4.66, -3.36)$. Check: $d_1^\top A d_0 = 4.66 \cdot 52 - 3.36 \cdot 72 \approx 0$.
- **Step 1.** $\alpha_1 = \frac{r_1^\top r_1}{d_1^\top A d_1} \approx 0.412$, and $x_2 = x_1 + \alpha_1 d_1 = (2, -2) = x^*$.

</details>

### Remarks

**How fast.** With $\kappa = \lambda_{\max} / \lambda_{\min}$, the ratio of the [largest and smallest eigenvalues](../eigenvalues-and-eigenvectors/index.md#rayleigh) of $A$, the standard bound, in the [energy norm](../steepest-descent/index.md#energy-norm), is $\lVert e_k \rVert_A \leq 2 \big( \frac{\sqrt{\kappa} - 1}{\sqrt{\kappa} + 1} \big)^k \lVert e_0 \rVert_A$, against $\frac{\kappa - 1}{\kappa + 1}$ per step for steepest descent. It is stated here without proof. For $\kappa = 100$, as in the error picture, that is $0.82$ per step against $0.98$.

**In floating point.** Rounding slowly spoils the orthogonality of the residuals, so $x_n$ is not exact on hard problems, and the method is stopped when $\lVert r_k \rVert$ is small compared with $\lVert b \rVert$, usually long before $n$ steps.

**Only products with $A$.** The matrix enters only through $v \mapsto A v$, so it never has to be formed or stored, only applied.

**Symmetric positive definite.** Symmetry makes $Ax - b$ the gradient and conjugacy a symmetric relation; positive definiteness makes $d^\top A d > 0$ and $x^*$ a minimum. For other matrices, other Krylov methods are used.

### Where it is used

- [Trust Region Policy Optimization](../../papers/trust-region-policy-optimization/index.md), planned: each update solves a linear system with the Fisher information matrix by a few steps of conjugate gradient, using only products of that matrix with vectors.
<!-- recovered:end -->

## Items to Recheck

- Rewritten a second time (23 November 2026) for rule 6: the race picture first, the algorithm, then two short proofs. The author has not reviewed this version.
- Notation: plain subscripts $x_k, r_k, d_k, \alpha_k$ instead of $x_{(i)}$; the solution is $x^*$, the error $e_k = x_k - x^*$. Indices now run over $k$, as in the archive's algorithm, written for step $k + 1$.
- The example is now the shared one ($A = [[3, 2], [2, 6]]$, $b = (2, -8)$, $x_0 = (-2, -2)$, as in Steepest Descent and Conjugate Directions) instead of $A = [[5, 2], [2, 2]]$, $b = (7, 4)$. Its numbers are rounded; it is folded under "The example in numbers".
- The archive's four "preliminaries" are now inside the One term proof: the residual update is in the algorithm, $r_i \perp d_j$ and the orthogonality of residuals are step 1 (from the conjugate direction theorem, with the induction only mentioned), $\alpha_i d_i^\top A d_i = d_i^\top r_i$ and $d_i^\top r_i = r_i^\top r_i$ are step 4. The case analysis for $r_i^\top A d_j$ is steps 2 and 3.
- Fixed in the first rewrite and kept: the archive's final formula read $d_{(i+1)} = r_{(i)} + \beta_i d_{(i)}$, an index slip; the algorithm's loop started at $i = 1$.
- The Krylov statement is proved in two steps instead of six; the old anchor `krylov-subspace-step-5` (once linked from Quadratic Forms, kept for old links) is kept as an inline anchor at step 2, where $f(x_k + v)$ is expanded. The remark that $m$ distinct eigenvalues mean $m$ steps is given with its one-line polynomial reason, not proved.
- Removed: the separate "Orthogonal residuals" statement (now step 1 of One term), the "Central formula" paragraph (now the opening and the algorithm) and the second-step picture (now part of the race). Anchors removed: `orthogonal-residuals`, `one-term-formula`, `example`; no other page linked to them.
- The convergence bound and the floating-point behaviour are stated without proof.
- Pictures: `race.svg` and `error.svg`, drawn by `math-zen/tools/figures/conjugate-gradient.py`. `race.js` animates the race and builds d₁ from r₁ and β₁d₀ at x₁; `error.js` recomputes both runs for n = 10, 20, 40 and for eigenvalues spread over [1, 100] or only 1, 10 and 100.
- No published page uses conjugate gradient yet; "Where it is used" names only the planned TRPO paper.

## Used in / Applications

- [Trust Region Policy Optimization](../../papers/trust-region-policy-optimization/index.md)

## Reading Series

- [Mathematics Behind Policy Optimization](../../series/understanding-policy-optimization/index.md)

## Topic

[Mathematics, Probability & Statistics](../../topics/mathematics/index.md)
