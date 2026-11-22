---
id: "note-adaptive-learning-rates"
type: "note"
title: "Adaptive Learning Rates"
primary_topic: "deep-learning"
status: "draft"
review_status: "unreviewed"
origin: "rewritten"
source_repository: "https://github.com/yifanxuaaa/ai-study-note"
source_commit: "cbec2c6634bbab56d94af7a3fae70121d02c1f50"
source_path: "note.md"
source_lines: [133, 170]
---

# Adaptive Learning Rates

> Give every parameter its own step: divide its gradient by a running size of its own past gradients, so that steep directions slow down and flat ones keep up. AdaGrad remembers every gradient, RMSProp only the recent ones.

## Source

[Archived original writing](../../archive/ai-study-note/note.md) · [Source at the recovered commit](https://github.com/yifanxuaaa/ai-study-note/blob/cbec2c6634bbab56d94af7a3fae70121d02c1f50/note.md#L133-L170)

## Prerequisites

- [Gradient and Level Curves](../gradient/index.md)
- [Steepest Descent](../steepest-descent/index.md)

## Writing

<!-- recovered:start -->
### The idea

One learning rate for every parameter is a compromise. Take the long valley of this series, $f(x, y) = \tfrac{1}{2}(x^2 + 25y^2)$: across the valley ($y$) it is 25 times as steep as along it ($x$). A step of [gradient descent](../gradient/index.md#steepest-ascent), $\theta \leftarrow \theta - \eta\, \nabla f$ with $\theta = (x, y)$ and $\nabla f = (x, 25y)$, multiplies the two coordinates by

$$
x \leftarrow (1 - \eta)\, x, \qquad y \leftarrow (1 - 25\eta)\, y
$$

With $\eta = 0.07$ that is $0.93$ along the valley, a crawl, and $-0.75$ across it: $y$ changes sign at every step, the zigzag. A larger $\eta$ would help $x$, but beyond $\eta = 2/25$ the factor for $y$ drops below $-1$ and the walk leaves the valley. This is the [condition number](../steepest-descent/index.md#convergence-bound) $\kappa = 25$ at work: one step size must suit the steepest direction, and the flattest pays for it.

The fix is to give each coordinate its own step size and to read it off the gradients: divide the gradient of each coordinate $i$ by $\sigma_i$, a running size of that coordinate's own gradients,

$$
\theta_i^{t+1} = \theta_i^t - \frac{\eta}{\sigma_i^t}\, g_i^t
$$

where $g^t = \nabla f(\theta^t)$. At the start $g^0 = (-4, 25)$. Divided by their own sizes both entries become $\pm 1$, and the first step is $(\eta, -\eta)$: as long in $x$ as in $y$. The steep $y$ no longer sets the limit for everyone, so $\eta$ can be raised until it suits the flat $x$.

![The long valley with its elliptic contours. Gradient descent zigzags across the valley while it creeps along it. AdaGrad and RMSProp first move down at 45 degrees, as far in x as in y, then glide along the floor of the valley to the minimum; RMSProp keeps stepping around the minimum. Below, the step size eta over sigma of each coordinate over 200 steps on a log scale: AdaGrad's step for x stays about four times its step for y and never rises; RMSProp's step for x climbs to about 10 before it reaches the bottom.](assets/valley.svg)
![The same valley turned by 30 degrees, started from the turned start. Gradient descent zigzags exactly as before, turned. AdaGrad and RMSProp head down at 45 degrees, then follow the floor. Below, the step sizes of x and y nearly coincide for both adaptive methods.](assets/turned.svg)

Press Play. Each method has its own $\eta$: gradient descent (GD) the series' $0.07$; AdaGrad and RMSProp, the two rules for $\sigma$ below, the value from the grid $0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2$ with the lowest average $f$ over the first 200 steps, $\eta = 1$ and $\eta = 0.2$. GD zigzags; the adaptive methods go straight down to the floor and glide along it. In the panel below the valley, AdaGrad's step for $x$ is about four times its step for $y$, $0.15$ against $0.04$. That is not the factor 25 that would make the valley exactly round, a step of one over the curvature, but it costs nothing: the gradient is computed anyway.

### Two reasons for adaptive steps

The notebook gives two reasons why one fixed learning rate is not enough.

**Smaller steps later.** Early in training the parameters should explore, jumping from one region to another, and that needs a large step. Late in training they sit near a minimum and should settle into it, and that needs a small one. Made precise: near a minimum, a step that keeps its size overshoots. RMSProp in the picture still climbs to $f = 0.14$ between steps 151 and 200, while GD and AdaGrad, whose steps shrink with the gradient, are below $10^{-8}$.

**Different steps for different parameters.** A parameter with large gradients does not need a large learning rate; a large one makes it overshoot and oscillate. Made precise: in the long valley the step that suits $y$ is about $1/25$ and the one that suits $x$ about $1$, and every single $\eta$ is either slow for $x$ or unstable for $y$.

AdaGrad and RMSProp answer the second reason with the division by $\sigma$: $\sigma$ is large where the gradients are large. AdaGrad's $\sigma$ also only grows, which answers the first reason too, perhaps too well.

### AdaGrad: remember everything

AdaGrad (Duchi, Hazan and Singer, 2011) takes for $\sigma$ the root of the sum of all squared gradients so far,

$$
\sigma_i^t = \sqrt{\sum_{k=0}^{t} (g_i^k)^2}
$$

The sum never decreases, so the step $\eta/\sigma_i^t$ only shrinks: in the panel the AdaGrad lines never rise.

- **Good for sparse gradients.** Take two parameters over 100 steps: one has gradient 1 at every step, the other gradient 1 at a single step and 0 at all the others, like the weight of a rare word. Then $\sigma = \sqrt{100} = 10$ for the first and $\sigma = 1$ for the second, so the rare parameter takes a step ten times larger when its gradient comes.
- **Too slow later.** As long as the gradients do not vanish, the sum grows like $t$ and the step falls like $\eta/\sqrt{t}$. Switch to $\eta = 0.1$ for both methods: AdaGrad's step for $x$ falls from $0.025$ to $0.003$, and after 200 steps it is still at $x = -1.71$, while RMSProp with the same $\eta$ first gets below $f = 0.01$ at step 60. A large $\eta$ helps, $\eta = 1$ arrives at step 19, but it has to be right for the whole run in advance.

The notebook wrote $\sigma$ as a root mean square, $\sqrt{\frac{1}{t+1}\sum_{k=0}^{t} (g_i^k)^2}$. That is AdaGrad when the learning rate also decays, $\eta^t = \eta/\sqrt{t+1}$: the two factors $\sqrt{t+1}$ cancel.

### RMSProp: remember the recent past

RMSProp (Tieleman and Hinton, 2012) replaces the sum by an exponential moving average,

$$
\sigma_i^t = \sqrt{\alpha\,(\sigma_i^{t-1})^2 + (1 - \alpha)\,(g_i^t)^2}, \qquad \sigma_i^0 = |g_i^0|
$$

A squared gradient's weight is multiplied by $\alpha$ at every step, so with $\alpha = 0.9$ the average covers about the last $1/(1 - \alpha) = 10$ steps. It forgets, and the step can grow again: in the panel RMSProp's step for $x$ climbs from $0.05$ to about $10$ as the gradient along the floor fades, so the flat direction speeds up by itself. The price is at the bottom. Nothing there makes the steps smaller than about $\eta$, so with a constant $\eta$ RMSProp never settles.

Many libraries start from $\sigma^0 = 0$ instead. Then the first step is $\eta/\sqrt{1 - \alpha} \approx 3.2\,\eta$ in every coordinate; [Adam](../../papers/adam/index.md#bias-correction) corrects exactly this.

### Side by side

| | GD | AdaGrad | RMSProp |
| --- | --- | --- | --- |
| $\sigma_i^t$ | $1$ | $\sqrt{\sum_{k \le t} (g_i^k)^2}$ | $\sqrt{\alpha (\sigma_i^{t-1})^2 + (1 - \alpha)(g_i^t)^2}$ |
| Remembers | nothing | every gradient | about $1/(1 - \alpha) = 10$ steps |
| Step size $\eta/\sigma_i$ | fixed | only shrinks | shrinks and grows again |
| A rare gradient | moves its parameter by $\eta g$ | gets a large step | gets about $3.2\,\eta$ after a long pause |
| Near the minimum | settles | settles | keeps stepping at about $\eta$ |
| $\eta$ here | $0.07$ | $1$ | $0.2$ |
| First $f < 0.01$, long valley | step 47 | step 19 | step 36 |
| First $f < 0.01$, turned valley | step 47 | step 62 | step 57 |
| Highest $f$, steps 151–200, long valley | $2.4 \times 10^{-9}$ | $1.4 \times 10^{-21}$ | $0.14$ |
| First $f < 0.01$ with $\eta = 0.1$ | | not in 200 steps | step 60 |

The numbers come from the runs in the picture (`tools/figures/adaptive-learning-rates.py`). The rare-gradient row is one line of arithmetic: after a long pause RMSProp's $\sigma$ has faded to almost 0, so the next gradient gives $\sigma \approx \sqrt{1 - \alpha}\,|g|$ and a step of $\eta/\sqrt{0.1} \approx 3.2\,\eta$.

### When the valley is turned

Dividing coordinate by coordinate can stretch the landscape only along the coordinate axes, so it helps most when the axes of the valley, the [eigenvectors](../eigenvalues-and-eigenvectors/index.md#eigenbasis) of the matrix $A$ in $f = \tfrac{1}{2}\theta^\top A \theta$, are the coordinate axes. Turn the valley by 30° (the switch under the picture): the steep direction now mixes $x$ and $y$, and at the start the gradient is $(-15.96,\ 19.65)$, steep in both coordinates. The division then gives the two coordinates nearly the same step, $0.054$ and $0.044$ for AdaGrad, and one step size for both is plain gradient descent again: the method can no longer tell the steep direction of the valley from the flat one. AdaGrad needs 62 steps instead of 19, RMSProp 57 instead of 36. GD needs 47 either way: turning the problem turns its path.

This is the main limit of adaptive methods. They repair parameters that are badly scaled, not valleys that are turned, and nothing lines the valleys of a network's loss up with its parameter axes. Repairing a turned valley takes a whole matrix instead of one number per parameter, as Newton's method uses the [Hessian](../quadratic-forms/index.md#hessian), and for $n$ parameters that is $n^2$ numbers. The [natural gradient](../natural-gradient/index.md#natural-gradient) uses such a whole matrix, the curvature of the KL divergence, without ever writing it down.

[Momentum](../momentum/index.md) attacks the zigzag another way: it averages the steps, so that the back and forth across the valley cancels. Adam does both.

### Learning-rate schedules

A schedule changes $\eta$ itself over time, the same for every parameter: the notebook's first reason, made by hand. It is used together with the adaptive methods, not instead of them. Halving RMSProp's $\eta = 0.2$ every 50 steps lowers its highest $f$ over steps 151 to 200 from $0.14$ to $0.03$. In practice common schedules start with a few steps of growing $\eta$ (a warm-up) and then let it decay.

### Where it is used

- [Adam, the algorithm](../../papers/adam/index.md#algorithm): $\hat v_t$ is RMSProp's $\sigma^2$, with the start-up bias removed, and the update divides by its square root coordinate by coordinate.
- [Adam, why it works](../../papers/adam/index.md#why-it-works): the division makes each coordinate's step about $\eta$ in size, and the race on the long and the turned valley compares AdaGrad, RMSProp and Adam.
<!-- recovered:end -->

## Items to Recheck

- Rewritten (23 November 2026) in the intuitive register of rule 6, with no proof boxes; the author has not reviewed it yet.
- Notation kept from the notebook: $\theta^{t+1} = \theta^t - \frac{\eta}{\sigma^t} g^t$, now written per coordinate $i$, with $g^t$ the gradient at step $t$.
- AdaGrad: the notebook's $\sigma^t = \sqrt{\frac{1}{t+1}\sum_{i=0}^{t}(g_i)^2}$ is a root mean square. Without a decaying $\eta^t = \eta/\sqrt{t+1}$ beside it, that is not AdaGrad. The note uses the sum (Duchi et al., 2011) and says how the two agree. Please confirm.
- RMSProp: the notebook's formula is kept, with $\sigma^0 = |g^0|$ stated (the notebook left $\sigma^0$ open). The note says that libraries start from 0.
- The "Adam" subsection of the notebook (the algorithm picture) moved to the Adam paper reading; `assets/image-20250208124130344.png` stays in `assets/` and is not shown.
- The empty "Learning Rate Scheduling" subsection became a short paragraph with one computed number. The sentence on warm-up and decay is a claim from practice.
- Added: the long-valley computation, the sparse-gradient example, the turned valley as the limit, the table. Every number comes from `math-zen/tools/figures/adaptive-learning-rates.py`, which also draws `valley.svg` and `turned.svg`; `valley.js` is the moving version.
- Step sizes: GD keeps the series' 0.07; AdaGrad (1) and RMSProp (0.2) take the best value of a grid by the mean $f$ over the first 200 steps on the long valley. The turned valley's start is $R(30°)(-4, 1) = (-3.96, -1.13)$, and its view is shifted down to $y \in [-2.6, 0.6]$.

## Used in / Applications

- [Adam: A Method for Stochastic Optimization](../../papers/adam/index.md)

## Topic

[Deep Learning Foundations](../../topics/deep-learning/index.md)
