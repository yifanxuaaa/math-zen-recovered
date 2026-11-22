---
id: "note-change-of-variables"
type: "note"
title: "Change of Variables"
primary_topic: "mathematics"
status: "complete"
review_status: "unreviewed"
origin: "rewritten"
source_repository: "https://github.com/yifanxuaaa/ai-study-note"
source_commit: "cbec2c6634bbab56d94af7a3fae70121d02c1f50"
source_path: "math.md"
source_lines: [43, 78]
---

# Change of Variables

> A map moves probability around without making or losing any. Where it squeezes, the density rises; where it stretches, the density falls, by exactly the stretch.

## Source

[Archived original writing](../../archive/ai-study-note/math.md) · [Source at the recovered commit](https://github.com/yifanxuaaa/ai-study-note/blob/cbec2c6634bbab56d94af7a3fae70121d02c1f50/math.md#L43-L78)

## Prerequisites

- [Taylor Series](../taylor-series/index.md)

## Writing

<!-- recovered:start -->
### Mass is moved, not made

Think of the probability of $X$ as sand spread along a line, piled up to the height of its density $p_X$. A map $y = g(x)$ carries every grain from $x$ to $g(x)$. No sand is made or lost on the way. Where $g$ squeezes a stretch of the line into a shorter one, the same sand piles up higher; where it stretches the line, the pile flattens.

![Above, the standard normal density of X cut into eight bands of equal probability. Below, the density of Y = e^X with the same bands carried over: lines join each band edge x to e^x. Bands on the left are squeezed towards 0 and rise; bands on the right are stretched and sink. Each band keeps its probability, 1/8.](assets/mass.svg)

Press Play to carry $X \sim N(0, 1)$, cut into eight bands of $\frac{1}{8}$ each, through the map; tap a band to follow it. Under $e^x$ the bands left of 0 are squeezed together near $y = 0$ and grow tall, and those on the right are stretched and sink. Each keeps its area.

> <a id="density-formula"></a>
> **Change of variables for densities:** if $g$ is differentiable and strictly increasing or strictly decreasing, with $g'(x) \neq 0$, then $Y = g(X)$ has the density
>
> $$
> p_Y(y) = \frac{p_X(x)}{|g'(x)|}, \qquad x = g^{-1}(y)
> $$

**Idea.** Follow one thin strip through the picture: the same mass on a new width.

1. $Y$ lands in the image strip exactly when $X$ lands in the strip $[x, x + dx]$, so the two hold the same mass. A decreasing $g$ turns the strip round, but it is still the same strip.

   $$
   p_Y(y)\,|dy| = p_X(x)\,dx
   $$

2. As the strip gets thin, its new width over its old width is the slope of $g$, $\frac{|dy|}{dx} \to |g'(x)|$. Divide by it.

   $$
   p_Y(y) = \frac{p_X(x)}{|g'(x)|} \qquad \blacksquare
   $$

**So.** The density is divided by the stretch of $g$ at $x$, taken positive because a width is never negative. In $y$ alone, since the inverse map stretches by $\frac{1}{|g'(x)|}$: $p_Y(y) = p_X(g^{-1}(y)) \left| \frac{d}{dy} g^{-1}(y) \right|$.

**The two maps in the picture.** For $Y = e^X$ the stretch is $e^x = y$, so $p_Y(y) = \frac{p_X(\log y)}{y}$, the log-normal density: squeezed and taller below $y = 1$, stretched and lower above.

<a id="affine-example"></a>
**An affine map:** for $\epsilon \sim N(0, 1)$ and $z = \mu + \sigma\epsilon$ with $\sigma > 0$, the stretch is $\sigma$ everywhere, so every band is $\sigma$ times as wide and its height is divided by $\sigma$:

$$
p_Z(z) = \frac{1}{\sigma}\, N\!\left(\tfrac{z - \mu}{\sigma}; 0, 1\right) = N(z; \mu, \sigma^2)
$$

The second map in the picture, $1 + \frac{x}{2}$, has $\sigma = \frac{1}{2}$: every band half as wide, twice as tall.

### Inside an integral: the substitution rule

Without probability, the same bookkeeping changes the variable of an integral: a piece $dx$ becomes a piece $du = g'(x)\,dx$, and $f$ is read where it lands.

> <a id="substitution-rule"></a>
> **Substitution rule:** for $g$ continuously differentiable on $[a, b]$ and $f$ continuous on $g([a, b])$,
>
> $$
> \int_{g(a)}^{g(b)} f(u)\,du = \int_{a}^{b} f(g(x))\,g'(x)\,dx
> $$

**Idea.** Both sides are how much an antiderivative $F$ of $f$ changes while $u = g(x)$ runs from $g(a)$ to $g(b)$.

1. By the chain rule, $F(g(x))$ changes at the rate $f(g(x))\,g'(x)$.

   $$
   \frac{d}{dx}\, F(g(x)) = f(g(x))\,g'(x)
   $$

2. Add up the changes from $a$ to $b$ by the fundamental theorem of calculus. The total is the change of $F$ from $g(a)$ to $g(b)$, which is the left side.

   $$
   \begin{aligned}
   &\int_{a}^{b} f(g(x))\,g'(x)\,dx \\
   &\quad = F(g(b)) - F(g(a)) \\
   &\quad = \int_{g(a)}^{g(b)} f(u)\,du \qquad \blacksquare
   \end{aligned}
   $$

**So.** This is the density formula without the absolute value: an integral from $g(a)$ to $g(b)$ has a direction, and when $g$ decreases the swapped bounds supply the sign. Mass on a set has no direction.

### Averages: move the samples, not the density

> <a id="expectations"></a>
> **Expectations:** for $Y = g(X)$ and a function $h$ whose expectation exists,
>
> $$
> E[h(Y)] = E[h(g(X))]
> $$

Every grain carries its value of $h$ along when it moves, so the average over the moved sand is the average over the sand where it started, read at $g(x)$: drawing $Y$ *is* drawing $X$ and applying $g$. This needs neither the density of $Y$ nor an invertible $g$, which is why it suits a generator that turns noise into samples without ever writing down their density. When $g$ is invertible, the two integrals agree strip by strip, since $p_Y(y)\,|dy| = p_X(x)\,dx$.

For the [affine map](#affine-example) this is the reparameterization trick: $E_{z \sim N(\mu, \sigma^2)}[f(z)] = E_{\epsilon \sim N(0, 1)}[f(\mu + \sigma\epsilon)]$.

### In several variables: area instead of length

On a plane the sand moves in small squares instead of strips. Close up, a smooth map is nearly linear, $g(x + h) \approx g(x) + J_g(x)\,h$ (its [first-order Taylor expansion](../taylor-series/index.md#first-order)), so a small square becomes a small parallelogram, and the stretch is a ratio of areas: the absolute value of the determinant of the Jacobian matrix $J_g(x)$.

> <a id="jacobian-formula"></a>
> **Change of variables in several variables:** for a bijection $g$ between open sets of $\mathbb{R}^n$, with $g$ and $g^{-1}$ continuously differentiable and $J_g(x) = \left(\frac{\partial g_i}{\partial x_j}(x)\right)$, the density of $Y = g(X)$ is
>
> $$
> p_Y(y) = \frac{p_X(x)}{\left| \det J_g(x) \right|}, \qquad x = g^{-1}(y)
> $$

The proof is the strip argument with small boxes: a box keeps its mass, and its volume is multiplied by $|\det J_g(x)|$.

![Left: a grid of equal cells in the r, θ plane, two of them marked, each of area dr dθ. Right: the grid under polar coordinates, a quarter disc of rings and rays. The inner cell becomes a small piece of ring of area 0.5 dr dθ, the outer one a piece three times larger, 1.5 dr dθ.](assets/polar.svg)

Polar coordinates, $g(r, \theta) = (r\cos\theta, r\sin\theta)$, show the factor without algebra; press Play to bend the grid. A cell $dr$ by $d\theta$ becomes a piece of ring $dr$ thick and about $r\,d\theta$ long, of area about $r\,dr\,d\theta$. The determinant agrees:

$$
\begin{aligned}
\det J_g(r, \theta) &= \det \begin{pmatrix} \cos\theta & -r\sin\theta \\ \sin\theta & r\cos\theta \end{pmatrix} \\
&= r\cos^2\theta + r\sin^2\theta = r
\end{aligned}
$$

**Maps in a chain.** When maps are applied one after another, $x_k = g_k(x_{k-1})$, the stretches multiply, so the log-density loses one term per map: $\log p(x_K) = \log p(x_0) - \sum_{k=1}^{K} \log \left| \det J_{g_k}(x_{k-1}) \right|$. Normalizing flows build a density this way from simple invertible steps.

### Where it is used

- [Auto-Encoding Variational Bayes, reparameterization trick, step 2](../../papers/auto-encoding-variational-bayes/index.md#reparameterization-trick-step-2): the integral over $z$ becomes one over $\epsilon$ by the [substitution rule](#substitution-rule) with $z = \mu + \sigma\epsilon$, $dz = \sigma\,d\epsilon$. Steps 3 to 5 then find $N(\mu + \sigma\epsilon; \mu, \sigma^2)\,\sigma = N(\epsilon; 0, 1)$, the [affine map](#affine-example) read backwards.
- [Generative Adversarial Nets, Theorem 1, step 3](../../papers/generative-adversarial-networks/index.md#theorem-1-step-3): the average of $\log(1 - D(G(z)))$ over $z$ becomes an average over $x \sim p_g$. This is the [expectation](#expectations) form; the generator need not be invertible.
<!-- recovered:end -->

## Items to Recheck

- Rewritten twice; the author has not reviewed either version. The second rewrite (23 November 2026) follows rule 6: the idea and a moving picture first, the strip argument as the proof.
- The original was only the substitution rule for integrals, proved through $L(x) = F(g(x))$, the chain rule and the fundamental theorem of calculus. It is kept as "Substitution rule" with the same proof in two steps; its hypotheses ($g$ continuously differentiable, $f$ continuous) were added, since the original left them implicit.
- New, not in the original: the density formula as the main fact, proved by following a thin strip (a limit argument, not the distribution-function proof of the first rewrite); the expectation form; the two examples; the several-variable formula with polar coordinates; the remark on chains of maps; the two moving pictures (`assets/mass.js`, `assets/polar.js`) and their plain versions (`tools/figures/change-of-variables.py`).
- The "Multivariate" subsection was an empty heading in the source. The several-variable formula is now stated with a one-sentence proof by small boxes; the multivariable substitution theorem behind it is not proved here.
- Removed in the second rewrite: the distribution-function proof, the proof of the expectation form by substitution, the linear-map picture `linear.svg`, the several-variable proof through the substitution theorem, and the remarks on maps that are not one-to-one and on the reparameterization trick as "a different idea".
- The in-between frames of the polar animation are a straight-line blend of the grid and its image, not polar coordinates; only the two ends are the real maps.
- Prerequisite Taylor Series is linked for the linearization $g(x + h) \approx g(x) + J_g(x)\,h$; check that the Taylor note covers the first-order term in several variables.

## Used in / Applications

- [Auto-Encoding Variational Bayes](../../papers/auto-encoding-variational-bayes/index.md)
- [Generative Adversarial Nets](../../papers/generative-adversarial-networks/index.md)
- [Variational Inference with Normalizing Flows](../../papers/variational-inference-with-normalizing-flows/index.md)

## Reading Series

- [Understanding VAE and Related Generative Models](../../series/understanding-vae/index.md)

## Topic

[Mathematics, Probability & Statistics](../../topics/mathematics/index.md)
