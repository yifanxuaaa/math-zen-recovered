---
id: "note-local-minima-and-saddle-points"
type: "note"
title: "Local Minima and Saddle Points"
primary_topic: "mathematics"
status: "draft"
review_status: "unreviewed"
origin: "rewritten"
source_repository: "https://github.com/yifanxuaaa/ai-study-note"
source_commit: "cbec2c6634bbab56d94af7a3fae70121d02c1f50"
source_path: "note.md"
source_lines: [81, 101]
---

# Local Minima and Saddle Points

> Where the gradient is zero the ground is flat, but flat is not always the bottom: it can be a valley floor, a peak or a pass. The eigenvalues of the Hessian tell them apart, and a ball released nearby shows the difference.

## Source

[Archived original writing](../../archive/ai-study-note/note.md) · [Source at the recovered commit](https://github.com/yifanxuaaa/ai-study-note/blob/cbec2c6634bbab56d94af7a3fae70121d02c1f50/note.md#L81-L101)

## Prerequisites

- [Gradient and Level Curves](../gradient/index.md)
- [Taylor Series](../taylor-series/index.md)
- [Quadratic Forms and Positive Definiteness](../quadratic-forms/index.md)
- [Eigenvalues and Eigenvectors](../eigenvalues-and-eigenvectors/index.md)

## Writing

<!-- recovered:start -->
### What it is

Put a ball on the surface $z = f(x, y)$ and let it roll downhill, against the gradient. It can only come to rest where the ground is flat, at a **stationary point** (or critical point): a point $x^*$ with $\nabla f(x^*) = 0$. Flat ground comes in three kinds.

- A **local minimum**: $f(x) \geq f(x^*)$ for every $x$ near $x^*$; **strict** if $f(x) > f(x^*)$ for $x \neq x^*$. It need not be the lowest point overall.
- A **local maximum**: the same with $\leq$.
- A **saddle point**: neither. Arbitrarily close to $x^*$ there are higher points and lower points, like a mountain pass. The model is $x^2 - y^2$ at the origin.

The surface below has all of them but the peak: $f(x, y) = \frac{1}{4}(x^2 - 1)^2 + \frac{1}{2} y^2$, two valleys with their floors at $(\pm 1, 0)$, joined by a pass at the origin. Its gradient $(x^3 - x,\ y)$ is zero at exactly these three points.

![Level sets of f(x, y) = ¼(x² − 1)² + ½y² seen from above: two valleys with minima at (−1, 0) and (1, 0), joined by a saddle point at the origin, where the level set through the pass crosses itself. At the saddle, rust arrows along the x axis are labelled λ = −1 and green arrows along the y axis λ = 1. Three runs of gradient descent: one from the upper right settles in the right valley; one from just right of the top of the y axis comes down along the y axis almost to the saddle, then turns right into the right valley; one from exactly on the y axis, at the bottom, ends at the saddle.](assets/roll.svg)

Press Play to release the ball. From beside a valley it settles at the bottom. From just beside the ridge $x = 0$ it rolls straight into the pass, slows down there because the ground is almost flat, and then leaves sideways into a valley. Only a ball started exactly on the ridge stays at the pass, balanced, and the smallest nudge would undo it. Tap the view from above to try other starts.

<a id="first-order-condition"></a>
**First-order condition:** if $f$ is differentiable at a local minimum or maximum $x^*$, then $\nabla f(x^*) = 0$.

The reason is the ball: if $\nabla f(x^*) \neq 0$, the ground slopes. In the direction $-\nabla f(x^*)$ the rate of change of $f$ is $-\lVert \nabla f(x^*) \rVert < 0$ ([steepest descent](../gradient/index.md#steepest-ascent)), so a short enough step that way goes lower and a short step the other way goes higher, and $x^*$ is neither a minimum nor a maximum. So the stationary points are the only candidates. The question is which kind each one is, and the slope cannot tell: it is zero at all three.

<a id="curvature"></a>
### How the ground curves

At a stationary point the slope term of the [second-order expansion](../taylor-series/index.md#second-order) is gone, and what is left is the Hessian $H = \nabla^2 f(x^*)$:

$$
f(x^* + h) = f(x^*) + \tfrac{1}{2} h^\top H h + o(\lVert h \rVert^2)
$$

So near $x^*$, $f$ looks like the [quadratic form](../quadratic-forms/index.md#definiteness) of $H$: a bowl, a cap, a saddle or a trough. $H$ is symmetric, so it has orthonormal eigenvectors $q_i$ with eigenvalues $\lambda_i$, and in their coordinates $h = \sum_i c_i q_i$ the form has no cross terms:

$$
\tfrac{1}{2} h^\top H h = \tfrac{1}{2} \textstyle\sum_i \lambda_i c_i^2
$$

Along $q_i$ the ground curves like $\frac{1}{2} \lambda_i t^2$: up if $\lambda_i > 0$, down if $\lambda_i < 0$. In any unit direction $u$ the curvature $u^\top H u$ lies between $\lambda_{\min}$ and $\lambda_{\max}$, by the [Rayleigh bounds](../eigenvalues-and-eigenvectors/index.md#rayleigh).

In the picture $H = \begin{pmatrix} 3x^2 - 1 & 0 \\ 0 & 1 \end{pmatrix}$. On the valley floors it is $\mathrm{diag}(2, 1)$: up in every direction, a bowl. At the pass it is $\mathrm{diag}(-1, 1)$: up along $y$ and down along $x$, the arrows drawn there. The ball came into the pass along $y$, where the ground curves up, and left along $x$, where it curves down.

> <a id="classification"></a>
> **Classification of a stationary point:** let $f$ be twice continuously differentiable near $x^*$, with $\nabla f(x^*) = 0$, and let $\lambda_1, \dots, \lambda_n$ be the eigenvalues of $H = \nabla^2 f(x^*)$.
>
> - If every $\lambda_i > 0$ ($H$ positive definite), $x^*$ is a strict local minimum.
> - If every $\lambda_i < 0$ ($H$ negative definite), $x^*$ is a strict local maximum.
> - If some $\lambda_i > 0$ and some $\lambda_j < 0$ ($H$ indefinite), $x^*$ is a saddle point: $f$ rises along the eigenvectors of the positive eigenvalues and falls along those of the negative ones.
> - Otherwise an eigenvalue is $0$ and the eigenvalues [do not decide](#when-an-eigenvalue-is-zero).

**Idea.** Near $x^*$ the quadratic term $\frac{1}{2} h^\top H h$ has the size of $\lVert h \rVert^2$, and the remainder is smaller still. So wherever the quadratic term is not zero, it decides.

1. A bowl. Let every $\lambda_i > 0$, with $\lambda$ the smallest. The quadratic term is at least $\frac{1}{2} \lambda \lVert h \rVert^2$ in every direction, and close enough to $x^*$ the remainder is smaller than $\frac{1}{4} \lambda \lVert h \rVert^2$.

   $$
   \begin{aligned}
   f(x^* + h) - f(x^*) &\geq \tfrac{1}{2} \lambda \lVert h \rVert^2 - \tfrac{1}{4} \lambda \lVert h \rVert^2 \\
   &> 0 \qquad (0 < \lVert h \rVert < r)
   \end{aligned}
   $$

2. A cap. If every $\lambda_i < 0$, apply step 1 to $-f$, whose Hessian $-H$ has the eigenvalues $-\lambda_i > 0$.

   $$
   f(x^* + h) < f(x^*) \qquad (0 < \lVert h \rVert < r)
   $$

3. <a id="classification-step-6"></a>A saddle. Walk from $x^*$ along a unit eigenvector $q$ with $Hq = \lambda q$. The curvature along it is the eigenvalue, $q^\top H q = \lambda$, so on this line

   $$
   f(x^* + tq) = f(x^*) + \tfrac{1}{2} \lambda t^2 + o(t^2)
   $$

4. For a negative $\lambda$ this is below $f(x^*)$ for every small $t \neq 0$, and for a positive one above. Both kinds of point come as close to $x^*$ as we like, so $x^*$ is neither a minimum nor a maximum.

   $$
   f(x^* + t q_-) < f(x^*) < f(x^* + t q_+) \qquad \blacksquare
   $$

**So.** When no eigenvalue is zero, their signs decide the kind of the point and the eigenvectors say where to look. Steps 3 and 4 use only one negative eigenvalue, so they also give the second-order condition: at a local minimum no eigenvalue of $H$ is negative, that is, $H$ is positive semidefinite.

### When an eigenvalue is zero

Along an eigenvector of the eigenvalue $0$ the quadratic term is flat, and the remainder, which the Hessian does not see, decides. The functions $x^2 + y^4$ and $x^2 - y^4$ have the same Hessian $\mathrm{diag}(2, 0)$ at the origin, but the first has a strict minimum there and the second a saddle: along the $y$ axis it is $-y^4$.

<a id="remarks"></a>
### Why the ball leaves a saddle

Near a stationary point the gradient is about $Hh$, so a step of gradient descent with step size $\eta$ is $h \mapsto h - \eta H h$. In the eigenvector coordinates it acts on each $c_i$ alone:

$$
c_i \mapsto (1 - \eta \lambda_i)\, c_i
$$

For $\lambda_i > 0$ (and $\eta < 2 / \lambda_i$) the factor is smaller than 1 and the coordinate shrinks: the ball comes in. For $\lambda_i < 0$ it is larger than 1 and the coordinate grows: the ball leaves. In the picture $\eta = 0.1$, so at the pass the distance to the ridge grows by the factor $1.1$ at every step while the distance along $y$ shrinks by $0.9$. A start $0.02$ from the ridge comes close to the pass and then leaves; only a start exactly on it, where the growing coordinate is $0$, stays. This is why [gradient descent](../steepest-descent/index.md) can linger near a saddle but almost never ends at one.

### Where it is used

- [Taylor Series, second-derivative test](../taylor-series/index.md#second-derivative-test): the local version of the test, for a Hessian known only at the point, is the [classification](#classification) proved here.
- [Lagrange Multipliers](../lagrange-multipliers/index.md#why-the-equations-find-the-optima): the surface $z = xy + 1$ of its first picture is a saddle. At the origin the Hessian $\begin{pmatrix} 0 & 1 \\ 1 & 0 \end{pmatrix}$ has the eigenvalue $1$ along $y = x$ and $-1$ along $y = -x$, the two diagonals on which the constrained maxima and minima lie.
- [Gradient and Level Curves, remarks](../gradient/index.md#remarks): the critical point of $xy$ at the origin, where the level set $xy = 0$ is two crossing lines, is a saddle for the same reason; so is the pass in the picture here, where the level set through it crosses itself.
- [Steepest Descent](../steepest-descent/index.md): the quadratic it minimizes has the constant Hessian $A$, positive definite, so its one stationary point, the solution of $Ax = b$, is the minimum.
<!-- recovered:end -->

## Items to Recheck

- Rewritten twice; the author has not reviewed either version.
- Kept from the original: a local minimum need not be global; at a critical point the Taylor expansion loses its gradient term and leaves $\frac{1}{2}(x - x_0)^\top H (x - x_0)$; positive, negative and mixed eigenvalues give a local minimum, a local maximum and a saddle point. The notation is now $x^*$ and $\nabla^2 f(x^*)$ instead of $x_0$ and $H(x_0)$, and $\approx$ is now $+\, o(\lVert h \rVert^2)$.
- Changed: the original defined a saddle point as "a local minimum in one direction but a local maximum in another direction". The note defines it as a stationary point that is neither a local minimum nor a local maximum, and the original description is what happens in the indefinite case.
- Second rewrite (23 November, "confusing and too much"): the page now opens with a ball on a surface with two valleys and a pass, $\frac{1}{4}(x^2 - 1)^2 + \frac{1}{2} y^2$, moving in `roll.js` (gradient descent with step 0.1, three starts, or tap to choose one). The classification proof is four steps through the $o(\lVert h \rVert^2)$ expansion instead of eight through the second-derivative test; the old step 6 (curvature along an eigenvector is the eigenvalue) is now step 3, which keeps the anchor `#classification-step-6`. The first-order condition is now a short argument instead of a three-step proof. Cut: the worked example $x^2 + xy + y^2$ against $x^2 + 4xy + y^2$ with its three figures (`minimum.svg`, `saddle.svg`, `curvature.svg`), the monkey saddle and "global from local". "Gradient steps near a saddle" grew into the section "Why the ball leaves a saddle", which keeps the anchor `#remarks`.
- Figure, drawn by `math-zen/tools/figures/local-minima-and-saddle-points.py`: `roll.svg`, the plain version of `roll.js`.
- The moving picture uses `color-mix()` for the face colours; it needs a browser from 2023 or later.

## Topic

[Mathematics, Probability & Statistics](../../topics/mathematics/index.md)
