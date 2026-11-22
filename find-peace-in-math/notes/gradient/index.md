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

> On a map of a hill, the gradient is the arrow that points straight uphill. Its length is the steepness, and it crosses the contour lines at a right angle.

## Source

[Archived original writing](../../archive/ai-study-note/math.md) · [Source at the recovered commit](https://github.com/yifanxuaaa/ai-study-note/blob/cbec2c6634bbab56d94af7a3fae70121d02c1f50/math.md#L81-L103)

## Prerequisites

This page has no dedicated prerequisite pages linked yet.

## Writing

<!-- recovered:start -->
<a id="what-it-is"></a>
### The idea

Think of $f(x, y)$ as the height of a hill, drawn from above as a map of contour lines, the level sets $f = c$. At every point the **gradient** $\nabla f$ is an arrow on that map. It points straight uphill, it is longer where the hill is steeper (where the contours crowd), and it crosses the contour through its point at a right angle.

![A contour map of a hill: nested ellipses around the top, with the contour f = 2 drawn darker. Green gradient arrows start on three of the contours; each points inwards, towards higher ground, and crosses its contour at a right angle; they are longer on the outer contours, which lie closer together. At the point P on the contour f = 2, the gradient arrow and the dashed tangent of the contour meet at a right angle.](assets/level-curves.svg)

The arrow is built from the slopes along the axes, the partial derivatives:

$$
\nabla f(x) = \left( \frac{\partial f}{\partial x_1}(x), \dots, \frac{\partial f}{\partial x_n}(x) \right)
$$

Why should slopes along the axes know which way is uphill, and why the right angle? Both come from one formula, the slope in any direction.

### The slope in any direction

<a id="directional-derivative"></a>
**Directional derivative:** for a unit vector $u$, the slope of $f$ at $x$ in the direction $u$, $D_u f(x) = \frac{d}{dt} f(x + tu) \big|_{t = 0}$, is

$$
D_u f(x) = \nabla f(x) \cdot u = \lVert \nabla f(x) \rVert \cos\theta
$$

where $\theta$ is the angle between $u$ and $\nabla f(x)$.

Walk from $x$ along $u$. Each coordinate $x_i$ moves at speed $u_i$, and $f$ responds to it at the rate $\frac{\partial f}{\partial x_i}$; by the chain rule the slope is the sum $\sum_i \frac{\partial f}{\partial x_i}(x)\, u_i$, the dot product. A dot product with a unit vector is the shadow of the other vector on it, $\lVert \nabla f(x) \rVert \cos\theta$.

![Near the point P on the contour f = 2. The green gradient arrow points towards the top of the hill. A black unit arrow u points 50 degrees away from it, inside a dotted circle of directions. The shadow of the gradient on the line of u is a thick green band, and the dashed tangent of the contour runs through P at a right angle to the gradient.](assets/turn.svg)
![The slope along u against the angle θ between u and the gradient, from −180 to 180 degrees: the cosine curve ‖∇f‖ cos θ. It is largest, 1.73, at θ = 0, zero at ±90 degrees, the directions along the contour, and smallest, −1.73, at ±180 degrees. The direction u of the other picture is marked at 50 degrees.](assets/turn-rate.svg)

Press Play to turn $u$ once around $P$, or drag its tip. The slope along $u$ is the green shadow, and on the right it traces a cosine. Everything else can be read off that curve.

> <a id="steepest-ascent"></a>
> **Steepest ascent:** if $\nabla f(x) \neq 0$, the slope $D_u f(x)$ over unit vectors $u$ is largest, $\lVert \nabla f(x) \rVert$, for $u = \nabla f(x) / \lVert \nabla f(x) \rVert$ and for no other $u$. It is smallest, $-\lVert \nabla f(x) \rVert$, only for the opposite direction.

1. By the [directional derivative](#directional-derivative), only the angle changes as $u$ turns; the length $\lVert \nabla f(x) \rVert > 0$ is fixed.

   $$
   D_u f(x) = \lVert \nabla f(x) \rVert \cos\theta
   $$

2. $\cos\theta$ reaches $1$ only at $\theta = 0$, where $u$ points along $\nabla f(x)$, and $-1$ only at $\theta = 180^\circ$, the opposite direction.

   $$
   -\lVert \nabla f \rVert \leq D_u f(x) \leq \lVert \nabla f \rVert \qquad \blacksquare
   $$

**So.** A short step of length $s$ along $u$ changes $f$ by about $s \lVert \nabla f \rVert \cos\theta$. To raise $f$ fastest, step along $\nabla f$ (gradient ascent); to lower it fastest, along $-\nabla f$ (gradient descent).

> <a id="normal-to-level-set"></a>
> **Normal to the level set:** let $r(t)$ be a curve that stays in a level set, $f(r(t)) = c$, passes through $x$ at $t_0$, and is differentiable there. Then
>
> $$
> \nabla f(x) \cdot r'(t_0) = 0
> $$

**Idea.** Walking along a contour, the height never changes, so the slope in the direction of travel is zero: on the cosine curve, $\theta = \pm 90^\circ$.

1. The height is constant along the curve.

   $$
   f(r(t)) = c \quad \text{for all } t
   $$

2. Differentiate both sides at $t_0$. The right side is a constant; the left side, by the chain rule, is the slope along the velocity $r'(t_0)$.

   $$
   \nabla f(x) \cdot r'(t_0) = \frac{d}{dt}\, c = 0 \qquad \blacksquare
   $$

**So.** Every direction of travel along the level set is perpendicular to $\nabla f(x)$: the gradient is normal to the level set. When $\nabla f(x) \neq 0$ and $f$ is continuously differentiable, the level set near $x$ is a smooth curve (a smooth surface in more variables), and its tangent line is exactly the perpendicular to $\nabla f(x)$. So two level sets whose gradients lie on one line at a common point touch there.

### Remarks

- **Zero gradient.** If $\nabla f(x) = 0$, every slope is zero and no direction is steepest: a [critical point](../local-minima-and-saddle-points/index.md#what-it-is), like the top of the hill. The level set through it need not be a curve: for $f = xy$ the level set $f = 0$ is the two axes, which cross at the origin.
- **Steepest for which length.** Directions are compared at equal Euclidean length. If the length of a step $v$ is measured as $\sqrt{v^\top A v}$ for a positive definite $A$, the steepest direction becomes $A^{-1} \nabla f(x)$. With $A$ the Fisher information matrix this is the [natural gradient](../natural-gradient/index.md#natural-gradient).
- **First order only.** The slopes are derivatives at $x$. A long step along $-\nabla f$ can overshoot a minimum; how far to step is the subject of [steepest descent](../steepest-descent/index.md#exact-line-search).

### Where it is used

- [Lagrange Multipliers, why the equations find the optima](../lagrange-multipliers/index.md#why-the-equations-find-the-optima): $\nabla f$ is normal to the level set of $f$ and $\nabla g$ to the constraint $g = 0$, so where $\nabla f = \lambda \nabla g$ the two curves have the same tangent line.
- [Auto-Encoding Variational Bayes, the algorithm](../../papers/auto-encoding-variational-bayes/index.md#algorithm): $\theta$ and $\phi$ are updated by ascending the gradient of $\tilde{L}$, the direction in which the estimated objective rises fastest for a short step.
- [Generative Adversarial Nets, the algorithm](../../papers/generative-adversarial-networks/index.md#algorithm): the discriminator ascends the gradient of its minibatch objective, the direction of steepest ascent, and the generator descends the gradient of its own, the direction of steepest descent.
<!-- recovered:end -->

## Items to Recheck

- Rewritten again on 23 November 2026 in the intuitive register (AGENTS.md rule 6); the author has not reviewed this version yet.
- The example is now a hill, $f = 3 - \frac{x^2}{2} - y^2$, at $P = (1, \frac{1}{\sqrt{2}})$ on the contour $f = 2$, instead of $f = xy$ at $(2, \frac{1}{2})$. The opening picture (`level-curves.svg`) is redrawn as its contour map; the author's hand sketch (`assets/gradient-explanation-level-curve.png`, level curves $z = 1, 2, 3$ with $\nabla f$ and $\frac{d\vec{r}}{dt}$) is still not shown on the page; a copy is also in `archive/ai-study-note/assets/`.
- New movable picture (`assets/turn.js`, still versions `turn.svg` and `turn-rate.svg`): a direction $u$ turns around $P$ and the slope along it traces $\lVert \nabla f \rVert \cos\theta$. It replaces `directions.svg` and `rate.svg`.
- The original writing had only the level-curve argument, in two variables: differentiate $f(x(t), y(t)) = C$ along the curve to get $\nabla f \cdot \frac{d\vec{r}}{dt} = 0$. It is the proof of "Normal to the level set", in $n$ variables.
- The original said the gradient points in the steepest direction "based on the observation" of the sketch. "Steepest ascent" now follows from $D_u f = \lVert \nabla f \rVert \cos\theta$ in two steps; the Cauchy–Schwarz proof is dropped, since the cosine form already contains it.
- Cut: the worked example with numbers for $f = xy$.
- Stated without proof: that the level set is a smooth curve with tangent line perpendicular to $\nabla f$ when $\nabla f \neq 0$ (implicit function theorem), and the steepest direction $A^{-1} \nabla f(x)$.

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
