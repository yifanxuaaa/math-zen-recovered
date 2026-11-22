---
id: "paper-adam"
type: "paper"
title: "Adam: A Method for Stochastic Optimization"
primary_topic: "deep-learning"
status: "draft"
review_status: "unreviewed"
origin: "rewritten"
source_repository: "https://github.com/yifanxuaaa/ai-study-note"
source_commit: "cbec2c6634bbab56d94af7a3fae70121d02c1f50"
source_path: "papers/optimizer/optimizer.md"
source_lines: [3, 69]
paper_url: "https://arxiv.org/abs/1412.6980"
paper_authors: ["Diederik P. Kingma", "Jimmy Ba"]
---

# Adam: A Method for Stochastic Optimization

> Adam keeps two moving averages for every parameter, of its gradient and of the gradient's square, and steps along the first divided by the root of the second: momentum and a step size of its own for each parameter in one rule, with an exact fix for averages that start at zero.

## Source

[Archived original writing](../../archive/ai-study-note/papers/optimizer/optimizer.md) · [Source at the recovered commit](https://github.com/yifanxuaaa/ai-study-note/blob/cbec2c6634bbab56d94af7a3fae70121d02c1f50/papers/optimizer/optimizer.md#L3-L69)

[Original paper](https://arxiv.org/abs/1412.6980) · [Archived paper PDF](../../archive/ai-study-note/papers/optimizer/Adam-Optimizer.pdf)

## Prerequisites

- [Gradient Descent with Momentum](../../notes/momentum/index.md)
- [Adaptive Learning Rates](../../notes/adaptive-learning-rates/index.md)

## Writing

<!-- recovered:start -->
### What it does

Training a network is a walk downhill on a landscape with millions of directions, one for each parameter. Some directions are steep and some nearly flat, and the slope that shows the way is noisy, because each step measures it on a small batch of data. Plain stochastic gradient descent takes the same step size in every direction, so in a long valley it bounces from wall to wall while it creeps along the floor.

Adam keeps two running notes for every parameter. The first is which way it has been going: an average of its recent gradients, which smooths out the noise and keeps the walk moving along the floor. The second is how steep that direction usually is: an average of its recent squared gradients. Each step is the first note divided by the square root of the second, so a steep direction gets a small step, a flat one a large step, and no step is much longer than one chosen length.

![A long valley seen from above. A grey path zigzags from wall to wall: one step size for every direction. A green path runs calmly down to the floor and along it to the lowest point, where a small green character stands with a magnifying glass. Two notes below read: which way was I going, keeps going that way; and how steep, in each direction, small steps where it is steep.](assets/idea.svg)

Both walkers start at the same point. The grey one, gradient descent, uses one step size for every direction. The green one, Adam, remembers its direction and measures each slope separately, and goes down to the floor and along it.

**What was new.** Adam joined two ideas that existed: the running average of gradients of momentum, and RMSProp's step size for each parameter. It added a small, exact fix for the first steps: both averages start at zero and would be too small at first, so Adam scales them up by a known factor. The paper also shows that its steps have a size set in advance and do not change when the loss is multiplied by a constant, gives defaults that worked on all its experiments (logistic regression, multilayer networks, convolutional networks, a variational auto-encoder), and analyses its convergence on convex problems.

### What I think

In comparison with AdaGrad and RMSProp, Adam introduces the concept of the second moment of the gradient to stabilize the gradient update. Theoretically and empirically, it is successful at smoothing the overshooting problem.

When the variance is large, we are uncertain about the true direction of the gradient towards the local optimum. So we want to take a smaller step, in case we overshoot the local minimum.

### The method

**Setup:**

- $\theta$: the parameters, a vector. Every operation below acts on each coordinate separately.
- $f_t(\theta)$: the loss on the minibatch of step $t$, a noisy version of the loss $f(\theta)$.
- $g_t = \nabla_\theta f_t(\theta_{t-1})$: the gradient of step $t$, noisy too.
- $\eta$: the step size (the paper writes $\alpha$). $\beta_1, \beta_2 \in [0, 1)$: how fast the two averages forget. $\epsilon$: a small number that keeps the division safe.

<a id="objective"></a>
**Objective:** minimize the expected loss using noisy gradients only,

$$
\min_\theta\ E[f(\theta)]
$$

<a id="algorithm"></a>
**Algorithm:** start from $m_0 = 0$ and $v_0 = 0$, and at each step $t = 1, 2, \dots$

$$
\begin{aligned}
g_t &= \nabla_\theta f_t(\theta_{t-1}) \\
m_t &= \beta_1 m_{t-1} + (1 - \beta_1)\, g_t \\
v_t &= \beta_2 v_{t-1} + (1 - \beta_2)\, g_t^2 \\
\hat m_t &= m_t / (1 - \beta_1^t) \\
\hat v_t &= v_t / (1 - \beta_2^t) \\
\theta_t &= \theta_{t-1} - \eta\, \hat m_t / (\sqrt{\hat v_t} + \epsilon)
\end{aligned}
$$

- $m_t$ is a moving average of the gradients, an estimate of their mean, the first moment. Each step keeps $\beta_1$ of the old average and adds $1 - \beta_1$ of the new gradient, so about the last $1/(1 - \beta_1) = 10$ gradients count. It plays the part of the movement $m$ in [momentum](../../notes/momentum/index.md#weights), written as an average instead of a sum.
- $v_t$ is the same average of the squared gradients, an estimate of $E[g^2]$, the second raw moment. It is RMSProp's $\sigma^2$ ([Adaptive Learning Rates](../../notes/adaptive-learning-rates/index.md#rmsprop-remember-the-recent-past)); with $\beta_2 = 0.999$ it remembers about 1000 steps.
- $\hat m_t$ and $\hat v_t$ remove the pull towards zero of averages that start at zero ([bias correction](#bias-correction)).
- The update steps against $\hat m_t$, divided coordinate by coordinate by the typical size of that coordinate's gradient, $\sqrt{\hat v_t}$.

The paper's defaults are $\eta = 0.001$, $\beta_1 = 0.9$, $\beta_2 = 0.999$ and $\epsilon = 10^{-8}$.

### Why it works

The paper's case has three parts. Adam is momentum and per-coordinate scaling at once; its steps have a size known in advance; and the start-up bias of its averages is removed exactly. The third is a short proof. A race on the long valley of the Training series shows the first two at work.

**Momentum and scaling together.** In a long valley the gradient flips across the valley at every step and points the same way along it. In the average $\hat m$ the flips cancel and the push along the floor adds up, as in [momentum](../../notes/momentum/index.md). Dividing by $\sqrt{\hat v}$ measures each coordinate against its own typical gradient, as RMSProp does, so the steep direction no longer sets one step size for all ([Adaptive Learning Rates](../../notes/adaptive-learning-rates/index.md#the-idea)).

<a id="step-size"></a>
**Step size about η:** with $\epsilon = 0$ the step in each coordinate is $\eta\, \hat m_t / \sqrt{\hat v_t}$. If that coordinate's gradients have mean $E[g]$ and second moment $E[g^2] = E[g]^2 + \mathrm{Var}[g]$, then $\hat m_t \approx E[g]$, $\hat v_t \approx E[g^2]$ and

$$
\left| \frac{\hat m_t}{\sqrt{\hat v_t}} \right| \approx \frac{|E[g]|}{\sqrt{E[g]^2 + \mathrm{Var}[g]}} \leq 1
$$

So each step is at most about $\eta$ in each coordinate, the "bounded region $[-1, 1]$" of the notebook, and $\eta$ says in advance how far one step can go. The ratio is small when the variance is large next to the mean. The paper calls it a signal-to-noise ratio: near a minimum the gradient is mostly noise, and the steps shrink by themselves. Strictly, the paper's bound is $\eta (1 - \beta_1)/\sqrt{1 - \beta_2} \approx 3.2\,\eta$, reached only in the sparsest case, a gradient that was zero at every earlier step; for less sparse gradients it is smaller, and usually about $\eta$ or less.

Two more facts follow from the ratio. Multiplying the loss by $c > 0$ multiplies $\hat m$ by $c$ and $\sqrt{\hat v}$ by $c$, which cancel: with the valley 100 times steeper, Adam's path in the race moves by less than $10^{-8}$, while gradient descent with $\eta = 0.07$ leaves the valley ($\lVert \theta \rVert \approx 10^{11}$ after five steps). And a coordinate whose gradients point one way at every step gets the full step $\eta$, whatever its slope.

> <a id="bias-correction"></a>
> **Bias correction:** if $m_0 = 0$ and the gradients $g_1, \dots, g_t$ all have the same mean $E[g]$, then
>
> $$
> E[m_t] = (1 - \beta_1^t)\, E[g]
> $$
>
> so $E[\hat m_t] = E[g]$. The same holds for $v_t$ and $\hat v_t$, with $g^2$ and $\beta_2$ in place of $g$ and $\beta_1$.

**Idea.** $m_t$ is a weighted sum of the gradients and of the start $m_0$. Starting from zero puts the weight $\beta_1^t$ on $m_0 = 0$, so the weights on the gradients add up to only $1 - \beta_1^t$ (left picture).

![The weights of the moving average m_10 with beta1 = 0.9: ten bars on the gradients g_1 to g_10 that grow towards the newest and add up to 1 minus 0.9 to the tenth, about 0.65. A dashed bar on m_0 = 0 carries the remaining 0.35.](assets/weights.svg)
![For a constant gradient g = 1: the corrected estimates are 1 from the first step. The uncorrected m_t climbs from 0.1 to 1 within about 30 steps, and the uncorrected square root of v_t is still below 0.25 after 60 steps.](assets/start.svg)

1. Unroll the [update of $m$](#algorithm) down to $m_0$: each step multiplies every older term by $\beta_1$ and adds the new gradient with weight $1 - \beta_1$.

   $$
   m_t = \beta_1^t\, m_0 + (1 - \beta_1) \sum_{i=1}^{t} \beta_1^{t-i}\, g_i
   $$

2. The start is $m_0 = 0$, so its term vanishes: its weight $\beta_1^t$ is lost.

   $$
   = \textcolor{#b2573f}{\beta_1^t \cdot 0} + (1 - \beta_1) \sum_{i=1}^{t} \beta_1^{t-i}\, g_i
   $$

3. Take expectations. The expectation of a sum is the sum of the expectations, and every $g_i$ has the mean $E[g]$.

   $$
   E[m_t] = (1 - \beta_1) \sum_{i=1}^{t} \beta_1^{t-i}\, \textcolor{#2d6a4f}{E[g]}
   $$

4. The weights form a geometric sum, $(1 - \beta_1)(1 + \beta_1 + \dots + \beta_1^{t-1}) = 1 - \beta_1^t$.

   $$
   = \textcolor{#2d6a4f}{(1 - \beta_1^t)}\, E[g]
   $$

5. Divide by $1 - \beta_1^t$, a number, not a random quantity.

   $$
   E[\hat m_t] = \frac{E[m_t]}{1 - \beta_1^t} = E[g] \qquad \blacksquare
   $$

**So.** The correction is exact when the mean of the gradients does not change. When it drifts, the error is small: an old gradient carries the small weight $(1 - \beta_1)\beta_1^{t-i}$, so a difference far in the past hardly counts (the paper's term $\zeta$). The correction matters most at the start, and most for $v$, whose $\beta_2 = 0.999$ is close to 1 (right picture). For a constant gradient the uncorrected step would be $(1 - \beta_1^t)/\sqrt{1 - \beta_2^t}$ times $\eta$: $3.2\,\eta$ at the first step, $6.5\,\eta$ at step 10, still $3.2\,\eta$ at step 100. Correcting $m$ alone would make the first step $31.6\,\eta$.

<a id="race"></a>
**The race:** six optimizers on the long valley $f(x, y) = \tfrac{1}{2}(x^2 + 25y^2)$ from $\theta_0 = (-4, 1)$, and on the same valley turned by 30°.

![The long valley with six paths from x0, for 200 steps with exact gradients. Gradient descent and SGD zigzag; SGD keeps jittering around the minimum. Momentum swings across and settles. AdaGrad and RMSProp go straight down and glide along the floor; RMSProp keeps stepping around the minimum. Adam curves down below the floor, swings past the minimum and settles. Below, the loss of each on a log scale over 200 steps.](assets/race.svg)
![The same race on the valley turned by 30 degrees.](assets/race-turned.svg)

Gradient descent (GD) always sees the exact gradient and SGD a noisy one from a [small batch](../../notes/batch-size/index.md), $g = \nabla f + \xi$ with $\xi \sim N(0, \sigma^2/B \cdot I)$, $\sigma = 4$ and a batch of $B = 16$, drawn once from a fixed seed. GD and SGD use the series' $\eta = 0.07$. Momentum, AdaGrad and RMSProp each take the step size from the grid $0.01, 0.02, 0.05, \dots, 2$ (momentum also $\beta \in \{0.5, 0.9\}$) with the lowest average $f$ over the first 200 steps on the long valley. Adam keeps its defaults $\beta_1 = 0.9$, $\beta_2 = 0.999$, $\epsilon = 10^{-8}$ and takes RMSProp's $\eta = 0.2$, so that the two differ only by momentum and the bias correction; its own best on the grid, $0.5$, gets lower sooner but swings past $x = 1$, out of the picture.

Three things to try:

- **The long valley, exact gradients.** GD and SGD zigzag, momentum damps the zigzag, and the three adaptive methods head straight down. Adam's largest step in a coordinate is exactly $\eta$, at its first step.
- **Noisy gradients for all but GD.** A method whose step keeps its size keeps bouncing: over steps 101 to 200 RMSProp's step divided by $\eta$, $|g_t|/\sqrt{s}$, averages $0.82$. Adam's, $|\hat m_t|/\sqrt{\hat v_t}$, averages $0.13$ in $x$ and $0.04$ in $y$: the noise adds to $\hat v$ but averages out of $\hat m$, and its mean $f$ is a quarter of RMSProp's.
- **The turned valley.** GD and momentum walk the same paths, turned. AdaGrad needs 62 steps instead of 19; see [the turned valley](../../notes/adaptive-learning-rates/index.md#when-the-valley-is-turned).

| | GD | SGD | Momentum | AdaGrad | RMSProp | Adam |
| --- | --- | --- | --- | --- | --- | --- |
| Step size here | $0.07$ | $0.07$ | $0.05$, $\beta = 0.5$ | $1$ | $0.2$ | $0.2$ |
| Stays below $f = 0.01$ from step, long valley | 47 | never | 29 | 19 | never | 71 |
| The same, turned valley | 47 | never | 29 | 62 | never | 63 |
| Mean $f$ over steps 101–200, noisy, long valley | exact only | $0.20$ | $0.063$ | $0.033$ | $0.18$ | $0.042$ |
| The same, turned valley | exact only | $0.23$ | $0.068$ | $0.031$ | $0.24$ | $0.040$ |

On this small, clean valley the best-tuned plain methods do well: AdaGrad's shrinking steps act as a schedule, and momentum with $\beta = 0.5$ settles at step 29. Adam is not the fastest here; its case is that it does well with the same defaults on problems of very different scale and noise, which a two-parameter valley cannot show.

<a id="comparison"></a>
**The six side by side:** every update acts on each coordinate separately, and "State" is what a method keeps for each parameter between steps; $g_t$ is the gradient of step $t$, exact for GD and from a minibatch for the others.

| Method | Update | State | Fixes | Goes wrong | Hyperparameters |
| --- | --- | --- | --- | --- | --- |
| GD | ${\theta \leftarrow \theta - \eta\, \nabla f}$ | none | the baseline | one step size for all directions ($\kappa$) | $\eta$ (here $0.07$) |
| SGD | ${\theta \leftarrow \theta - \eta\, g_t}$ | none | cost: one batch per step | noise: hovers with a fixed $\eta$ | $\eta$, $B$ (here $0.07$, $16$) |
| Momentum | ${m \leftarrow \beta m + \eta\, g_t,}$ ${\theta \leftarrow \theta - m}$ | $m$ | the zigzag: flips cancel | swings past the minimum; one step size | $\eta$, $\beta = 0.9$ (here $0.05$, $0.5$) |
| AdaGrad | ${s \leftarrow s + g_t^2,}$ ${\theta \leftarrow \theta - \eta\, g_t / \sqrt{s}}$ | $s$ | scale: a step per coordinate | steps only shrink | $\eta$ (here $1$) |
| RMSProp | ${s \leftarrow \alpha s + (1 - \alpha) g_t^2,}$ ${\theta \leftarrow \theta - \eta\, g_t / \sqrt{s}}$ | $s$ | AdaGrad's stall: it forgets | never settles with a constant $\eta$ | $\eta$, $\alpha = 0.9$ (here $0.2$) |
| Adam | ${m \leftarrow \beta_1 m + (1 - \beta_1) g_t,}$ ${v \leftarrow \beta_2 v + (1 - \beta_2) g_t^2,}$ ${\theta \leftarrow \theta - \eta\, \hat m / (\sqrt{\hat v} + \epsilon)}$ | $m$, $v$ | both, with a corrected start; steps of about $\eta$ | turned valleys; the proof's gap | $\eta = 0.001$, $\beta_1 = 0.9$, $\beta_2 = 0.999$, $\epsilon = 10^{-8}$ (here $\eta = 0.2$) |

AdaGrad and RMSProp also add $\epsilon$ inside the division. Adam's values are the paper's defaults; $\beta = 0.9$ for momentum and $\alpha = 0.9$ for RMSProp are common choices in practice; the values in brackets are the race's.

### Problems and limitations

The paper's promise is about convex problems. A sequence of convex losses $f_1, \dots, f_T$ arrives one at a time, and Adam's regret, its total excess loss over the best fixed $\theta^*$, grows at most like $\sqrt{T}$ when the step decays like $\eta/\sqrt{t}$ and $\beta_1$ decays too:

$$
R(T) = \sum_{t=1}^{T} \big[ f_t(\theta_t) - f_t(\theta^*) \big] = O(\sqrt{T})
$$

Averaged over $T$ steps the excess goes to zero, as fast as the best known methods for this setting.

**The convergence proof has an error.** Reddi, Kale and Kumar (2018, "On the Convergence of Adam and Beyond") showed that the proof does not hold: it needs the step $\eta_t/\sqrt{v_t}$ of each coordinate never to grow, but an exponential average can fall, and they gave a simple convex problem on which Adam converges to the wrong point. Their fix, AMSGrad, divides by the largest second-moment estimate seen so far, so that the step can only shrink:

$$
\hat v_t = \max(\hat v_{t-1}, v_t)
$$

**A constant step does not settle.** The steps stay close to $\eta$ in size while the gradient's mean dominates its noise. In the race with noisy gradients Adam's mean $f$ over steps 101 to 200 stays at $0.042$. In practice $\eta$ follows a [schedule](../../notes/adaptive-learning-rates/index.md#learning-rate-schedules), often a short warm-up and then a decay.

**Turned valleys.** Dividing coordinate by coordinate repairs badly scaled parameters, not valleys that run at an angle to the axes. In the race AdaGrad needs 62 steps on the turned valley instead of 19. Adam settles at step 63 instead of 71: on this small valley its pace is set by its swing past the minimum more than by the scaling.

**Generalization, from practice.** Wilson et al. (2017, "The Marginal Value of Adaptive Gradient Methods in Machine Learning") reported tasks on which adaptive methods reached a low training loss but a higher test error than well-tuned SGD with momentum. Choi et al. (2019, "On Empirical Comparisons of Optimizers for Deep Learning") found that with every hyperparameter tuned, Adam did not do worse than SGD or momentum. The question is still argued.

**What came next.** AdamW (Loshchilov and Hutter, 2019) applies weight decay to the parameters directly instead of adding it to the gradient, where Adam's division would weaken it for coordinates with large gradients; in practice it became the usual way to train large networks.
<!-- recovered:end -->

## Items to Recheck

- Rewritten (23 November 2026) in the paper layout; the author has not reviewed this version yet.
- "What I think" is the author's own text from the notebook: the "Novelty" paragraph, and the last two sentences of the "Explanation" bullet on the second moment, edited for grammar only ("it means it is uncertain" became "we are uncertain"). The notebook's sentence "Second moment represents the variance of the gradient" was left out of it; see the next item.
- The Novelty paragraph credits Adam with introducing the second moment. RMSProp already divides by a moving average of squared gradients; what Adam adds is the first moment (momentum) beside it and the bias correction. Please say whether to revise.
- "Second moment" and "variance": the page writes $E[g^2] = E[g]^2 + \mathrm{Var}[g]$, so the second raw moment is the variance only when the mean is zero. The notebook's intuition (large variance, smaller step) is kept in "Step size about η" as the signal-to-noise ratio.
- Bias correction: the notebook's sums ran from $i = 0$ to $t$, which gives $t + 1$ terms and $(1 - \beta^{t+1})$; the page sums from $i = 1$ (with $m_0 = 0$), as the paper does. The notebook's term $l$ is the paper's $\zeta$; the page states the result for gradients with a constant mean and says in the So line why a drift matters little.
- The notebook's algorithm picture (`assets/image-20250208124206828.png`, a capture of the paper's Algorithm 1) is not shown; the algorithm is typeset instead. The file stays in `assets/`.
- New: the opening, the race, the comparison table, the scale and step-size computations, Problems and limitations (Reddi et al. 2018, Wilson et al. 2017, Choi et al. 2019, AdamW). The race numbers come from `math-zen/tools/figures/adam.py`, which also draws `idea.svg`, `weights.svg`, `start.svg`, `race.svg` and `race-turned.svg`; `race.js` is the moving version.
- The opening picture draws Adam with $\eta = 0.1$ for 150 steps, a gentler path than the race's $0.2$, which dips far below the floor and swings past the minimum under the character.
- Step sizes in the race: Adam takes RMSProp's $\eta = 0.2$ rather than its own grid best (0.5), which swings out of the frame; the page says so. The turned valley's start is turned with it, $(-3.96, -1.13)$, and its view is $y \in [-2.6, 0.6]$.
- The generalization paragraph and the AdamW line are claims from practice and the literature, not computed here.

## Topic

[Deep Learning Foundations](../../topics/deep-learning/index.md)
