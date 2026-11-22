---
id: "note-fisher-information"
type: "note"
title: "Fisher Information"
primary_topic: "mathematics"
status: "draft"
origin: "new"
tags: []
---

# Fisher Information

> How sharply a model's distribution reacts when its parameters move, and why that is the curvature of the KL divergence.

## Prerequisites

- [Kullback–Leibler Divergence](../kl-divergence/index.md)
- [Taylor Series](../taylor-series/index.md)
- [Quadratic Forms](../quadratic-forms/index.md)
- [Softmax and Cross-Entropy](../softmax-and-cross-entropy/index.md)

## Writing

<!-- recovered:start -->
### The same step, a different change

Parameters are names for distributions, and a step of the same size can change the distribution a lot or hardly at all. Take a coin with chance $p$ of heads and move $p$ by $0.01$. From $0.5$ to $0.51$ the coin is nearly the same coin: the [KL divergence](../kl-divergence/index.md) between the two is $0.0002$. From $0.02$ to $0.03$ heads becomes half as likely again, and the KL divergence is $0.0019$, ten times more.

![The KL divergence of a coin from p to p + 0.01, against p from 0 to 1, as a solid U-shaped curve: 0.0002 at p = 0.5, rising steeply towards both ends, 0.0019 at p = 0.02. A dashed curve, one half of F(p) times 0.01 squared with F(p) = 1/(p(1 − p)), lies on it in the middle and rises above it near the ends, where a step of 0.01 is no longer small next to p.](assets/steps.svg)

Fisher information is the exchange rate between the two: for a small step $\Delta p$, the KL divergence is about $\frac{1}{2} F(p)\, \Delta p^2$, and for the coin $F(p) = \frac{1}{p(1 - p)}$, which is $4$ at $p = 0.5$ and $51$ at $p = 0.02$. The dashed curve is that guess. It is good where the step is small next to $p$ and $1 - p$, and the rest of this note says why it works and what it is in many dimensions.

This is what policy optimization needs. A policy is a distribution over actions, and an update that moves the parameters a little can change what the agent does a lot. Trust region methods limit each update by how far the policy moves, measured in KL divergence, and Fisher information is what turns that limit into a quadratic in the parameters.

### The score and the Fisher information

Let $p_\theta(x)$ be a model with parameters $\theta \in \mathbb{R}^n$: a coin, a normal distribution, a policy $\pi_\theta(a \mid s)$ over actions. For one outcome $x$, the gradient of its log-probability is called the **score**:

$$
u_\theta(x) = \nabla_\theta \log p_\theta(x)
$$

