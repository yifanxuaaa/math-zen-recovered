---
id: "note-momentum"
type: "note"
title: "Gradient Descent with Momentum"
primary_topic: "deep-learning"
status: "draft"
review_status: "unreviewed"
origin: "rewritten"
source_repository: "https://github.com/yifanxuaaa/ai-study-note"
source_commit: "cbec2c6634bbab56d94af7a3fae70121d02c1f50"
source_path: "note.md"
source_lines: [112, 132]
---

# Gradient Descent with Momentum

> Give the descending point some inertia, like a ball rolling downhill: pushes that keep pointing the same way add up, pushes that keep flipping cancel. In a long valley that turns a zigzag into a roll.

## Source

[Archived original writing](../../archive/ai-study-note/note.md) · [Source at the recovered commit](https://github.com/yifanxuaaa/ai-study-note/blob/cbec2c6634bbab56d94af7a3fae70121d02c1f50/note.md#L112-L132)

## Prerequisites

- [Gradient and Level Curves](../gradient/index.md)
- [Steepest Descent](../steepest-descent/index.md)
- [Small Batches and Large Batches](../batch-size/index.md)

## Writing

<!-- recovered:start -->
<a id="the-idea"></a>

### The idea

Plain gradient descent moves by the slope where it stands, so where the ground is flat it stops: at the bottom of a small dip, or on a plateau. A ball rolling downhill does not. It keeps some of its speed, crosses the flat stretch, and can roll up and over a small bump.

![A loss curve of one parameter w that falls steeply, flattens, has a shallow dip, a small bump, and a deeper valley behind it. Grey dots, plain gradient descent, run down the curve and stop in the shallow dip, where a grey ball rests. Blue circles, momentum with β = 0.9, run down the same curve, cross the dip, go over the bump and past the floor of the deeper valley, and come back; a blue ball rests at the bottom of the deeper valley.](assets/ball.svg)

Both start at the same point with the same step size. Plain gradient descent comes to rest in the dip. With momentum the ball crosses the dip, rolls over the bump, runs past the floor of the deeper valley, comes back and settles there. This is not a promise: with $\beta = 0.8$ the same ball stays in the dip, and momentum can just as well carry a ball out of a good valley.

<a id="update"></a>

### The update

Keep a **movement** $m$, the step just taken. Each step keeps the fraction $\beta$ of the last movement and adds the new push down the gradient $g^t = \nabla f(\theta^t)$, or a [batch's estimate](../batch-size/index.md) of it:

$$
\begin{aligned}
m^0 &= \eta\, g^0, & \theta^1 &= \theta^0 - m^0 \\
m^1 &= \beta\, m^0 + \eta\, g^1, & \theta^2 &= \theta^1 - m^1 \\
&\;\;\vdots \\
m^t &= \beta\, m^{t-1} + \eta\, g^t, & \theta^{t+1} &= \theta^t - m^t
\end{aligned}
$$

with $0 \leq \beta < 1$. For $\beta = 0$ it is plain gradient descent.

<a id="weights"></a>

### A sum of past gradients

Unroll the movement, and it is every gradient so far, weighted by its age:

$$
m^t = \eta \left( g^t + \beta\, g^{t-1} + \beta^2 g^{t-2} + \cdots + \beta^t g^0 \right)
$$

The gradient from $k$ steps ago counts with the weight $\beta^k$: the newest fully, the older ones fading geometrically.

![Two rows of thirty blue bars for β = 0.9, against the number of steps ago from 0 to 29. Top row, a steady slope: the bars shrink from 1 like 0.9 to the power k, all upward; they add up to 1/(1 − β) = 10. Bottom row, a slope that flips sign every step: the same heights, alternately up and down; they add up to 1/(1 + β), about 0.53.](assets/weights.svg)

Two geometric series say what momentum does.

- **A steady slope**, the same $g$ at every step: the weights add up, and the movement grows to $\eta g \left( 1 + \beta + \beta^2 + \cdots \right) = \frac{\eta}{1 - \beta}\, g$. At $\beta = 0.9$ the step is ten times $\eta$.
- **A flip-flopping slope**, $g$ and $-g$ in turn: the weights alternate in sign, and the movement settles at size $\eta \lVert g \rVert \left( 1 - \beta + \beta^2 - \cdots \right) = \frac{\eta}{1 + \beta} \lVert g \rVert$, about half of $\eta$ at $\beta = 0.9$.

So momentum lengthens the step where the gradient keeps its direction and shortens it where the gradient keeps flipping. A long valley has both.

<a id="long-valley"></a>

### In the long valley

On $f(x, y) = \frac{1}{2}(x^2 + 25 y^2)$ from $\theta^0 = (-4, 1)$ with $\eta = 0.07$, plain gradient descent multiplies $y$ by $1 - 25\eta = -0.75$ at every step and $x$ by $1 - \eta = 0.93$. Across the valley it flips sign each step, a zigzag; along it, it crawls. Its factor $0.93$ is close to the best a fixed step can do here, $\frac{\kappa - 1}{\kappa + 1} \approx 0.92$ for $\kappa = 25$ ([convergence bound](../steepest-descent/index.md#convergence-bound)). Across the valley the gradient flips, along it the gradient keeps its sign: just what momentum tells apart.

![Left: the contours of the long valley, x from −5 to 3. From θ₀ = (−4, 1), the grey path of plain gradient descent zigzags across the valley and slides slowly along it. The solid blue path, momentum with β = 0.5, zigzags less and reaches the minimum sooner. The dashed blue path, β = 0.9, swings wide, runs past the minimum to x ≈ 2 and comes back. Below, the loss against the step on a log scale: the β = 0.5 line falls steepest, plain gradient descent next, and the β = 0.9 line falls slowest, with ripples.](assets/race.svg)

Press Play to run both from the same start, and move $\beta$ from 0 to 0.95. The table is the same run for some values of $\beta$ ($\beta = 0$ is plain gradient descent). The swing is the largest $\lvert y \rvert$ from step 10 on, the overshoot the largest $x$ past the minimum, and the steps count until the point stays within 1% of the start's distance from the minimum.

| $\beta$ | Steady step<br>$\eta/(1-\beta)$ | Swing left<br>after step 10 | Over-<br>shoot | Steps<br>to 1% |
| ---: | ---: | ---: | ---: | ---: |
| 0 | 0.070 | 0.056 | none | 64 |
| 0.3 | 0.100 | 0.001 | none | 42 |
| 0.5 | 0.140 | 0.034 | none | 26 |
| 0.6 | 0.175 | 0.078 | 0.02 | **15** |
| 0.7 | 0.233 | 0.16 | 0.35 | 22 |
| 0.8 | 0.350 | 0.39 | 1.03 | 41 |
| 0.9 | 0.700 | 0.78 | 2.17 | 85 |
| 0.95 | 1.400 | 0.98 | 2.98 | 178 |

- **A little momentum** damps the zigzag, where the flip-flopping pull gets only $\eta/(1+\beta)$: at $\beta = 0.3$ the sideways swing is gone after ten steps, and the walk along the valley is faster.
- **Around $\beta = 0.6$** the walk is fastest here, 15 steps against 64.
- **Too much momentum** overshoots. The long steps along the valley carry the ball past the minimum, to $x = 2.17$ at $\beta = 0.9$, and it swings back and forth, slower than plain gradient descent.

<a id="swing"></a>
**Why the swing dies slowly:** along a direction of curvature $\lambda$, the update is $\theta^{t+1} = (1 + \beta - \eta \lambda)\, \theta^t - \beta\, \theta^{t-1}$. Its solutions are powers $r^t$ of the two roots of $r^2 - (1 + \beta - \eta \lambda)\, r + \beta = 0$, and the two roots multiply to $\beta$. When the ball swings, the roots are complex, a conjugate pair of the same size, so each has size $\sqrt{\beta}$: every swing shrinks by $\sqrt{\beta}$ per step, whatever the valley. At $\beta = 0.9$ that is $0.949$, and $\ln 0.01 / \ln 0.949 \approx 87$ steps to 1%, the table's 85. In practice $\beta = 0.9$ is a common choice, with $\eta$ tuned for it; with $\eta$ fixed at $0.07$ it is too much here. With the best pair of $\eta$ and $\beta$ the factor on a quadratic is $\frac{\sqrt{\kappa} - 1}{\sqrt{\kappa} + 1}$, $\frac{2}{3}$ here: momentum turns $\kappa$ into $\sqrt{\kappa}$ (Polyak, 1964).

<a id="noise"></a>

### Momentum and noise

With [batch gradients](../batch-size/index.md#the-idea), $g = \nabla f + \xi$ with noise of variance $\sigma^2 / B$, the movement averages the noise too. On a steady slope the signal in $m$ grows to $\frac{\eta}{1 - \beta}\, \nabla f$, but independent noise adds up only in variance, $\frac{\eta^2 \sigma^2}{B} \left( 1 + \beta^2 + \beta^4 + \cdots \right) = \frac{\eta^2 \sigma^2}{B\, (1 - \beta^2)}$. Relative to the signal, the noise shrinks by $\sqrt{\frac{1 - \beta}{1 + \beta}}$: $0.23$ at $\beta = 0.9$, as if the batch were $\frac{1 + \beta}{1 - \beta} = 19$ times larger. The price is that the gradients in the average are old: $\frac{\beta}{1 - \beta}$ steps on average, 9 at $\beta = 0.9$.

<a id="remarks"></a>

### Remarks

- Momentum treats every direction alike: turn the valley, and the path turns with it, step for step. The methods of [Adaptive Learning Rates](../adaptive-learning-rates/index.md) scale each coordinate separately, and do notice.
- Nesterov's variant takes the gradient at the point the movement is about to carry it to, $\theta^t - \beta m^{t-1}$, instead of at $\theta^t$.

### Where it is used

- [Adam: A Method for Stochastic Optimization](../../papers/adam/index.md): Adam's first moment is this movement written as an average, $m^t = \beta_1 m^{t-1} + (1 - \beta_1)\, g^t$, with $\beta_1 = 0.9$ by default. The factor $1 - \beta_1$ makes it an average rather than a sum: on a steady slope it settles at $g$ itself instead of $g/(1 - \beta_1)$.
- [Adaptive Learning Rates](../adaptive-learning-rates/index.md): RMSProp keeps the same kind of exponentially weighted average, of the squared gradients instead of the gradients.
<!-- recovered:end -->

## Items to Recheck

- Rewritten (23 November) in the intuitive register of rule 6; the author has not reviewed it.
- Sign of the update: the original wrote $m^1 = \eta g^1 - \lambda m^0$ with $\theta^2 = \theta^1 - m^1$, which would push against the last movement. The note writes $m^t = \beta m^{t-1} + \eta g^t$, $\theta^{t+1} = \theta^t - m^t$. The original's minus sign belongs to the other common convention, $m^t = \lambda m^{t-1} - \eta g^t$ with $\theta^{t+1} = \theta^t + m^t$, which gives the same steps.
- Notation: the original's $\lambda$ is now $\beta$, the name it has in Adam ($\beta_1$) and in the rest of the Training series; $\lambda$ is kept for curvature (an eigenvalue of the Hessian). $\theta$, $g$, $\eta$ and $m$ are the original's.
- The original picture `assets/1738948191244.png` (a ball rolling over a bump, which appears to come from a lecture slide) is redrawn as `ball.svg`, computed from a made-up loss $L(w) = 2.6 e^{-w/1.3} + 0.04 (w - 8.6)^2 - 0.35 e^{-(w - 5.2)^2/0.35} + 0.35 e^{-(w - 6.5)^2/0.3}$ with $\eta = 0.1$ from $w = 0.3$. The PNG stays in `assets/` and is not shown.
- Added: the unrolled sum and its weights, the two geometric series, the long-valley comparison and table, the $\sqrt{\beta}$ swing factor, the remark on noise, the $\sqrt{\kappa}$ rate with Polyak's best parameters (Polyak 1964, "Some methods of speeding up the convergence of iteration methods"; please check the citation), and one sentence on Nesterov.
- The valley is drawn for $x \in [-5, 3]$, wider than the series' $[-5, 1]$, so the overshoot of a large $\beta$ (up to $x \approx 3$) stays in view.
- Pictures, drawn by `math-zen/tools/figures/momentum.py`, which also prints the table: `ball.svg`, `weights.svg`, and `race.svg` with the moving version `race.js` (Play, a $\beta$ slider from 0 to 0.95, the paths and the loss on a log scale).
- Questions for the author: keep the ball picture as a computed figure, or show the original? Is $\beta$ instead of $\lambda$ acceptable?

## Used in / Applications

- [Adam: A Method for Stochastic Optimization](../../papers/adam/index.md)

## Topic

[Deep Learning Foundations](../../topics/deep-learning/index.md)
