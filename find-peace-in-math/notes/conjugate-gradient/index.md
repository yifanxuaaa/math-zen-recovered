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

> The method of conjugate directions with the residuals as the vectors to conjugate: each new direction needs only the one before it, so a step costs one product with the matrix.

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

Let $A \in \mathbb{R}^{n \times n}$ be symmetric positive definite and $b \in \mathbb{R}^n$. The quadratic

$$
f(x) = \tfrac{1}{2} x^\top A x - b^\top x
$$

has the [gradient](../quadratic-forms/index.md#gradient) $Ax - b$ and its [only minimizer](../quadratic-forms/index.md#minimizer) is the solution $x^*$ of $Ax = b$. Since $Ax^* = b$, for every $e$

$$
f(x^* + e) = f(x^*) + \tfrac{1}{2} e^\top A e
$$

An iteration produces points $x_0, x_1, \dots$ with error $e_i = x_i - x^*$ and residual $r_i = b - Ax_i = -Ae_i$, which is also $-\nabla f(x_i)$.

The [method of conjugate directions](../conjugate-directions/index.md) steps along nonzero directions $d_0, d_1, \dots$ that are $A$-orthogonal, $d_j^\top A d_k = 0$ for $j \neq k$, with the step that minimizes $f$ on each line:

$$
x_{i+1} = x_i + \alpha_i d_i, \qquad \alpha_i = \frac{d_i^\top r_i}{d_i^\top A d_i}
$$

This note uses two results from there.

- **Conjugate direction theorem.** For nonzero, mutually $A$-orthogonal $d_0, \dots, d_{n-1}$, the error after $k$ steps is $A$-orthogonal to the directions used, $d_j^\top A e_k = -d_j^\top r_k = 0$ for $j < k$, and $x_n = x^*$.
- **Gram–Schmidt conjugation.** From linearly independent $u_0, u_1, \dots$, the directions $d_0 = u_0$ and, for $i \geq 1$,

$$
d_i = u_i + \sum_{j<i} \beta_{ij} d_j, \qquad \beta_{ij} = -\frac{u_i^\top A d_j}{d_j^\top A d_j}
$$

are nonzero and mutually $A$-orthogonal, and $\operatorname{span}\{d_0, \dots, d_k\} = \operatorname{span}\{u_0, \dots, u_k\}$ for every $k$.

In general step $i$ of the conjugation needs every earlier direction and $i$ coefficients. Conjugate gradient chooses $u_i = r_i$, the residual at the current point, and that sum collapses to one term.

<a id="definition"></a>
**Conjugate gradient:** start at any $x_0$ with $d_0 = r_0 = b - Ax_0$. While $r_i \neq 0$, step as in conjugate directions, and conjugate the new residual against all earlier directions:

$$
\begin{aligned}
x_{i+1} &= x_i + \alpha_i d_i \\
r_{i+1} &= r_i - \alpha_i A d_i \\
d_{i+1} &= r_{i+1} + \sum_{j \leq i} \beta_{i+1,j}\, d_j
\end{aligned}
$$

with $\beta_{i+1,j} = -r_{i+1}^\top A d_j / d_j^\top A d_j$. The residual update is $b - A(x_i + \alpha_i d_i)$ multiplied out.

<a id="one-term-formula"></a>
**Central formula:** every coefficient but the last is zero, so

$$
d_{i+1} = r_{i+1} + \beta_{i+1} d_i, \qquad \beta_{i+1} = \frac{r_{i+1}^\top r_{i+1}}{r_i^\top r_i}
$$

and the step size is $\alpha_i = r_i^\top r_i / d_i^\top A d_i$. This is proved below as [One term](#one-term).

![Elliptical level curves of f(x) = ½xᵀAx − bᵀx with A = [[5, 2], [2, 2]] and b = (7, 4), centred at x* = (1, 1). From x₀ = (−1, 3), conjugate gradient takes two green steps: horizontally to x₁ = (0.2, 3), then straight to x*. Steepest descent, in rust, starts with the same first step and then zigzags at right angles towards x*; it needs 13 steps to come within 0.01 of it.](assets/paths.svg)

The first step is the [steepest descent](../steepest-descent/index.md#iteration) step, because $d_0 = r_0$. After it, steepest descent turns at a right angle and zigzags, while conjugate gradient bends its direction by a multiple of the old one and reaches $x^*$ at the second step, as conjugate directions must in two dimensions.

### Why it works

Three facts make the collapse happen: the residuals are orthogonal, they span the Krylov subspaces

$$
\mathcal{K}_k = \operatorname{span}\{r_0, A r_0, \dots, A^{k-1} r_0\}
$$

and $A d_j$ is a difference of two consecutive residuals.

> <a id="orthogonal-residuals"></a>
> **Orthogonal residuals:** if $r_0, \dots, r_{i-1}$ are nonzero, then for every $j < i$
>
> $$
> d_j^\top r_i = 0, \qquad r_j^\top r_i = 0
> $$
>
> and $d_i^\top r_i = r_i^\top r_i$.

**Idea.** The error after step $i$ is $A$-orthogonal to the directions used, which says that $r_i = -Ae_i$ is orthogonal to them. Each earlier residual is a combination of earlier directions, and $d_i$ is $r_i$ plus earlier directions.

1. Induction on $i$: assume the statement for every smaller index. Then $r_0, \dots, r_{i-1}$ are nonzero and mutually orthogonal, so linearly independent. For $i = 0$ there is nothing to assume.

   $$
   r_j^\top r_k = 0 \quad (j < k < i)
   $$

2. So [Gram–Schmidt conjugation](../conjugate-directions/index.md#gram-schmidt-conjugation) makes $d_0, \dots, d_{i-1}$ nonzero and mutually $A$-orthogonal. Complete them to $n$ such directions, by conjugating a basis that extends $r_0, \dots, r_{i-1}$; the first $i$ steps do not change. The [conjugate direction theorem](../conjugate-directions/index.md#n-steps) then gives, with $r_i = -Ae_i$,

   $$
   d_j^\top r_i = -d_j^\top A e_i = 0 \quad (j < i)
   $$

3. Solve the conjugation formula for $r_j$: it is a combination of $d_0, \dots, d_j$, all among $d_0, \dots, d_{i-1}$ when $j < i$. Apply step 2 to each term.

   $$
   r_j^\top r_i = \Big( d_j - \sum_{k<j} \beta_{jk} d_k \Big)^\top r_i = 0 \quad (j < i)
   $$

4. Write $d_i$ by the conjugation formula and apply step 2 to each earlier direction.

   $$
   d_i^\top r_i = r_i^\top r_i + \sum_{j<i} \beta_{ij}\, \textcolor{#b2573f}{d_j^\top r_i} = r_i^\top r_i \qquad \blacksquare
   $$

**So.** While $r_i \neq 0$, $d_i^\top r_i = r_i^\top r_i > 0$: the direction $d_i$ is nonzero, the method never stalls, and $\alpha_i = r_i^\top r_i / d_i^\top A d_i > 0$. The nonzero residuals are mutually orthogonal, so there are at most $n$ of them: $r_n = 0$ at the latest, the $n$-step end of conjugate directions seen again. In the [example](#example), $r_1 = (0, -\frac{12}{5})$ is at a right angle to $r_0 = d_0 = (6, 0)$.

> <a id="krylov-subspace"></a>
> **Krylov subspace:** if $r_0, \dots, r_{i-1}$ are nonzero ($i \geq 1$), then
>
> $$
> \begin{aligned}
> \operatorname{span}\{d_0, \dots, d_{i-1}\} &= \operatorname{span}\{r_0, \dots, r_{i-1}\} \\
> &= \mathcal{K}_i
> \end{aligned}
> $$
>
> and $x_i$ is the point of $x_0 + \mathcal{K}_i$ where $f$ is smallest.

**Idea.** Each step multiplies by $A$ once, so the residuals stay in the Krylov subspaces, and being orthogonal they fill them. The error is $A$-orthogonal to the whole subspace, which makes $x_i$ its best point.

**Steps 1 to 3: the three spaces are equal.**

1. Gram–Schmidt conjugation keeps the span of the first vectors.

   $$
   \begin{aligned}
   \operatorname{span}\{d_0, \dots, d_k\} &= \operatorname{span}\{r_0, \dots, r_k\} \\
   &\qquad (k < i)
   \end{aligned}
   $$

2. Each residual lies in its Krylov subspace, by induction on $k$: $r_0 \in \mathcal{K}_1$, and if $r_0, \dots, r_{k-1} \in \mathcal{K}_k$, then $d_{k-1} \in \mathcal{K}_k$ by step 1, so $A d_{k-1} \in \mathcal{K}_{k+1}$, and $r_{k-1} \in \mathcal{K}_k \subseteq \mathcal{K}_{k+1}$. The residual update gives

   $$
   r_k = r_{k-1} - \alpha_{k-1} A d_{k-1} \in \mathcal{K}_{k+1} \quad (k < i)
   $$

3. By [Orthogonal residuals](#orthogonal-residuals), $r_0, \dots, r_{i-1}$ are nonzero and mutually orthogonal, so linearly independent: their span has dimension $i$. By step 2 it lies in $\mathcal{K}_i$, which is spanned by $i$ vectors, so the two are equal.

   $$
   \operatorname{span}\{r_0, \dots, r_{i-1}\} = \mathcal{K}_i
   $$

**Steps 4 to 6: $x_i$ is the best point.**

4. $x_i - x_0 = \sum_{j<i} \alpha_j d_j$ lies in $\mathcal{K}_i$ by steps 1 and 3, so every point of $x_0 + \mathcal{K}_i$ is $y = x_i + v$ with $v = \sum_{j<i} c_j d_j$. The error $e_i$ is $A$-orthogonal to each $d_j$, by step 2 of [Orthogonal residuals](#orthogonal-residuals).

   $$
   v^\top A e_i = \sum_{j<i} c_j\, d_j^\top A e_i = 0
   $$

5. Write $f(y)$ around $x^*$ with $y - x^* = e_i + v$, and expand; $A$ is symmetric.

   $$
   \begin{aligned}
   f(y) &= f(x^*) + \tfrac{1}{2} e_i^\top A e_i \\
   &\quad + \textcolor{#b2573f}{v^\top A e_i} + \tfrac{1}{2} v^\top A v
   \end{aligned}
   $$

6. The middle term is zero by step 4, and $f(x^*) + \frac{1}{2} e_i^\top A e_i = f(x_i)$. $A$ is positive definite.

   $$
   f(y) = f(x_i) + \tfrac{1}{2} v^\top A v \geq f(x_i) \qquad \blacksquare
   $$

**So.** Conjugate gradient finds the best point of $x_0 + \mathcal{K}_1$, then of the larger $x_0 + \mathcal{K}_2$, and so on, using only products with $A$. [Steepest descent](../steepest-descent/index.md) searches the same subspaces: its residuals obey $r_k = r_{k-1} - \alpha_{k-1} A r_{k-1}$, so its $i$-th point also lies in $x_0 + \mathcal{K}_i$. From the same start, conjugate gradient is therefore never worse at any step: its $f(x_i) - f(x^*) = \frac{1}{2} \lVert e_i \rVert_A^2$ is the smallest that any method can reach with its $i$-th point in $x_0 + \mathcal{K}_i$.

![The energy-norm error, relative to the start, against the step i on a logarithmic scale from 1 down to 10⁻¹⁶, for the system with the second-difference matrix tridiag(−1, 2, −1) of size n = 10 and b = (1, 2, …, 10). The green conjugate gradient curve lies below the rust steepest descent curve at every step, falls slowly to about 10⁻² at step 9, and drops to about 10⁻¹⁵, rounding error only, at step 10 = n. Steepest descent is still at about 0.2 after 30 steps.](assets/error.svg)

> <a id="one-term"></a>
> **One term:** if $r_0, \dots, r_i$ are nonzero, then $\beta_{i+1,j} = 0$ for every $j < i$, and
>
> $$
> \beta_{i+1,i} = \frac{r_{i+1}^\top r_{i+1}}{r_i^\top r_i}
> $$

**Idea.** By the residual update, $A d_j$ is a combination of $r_j$ and $r_{j+1}$. The new residual $r_{i+1}$ is orthogonal to every earlier residual, so it is $A$-orthogonal to $d_j$ unless $r_{j+1}$ is $r_{i+1}$ itself.

1. Solve the residual update at step $j \leq i$ for $A d_j$. $\alpha_j > 0$ by [Orthogonal residuals](#orthogonal-residuals).

   $$
   A d_j = \frac{1}{\alpha_j} (r_j - r_{j+1})
   $$

2. Multiply by $r_{i+1}^\top$.

   $$
   r_{i+1}^\top A d_j = \frac{1}{\alpha_j} \big( r_{i+1}^\top r_j - r_{i+1}^\top r_{j+1} \big)
   $$

3. For $j < i$, both $j$ and $j + 1$ are below $i + 1$, so both products are zero by [Orthogonal residuals](#orthogonal-residuals) at $i + 1$. Hence the coefficient is zero.

   $$
   r_{i+1}^\top A d_j = 0 \implies \beta_{i+1,j} = 0 \quad (j < i)
   $$

4. For $j = i$, the first product is zero and the second is $r_{i+1}^\top r_{i+1}$. Put this into the coefficient.

   $$
   \beta_{i+1,i} = -\frac{r_{i+1}^\top A d_i}{d_i^\top A d_i} = \frac{r_{i+1}^\top r_{i+1}}{\alpha_i\, d_i^\top A d_i}
   $$

5. By the definition of $\alpha_i$ and the last claim of [Orthogonal residuals](#orthogonal-residuals), $\alpha_i\, d_i^\top A d_i = d_i^\top r_i = r_i^\top r_i$.

   $$
   \beta_{i+1,i} = \frac{r_{i+1}^\top r_{i+1}}{\textcolor{#2d6a4f}{r_i^\top r_i}} \qquad \blacksquare
   $$

**So.** The new direction is the new residual bent by a multiple of the last direction, $d_{i+1} = r_{i+1} + \beta_{i+1} d_i$, which is the [central formula](#one-term-formula). In Krylov terms: $A$ maps $\mathcal{K}_{j+1}$ into $\mathcal{K}_{j+2}$, which for $j < i$ lies in $\mathcal{K}_{i+1}$, and $r_{i+1}$ is orthogonal to all of $\mathcal{K}_{i+1}$. Older directions can be forgotten.

![The second step of the example near x₁ = (0.2, 3). The first direction d₀ arrives horizontally, and the level curve through x₁ touches the dashed line of d₀ there. The residual r₁ points straight down, at a right angle to d₀. Adding the dashed green β₁d₀, a short horizontal piece, to r₁ gives the new direction d₁, which passes through x* = (1, 1).](assets/second-step.svg)

### The algorithm

With both simplifications, from any $x_0$:

$$
\begin{aligned}
& r_0 = b - A x_0, \quad d_0 = r_0 \\
& \text{for } i = 0, 1, 2, \dots \text{ until } \lVert r_i \rVert \text{ is small:} \\
& \quad \alpha_i = r_i^\top r_i \,/\, d_i^\top A d_i \\
& \quad x_{i+1} = x_i + \alpha_i d_i \\
& \quad r_{i+1} = r_i - \alpha_i A d_i \\
& \quad \beta_{i+1} = r_{i+1}^\top r_{i+1} \,/\, r_i^\top r_i \\
& \quad d_{i+1} = r_{i+1} + \beta_{i+1} d_i
\end{aligned}
$$

**Cost per step.** One product $A d_i$, used for both $\alpha_i$ and $r_{i+1}$; two inner products, $d_i^\top (A d_i)$ and $r_{i+1}^\top r_{i+1}$, since $r_i^\top r_i$ is kept from the step before; and three vector updates of length $n$. Only four vectors are stored, $x$, $r$, $d$ and $A d$, at every step. If $A$ has $m$ nonzero entries a step costs $O(m + n)$, and at most $n$ steps are needed. General conjugate directions, by contrast, keep all earlier directions, and step $i$ costs $i$ more inner products.

<a id="example"></a>
**Example:** take $A = \begin{pmatrix} 5 & 2 \\ 2 & 2 \end{pmatrix}$, $b = (7, 4)$, so $x^* = (1, 1)$, and start at $x_0 = (-1, 3)$, as in the pictures.

- **Step 0.** $r_0 = b - Ax_0 = (6, 0) = d_0$ and $A d_0 = (30, 12)$, so $\alpha_0 = \frac{36}{180} = \frac{1}{5}$. Then $x_1 = (\frac{1}{5}, 3)$ and $r_1 = (6, 0) - \frac{1}{5}(30, 12) = (0, -\frac{12}{5})$, orthogonal to $r_0$.
- **New direction.** $\beta_1 = \frac{144/25}{36} = \frac{4}{25}$ and $d_1 = r_1 + \frac{4}{25} d_0 = (\frac{24}{25}, -\frac{12}{5})$. The full Gram–Schmidt coefficient gives the same number, $-\frac{r_1^\top A d_0}{d_0^\top A d_0} = \frac{144/5}{180} = \frac{4}{25}$, and $d_1^\top A d_0 = \frac{24}{25} \cdot 30 - \frac{12}{5} \cdot 12 = 0$.
- **Step 1.** $A d_1 = (0, -\frac{72}{25})$ and $d_1^\top A d_1 = \frac{864}{125}$, so $\alpha_1 = \frac{144/25}{864/125} = \frac{5}{6}$. Then $x_2 = (\frac{1}{5} + \frac{4}{5}, 3 - 2) = (1, 1) = x^*$ and $r_2 = 0$.

### Remarks

**In floating point.** Rounding destroys the exact orthogonality of the residuals, so $x_n$ is not exact, and the updated $r_i$ slowly drifts from $b - Ax_i$. In practice the method is stopped when $\lVert r_i \rVert$ is small relative to $\lVert b \rVert$, usually long before $n$ steps, and $r_i$ is recomputed as $b - Ax_i$ now and then.

**How fast.** With $\kappa = \lambda_{\max} / \lambda_{\min}$, the ratio of the [largest and smallest eigenvalues](../eigenvalues-and-eigenvectors/index.md#rayleigh) of $A$, the error obeys $\lVert e_i \rVert_A \leq 2 \big( \frac{\sqrt{\kappa} - 1}{\sqrt{\kappa} + 1} \big)^i \lVert e_0 \rVert_A$, against $\big( \frac{\kappa - 1}{\kappa + 1} \big)^i$ for [steepest descent](../steepest-descent/index.md). This standard bound is stated here without proof. For the system in the error picture, $\kappa \approx 48$: about $0.75$ per step against $0.96$.

**Only products with $A$.** The matrix enters only through $v \mapsto A v$, so it never has to be formed or stored, only applied.

**Symmetric positive definite.** Both are used throughout: symmetry makes $Ax - b$ the gradient and $A$-orthogonality a symmetric relation, and positive definiteness makes $d_i^\top A d_i > 0$ and $x^*$ a minimum. For other matrices, other Krylov methods are used.

### Where it is used

- [Trust Region Policy Optimization](../../papers/trust-region-policy-optimization/index.md), planned: each update solves a linear system with the Fisher information matrix by a few steps of conjugate gradient, using only products of that matrix with vectors.
<!-- recovered:end -->

## Items to Recheck

- Rewritten; the author has not reviewed this version yet.
- Notation: plain subscripts $x_i, r_i, d_i, \alpha_i$ instead of $x_{(i)}$; the solution is $x^*$ (the original wrote $x$) and $e_i = x_i - x^*$. Please check that this matches the Steepest Descent and Conjugate Directions notes once they are rewritten.
- The results from Conjugate Directions (the conjugate direction theorem: error $A$-orthogonal to the used directions and $n$ steps; Gram–Schmidt conjugation) are cited by name, not proved again; the links go to the page, not to an anchor, because that note was being rewritten at the same time. Its theorem is stated for $n$ directions fixed in advance; step 2 of Orthogonal residuals completes the directions used so far to $n$ to apply it.
- The four "preliminaries" of the original are kept as proof steps: $r_{i+1} = r_i - \alpha_i A d_i$ is in the definition, $r_i \perp d_j$ is step 2 of Orthogonal residuals (now from the Conjugate Directions error result instead of $e_i = \sum_{k \geq i} \delta_k d_k$), $d_i^\top r_i = u_i^\top r_i$ is step 4, and $\alpha_i d_i^\top A d_i = d_i^\top r_i$ is step 5 of One term.
- Added: $r_j^\top r_i = 0$ (the original's case analysis used it without proof), as part of an induction that also shows the residuals are linearly independent, so Gram–Schmidt applies, and that $d_i \neq 0$ while $r_i \neq 0$.
- The original's case analysis for $r_i^\top A d_j$ (with "$j = i$, not possible") is now steps 1 to 4 of One term, written for the index $i + 1$.
- Fixed: the original's final formula read $d_{(i+1)} = r_{(i)} + \beta_i d_{(i)}$ with $\beta_i = r_{(i)}^\top r_{(i)} / r_{(i-1)}^\top r_{(i-1)}$, an index slip; it is now $d_{i+1} = r_{i+1} + \beta_{i+1} d_i$. The algorithm's loop started at $i = 1$ although $r_0, d_0$ were set; it now starts at $i = 0$. Typo $e{(i)}$ fixed.
- Added: the Krylov subspace statement and that $x_i$ is the best point of $x_0 + \mathcal{K}_i$, with the comparison to steepest descent; the cost per step; the worked example; the remarks. The convergence bound and the floating-point behaviour are stated without proof.
- New pictures: `paths.svg`, `second-step.svg` and `error.svg`, drawn by `tools/figures/conjugate-gradient.py`.
- No published page uses conjugate gradient yet; "Where it is used" names only the planned TRPO paper.

## Used in / Applications

- [Trust Region Policy Optimization](../../papers/trust-region-policy-optimization/index.md)

## Reading Series

- [Mathematics Behind Policy Optimization](../../series/understanding-policy-optimization/index.md)

## Topic

[Mathematics, Probability & Statistics](../../topics/mathematics/index.md)