For a step $d$ of the parameters, $u_\theta(x)^\top d$ is how much $\log p_\theta(x)$ changes, to first order: the score says which way each outcome pulls. Picture it for the mean $\theta$ of a normal distribution with $\sigma = 1$. Each sample $x$ has its own log-likelihood $\log p_{\theta'}(x)$ as a function of the mean $\theta'$ being tried, a parabola with its top at $\theta' = x$, and its slope at the true mean is the score, $x - \theta$.

![Five samples of a normal distribution with mean θ = 0 and σ = 1, at its 10th, 30th, 50th, 70th and 90th percentiles. For each, its log-likelihood as a function of the mean θ′ being tried, a thin parabola, moved up or down to pass through one point at θ. Their tangents there fan out with slopes −1.28, −0.52, 0, 0.52 and 1.28, the scores, which average to 0. The thick curve, the expected log-likelihood, is flat at θ.](assets/score.svg)
![The expected log-likelihood of a normal mean, minus its peak, against the mean θ′ being tried, for σ = 0.5, 1 and 2. All three peak at the true mean θ. They are −½ F θ′² with F = 4, 1 and 0.25: the smaller σ, the sharper the peak.](assets/sharpness.svg)

On the left, the samples pull in all directions and the pulls cancel on average: at the true parameters the expected log-likelihood has its top, so its slope is zero. On the right is how sharp that top is. With $\sigma = 0.5$ the samples sit close to the mean and a wrong guess of the mean is quickly implausible; with $\sigma = 2$ the top is flat and the samples say little about where the mean is. That sharpness is the information the samples carry about $\theta$.

> <a id="fisher-information"></a>
> **Fisher information:** the Fisher information matrix of $p_\theta$ is the expected outer product of the score with itself,
>
> $$
> F(\theta) = E_{x \sim p_\theta}\left[\nabla_\theta \log p_\theta(x)\, \nabla_\theta \log p_\theta(x)^\top\right]
> $$

Along a step $d$ it reads

$$
d^\top F(\theta)\, d = E_{x \sim p_\theta}\left[\big(u_\theta(x)^\top d\big)^2\right]
$$

the mean square of how much the log-probabilities change. So $F$ is symmetric and positive semidefinite, and $d^\top F d = 0$ exactly for the steps that change no log-probability to first order. In a direction that moves the likely outcomes a lot, $d^\top F d$ is large.

> <a id="score-facts"></a>
> **Two facts about the score:** the score has mean zero, and the Fisher information is also the expected curvature of the log-likelihood:
>
> $$
> \begin{aligned}
> E_{x \sim p_\theta}\left[\nabla \log p_\theta(x)\right] &= 0 \\
> F(\theta) &= -E\left[\nabla^2 \log p_\theta(x)\right]
> \end{aligned}
> $$

**Idea.** The probabilities always add up to 1, so any derivative of their sum is 0. Write each fact as such a derivative. (For a density, replace the sums by integrals; differentiation must be allowed under the integral sign.)

1. The derivative of a log is the derivative over the value, so the weights $p_\theta(x)$ cancel, and the sum of all probabilities is the constant 1.

   $$
   \begin{aligned}
   E\left[\nabla \log p_\theta(x)\right] &= \sum_x p_\theta(x)\, \frac{\nabla p_\theta(x)}{p_\theta(x)} \\
   &= \nabla \sum_x p_\theta(x) = \nabla 1 = 0
   \end{aligned}
   $$

2. Differentiate $\frac{\nabla p_\theta}{p_\theta}$ once more, by the quotient rule. The second term is the score times itself.

   $$
   \begin{aligned}
   \nabla^2 \log p_\theta &= \frac{\nabla^2 p_\theta}{p_\theta} - \frac{\nabla p_\theta\, \nabla p_\theta^\top}{p_\theta^2} \\
   &= \frac{\nabla^2 p_\theta}{p_\theta} - u_\theta\, u_\theta^\top
   \end{aligned}
   $$

3. Take the expectation. The first term is $\nabla^2$ of the sum of the probabilities, as in step 1, so it is 0.

   $$
   \begin{aligned}
   E\left[\nabla^2 \log p_\theta\right] &= \nabla^2 \sum_x p_\theta(x) - E\left[u_\theta u_\theta^\top\right] \\
   &= 0 - F(\theta) \qquad \blacksquare
   \end{aligned}
   $$

**So** the two pictures say the same thing twice. The fan of slopes on the left averages to zero (step 1), and its spread, $E[u^2] = 1$ for $\sigma = 1$, is the curvature of the thick curve (step 3). For the normal mean the score is $(x - \theta)/\sigma^2$, its mean square is $1/\sigma^2$, and so is minus the second derivative: $F = 4, 1, 0.25$ for $\sigma = 0.5, 1, 2$.

### KL divergence is curved by F

Now compare $p_\theta$ with its neighbour $p_{\theta + d}$. The KL divergence between them is zero at $d = 0$ and positive around it ([Gibbs' inequality](../kl-divergence/index.md#nonnegative)), so as a function of $d$ it is a bowl with its bottom at $d = 0$. Fisher information is the shape of that bowl.

![The plane of two logits z₁ and z₂ of a policy over three actions, with the third logit fixed at 0. Dashed lines divide it into the regions where action 1, 2 or 3 is the likeliest. Around three points the exact KL ball, all d with KL(π_θ ‖ π_θ+d) = 0.05, is drawn solid, and the Fisher ellipse ½ dᵀF d = 0.05 dashed. At the centre (0, 0), where the actions are equally likely, both are small, with half-axes of about 0.55 and 0.95, and nearly the same. At (−1.5, −1.5) both are a little larger and round. At (3, 0), where action 1 has probability 0.91, both stretch, to half-axes of about 1 and 2.4, and the exact ball is lopsided, up to 30% away from the ellipse.](assets/ball.svg)

The picture is a policy over three actions: a [softmax](../softmax-and-cross-entropy/index.md#softmax) of the logits $(z_1, z_2, 0)$, so that $\theta = (z_1, z_2)$ is a point of the plane. Around $\theta$ the solid curve is the exact **KL ball**, every $\theta + d$ with $D_{\mathrm{KL}}(\pi_\theta \,\Vert\, \pi_{\theta + d}) = \delta$, and the dashed curve the ellipse $\frac{1}{2} d^\top F(\theta)\, d = \delta$. Press Play: $\theta$ walks from the centre, where the three actions are equally likely, to $(3, 0)$, where action 1 has probability 0.91, then to $(3, 3)$, to $(-1.5, -1.5)$ and back. Drag either dot, and change $\delta$.

- **The shape depends on where you stand.** At the centre every move of the logits changes the policy, and the ball is small. Where an action is nearly certain, the logits can move far before the policy changes much, and the ball stretches. A step of the same length in $\theta$ is a small or a large step in the policy.
- **Up close the ellipse is the ball.** At the centre, with $\delta = 0.05$, the two differ by at most 5% in radius. At $(3, 0)$ they differ by 30%, and by 12% at $\delta = 0.01$: the ellipse is the second-order picture, and lower $\delta$ makes it exact.

> <a id="kl-curvature"></a>
> **KL curvature:** for a model with three continuous derivatives in $\theta$, and a small step $d$,
>
> $$
> D_{\mathrm{KL}}(p_\theta \,\Vert\, p_{\theta + d}) = \tfrac{1}{2}\, d^\top F(\theta)\, d + O(\lVert d \rVert^3)
> $$

**Idea.** Expand the KL divergence in $d$ to [second order](../taylor-series/index.md#second-order). The value at $d = 0$ is 0, the slope is minus the mean score, which is 0, and the curvature is minus the expected curvature of the log-likelihood, which is $F$.

1. Write the divergence as a function of the step. The samples come from $p_\theta$, which does not move; only the second log depends on $d$.

   $$
   \begin{aligned}
   K(d) &= D_{\mathrm{KL}}(p_\theta \,\Vert\, p_{\theta + d}) \\
   &= E_{x \sim p_\theta}\left[\log p_\theta(x)\right] - E_{x \sim p_\theta}\left[\log p_{\theta + d}(x)\right]
   \end{aligned}
   $$

2. At $d = 0$ the two terms are equal.

   $$
   K(0) = 0
   $$

3. Differentiate in $d$ inside the expectation and set $d = 0$: minus the mean score, which is 0 by the [first fact](#score-facts).

   $$
   \nabla K(0) = -E_{x \sim p_\theta}\left[\nabla_\theta \log p_\theta(x)\right] = 0
   $$

4. Differentiate again: minus the expected Hessian of the log-likelihood, which is $F$ by the [second fact](#score-facts).

   $$
   \nabla^2 K(0) = -E_{x \sim p_\theta}\left[\nabla^2_\theta \log p_\theta(x)\right] = F(\theta)
   $$

5. Put the three into the [second-order expansion](../taylor-series/index.md#second-order). With three continuous derivatives, the error is bounded by a constant times $\lVert d \rVert^3$ near $\theta$.

   $$
   \begin{aligned}
   K(d) &= 0 + 0^\top d + \tfrac{1}{2}\, d^\top F(\theta)\, d + O(\lVert d \rVert^3) \\
   &= \tfrac{1}{2}\, d^\top F(\theta)\, d + O(\lVert d \rVert^3) \qquad \blacksquare
   \end{aligned}
   $$

**So** $F$ is a [quadratic form](../quadratic-forms/index.md#definiteness) that measures steps by how much they change the distribution, not by how far they move $\theta$: near $\theta$, a step of "length" $\sqrt{d^\top F d}$ costs about half its square in KL. A KL limit $D_{\mathrm{KL}} \le \delta$ becomes the ellipse $\frac{1}{2} d^\top F d \le \delta$, narrow along the eigenvectors of $F$ with large eigenvalues and wide along those with small ones. The other order, $D_{\mathrm{KL}}(p_{\theta + d} \,\Vert\, p_\theta)$, has the same expansion: the two differ only in the third-order term.

### Changing the parameters

The same family of distributions can be named in several ways: a coin by its chance $p$ or by its logit $z = \log \frac{p}{1 - p}$. The KL divergence between two coins does not care about the names, but $F$ does. If $\theta = \theta(\phi)$ with Jacobian $J = \frac{\partial \theta}{\partial \phi}$, the chain rule gives $u_\phi = J^\top u_\theta$, so

<a id="change-of-parameters"></a>
**Change of parameters:** $F_\phi = J^\top F_\theta\, J$.

Then $\frac{1}{2} d_\phi^\top F_\phi\, d_\phi = \frac{1}{2} (J d_\phi)^\top F_\theta\, (J d_\phi)$: the same step, named two ways, costs the same KL, as it must. For the coin, $\frac{dp}{dz} = p(1 - p)$, so $F_z = \big(p(1 - p)\big)^2 \cdot \frac{1}{p(1 - p)} = p(1 - p)$. In $p$ the information blows up near the edges, where a step of 0.01 is a large change; in the logit it shrinks there, where a step of 1 in $z$ hardly moves $p$. A step of 1 in $z$ costs KL $0.120$ at $p = 0.5$ and $0.007$ at $p = 0.01$.

### Examples

Each row takes the log-probability, differentiates it for the score, and averages its square.

| Model | Parameters | Score $u_\theta(x)$ | $F(\theta)$ |
| --- | --- | --- | --- |
| Coin, $x \in \{0, 1\}$ | chance $p$ | $\frac{x}{p} - \frac{1 - x}{1 - p}$ | $\frac{1}{p(1 - p)}$ |
| Coin | logit $z$, $p = \sigma(z)$ | $x - p$ | $p(1 - p)$ |
| Normal $N(\mu, \sigma^2)$ | mean $\mu$ | $\frac{x - \mu}{\sigma^2}$ | $\frac{1}{\sigma^2}$ |
| Normal | $(\mu, \log \sigma)$ | $\left(\frac{x - \mu}{\sigma^2},\ \frac{(x - \mu)^2}{\sigma^2} - 1\right)$ | $\operatorname{diag}\left(\frac{1}{\sigma^2},\ 2\right)$ |
| Softmax over $k$ outcomes | logits $z$ | $e_x - p$ | $\operatorname{diag}(p) - p p^\top$ |

- **Coin in $p$.** $E[u^2] = p \cdot \frac{1}{p^2} + (1 - p) \cdot \frac{1}{(1 - p)^2} = \frac{1}{p} + \frac{1}{1 - p}$.
- **Coin in the logit.** The score $x - p$ is minus the [gradient of the binary cross-entropy](../softmax-and-cross-entropy/index.md#two-classes), and its mean square is the variance of a coin, $p(1 - p)$.
- **Normal, $(\mu, \log \sigma)$.** With $u = \frac{x - \mu}{\sigma}$, standard normal, the entries are $E[u^2]/\sigma^2 = 1/\sigma^2$, $E[u(u^2 - 1)]/\sigma = 0$ and $E[(u^2 - 1)^2] = 3 - 2 + 1 = 2$. This is the usual policy for continuous actions: a network gives the mean, and $\log \sigma$ is a parameter.
- **Softmax.** $\log p_x = z_x - \log \sum_l e^{z_l}$ has gradient $e_x - p$, the one-hot vector of $x$ minus the probabilities, and $E[(e_x - p)(e_x - p)^\top] = \operatorname{diag}(p) - p p^\top$. This is the softmax Jacobian from the [softmax note](../softmax-and-cross-entropy/index.md#gradient). It sends $(1, \dots, 1)$ to 0: [adding the same number to every logit](../softmax-and-cross-entropy/index.md#shift) changes no probability, so it is a step of KL zero. The picture above fixes the third logit to remove that direction; the $2 \times 2$ matrix in it is the top-left block.

For the coin, the numbers behind the first picture:

| $p$ | $F$ in $p$ | KL of $p \to p + 0.01$ | $\frac{1}{2} F \cdot 0.01^2$ | $F$ in the logit |
| --- | --- | --- | --- | --- |
| 0.5 | 4 | 0.000200 | 0.000200 | 0.25 |
| 0.1 | 11.1 | 0.000525 | 0.000556 | 0.09 |
| 0.02 | 51.0 | 0.00194 | 0.00255 | 0.0196 |
| 0.01 | 101 | 0.00312 | 0.00505 | 0.0099 |

The quadratic is close while $0.01$ is small next to $p$, and overshoots by 60% at $p = 0.01$, where the step doubles $p$.

### Fisher-vector products

A policy network has $n$ from thousands to millions of parameters. $F$ has $n^2$ entries: at $n = 10^6$ that is $10^{12}$ numbers, 4 TB in single precision. It is never formed. What the methods that use it need is $F^{-1} g$ for a gradient $g$, and [conjugate gradient](../conjugate-gradient/index.md#definition) solves $F x = g$ while touching $F$ only through products $F d_k$, one per iteration. And a product with $F$ costs only a small multiple of a gradient.

> <a id="fisher-vector-product"></a>
> **Fisher-vector product:** for any vector $v$,
>
> $$
> \begin{aligned}
> F(\theta)\, v &= E_{x \sim p_\theta}\left[\big(u_\theta(x)^\top v\big)\, u_\theta(x)\right] \\
> &= \nabla_d \Big(\nabla_d K(d)^\top v\Big)\Big|_{d = 0}
> \end{aligned}
> $$
>
> where $K(d) = D_{\mathrm{KL}}(p_\theta \,\Vert\, p_{\theta + d})$.

The first form is the definition with the brackets moved: $u u^\top v = u\,(u^\top v)$, a number times a vector. The dot product is taken for each sample, inside the expectation. The second form is the Hessian of $K$ at 0, which is $F$ by [KL curvature](#kl-curvature), times $v$, written as the gradient of a directional derivative. Three ways to get it:

| Route | How | Memory | Work for one $Fv$ |
| --- | --- | --- | --- |
| Form $F$ | average $u u^\top$ over $N$ samples, then multiply | $O(n^2)$ | $O(N n^2)$ to form |
| Scores | average $(u^\top v)\, u$ over $N$ samples | $O(n)$ beyond the scores | $O(N n)$, once each sample's score is known |
| KL, two backward passes | gradient of the mean KL, dot with $v$, gradient again | $O(n)$ and one graph | about two gradients of the batch |

The score route needs a separate gradient for each sample. The second route needs only the whole batch, which is why it is the usual one:

```python title=Fisher-vector product
def fvp(v):
    kl = mean_kl(old, new)   # 0 here
    g = grad(kl, params,
             create_graph=True)
    hv = grad(dot(g, v), params)
    return hv + damping * v
```

The first gradient is zero at the current parameters, but it is kept as a function of them (`create_graph=True`), so that the second backward pass can differentiate it. The small `damping * v` adds a multiple of the identity: the sampled $F$ is only positive semidefinite, and the softmax direction above has zero curvature, so $F + \text{damping} \cdot I$ keeps conjugate gradient stable.

### Where it is used

- [Trust Region Policy Optimization](../../papers/trust-region-policy-optimization/index.md): the constraint is the mean KL divergence between the old and the new policy over the states visited, so its [second-order expansion](#kl-curvature) is $\frac{1}{2} (\theta - \theta_\text{old})^\top F\, (\theta - \theta_\text{old})$ with $F$ the [Fisher information](#fisher-information) averaged over those states (the matrix written $A$ in the author's notebook). The search direction solves $F s = g$ by conjugate gradient with [Fisher-vector products](#fisher-vector-product), and the step is scaled so that $\frac{1}{2} \beta^2 s^\top F s = \delta$.
- [Natural Gradient](../natural-gradient/index.md): $F$ is the metric of the KL ball. Steepest ascent inside the ellipse $\frac{1}{2} d^\top F d \le \delta$ is along $F^{-1} g$, and because $F$ [changes with the parameters](#change-of-parameters) as $J^\top F J$, that step does not depend on how $\theta$ is named.
<!-- recovered:end -->

## Items to Recheck

- New note, written from the TRPO section of the author's notebook (`archive/ai-study-note/papers/reinforcement learning/rl-paper.md`, lines 103–190); the author has not reviewed it.
- Kept from the notebook: the KL divergence between the old and new policy expanded to second order, with zero value and zero gradient at the old parameters; its Hessian is the Fisher information matrix; the Fisher-vector product by the gradient of the KL dotted with $v$ and differentiated again, with damping; conjugate gradient needs only products. The notebook's chain rule through the distribution's parameters $\mu$ ($H = J^\top H_\mu J$, the second term vanishing because $\partial D_{\mathrm{KL}} / \partial \mu = 0$ at the old policy) is the "Changing the parameters" section here.
- Fixed from the notebook: (1) the sign of the Hessian, $H = \nabla_\theta\big(-E[\nabla \log \pi_\theta]\big) = -E[\nabla^2 \log \pi_\theta]$; the notebook drops the minus and writes $H = E[\nabla^2 \log \pi_\theta]$, which would be negative semidefinite. (2) The Fisher-vector product: the notebook says to take $E[\nabla \log p]^\top v$ first and then multiply by $E[\nabla \log p]$; that product is $E[u]E[u]^\top v = 0$. The dot product must be taken per sample, inside the expectation: $E[(u^\top v)\, u]$. (3) The notebook gives the second multiplication as $O(n^2)$; it is a number times a vector, $O(n)$ per sample.
- New here: the score and its two facts with a proof; the remainder stated as $O(\lVert d \rVert^3)$ (needs three continuous derivatives); the examples table (coin in $p$ and in the logit, normal mean and log-std, softmax) and the coin numbers, from `tools/figures/fisher-information.py`; the remark that both orders of KL agree to second order; the empirical cost table.
- Pictures: `steps.svg`, `score.svg`, `sharpness.svg` and `ball.svg` from `tools/figures/fisher-information.py`; `ball.js` is the movable KL ball (exact contour by bisection along 180 rays, the KL along a ray is convex). The tour stops and $\delta = 0.05$ were chosen for the picture.
- To check against the TRPO paper: it estimates the Fisher-vector product on a subsample of the batch and uses about ten conjugate gradient iterations (Appendix C); not stated here.
- Review of 23 November 2026: the score is written $u_\theta(x)$, as on the TRPO page, not $s_\theta(x)$, because $s$ is TRPO's search direction (this note's own "Where it is used" solves $F s = g$); the damping is written $F + \text{damping} \cdot I$, as in the code, in this note and in Natural Gradient; $D_{\mathrm{KL}}$ with a roman subscript, as on the TRPO page.
- Not covered on purpose: the "empirical Fisher" (scores at observed labels instead of samples of the model), Cramér–Rao.

## Used in / Applications

- [Trust Region Policy Optimization](../../papers/trust-region-policy-optimization/index.md)
- [Natural Gradient](../natural-gradient/index.md)

## Topic

[Mathematics, Probability & Statistics](../../topics/mathematics/index.md)
