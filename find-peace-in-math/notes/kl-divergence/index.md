---
id: "note-kl-divergence"
type: "note"
title: "Kullback–Leibler Divergence"
primary_topic: "mathematics"
status: "complete"
review_status: "unreviewed"
origin: "rewritten"
source_repository: "https://github.com/yifanxuaaa/ai-study-note"
source_commit: "cbec2c6634bbab56d94af7a3fae70121d02c1f50"
source_path: "note.md"
source_lines: [175, 184]
coverage: "fragment"
---

# Kullback–Leibler Divergence

> The definition, why it is never negative, and an example that shows it is not symmetric.

## Source

[Archived original writing](../../archive/ai-study-note/note.md) · [Source at the recovered commit](https://github.com/yifanxuaaa/ai-study-note/blob/cbec2c6634bbab56d94af7a3fae70121d02c1f50/note.md#L175-L184)

## Prerequisites

- [Jensen's Inequality](../jensens-inequality/index.md)

## Writing

<!-- recovered:start -->
### What it measures

Let $P$ and $Q$ be two probability distributions over the same space, with densities $P(x)$ and $Q(x)$. The KL divergence from $P$ to $Q$ is

$$
D_{KL}(P \,\Vert\, Q) = \int_x P(x) \log{\frac{P(x)}{Q(x)}}\, dx = E_{x \sim P}\left[\log \frac{P(x)}{Q(x)}\right]
$$

For discrete distributions the integral is a sum. It is the expected log-ratio of the two densities when $x$ is drawn from $P$: how much more probable, on average and on a log scale, a sample of $P$ is under $P$ than under $Q$. Two conventions complete the definition: a point with $P(x) = 0$ contributes nothing, and the divergence is $+\infty$ if $Q(x) = 0$ somewhere $P$ has mass.

<a id="nonnegative"></a>
**Gibbs' inequality:** $D_{KL}(P \,\Vert\, Q) \geq 0$, with equality if and only if $P = Q$.

This is what lets the KL divergence measure a difference: it is zero for equal distributions and positive otherwise.

### Why it is never negative

The inequality is not obvious from the formula, because the integrand takes both signs. $\log\frac{P(x)}{Q(x)}$ is positive where $P(x) > Q(x)$ and negative where $P(x) < Q(x)$, and since both densities integrate to 1, $P$ cannot lie above $Q$ everywhere. The claim is that the positive part always outweighs the negative part.

![Top: two densities, P a standard normal and Q a wider normal centred at 1. Bottom: the integrand of the KL divergence from P to Q. It is positive where P is above Q, with area 0.47, and negative where P is below Q, with area 0.12.](assets/integrand.svg)

The reason is that the logarithm is concave, so $-\log$ is convex and [Jensen's inequality](../jensens-inequality/index.md#jensen) applies to the expectation over $P$:

$$
\begin{align*}
D_{KL}(P \,\Vert\, Q) &= E_{x \sim P}\left[-\log \frac{Q(x)}{P(x)}\right] \\
&\geq -\log E_{x \sim P}\left[\frac{Q(x)}{P(x)}\right] \\
&= -\log \int_x Q(x)\, dx = -\log 1 = 0
\end{align*}
$$

- **The second line** is [Jensen's inequality](../jensens-inequality/index.md#jensen) for the convex function $-\log$ and the random variable $\frac{Q(x)}{P(x)}$.
- **The expectation of the ratio** is $\int_x P(x) \frac{Q(x)}{P(x)}\, dx = \int_x Q(x)\, dx$, taken over the points where $P(x) > 0$. That is at most 1, so the bound holds in every case.
- **Equality** needs [equality in Jensen's inequality](../jensens-inequality/index.md#equality). Because $-\log$ is strictly convex, this happens only when $\frac{Q(x)}{P(x)}$ is constant, and the constant must be 1 because both densities integrate to 1. So $P = Q$.

### Example with two normal distributions

For $P = \mathcal{N}(\mu_1, \sigma_1^2)$ and $Q = \mathcal{N}(\mu_2, \sigma_2^2)$ the integral has a closed form:

$$
D_{KL}(P \,\Vert\, Q) = \log\frac{\sigma_2}{\sigma_1} + \frac{\sigma_1^2 + (\mu_1 - \mu_2)^2}{2\sigma_2^2} - \frac{1}{2}
$$

The picture above uses $P = \mathcal{N}(0, 1)$ and $Q = \mathcal{N}(1, 1.5^2)$:

$$
D_{KL}(P \,\Vert\, Q) = \log 1.5 + \frac{1 + 1}{2 \cdot 2.25} - \frac{1}{2} \approx 0.35
$$

This is the positive area minus the negative area, $0.47 - 0.12$. In the other direction,

$$
D_{KL}(Q \,\Vert\, P) = \log\frac{1}{1.5} + \frac{2.25 + 1}{2} - \frac{1}{2} \approx 0.72
$$

### Remarks

**It is not symmetric.** In the example $D_{KL}(P \,\Vert\, Q) \approx 0.35$ and $D_{KL}(Q \,\Vert\, P) \approx 0.72$. The expectation is taken under the first argument, so the divergence is large when the second distribution is small where the first has mass. It also fails the triangle inequality, so it is a divergence and not a distance.

**It can be infinite.** If $P$ has mass where $Q(x) = 0$, then $D_{KL}(P \,\Vert\, Q) = +\infty$. The [JS divergence](../jensen-shannon-divergence/index.md) avoids this by comparing both distributions with their mixture.

**Cross-entropy and maximum likelihood.** Splitting the logarithm gives

$$
D_{KL}(P \,\Vert\, Q) = \underbrace{-E_{x \sim P}[\log Q(x)]}_{\text{cross-entropy of } P \text{ and } Q} - \underbrace{\left(-E_{x \sim P}[\log P(x)]\right)}_{\text{entropy of } P}
$$

When $P$ is the data distribution and $Q$ a model, the entropy of $P$ does not depend on the model. Minimizing the KL divergence over $Q$ is then the same as minimizing the [cross-entropy](../softmax-and-cross-entropy/index.md#cross-entropy), and the same as maximizing the expected log-likelihood.

### Where it is used

- [Auto-Encoding Variational Bayes, the bound, step 8](../../papers/auto-encoding-variational-bayes/index.md#elbo-step-8): the second term of the bound is the KL divergence from the encoder's distribution $q_{\phi}(z|x)$ to the prior $p_{\theta}(z)$.
- [Auto-Encoding Variational Bayes, the KL term in closed form](../../papers/auto-encoding-variational-bayes/index.md#kl-solution): between $N(\mu, \sigma^2)$ and $N(0, 1)$ the divergence is $\frac{1}{2}(\mu^2 + \sigma^2 - \log \sigma^2 - 1)$, so the term needs no sampling.
- [Generative Adversarial Nets, Theorem 2, step 4](../../papers/generative-adversarial-networks/index.md#theorem-2-step-4): with the optimal discriminator put in, the two expectations of the objective are KL divergences from $p_d$ and from $p_g$ to their mixture.
- [Jensen–Shannon Divergence](../jensen-shannon-divergence/index.md): it is defined as the average of two KL divergences, from $P$ and from $Q$ to their mixture.
<!-- recovered:end -->

## Items to Recheck

- Rewritten; the author has not reviewed this version yet.
- The closed form for two normal distributions is given without derivation.

## Used in / Applications

- [Auto-Encoding Variational Bayes](../../papers/auto-encoding-variational-bayes/index.md)
- [Generative Adversarial Nets](../../papers/generative-adversarial-networks/index.md)
- [Jensen–Shannon Divergence](../jensen-shannon-divergence/index.md)
- [Trust Region Policy Optimization](../../papers/trust-region-policy-optimization/index.md)
- [Understanding disentangling in β-VAE](../../papers/understanding-disentangling-in-beta-vae/index.md)
- [Variational Inference with Normalizing Flows](../../papers/variational-inference-with-normalizing-flows/index.md)

## Reading Series

- [Understanding VAE and Related Generative Models](../../series/understanding-vae/index.md)
- [Mathematics Behind Policy Optimization](../../series/understanding-policy-optimization/index.md)

## Topic

[Mathematics, Probability & Statistics](../../topics/mathematics/index.md)
