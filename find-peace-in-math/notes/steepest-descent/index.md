---
id: "note-steepest-descent"
type: "note"
title: "Steepest Descent"
primary_topic: "mathematics"
status: "draft"
review_status: "unreviewed"
origin: "rewritten"
source_repository: "https://github.com/yifanxuaaa/ai-study-note"
source_commit: "cbec2c6634bbab56d94af7a3fae70121d02c1f50"
source_path: "math.md"
source_lines: [379, 580]
---

# Steepest Descent

> Walk downhill until the ground stops falling, turn, and walk again: why every turn is a right angle, and why a long, thin bowl makes the walk slow.

## Source

[Archived original writing](../../archive/ai-study-note/math.md) · [Source at the recovered commit](https://github.com/yifanxuaaa/ai-study-note/blob/cbec2c6634bbab56d94af7a3fae70121d02c1f50/math.md#L379-L580)

## Prerequisites

- [Gradient and Level Curves](../gradient/index.md)
- [Quadratic Forms and Positive Definiteness](../quadratic-forms/index.md)
- [Eigenvalues and Eigenvectors](../eigenvalues-and-eigenvectors/index.md)

## Writing

<!-- recovered:start -->
<a id="what-it-is"></a>

### The idea

For a symmetric positive definite $A$, solving $Ax = b$ is the same as finding the bottom of a bowl,

$$
f(x) = \tfrac{1}{2} x^\top A x - b^\top x
$$

Its [gradient](../quadratic-forms/index.md#gradient) $\nabla f(x) = Ax - b$ is zero only at its [lowest point](../quadratic-forms/index.md#minimizer) $x^*$, and its contours are ellipses around $x^*$. Steepest descent walks there by one rule: head [straight downhill](../gradient/index.md#steepest-ascent), along $-\nabla f$, while the ground still falls; where it stops falling, turn to the new downhill direction and go again.

![Steepest descent on the contours of f for A = [[3, 2], [2, 6]], from x₀ = (−2, −2) to x* = (2, −2). The first search line is dashed. The path stops at x₁ where the line touches a contour, turns by a right angle, stops at x₂ on a smaller contour, and zigzags on towards x*.](assets/descent.svg)

Press Play to watch the walk on the example of these notes, $A = \begin{pmatrix} 3 & 2 \\ 2 & 6 \end{pmatrix}$, $b = (2, -8)$, $x^* = (2, -2)$. Move $\kappa$ to reshape the bowl from round to a long valley; drag $x_0$, or pick the slowest start.

The downhill direction at $x_i$ is the **residual** $r_i = b - A x_i = -\nabla f(x_i)$, which needs no knowledge of $x^*$.

<a id="iteration"></a>
**Steepest descent:** from $x_0$, repeat until $r_i$ is small:

$$
\begin{aligned}
r_i &= b - A x_i \\
\alpha_i &= \frac{r_i^\top r_i}{r_i^\top A r_i} \\
x_{i+1} &= x_i + \alpha_i r_i
\end{aligned}
$$

A step costs one product $A r_i$, which gives both $\alpha_i$ and the next residual, $r_{i+1} = r_i - \alpha_i A r_i$.

### Where to stop

![The contours of f and the first search line, through x₀ in the direction r₀. Gradient arrows are drawn at points along the line. Before x₁ they lean back against the direction of travel, after x₁ they lean forward, and at x₁ the gradient is at a right angle to the line, where the line touches the green contour.](assets/line-search.svg)
![The height f(x₀ + α r₀) along the same line, against the step size α: a parabola that opens upward. Its slope at α = 0 is −r₀ᵀr₀, and its lowest point, at α₀, is x₁, where the slope is 0.](assets/line-parabola.svg)

Along the line from $x_0$ (left), the gradient leans back while the ground falls and forward once it rises. Where it is at a right angle to the line, the line only **touches** a contour, since a [gradient is at a right angle to its contour](../gradient/index.md#normal-to-level-set): that is the lowest point of the line, $x_1$. From the side (right), the height along the line is a parabola with its bottom at $x_1$.

> <a id="exact-line-search"></a>
> **Exact line search:** if $r_i \neq 0$, the height $f(x_i + \alpha r_i)$ along the search line is lowest at exactly one step,
>
> $$
> \alpha_i = \frac{r_i^\top r_i}{r_i^\top A r_i}
> $$

1. The slope of the height along the line is the [directional derivative](../gradient/index.md#directional-derivative) in the direction $r_i$.

   $$
   \frac{d}{d\alpha} f(x_i + \alpha r_i) = \nabla f(x_i + \alpha r_i)^\top r_i
   $$

2. Put in $\nabla f(x) = Ax - b$ and $b - A x_i = r_i$. The slope is a straight line in $\alpha$, rising because $r_i^\top A r_i > 0$ for a positive definite $A$: negative at the start (the dashed line on the right), then zero, then positive.

   $$
   \nabla f(x_i + \alpha r_i)^\top r_i = -r_i^\top r_i + \alpha\, r_i^\top A r_i
   $$

3. The bottom is where the slope is zero.

   $$
   \alpha_i = \frac{r_i^\top r_i}{r_i^\top A r_i} \qquad \blacksquare
   $$

**So.** No searching is needed: one formula gives the stop, and $\alpha_i > 0$.

### Why it zigzags

At the stop the gradient is at a right angle to the line just walked, and the next step goes along it: every step turns by a right angle.

> <a id="orthogonal-residuals"></a>
> **Orthogonal residuals:** if $r_i \neq 0$, the next residual is at a right angle to this one,
>
> $$
> r_{i+1}^\top r_i = 0
> $$

1. At the stop $x_{i+1}$ the slope along the line is zero, by step 3 of the [exact line search](#exact-line-search).

   $$
   \nabla f(x_{i+1})^\top r_i = 0
   $$

2. $\nabla f(x_{i+1}) = -r_{i+1}$.

   $$
   r_{i+1}^\top r_i = 0 \qquad \blacksquare
   $$

**So.** In the plane the walk uses only two directions, in turn, and in general never lands exactly on $x^*$. [Conjugate Directions](../conjugate-directions/index.md#n-steps) never searches a direction twice.

### How fast it converges

The shape of the bowl decides. The axes of the ellipses point along the [eigenvectors](../eigenvalues-and-eigenvectors/index.md#eigenbasis) of $A$, with lengths proportional to $1/\sqrt{\lambda}$, so the **condition number** $\kappa = \lambda_{\max} / \lambda_{\min} \geq 1$ is the squared ratio of the long axis to the short one.

![κ = 1: the contours are circles around x*, and the single step from x₀ goes straight to x*.](assets/round.svg)
![κ = 10: the contours are long, thin ellipses. From the worst start, the path zigzags across the narrow valley ten times while it creeps along it towards x*.](assets/slow.svg)

In a **round bowl** downhill points straight at $x^*$: one step. In a **long valley** it points mostly across the valley, so the walk crosses it again and again and creeps along its floor. The start matters too: from an axis of the ellipses one step is still enough, and the slowest starts lie just off the long axis.

<a id="energy-norm"></a>
**Energy norm:** progress is measured by the bowl itself, with $\lVert e \rVert_A = \sqrt{e^\top A e}$, the norm of the [energy inner product](../quadratic-forms/index.md#energy-inner-product). By the [minimizer identity](../quadratic-forms/index.md#minimizer), for the error $e = x - x^*$

$$
f(x) - f(x^*) = \tfrac{1}{2} \lVert x - x^* \rVert_A^2
$$

so $\lVert e \rVert_A$ is the height above the bottom, the same all along a contour.

> <a id="convergence-bound"></a>
> **Convergence bound:** at every step
>
> $$
> \lVert e_{i+1} \rVert_A \leq \frac{\kappa - 1}{\kappa + 1}\, \lVert e_i \rVert_A, \qquad \text{so} \qquad \lVert e_i \rVert_A \leq \left( \frac{\kappa - 1}{\kappa + 1} \right)^{i} \lVert e_0 \rVert_A
> $$

**Idea.** The exact step does at least as well as any other step along the same line, and one fixed step size, followed along the axes of the ellipses, already shrinks the error by $\frac{\kappa - 1}{\kappa + 1}$.

1. $x_{i+1}$ is the lowest point of the line, and the [energy norm](#energy-norm) is the height above the bottom. So for every step size $\alpha$

   $$
   \lVert e_{i+1} \rVert_A \leq \lVert e_i + \alpha r_i \rVert_A
   $$

2. Split the error along the axes of the ellipses, the orthonormal eigenvectors $v_j$ of $A$: $e_i = \sum_j \xi_j v_j$. Since $r_i = -A e_i$ and $A v_j = \lambda_j v_j$, a step multiplies each part by its own factor.

   $$
   e_i + \alpha r_i = (I - \alpha A)\, e_i = \sum_j (1 - \alpha \lambda_j)\, \xi_j v_j
   $$

3. The energy norm adds up the parts separately, $\lVert e \rVert_A^2 = \sum_j \lambda_j \xi_j^2$. So the whole error shrinks at least as much as its worst part.

   $$
   \lVert e_i + \alpha r_i \rVert_A^2 = \sum_j \lambda_j (1 - \alpha \lambda_j)^2 \xi_j^2 \leq \max_j\, (1 - \alpha \lambda_j)^2\, \lVert e_i \rVert_A^2
   $$

4. Take $\alpha = \frac{2}{\lambda_{\min} + \lambda_{\max}}$. Then $1 - \alpha \lambda$ falls along a straight line from $\frac{\kappa - 1}{\kappa + 1}$ at $\lambda_{\min}$ to $-\frac{\kappa - 1}{\kappa + 1}$ at $\lambda_{\max}$, so no factor is larger than that in size. Steps 1 and 3 finish it.

   $$
   \lVert e_{i+1} \rVert_A \leq \frac{\kappa - 1}{\kappa + 1}\, \lVert e_i \rVert_A \qquad \blacksquare
   $$

**So.** For a long valley the factor is about $1 - \frac{2}{\kappa}$, and cutting the error by $\varepsilon$ takes about $\frac{\kappa}{2} \ln \frac{1}{\varepsilon}$ steps. The bound is reached from the slowest start: $\frac{9}{11}$ at every step for $\kappa = 10$, above.

### Example

The example's $A$ has the eigenvalues $7$ and $2$, so $\kappa = 3.5$ and the bound is $\frac{5}{9} \approx 0.56$. From $x_0 = (-2, -2)$: $r_0 = (12, 8)$, $A r_0 = (52, 72)$, $\alpha_0 = \frac{208}{1200} = \frac{13}{75}$ and $x_1 \approx (0.08, -0.61)$; then $r_1 \approx (2.99, -4.48)$, at a right angle to $r_0$. Every step multiplies $\lVert e \rVert_A$ by $0.499$, a little better than the bound: from $\sqrt{48} \approx 6.93$ to $\lVert e_6 \rVert_A \approx 0.107$.

### Where it is used

- [Conjugate Directions](../conjugate-directions/index.md): starts from the zigzag, and searches each of $n$ directions once instead, reaching $x^*$ in at most $n$ steps.
- [Conjugate Gradient](../conjugate-gradient/index.md): the same residual and exact line search; its first step is a steepest descent step.
<!-- recovered:end -->

## Items to Recheck

- Rewritten a second time (23 November) in the intuitive register of rule 6; the author has not reviewed either version yet.
- Notation: the original wrote $x_{(i)}$, $e_{(i)}$, $r_{(i)}$, $\alpha_{(i)}$ and $x$ for the solution, and $f'$ for the gradient; the note writes $x_i$, $e_i$, $r_i$, $\alpha_i$, $x^*$ and $\nabla f$. The quadratic has no constant $c$ (it does not change the minimizer). The separate direction $d_{(i)}$ was dropped: it equals $r_{(i)}$.
- Step size: the original's chain-rule derivation is the three-step proof of "Exact line search", read on the picture (the line touches a contour). Orthogonal residuals is its own two-step statement, and the zigzag is explained from it.
- Cut in this version: the formula for the one-step factor $\omega_i^2 = 1 - \frac{(\sum \xi_j^2 \lambda_j^2)^2}{(\sum \xi_j^2 \lambda_j^3)(\sum \xi_j^2 \lambda_j)}$ and its Cauchy–Schwarz argument (the author's own energy-norm derivation), the plot of $\omega$ against the direction of the error, the computation showing the worst start reaches the bound, and the remarks on rounding in the residual recurrence and on non-quadratic functions (near a minimum the Hessian plays the part of $A$). The convergence bound keeps a four-step proof by comparison with the fixed step $2/(\lambda_{\min} + \lambda_{\max})$; it is not the original's route. Please say whether the original's $\omega$ derivation should come back, folded.
- The original's "single eigenvector" section said "consider an eigenvector $x_{(i)}$"; what makes one step exact is that the *error* is an eigenvector, i.e. $x_0$ lies on an axis of the ellipses. The note says this in words, and the moving picture snaps $x_0$ to an axis.
- Added: the condition number read as the shape of the contours, the worked example (the standard one from Shewchuk's "An Introduction to the Conjugate Gradient Method Without the Agonizing Pain", which the original's figure appears to come from), the $\frac{\kappa}{2}\ln\frac{1}{\varepsilon}$ estimate.
- Pictures, drawn by `math-zen/tools/figures/steepest-descent.py`: `descent.svg` (with the moving version `descent.js`: Play, a κ slider, a draggable start), `line-search.svg`, `line-parabola.svg`, `round.svg`, `slow.svg`. Removed: `zigzag.svg` (replaced by `descent.svg`) and `rate.svg`. The original picture `assets/math-steepest-gradient-descent.png` is redrawn as `line-search.svg` and is not shown; it stays in `assets/`.
- Spelling fixed ("satsfied", "minizing", "sqaure", "convegence").

## Used in / Applications

- [Conjugate Directions](../conjugate-directions/index.md)
- [Conjugate Gradient](../conjugate-gradient/index.md)
- [Gradient Descent with Momentum](../momentum/index.md)

## Reading Series

- [Mathematics Behind Policy Optimization](../../series/understanding-policy-optimization/index.md)

## Topic

[Mathematics, Probability & Statistics](../../topics/mathematics/index.md)
