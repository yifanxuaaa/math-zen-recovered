---
id: "note-gradient"
type: "note"
title: "Gradient and Level Curves"
primary_topic: "mathematics"
status: "draft"
review_status: "unreviewed"
origin: "recovered"
source_repository: "https://github.com/yifanxuaaa/ai-study-note"
source_commit: "cbec2c6634bbab56d94af7a3fae70121d02c1f50"
source_path: "math.md"
source_lines: [81, 103]
---

# Gradient and Level Curves

> Recovered draft. The original writing is preserved below; its mathematical and implementation claims have not been rechecked during recovery.

## Source

[Archived original writing](../../archive/ai-study-note/math.md) · [Source at the recovered commit](https://github.com/yifanxuaaa/ai-study-note/blob/cbec2c6634bbab56d94af7a3fae70121d02c1f50/math.md#L81-L103)

## Prerequisites

This recovered page has no dedicated prerequisite pages linked yet.

## Recovered Writing

<!-- recovered:start -->
Suppose along a curve $\vec{r}(t) =(x(t),y(t))$ we have a function $f(x(t),y(t)) = C$, where C a constant represent the height of the level curve.

Taking the derivative of both side with respect to $t$, we get:

$$
\frac{d}{dt} f(x(t),y(t)) = \frac{\partial f}{\partial x} \frac{dx}{dt} + \frac{\partial f}{\partial y} \frac{dy}{dt} = 0
$$

This is the dot product of the gradient of $f$ and the tangent vector of the curve.

$$
\nabla f \cdot \frac{d\vec{r}}{dt} = 0
$$

To illustrate:

<img src="assets/gradient-explanation-level-curve.png" alt="gradient" style="zoom:50%;" />

$\frac{d\vec{r}}{dt}$ is the tangent vector of the level curve function $f(x,y) = C$, going in the direction of the tangenet vector, $z$ remains constant, which is 1 shown in the picture. However, the gradient of $f$ is perpendicular to the level curve. Based on the observation, we can see that gradient is pointing in the steepest direction of the level curve.
<!-- recovered:end -->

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
