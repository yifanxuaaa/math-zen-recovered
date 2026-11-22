---
id: "note-natural-gradient"
type: "note"
title: "Natural Gradient"
primary_topic: "machine-learning"
status: "draft"
origin: "new"
tags: []
---

# Natural Gradient

> "Steepest" depends on how a step is measured. Measured by how much the distribution changes, the steepest way up is $F^{-1} \nabla f$, the natural gradient: it gains the most for a given KL divergence, and it does not care how the model is parametrized.

## Prerequisites

- [Gradient and Level Curves](../gradient/index.md)
- [Lagrange Multipliers](../lagrange-multipliers/index.md)
- [KL Divergence](../kl-divergence/index.md)
- [Fisher Information](../fisher-information/index.md)
- [Conjugate Gradient](../conjugate-gradient/index.md)

## Writing

<!-- recovered:start -->
### The idea

The gradient points [straight uphill](../gradient/index.md#steepest-ascent): of all steps of the same length, a step along $g = \nabla f(\theta)$ raises $f$ the most. But "the same length" means length in $\theta$, and when $\theta$ are the parameters of a distribution $p_\theta$, a policy or a classifier, that length is an accident of the coordinates. Take a coin with probability $p = \sigma(z)$ of heads, parametrized by its logit $z$. The step from $z = 0$ to $z = 1$ moves $p$ from $0.5$ to $0.73$, a KL divergence of $0.12$; the step from $z = 5$ to $z = 6$, just as long, moves $p$ from $0.9933$ to $0.9975$, a KL of $0.0025$, fifty times less.

So measure a step $d$ by what it does to the distribution, the [KL divergence](../kl-divergence/index.md) from the old one to the new. For a small step it is a quadratic form, with the [Fisher information](../fisher-information/index.md#fisher-information) $F$ as its matrix ([curvature of the KL](../fisher-information/index.md#kl-curvature)):

$$
D_{\mathrm{KL}}\big(p_\theta \,\big\|\, p_{\theta + d}\big) \approx \tfrac{1}{2}\, d^\top F d
$$

The steps of equal KL form an ellipse around $\theta$, not a circle, and the question "which step of a given size raises $f$ the most?" gets a new answer.

![The plane of steps d = (Δz₁, Δz₂) for a policy over three actions. A dashed ellipse, the steps with KL δ, long along the diagonal; a circle of steps of equal length through the plain step. Orange parallel lines are steps of equal gain gᵀd, rising towards the upper left. The highest one that still touches the circle touches it at the plain step along g, up and to the left; the highest one that touches the ellipse touches it at the natural step F⁻¹g, further left and slightly down, where g is drawn again, at a right angle to the ellipse.](assets/steepest.svg)

The example is a policy over three actions at one state, with probabilities $\pi = (0.6, 0.3, 0.1)$ and [advantages](../markov-decision-processes/index.md#advantage) $A = (-0.4, 0.5, 0.9)$: the rare action 3 is the best. Its parameters are two [softmax](../softmax-and-cross-entropy/index.md) logits $z_1, z_2$, with $z_3 = 0$. A step $d$ gains $g^\top d$ to first order, and here $g = (\pi_1 A_1, \pi_2 A_2) = (-0.24, 0.15)$ and $F = \begin{pmatrix} 0.24 & -0.18 \\ -0.18 & 0.21 \end{pmatrix}$.

Press Play. A level line of the gain sweeps up across a shape until only one point of the shape is left on it: the best step in that shape. For the circle it is the plain step along $g$; for the KL ellipse it is the step along $F^{-1} g$. Both steps lie on the KL ellipse, so the quadratic picture gives each a KL of $0.02$, but the plain one gains $0.090$ and the natural one $0.100$. They also do different things: $g$ lowers $z_1$ and raises $z_2$, moving probability from action 1 to action 2, while $F^{-1} g = (-1.3, -0.4)$ lowers both, which raises the best action 3 from $0.10$ to $0.14$ instead of to $0.11$.

### Steepest inside a KL ball

> <a id="natural-gradient"></a>
> **Natural gradient:** let $F$ be positive definite, $g = \nabla f(\theta) \neq 0$ and $\delta > 0$. Among the steps $d$ with $\tfrac{1}{2} d^\top F d = \delta$, the gain $g^\top d$ is largest at a positive multiple of the natural gradient
>
> $$
> \tilde{\nabla} f(\theta) = F^{-1} g
> $$
>
> and smallest at a negative multiple of it.

**Idea.** The best step is where a level line of the gain touches the ellipse, as in the picture. There the two curves share a tangent, so their normals, $g$ for the line and $Fd$ for the ellipse, lie on one line: the [Lagrange condition](../lagrange-multipliers/index.md#lagrange-condition) with one multiplier.

1. The constraint $h(d) = \tfrac{1}{2} d^\top F d - \delta$ has the [gradient](../quadratic-forms/index.md#gradient) $Fd$, which is not zero on the ellipse. So at the largest and the smallest gain, for some number $\lambda$,

   $$
   g = \lambda F d
   $$

2. $g \neq 0$, so $\lambda \neq 0$. Multiply by $\frac{1}{\lambda} F^{-1}$.

   $$
   d = \tfrac{1}{\lambda}\, F^{-1} g
   $$

3. The gain there has the sign of $\lambda$, because $F^{-1}$ is positive definite too (its eigenvalues are those of $F$, inverted), so $g^\top F^{-1} g > 0$.

   $$
   g^\top d = \tfrac{1}{\lambda}\, g^\top F^{-1} g
   $$

4. The ellipse is closed and bounded, so the gain has a largest and a smallest value on it, and both are among the points of step 2. The largest is the one with $\lambda > 0$.

   $$
   d_{\max} = \tfrac{1}{\lambda}\, F^{-1} g, \quad \lambda > 0 \qquad \blacksquare
   $$

**So.** To raise $f$ fastest per unit of KL, step along $F^{-1} g$; to lower a loss, along $-F^{-1}$ times its gradient. With $F = I$ the ellipse is a circle and the natural gradient is the ordinary one. This answers the Gradient note's remark "steepest for which length": when the length of a step is $\sqrt{d^\top A d}$, the steepest direction is $A^{-1} g$, and the natural gradient is the case $A = F$, length measured by the KL.

### How far to step

The direction alone does not say how far to go. The step that uses the whole budget lands on the ellipse.

> <a id="step-size"></a>
> **Step size:** with $s = F^{-1} g$, the step along $s$ that lands on the ellipse $\tfrac{1}{2} d^\top F d = \delta$ is $d = \beta s$ with
>
> $$
> \beta = \sqrt{\frac{2\delta}{s^\top F s}} = \sqrt{\frac{2\delta}{g^\top F^{-1} g}}
> $$
>
> and its gain is $g^\top d = \sqrt{2\delta\, g^\top F^{-1} g}$.

1. Put $d = \beta s$ into the constraint.

   $$
   \tfrac{1}{2} (\beta s)^\top F (\beta s) = \tfrac{1}{2} \beta^2\, s^\top F s = \delta
   $$

2. Solve for $\beta > 0$.

   $$
   \beta = \sqrt{\frac{2\delta}{s^\top F s}}
   $$

3. $F$ is symmetric, so $s^\top F s = g^\top F^{-1} \textcolor{#b2573f}{F F^{-1}} g = g^\top F^{-1} g$, and the gain is $\beta\, g^\top s$.

   $$
   g^\top d = \beta\, g^\top F^{-1} g = \sqrt{2\delta\, g^\top F^{-1} g} \qquad \blacksquare
   $$

**So.** The multiplier of the proof above is $\lambda = 1/\beta$. Solving $F s = g$ does not involve $\delta$ at all; $\delta$ enters only through $\beta$, so the direction is computed first and scaled afterwards. In the example $g^\top F^{-1} g = 0.252$, so with $\delta = 0.02$, $\beta = 0.398$, the step is $d = (-0.518, -0.159)$ and its gain $0.1004$. (The TRPO paper, like the notebook these pages started from, writes $A$ for $F$.)

#### Why a line search is still needed

The ellipse is only the quadratic picture of the KL, and $g^\top d$ only the linear picture of $f$. The step $\beta s$ lands exactly on the boundary of the picture, not on the boundary of the real KL ball. So the step is checked on the real thing: try $\theta + \beta s$; if the true KL is above $\delta$, or $f$ did not improve, shrink the step by a fixed factor and try again. This is a backtracking line search.

![The KL from p = 0.9 to a new probability p, from 0.88 to 1, for the coin whose probability of heads is p. The dashed parabola is the quadratic picture ½ F Δp², the solid curve the true KL, which rises faster to the right of 0.9. The dashed line δ = 0.02 meets the parabola at p = 0.96, where the full step lands; the true KL there is 0.034, marked with a cross. The step shrunk by 0.8 lands at p = 0.948, with true KL 0.019, below δ, marked with a green dot.](assets/step.svg)

The picture is a two-armed bandit: arm 1 pays 1, arm 2 pays 0, and the policy picks arm 1 with probability $p$, so $f = p$. Parametrized by $p$ itself, $g = 1$ and $F = 1/(p(1-p))$. From $p = 0.9$ with $\delta = 0.02$: $s = 0.09$, $\beta = 0.667$, and the step lands at $p = 0.96$. The quadratic says its KL is $0.02$; the true KL is $0.034$, 68% too much, because near $p = 1$ the KL rises faster than its parabola. Shrunk by $0.8$ the step lands at $p = 0.948$, KL $0.019$: accepted. Even the friendly three-action step above has a true KL of $0.0207$, a little over its $\delta$.

### The same step in any coordinates

The KL ball is a set of distributions, and the gain is a property of the distribution, not of its name. Renaming the parameters changes neither, so the step that gains the most inside the ball, a distribution, does not depend on the coordinates. The plain gradient asks a different question, "the most gain for a given length in $\theta$", and lengths do depend on the coordinates.

The bandit shows it with numbers. Take one step $\theta \leftarrow \theta + \alpha \cdot \text{direction}$ from $p = 0.1$ with a step size $\alpha = 0.25$, once in the coordinate $p$ and once in the logit $z = \log \frac{p}{1 - p}$. In $z$, $g = p(1 - p)$ and $F = p(1 - p)$.

| Rule, coordinate | Step | New $p$ | KL from $0.1$ |
| --- | --- | --- | --- |
| plain, in $p$ | $\Delta p = \alpha = 0.25$ | $0.350$ | $0.168$ |
| plain, in $z$ | $\Delta z = \alpha\, p(1 - p) = 0.0225$ | $0.102$ | $0.00002$ |
| natural, in $p$ | $\Delta p = \alpha\, p(1 - p) = 0.0225$ | $0.1225$ | $0.0025$ |
| natural, in $z$ | $\Delta z = \alpha = 0.25$ | $0.1249$ | $0.0030$ |

The same rule moves $p$ by $0.25$ in one coordinate and by $0.002$ in the other, a factor of 122. The natural gradient moves it by $0.0225$ and $0.0249$: the same step, up to a second-order difference.

![Plain gradient ascent on the bandit, p after each of 16 steps with α = 0.25, from p = 0.1. Taken in p, the path climbs in a straight line, 0.35, 0.6, 0.85, and crosses p = 1 before step 4, marked with a cross. Taken in the logit z, it barely moves, to 0.144 after 16 steps.](assets/invariance.svg)
![Natural gradient ascent on the bandit, p after each of 16 steps with α = 0.25, from p = 0.1. Taken in p and taken in the logit z, the two paths rise along almost the same S-shaped curve to about 0.85, never more than 0.032 apart.](assets/invariance-natural.svg)

Press Play to take the steps one at a time, or change $\alpha$. On the left the two coordinates give two different walks; on the right they give one. A larger $\alpha$ opens a small gap between the natural paths, and a smaller one closes it: the agreement is to first order.

> <a id="invariance"></a>
> **Invariance:** let $\theta = h(\phi)$ be a change of coordinates with an invertible Jacobian $J = \partial \theta / \partial \phi$. The natural gradient step in $\phi$ moves $\theta$, to first order, by the natural gradient step in $\theta$:
>
> $$
> J\, F_\phi^{-1} g_\phi = F_\theta^{-1} g_\theta
> $$
>
> while the plain gradient step in $\phi$ moves $\theta$ by $J g_\phi = J J^\top g_\theta$.

**Idea.** The gradient and the Fisher matrix are both built from derivatives, so each picks up a $J$ from the chain rule, and in $F^{-1} g$ the $J$s cancel. In $g$ alone nothing cancels.

1. By the chain rule, the gradient of $f$ and the gradient of $\log p$ (the score) both change by $J^\top$.

   $$
   g_\phi = J^\top g_\theta, \qquad \nabla_\phi \log p = J^\top \nabla_\theta \log p
   $$

2. The [Fisher matrix](../fisher-information/index.md#fisher-information) is the expected outer product of the score, so it changes by $J$ on both sides.

   $$
   F_\phi = \mathbb{E}\big[ J^\top \nabla_\theta \log p\, \nabla_\theta \log p^\top J \big] = J^\top F_\theta J
   $$

3. Invert and multiply.

   $$
   F_\phi^{-1} g_\phi = J^{-1} F_\theta^{-1} \textcolor{#b2573f}{J^{-\top} J^\top} g_\theta = J^{-1} F_\theta^{-1} g_\theta
   $$

4. A small step $d_\phi$ in $\phi$ moves $\theta$ by $J d_\phi$ to first order.

   $$
   J\, F_\phi^{-1} g_\phi = F_\theta^{-1} g_\theta \qquad \blacksquare
   $$

**So.** For the bandit $J = dp/dz = p(1 - p) = 0.09$, and the plain step in $z$ moves $p$, to first order, by $J^2 = 0.0081$ times the plain step in $p$: a factor $1/0.0081 \approx 123$, which the table's exact numbers show as 122. The two natural steps agree up to the second-order terms that step 4 drops. The [step size](#step-size) is invariant too: $g^\top F^{-1} g$ is the same number in every coordinate, so $\delta$ means the same in all of them.

### In practice

For a network with $n$ parameters, $F$ is an $n \times n$ matrix: storing it costs $n^2$ numbers and inverting it about $n^3$ operations, impossible for millions of parameters. Two facts avoid both.

- $F$ is symmetric and positive definite, and $F s = g$ is the problem [conjugate gradient](../conjugate-gradient/index.md#definition) solves. It needs $F$ only through products $F v$.
- A [Fisher–vector product](../fisher-information/index.md#fisher-vector-product) $F v$ can be computed without forming $F$, at about the cost of one more gradient.

<a id="algorithm"></a>
**One natural gradient step:** given $\theta$ and $\delta$,

1. compute $g = \nabla f(\theta)$;
2. solve $F s = g$ approximately, with $k$ steps of conjugate gradient, each one Fisher–vector product;
3. compute $\beta = \sqrt{2\delta / s^\top F s}$, with one more product $F s$;
4. try $\theta + \beta s$, $\theta + 0.8\, \beta s$, $\theta + 0.8^2\, \beta s$, and so on; keep the first whose true KL is at most $\delta$ and whose $f$ is higher.

A few steps of conjugate gradient are enough (TRPO uses 10): they give a direction that is close to $F^{-1} g$ in the directions that matter most. If $F$ is singular, for example for a softmax over all $K$ logits, where adding the same number to every logit changes nothing, implementations solve $(F + \text{damping} \cdot I)\, s = g$ with a small damping, as in the [Fisher–vector product](../fisher-information/index.md#fisher-vector-product) code.

| | Plain gradient | Adam-style diagonal scaling | Natural gradient |
| --- | --- | --- | --- |
| Direction | $g$ | $g_i / \sigma_i$ for each coordinate, $\sigma_i$ a running size of $g_i$ | $F^{-1} g$ |
| Measures a step by | its length in $\theta$ | its length, after rescaling each coordinate by its gradients | the KL divergence it causes, $\approx \tfrac{1}{2} d^\top F d$ |
| Extra cost per step | none | $O(n)$ time and memory | $k + 1$ Fisher–vector products, each about the cost of a gradient |
| Same step in any coordinates | no | no | yes, to first order |
| First step on the bandit, $\alpha = 0.25$: new $p$ in $p$ / in $z$ | $0.350$ / $0.102$ | $0.350$ / $0.125$ | $0.1225$ / $0.1249$ |
| Three actions, same KL $0.02$: gain, $\pi_3$ | $0.090$, $0.110$ | $0.087$, $0.105$ | $0.100$, $0.140$ |

[Adaptive learning rates](../adaptive-learning-rates/index.md#when-the-valley-is-turned) are the cheap cousin. Their $\sigma_i^2$, a running average of $g_i^2$, resembles the diagonal of $F$, but they divide by its square root, and they see only the diagonal: the off-diagonal $-0.18$ of the three-action $F$ is invisible to them, so their first step, along $(-1, 1)$ when $\sigma$ starts at $|g|$, still moves probability from action 1 to action 2. Like a turned valley, a correlated $F$ needs the whole matrix.

### Remarks

- **For a softmax policy the natural gradient is the advantage.** In the example $F^{-1} g = (-1.3, -0.4) = (A_1 - A_3, A_2 - A_3)$: each logit, measured against $z_3$, moves by its action's advantage. This holds for a softmax over any number $K$ of actions with $z_K = 0$ and advantages of mean zero under $\pi$: check $F (A - A_K) = g$ entry by entry. The plain gradient $\pi_a A_a$ is shy of rare actions; the natural gradient removes the factor $\pi_a$.
- **Not Newton's method.** $F$ is the curvature of the KL, not of $f$. For the log-likelihood of an exponential family in its natural parameters the two coincide, and the natural gradient step with $\alpha = 1$ is a Newton step (Fisher scoring); in general they differ.
- **First order only.** The direction, the step size and the invariance all live in the quadratic picture. A large $\delta$ makes the picture wrong, and only the line search notices.

### Where it is used

- [Trust Region Policy Optimization](../../papers/trust-region-policy-optimization/index.md): the update solves $F s = g$ by conjugate gradient with Fisher–vector products, where $F$ is the Fisher matrix averaged over the visited states and $g$ the gradient of the surrogate, scales $s$ by $\beta = \sqrt{2\delta / s^\top F s}$ to the edge of the trust region, and backtracks on the real surrogate and the real mean KL.
<!-- recovered:end -->

## Items to Recheck

- New note (23 November 2026), written for the TRPO reading; the author has not reviewed it.
- From the notebook (`archive/ai-study-note/papers/reinforcement learning/rl-paper.md`, lines 75–102 and 219–231): the step size $\beta = \sqrt{2\delta / s^\top A s}$ from $\frac{1}{2}(\beta s)^\top A (\beta s) = \delta$ (now the proof of "Step size", with $A$ written $F$); that solving $A x = g$ does not involve $\delta$, so the step size is found afterwards; $A$ as the Hessian of the KL, equal to the Fisher matrix, symmetric, so conjugate gradient applies; Fisher–vector products instead of the full matrix; the `compute_step_size` snippet, $\beta$ = `sqrt(2 * delta / dot(s, A_function(s)))` (algorithm step 3).
- New here: the Lagrange proof of the steepest direction; both examples and all their numbers (`math-zen/tools/figures/natural-gradient.py` prints them); the line-search picture; the invariance proof; the comparison table; the remarks.
- The step size of the bandit example is written $\alpha$ (as in the TRPO page's comparison table), not $\eta$, which is the expected return in the MDP note and the TRPO page; changed in the review of 23 November 2026, with `invariance.js` and the figure script.
- The backtracking factor $0.8$ is a choice for the example. The TRPO paper says only that the step is shrunk exponentially; implementations use 0.5 or 0.8.
- "TRPO uses 10" conjugate gradient iterations: from the paper's experiments; the TRPO page says the same ($k = 10$, products on a tenth of the samples), checked in the review of 23 November 2026.
- The softmax remark (natural gradient = advantages) is the tabular case of Kakade's natural policy gradient (2001); the note proves it only by the one-line check. Decide whether to cite.
- The links to `fisher-information#fisher-information`, `#kl-curvature` and `#fisher-vector-product` depend on the Fisher Information note (all three resolve).
- The "Gradient and Level Curves" note's remark "Steepest for which length" could link here; not edited from this note.

## Used in / Applications

- [Trust Region Policy Optimization](../../papers/trust-region-policy-optimization/index.md)

## Topic

[Machine Learning](../../topics/machine-learning/index.md)
