---
id: "note-lagrange-multipliers"
type: "note"
title: "Lagrange Multipliers"
primary_topic: "mathematics"
status: "complete"
review_status: "unreviewed"
origin: "rewritten"
source_repository: "https://github.com/yifanxuaaa/ai-study-note"
source_commit: "cbec2c6634bbab56d94af7a3fae70121d02c1f50"
source_path: "math.md"
source_lines: [104, 134]
---

# Lagrange Multipliers

> Why setting the gradient of the Lagrangian to zero finds the constrained maxima and minima.

## Source

[Archived original writing](../../archive/ai-study-note/math.md) · [Source at the recovered commit](https://github.com/yifanxuaaa/ai-study-note/blob/cbec2c6634bbab56d94af7a3fae70121d02c1f50/math.md#L104-L134)

## Prerequisites

- [Gradient and Level Curves](../gradient/index.md)

## Writing

<!-- recovered:start -->
### What it does and the problem it solves

Lagrange multipliers solve a constrained optimization problem: find the maxima or minima of a function $f(x)$ among the points that satisfy a constraint $g(x) = 0$.

$$
\begin{align*}
\max_{x} f(x) \\
s.t. \quad g(x) = 0
\end{align*}
$$

The method turns this into a system of equations. Formulate the problem as the Lagrangian function:

$$
\begin{align*}
L(x, \lambda) = f(x) - \lambda g(x)
\end{align*}
$$

Take the gradient of $L$ with respect to $x$ and $\lambda$, and set both to zero:

$$
\begin{align*}
\nabla_x L &= \nabla f - \lambda \nabla g = 0 \\
\nabla_\lambda L &= -g(x) = 0
\end{align*}
$$

Solve for $\lambda$ and $x$, we get the critical points.

<a id="lagrange-condition"></a>
**Lagrange condition:** if $x^*$ is a maximum or a minimum of $f$ on the constraint, and $\nabla g(x^*) \neq 0$, then $x^*$ solves both equations for some number $\lambda$.

### Why the equations find the optima

Each equation says one thing.

- $\nabla_\lambda L = 0$ is the constraint itself, $g(x) = 0$. It keeps $x$ feasible.
- $\nabla_x L = 0$ says $\nabla f = \lambda \nabla g$. At $x$, the gradients of $f$ and $g$ lie on one line. [A gradient is normal to its level set](../gradient/index.md#normal-to-level-set), so the level set of $f$ and the constraint curve $g = 0$ have **the same tangent line** at $x$.

To see why that marks an optimum, take an example: optimize $f(x, y) = xy + 1$ with the constraint $g(x, y) = x^2 + y^2 - 1 = 0$. Here $\nabla f = (y, x)$ and $\nabla g = (2x, 2y)$, which points away from the centre of the circle.

![The surface z = xy + 1, a saddle. The constraint circle is lifted onto the surface as a closed curve. The curve has two highest points, marked as maxima, and two lowest points, marked as minima; one minimum is behind the surface.](assets/walk.svg)
![The same problem seen from above. The level sets of f are hyperbolas and the constraint is the unit circle. The level set f = 1.5 touches the circle at the two maxima and the level set f = 0.5 touches it at the two minima.](assets/walk-contours.svg)

Both views show the same problem. Press Play, or drag the point in the second view.

- **On the surface** $z = f(x, y)$, the curve is $f$ restricted to the constraint: the points of the surface that lie above the circle $g = 0$. The constrained maxima and minima are the highest and lowest points **of that curve**, not of the surface.
- **From above**, the circle is the constraint and the other curves are level sets of $f$. The arrows are drawn at the moving point.

On the constraint, the only allowed moves are along its tangent direction $t$. Split $\nabla f$ into its part along $\nabla g$ and its projection onto the constraint:

$$
\nabla f = \lambda \nabla g + (\nabla f \cdot t)\, t
$$

The first part is normal to the constraint, so no allowed move can use it. The projection $\nabla f \cdot t$, the dashed arrow, is the rate at which $f$ changes along the constraint: it is the slope of the walk on the surface.

![Not aligned. At a point on the constraint circle, the gradient of g points away from the centre and the gradient of f points in a different direction. The gradient of f has a projection onto the constraint, and the level set of f crosses the constraint.](assets/crossing.svg)
![Aligned. At this point the gradient of f and the gradient of g lie on one line. The level set of f touches the constraint, and the two share one tangent line.](assets/touching.svg)

**Not aligned.** While the point is moving, the projection is not zero. Going one way along the constraint increases $f$ and going the other way decreases it, so the point is neither a maximum nor a minimum. The level set of $f$ **crosses** the constraint: there are feasible points on both sides of it, some with larger $f$ and some with smaller.

**Aligned.** Where the point rests, the projection is zero, which is $\nabla f = \lambda \nabla g$. To first order, $f$ does not change along the constraint. The level set of $f$ **touches** the constraint and the two share one tangent line. In the example this happens at exactly four points:

- at the two tops of the curve, $\nabla f$ and $\nabla g$ point the same way ($\lambda > 0$): the maxima;
- at the two bottoms, they point in opposite directions ($\lambda < 0$): the minima.

A maximum or a minimum of $f$ on the constraint cannot be a point of the first kind, so it must be a point of the second kind. That is $\nabla_x L = 0$. Together with $\nabla_\lambda L = 0$, which keeps the point on the constraint, the two equations select exactly the points where $f$ is stationary along the constraint.

### Solving the example

For the example above, the Lagrangian and its three equations are:

$$
L(x, y, \lambda) = xy + 1 - \lambda (x^2 + y^2 - 1)
$$

$$
\begin{align*}
\frac{\partial L}{\partial x} &= y - 2\lambda x = 0 \\
\frac{\partial L}{\partial y} &= x - 2\lambda y = 0 \\
\frac{\partial L}{\partial \lambda} &= -(x^2 + y^2 - 1) = 0
\end{align*}
$$

Substituting the first equation into the second gives $x = 4\lambda^2 x$. Here $x \neq 0$, because $x = 0$ would force $y = 0$, which is not on the circle. So $\lambda = \pm \frac{1}{2}$.

- $\lambda = \frac{1}{2}$: $y = x$, so $(x, y) = \pm(\frac{1}{\sqrt{2}}, \frac{1}{\sqrt{2}})$ and $f = \frac{3}{2}$, the two maxima.
- $\lambda = -\frac{1}{2}$: $y = -x$, so $(x, y) = \pm(\frac{1}{\sqrt{2}}, -\frac{1}{\sqrt{2}})$ and $f = \frac{1}{2}$, the two minima.

### Remarks

- **Necessary, not sufficient.** The equations find the points where $f$ is stationary along the constraint. Every constrained maximum and minimum is among them, but a solution can also be [neither](../local-minima-and-saddle-points/index.md#classification). Compare the candidates, as in the example.
- **Regularity.** The argument needs $\nabla g(x^*) \neq 0$. Otherwise the constraint has no well-defined tangent direction at $x^*$ and the condition can fail.
- **Several constraints.** For $g_1, \dots, g_m$ with linearly independent gradients, $L = f - \sum_i \lambda_i g_i$, and $\nabla_x L = 0$ reads $\nabla f = \sum_i \lambda_i \nabla g_i$.
- **What $\lambda$ measures.** If the constraint is $g(x) = c$, the optimal value $p^*(c)$ satisfies $\frac{dp^*}{dc} = \lambda$. In the example with $x^2 + y^2 = c$, the maximum is $p^*(c) = \frac{c}{2} + 1$, and $\frac{dp^*}{dc} = \frac{1}{2}$ is the $\lambda$ found at the maxima.

### Where it is used

- [Generative Adversarial Nets, Theorem 2, second proof](../../papers/generative-adversarial-networks/index.md#theorem-2-proof-2-step-3): the generator's cost is minimized over the probabilities $b_i$ of a discrete distribution, with the one constraint $\sum_i b_i = 1$, so there is one multiplier $\mu$.
<!-- recovered:end -->

## Items to Recheck

- Rewritten; the author has not reviewed this version yet.
- The statement $dp^*/dc = \lambda$ is given without derivation.

## Used in / Applications

- [Generative Adversarial Nets](../../papers/generative-adversarial-networks/index.md)
- [Trust Region Policy Optimization](../../papers/trust-region-policy-optimization/index.md)
- [Understanding disentangling in β-VAE](../../papers/understanding-disentangling-in-beta-vae/index.md)

## Reading Series

- [Mathematics Behind Policy Optimization](../../series/understanding-policy-optimization/index.md)

## Topic

[Mathematics, Probability & Statistics](../../topics/mathematics/index.md)
