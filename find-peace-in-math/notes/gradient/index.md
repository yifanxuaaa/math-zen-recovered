---
id: "note-gradient"
type: "note"
title: "Gradient and Level Curves"
primary_topic: "mathematics"
status: "complete"
review_status: "unreviewed"
origin: "rewritten"
source_repository: "https://github.com/yifanxuaaa/ai-study-note"
source_commit: "cbec2c6634bbab56d94af7a3fae70121d02c1f50"
source_path: "math.md"
source_lines: [81, 103]
---

# Gradient and Level Curves

> The gradient and the directional derivative, why the gradient points in the direction of steepest ascent, and why it is perpendicular to the level curves.

## Source

[Archived original writing](../../archive/ai-study-note/math.md) · [Source at the recovered commit](https://github.com/yifanxuaaa/ai-study-note/blob/cbec2c6634bbab56d94af7a3fae70121d02c1f50/math.md#L81-L103)

## Prerequisites

This page has no dedicated prerequisite pages linked yet.

## Writing

<!-- recovered:start -->
### What it is

Let $f : \mathbb{R}^n \to \mathbb{R}$ be differentiable at a point $x$. Its gradient at $x$ is the vector of its partial derivatives:

$$
\nabla f(x) = \left( \frac{\partial f}{\partial x_1}(x), \dots, \frac{\partial f}{\partial x_n}(x) \right)
$$

For a unit vector $u$, $\lVert u \rVert = 1$, the directional derivative $D_u f(x) = \lim_{h \to 0} \frac{f(x + hu) - f(x)}{h}$ is the rate at which $f$ changes when one moves from $x$ in the direction $u$. The gradient gives every one of these rates:

<a id="directional-derivative"></a>
**Directional derivative:** the rate of change of $f$ at $x$ in the direction $u$ is the dot product of the gradient with $u$,

$$
D_u f(x) = \nabla f(x) \cdot u = \sum_{i=1}^{n} \frac{\partial f}{\partial x_i}(x)\, u_i
$$

This is the chain rule applied to $h \mapsto f(x + hu)$ at $h = 0$.

The level set of $f$ at height $c$ is $\{x : f(x) = c\}$. For $n = 2$ it is a level curve: the contour line of the surface $z = f(x, y)$ at height $c$.

The gradient answers two questions about the point $x$: in which direction $f$ increases fastest, and in which directions it does not change at all. The answers are [along $\nabla f(x)$](#steepest-ascent), and [perpendicular to it, along the level set](#normal-to-level-set).

![Level curves f = 1 to 5 of f(x, y) = xy in the first quadrant, which are hyperbolas. Green gradient arrows start at points on the curves and cross each curve at a right angle; they are longer farther from the origin, where the curves lie closer together. At the point P = (2, 1/2) on the curve f = 1, the gradient arrow and the rust tangent arrow r′(t₀) of the curve meet at a right angle.](assets/level-curves.svg)

### Why it holds

Write $\theta$ for the angle between $u$ and $\nabla f(x)$. Then $D_u f(x) = \lVert \nabla f(x) \rVert \cos\theta$: the length of the shadow of $\nabla f(x)$ on $u$. It is largest at $\theta = 0$, zero at $\theta = \pm 90^\circ$, which are the two directions along the level curve, and smallest at $\theta = 180^\circ$.

![The directions at P drawn as a unit circle. The gradient arrow points out of the circle; the point where it crosses the circle is marked largest, and the opposite point smallest. A unit vector u makes an angle θ with the gradient, and the shadow of the gradient on u, of length ∇f · u, is highlighted. The dashed tangent line of the level curve, where the directional derivative is 0, is perpendicular to the gradient.](assets/directions.svg)
![The directional derivative at P against the angle θ between u and the gradient, from −180 to 180 degrees. It is the cosine curve ‖∇f‖ cos θ: largest, about 2.06, at θ = 0, zero at θ = ±90 degrees, which are the directions along the level curve, and smallest, −2.06, at ±180 degrees. The direction u of the other picture is marked at θ = 50 degrees.](assets/rate.svg)

> <a id="steepest-ascent"></a>
> **Steepest ascent:** if $\nabla f(x) \neq 0$, then among all unit vectors $u$ the directional derivative $D_u f(x)$ is largest for $u = \nabla f(x) / \lVert \nabla f(x) \rVert$, and only for it, where it equals $\lVert \nabla f(x) \rVert$. It is smallest, $-\lVert \nabla f(x) \rVert$, only for the opposite direction.

**Idea.** $D_u f(x)$ is the dot product of $u$ with a fixed vector. The Cauchy–Schwarz inequality bounds it by the length of that vector, and the bound is reached exactly when $u$ points along it.

1. Write the rate as a dot product, by the [directional derivative](#directional-derivative).

   $$
   D_u f(x) = \nabla f(x) \cdot u
   $$

2. Bound it by the Cauchy–Schwarz inequality, $|a \cdot b| \leq \lVert a \rVert \lVert b \rVert$, with $\lVert u \rVert = 1$.

   $$
   -\lVert \nabla f(x) \rVert \leq \nabla f(x) \cdot u \leq \lVert \nabla f(x) \rVert
   $$

3. The upper bound is reached at $u^* = \nabla f(x) / \lVert \nabla f(x) \rVert$, a unit vector because $\nabla f(x) \neq 0$. By the same computation, the lower bound is reached at $-u^*$.

   $$
   \nabla f(x) \cdot u^* = \frac{\nabla f(x) \cdot \nabla f(x)}{\lVert \nabla f(x) \rVert} = \frac{\lVert \nabla f(x) \rVert^2}{\lVert \nabla f(x) \rVert} = \lVert \nabla f(x) \rVert
   $$

4. No other unit vector reaches a bound. Equality in Cauchy–Schwarz holds only when $u$ is a multiple $s \nabla f(x)$, and $\lVert u \rVert = 1$ leaves only $s = \pm 1 / \lVert \nabla f(x) \rVert$.

   $$
   u = s\, \nabla f(x), \ \lVert u \rVert = 1 \implies u = \pm u^* \qquad \blacksquare
   $$

**So.** A short step of length $h$ from $x$ in the direction $u$ changes $f$ by $h\, D_u f(x)$ to first order. The direction of $\nabla f(x)$ raises $f$ fastest, at the rate $\lVert \nabla f(x) \rVert$, and the direction of $-\nabla f(x)$ lowers it fastest. This is why a gradient step moves along $\nabla f$ to increase a function and along $-\nabla f$ to decrease it.

> <a id="normal-to-level-set"></a>
> **Normal to the level set:** let $c = f(x)$, and let $r(t)$ be a curve that stays in the level set, $f(r(t)) = c$ for all $t$ in an interval, passes through $x$ at $t_0$, $r(t_0) = x$, and is differentiable at $t_0$. Then
>
> $$
> \nabla f(x) \cdot r'(t_0) = 0
> $$

**Idea.** $f$ does not change along the curve, so its derivative along the curve is zero. By the chain rule, that derivative is the dot product of $\nabla f$ with the velocity $r'$.

1. The curve stays in the level set, so $f$ is constant along it.

   $$
   f(r(t)) = c \quad \text{for all } t
   $$

2. Differentiate both sides with respect to $t$ at $t_0$. The right side is a constant.

   $$
   \frac{d}{dt} f(r(t)) \Big|_{t = t_0} = 0
   $$

3. Expand the left side by the chain rule, with $r(t) = (x_1(t), \dots, x_n(t))$ and $r(t_0) = x$.

   $$
   \frac{d}{dt} f(r(t)) \Big|_{t = t_0} = \sum_{i=1}^{n} \frac{\partial f}{\partial x_i}(x)\, x_i'(t_0) = \nabla f(x) \cdot r'(t_0)
   $$

4. Steps 2 and 3 compute the same derivative.

   $$
   \nabla f(x) \cdot r'(t_0) = 0 \qquad \blacksquare
   $$

**So.** The velocity $r'(t_0)$ of a curve in the level set is a tangent vector of the level set at $x$, and $\nabla f(x)$ is perpendicular to every such vector: the gradient is normal to the level set. In the first picture, walking along the level curve $f = 1$ in the direction $r'(t_0)$ keeps the height of the surface at 1, and the gradient points straight across the curve, towards the higher curves.

### Example

Take $f(x, y) = xy$ and the point $P = (2, \frac{1}{2})$ on the level curve $f = 1$, as in the pictures.

- **The gradient.** $\nabla f(x, y) = (y, x)$, so $\nabla f(P) = (\frac{1}{2}, 2)$ and $\lVert \nabla f(P) \rVert = \frac{\sqrt{17}}{2} \approx 2.06$.
- **Rates in some directions.** Along the $x$ axis the rate is $\frac{1}{2}$ and along the $y$ axis it is $2$. Along $u^* = \frac{1}{\sqrt{17}}(1, 4)$ it is $\frac{1}{\sqrt{17}}(\frac{1}{2} + 8) = \frac{\sqrt{17}}{2}$, the largest. At $\theta = 50^\circ$ from $u^*$ it is $2.06 \cos 50^\circ \approx 1.33$, the direction $u$ in the pictures.
- **The level curve.** $xy = 1$ is the curve $r(t) = (t, \frac{1}{t})$ for $t > 0$, with $r(2) = P$ and $r'(t) = (1, -\frac{1}{t^2})$. At $t_0 = 2$:

$$
\nabla f(P) \cdot r'(2) = \tfrac{1}{2} \cdot 1 + 2 \cdot \left(-\tfrac{1}{4}\right) = 0
$$

### Remarks

**When the gradient is zero.** If $\nabla f(x) = 0$, every directional derivative is zero and no direction is steepest. Such a point is a [critical point](../local-minima-and-saddle-points/index.md#what-it-is), and the level set through it need not be a curve: for $f = xy$ the level set $f = 0$ is the two axes, which cross at the origin.

**Every perpendicular direction is tangent.** If $\nabla f(x) \neq 0$ and $f$ is continuously differentiable near $x$, the implicit function theorem makes the level set near $x$ a smooth curve (a smooth hypersurface for $n > 2$), and its tangent vectors are exactly the vectors $v$ with $\nabla f(x) \cdot v = 0$. So two level sets whose nonzero gradients lie on one line at a common point share one tangent line there.

**Steepest for which length.** Steepest ascent compares directions of equal Euclidean length. If the length of a step $v$ is measured as $\sqrt{v^\top A v}$ for a positive definite matrix $A$, the steepest direction becomes $A^{-1} \nabla f(x)$.

**First order only.** The rates are derivatives at $x$. A long step along $-\nabla f$ can overshoot a minimum; how far to step is the subject of [steepest descent](../steepest-descent/index.md#exact-line-search).

### Where it is used

- [Lagrange Multipliers, why the equations find the optima](../lagrange-multipliers/index.md#why-the-equations-find-the-optima): $\nabla f$ is normal to the level set of $f$ and $\nabla g$ to the constraint $g = 0$, so where $\nabla f = \lambda \nabla g$ the two curves have the same tangent line.
- [Auto-Encoding Variational Bayes, the algorithm](../../papers/auto-encoding-variational-bayes/index.md#algorithm): $\theta$ and $\phi$ are updated by ascending the gradient of $\tilde{L}$, the direction in which the estimated objective rises fastest for a short step.
- [Generative Adversarial Nets, the algorithm](../../papers/generative-adversarial-networks/index.md#algorithm): the discriminator ascends the gradient of its minibatch objective, the direction of steepest ascent, and the generator descends the gradient of its own, the direction of steepest descent.
<!-- recovered:end -->

## Items to Recheck

- Rewritten; the author has not reviewed this version yet.
- The original writing had only part (b), in two variables: differentiate $f(x(t), y(t)) = C$ along the level curve to get $\nabla f \cdot \frac{d\vec{r}}{dt} = 0$. That argument is kept as the proof of "Normal to the level set", now in $n$ variables, as numbered steps.
- Added: the formal definitions of the gradient, the directional derivative and the level set, and $D_u f = \nabla f \cdot u$ as the central formula.
- The original said the gradient points in the steepest direction "based on the observation" of the sketch. It is now a statement with a proof by Cauchy–Schwarz ("Steepest ascent"), which comes first.
- The hand sketch (`assets/gradient-explanation-level-curve.png`, level curves $z = 1, 2, 3$ with $\nabla f$ and $\frac{d\vec{r}}{dt}$) is redrawn as `assets/level-curves.svg` with $f(x, y) = xy$; please check that the sketch's curves were meant to be hyperbolas like these. The PNG is no longer shown on the page but is left in `assets/` (a copy is also in `archive/ai-study-note/assets/`).
- Added two pictures (`directions.svg`, `rate.svg`), the worked example with $f = xy$ at $(2, \frac{1}{2})$, and the remarks.
- The implicit function theorem remark and the steepest direction $A^{-1} \nabla f(x)$ are stated without proof.
- Spelling fixed ("tangenet").

## Used in / Applications

- [Adaptive Learning Rates](../adaptive-learning-rates/index.md)
- [Deep Residual Learning for Image Recognition](../../papers/resnet/index.md)
- [Gradient Descent with Momentum](../momentum/index.md)
- [Lagrange Multipliers](../lagrange-multipliers/index.md)
- [Quadratic Forms and Positive Definiteness](../quadratic-forms/index.md)
- [Softmax and Cross-Entropy](../softmax-and-cross-entropy/index.md)
- [Spatial Transformer Networks](../../papers/spatial-transformer-networks/index.md)
- [Steepest Descent](../steepest-descent/index.md)

## Reading Series

- [Mathematics Behind Policy Optimization](../../series/understanding-policy-optimization/index.md)

## Topic

[Mathematics, Probability & Statistics](../../topics/mathematics/index.md)
