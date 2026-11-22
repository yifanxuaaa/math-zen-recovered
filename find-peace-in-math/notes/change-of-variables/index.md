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

> How the density of a random variable changes under an invertible map, and why the factor is the derivative of the inverse, or in several variables a Jacobian determinant.

## Source

[Archived original writing](../../archive/ai-study-note/math.md) · [Source at the recovered commit](https://github.com/yifanxuaaa/ai-study-note/blob/cbec2c6634bbab56d94af7a3fae70121d02c1f50/math.md#L43-L78)

## Prerequisites

- [Taylor Series](../taylor-series/index.md)

## Writing

<!-- recovered:start -->
### What it is

Let $X$ be a random variable with a continuous density $p_X$ on an open interval $I$, and let $g: I \to J$ be a differentiable bijection onto an open interval $J$ with $g'(x) \neq 0$ for every $x$. Then $g^{-1}$ is differentiable, and $Y = g(X)$ is a random variable on $J$. The question is what the density of $Y$ is.

> <a id="density-formula"></a>
> **Change of variables for densities:** the density of $Y = g(X)$ is
>
> $$
> p_Y(y) = p_X(g^{-1}(y)) \left| \frac{d g^{-1}(y)}{dy} \right|
> $$

Written at the point $x = g^{-1}(y)$, where $\frac{d g^{-1}(y)}{dy} = \frac{1}{g'(x)}$, the same formula reads

$$
p_Y(y) = \frac{p_X(x)}{|g'(x)|}
$$

that is, $p_Y(y)\,|dy| = p_X(x)\,|dx|$: the probability of a small interval around $x$ equals that of its image around $y$.

### Why it holds

![Three linked plots. In the middle, the curve y = e^x. Below it, the standard normal density of X with two shaded strips of equal width: x from -1 to -0.7 with probability 0.083, and x from 0.6 to 0.9 with probability 0.090. Bands carry each strip up to the curve and across to the left, where the density of Y is drawn sideways. The first strip becomes a thin, tall strip of Y between 0.37 and 0.50; the second becomes a wide, low strip between 1.82 and 2.46. Each keeps its probability.](assets/mass.svg)

An interval $[x, x + dx]$ holds probability about $p_X(x)\,dx$. The map carries it onto an interval of length $|dy| \approx |g'(x)|\,dx$, and $Y$ lands in that interval exactly when $X$ lands in $[x, x + dx]$, so the probability is the same. Spread over a length $|g'(x)|$ times as large, it has density $p_X(x) / |g'(x)|$.

In the picture $X \sim N(0, 1)$ and $g(x) = e^x$. The green interval is squeezed by $g' \approx 0.43$, so the density of $Y$ there is higher than that of $X$; the rust interval is stretched by $g' \approx 2.12$, so it is lower. Each strip keeps its area, which is its probability.

**Idea.** Write the distribution function of $Y$ through that of $X$, then differentiate.

**Steps 1 to 2: $g$ increasing.**

1. A continuous bijection of an interval is strictly monotone. If $g$ is increasing, $g(X) \leq y$ exactly when $X \leq g^{-1}(y)$.

   $$
   F_Y(y) = P(g(X) \leq y) = P(X \leq g^{-1}(y)) = F_X(g^{-1}(y))
   $$

2. Differentiate by the chain rule. $F_X' = p_X$ because $p_X$ is continuous.

   $$
   p_Y(y) = F_Y'(y) = p_X(g^{-1}(y))\,\frac{d g^{-1}(y)}{dy}
   $$

**Steps 3 to 5: $g$ decreasing.**

3. If $g$ is decreasing, $g(X) \leq y$ exactly when $X \geq g^{-1}(y)$, and $P(X = g^{-1}(y)) = 0$.

   $$
   F_Y(y) = P(X \geq g^{-1}(y)) = 1 - F_X(g^{-1}(y))
   $$

4. Differentiate as in step 2.

   $$
   p_Y(y) = -p_X(g^{-1}(y))\,\frac{d g^{-1}(y)}{dy}
   $$

5. $\frac{d g^{-1}}{dy}$ is positive in step 2 and negative in step 4, so both cases are one formula.

   $$
   p_Y(y) = p_X(g^{-1}(y)) \left| \frac{d g^{-1}(y)}{dy} \right| \qquad \blacksquare
   $$

**So.** The factor is how much $g$ stretches length near $x$: where $|g'| > 1$ the density of $Y$ is lower than that of $X$, where $|g'| < 1$ it is higher.

### Examples

**A log-normal variable.** For $X \sim N(0, 1)$ and $Y = e^X$, the inverse is $g^{-1}(y) = \log y$ with derivative $\frac{1}{y}$, so for $y > 0$

$$
p_Y(y) = \frac{1}{y\sqrt{2\pi}}\, e^{-\frac{(\log y)^2}{2}}
$$

At $x = 0.5$: $y = e^{0.5} \approx 1.649$, $p_X(0.5) \approx 0.352$, and $p_Y(1.649) \approx 0.352 / 1.649 \approx 0.214$.

<a id="affine-example"></a>
**An affine map.** For $\epsilon \sim N(0, 1)$ and $Z = \mu + \sigma\epsilon$ with $\sigma > 0$, the inverse is $\frac{z - \mu}{\sigma}$ with derivative $\frac{1}{\sigma}$, so

$$
p_Z(z) = \frac{1}{\sigma}\, N\!\left(\tfrac{z - \mu}{\sigma}; 0, 1\right) = N(z; \mu, \sigma^2)
$$

Put $z = \mu + \sigma\epsilon$ and multiply by $\sigma$ for the same fact read backwards:

$$
p_Z(\mu + \sigma\epsilon)\,\sigma = N(\epsilon; 0, 1)
$$

### Integrals and expectations

The same change written for integrals is the substitution rule.

> <a id="substitution-rule"></a>
> **Substitution rule:** for $g$ continuously differentiable on $[a, b]$ and $f$ continuous on $g([a, b])$,
>
> $$
> \int_{g(a)}^{g(b)} f(u)\,du = \int_{a}^{b} f(g(x))\,g'(x)\,dx
> $$

**Idea.** Both sides are the change of one function, $F(g(x))$, from $x = a$ to $x = b$.

1. Let $F$ be an antiderivative of $f$, which exists because $f$ is continuous, and let $L(x) = F(g(x))$. By the chain rule,

   $$
   L'(x) = f(g(x))\,g'(x)
   $$

2. $L'$ is continuous, so the fundamental theorem of calculus applies to $L$.

   $$
   \int_{a}^{b} f(g(x))\,g'(x)\,dx = L(b) - L(a) = F(g(b)) - F(g(a))
   $$

3. The fundamental theorem of calculus applied to $F$.

   $$
   = \int_{g(a)}^{g(b)} f(u)\,du \qquad \blacksquare
   $$

**So.** Here the factor is $g'(x)$, not $|g'(x)|$. When $g$ decreases, $g(b) < g(a)$ and the left integral runs backwards, which supplies the sign. A probability is an integral over a set, which has no direction, so the density formula needs the absolute value.

> <a id="expectations"></a>
> **Expectations:** for $Y = g(X)$ as above and a continuous function $h$ whose expectations exist,
>
> $$
> E[h(Y)] = E[h(g(X))]
> $$

**Idea.** Substitute $y = g(x)$ in the integral for $E[h(Y)]$; the factor it brings turns $p_Y$ into $p_X$. Take $g$ increasing; when it decreases the bounds swap, and the sign cancels as in step 5 above.

1. Write the expectation over $Y$ as an integral over $J = (g(a), g(b))$, where $I = (a, b)$.

   $$
   E[h(Y)] = \int_{g(a)}^{g(b)} h(y)\,p_Y(y)\,dy
   $$

2. Substitute $y = g(x)$ by the [substitution rule](#substitution-rule), on closed subintervals and then in the limit if the ends are infinite.

   $$
   = \int_{a}^{b} h(g(x))\,\textcolor{#2d6a4f}{p_Y(g(x))\,g'(x)}\,dx
   $$

3. By the [density formula](#density-formula) at $y = g(x)$, $p_Y(g(x)) = \frac{p_X(x)}{g'(x)}$.

   $$
   = \int_{a}^{b} h(g(x))\,\textcolor{#2d6a4f}{p_X(x)}\,dx = E[h(g(X))] \qquad \blacksquare
   $$

**So.** An average over $Y$ can be computed from $X$ alone, without the density of $Y$. The equality does not need $g$ to be invertible: for any $g$, the distribution of $Y = g(X)$ is defined by $P(Y \in B) = P(X \in g^{-1}(B))$, and the equality follows from that definition. Invertibility is what the density formula needs.

### In several variables

Let $X$ be a random vector with a continuous density $p_X$ on an open set $U \subseteq \mathbb{R}^n$, and let $g: U \to V$ be a bijection onto an open set $V$, with $g$ and $g^{-1}$ continuously differentiable. The Jacobian $J_g(x)$ is the $n \times n$ matrix of partial derivatives $\frac{\partial g_i}{\partial x_j}(x)$.

> <a id="jacobian-formula"></a>
> **Change of variables in several variables:** the density of $Y = g(X)$ is
>
> $$
> \begin{align*}
> p_Y(y) &= p_X(g^{-1}(y))\, \left| \det J_{g^{-1}}(y) \right| \\
> &= \frac{p_X(x)}{\left| \det J_g(x) \right|}, \qquad x = g^{-1}(y)
> \end{align*}
> $$

The absolute value of the derivative becomes the absolute value of a determinant, because $|\det|$ is how a linear map scales volume.

![Left: the unit square spanned by e1 and e2, area 1. Right: its image under the linear map A, the parallelogram spanned by Ae1 = (1.5, 0.3) and Ae2 = (0.5, 1.0), with area det A = 1.35.](assets/linear.svg)

A linear map $A$ sends the unit cube to the parallelepiped spanned by its columns $Ae_1, \dots, Ae_n$, whose volume is $|\det A|$. It sends every small cube, wherever it sits, to a translate of the same shape scaled alike, so it scales the volume of every set by $|\det A|$.

Near a point $x$, a differentiable map is close to linear: to first order, $g(x + h) \approx g(x) + J_g(x)\,h$, the first-order term of its [Taylor expansion](../taylor-series/index.md#first-order). So a small box of volume $\Delta$ around $x$ is carried onto a region of volume about $|\det J_g(x)|\,\Delta$. $Y$ lands in that region exactly when $X$ lands in the box, so the probability $p_X(x)\,\Delta$ is the same, spread over a volume $|\det J_g(x)|$ times as large.

![Left: a grid of equal cells in the r, θ plane, with two cells marked, each of area dr dθ, one at r from 0.4 to 0.6 and one at r from 1.4 to 1.6. Right: their images under polar coordinates, a quarter disc whose grid is made of rings and rays. The inner cell becomes a small sector of area 0.5 dr dθ, the outer one a sector three times larger, 1.5 dr dθ.](assets/polar.svg)

For polar coordinates $g(r, \theta) = (r\cos\theta, r\sin\theta)$,

$$
J_g(r, \theta) = \begin{pmatrix} \cos\theta & -r\sin\theta \\ \sin\theta & r\cos\theta \end{pmatrix}
$$

$$
\det J_g(r, \theta) = r\cos^2\theta + r\sin^2\theta = r
$$

so equal cells in $(r, \theta)$ become sectors whose area grows with $r$. The cell from $r$ to $r + dr$ has area exactly $\left(r + \frac{dr}{2}\right) dr\, d\theta$: $0.5\,dr\,d\theta$ and $1.5\,dr\,d\theta$ in the picture.

**Idea.** Ordering is not available in several variables, so there is no distribution function to differentiate. Instead check that the formula gives every set its right probability, using the multivariable substitution theorem: $\int_{g(A)} f(y)\,dy = \int_A f(g(x))\,|\det J_g(x)|\,dx$ for integrable $f$.

1. Let $q(y)$ be the right side of the formula. A density of $Y$ is a function whose integral over every set $B \subseteq V$ is $P(Y \in B)$. Let $A = g^{-1}(B)$; then $Y \in B$ exactly when $X \in A$.

   $$
   P(Y \in B) = P(X \in A) = \int_A p_X(x)\,dx
   $$

2. Integrate $q$ over $B = g(A)$ and substitute $y = g(x)$ by the substitution theorem.

   $$
   \int_B q(y)\,dy = \int_A p_X(x)\, \textcolor{#2d6a4f}{\left| \det J_{g^{-1}}(g(x)) \right| \left| \det J_g(x) \right|}\, dx
   $$

3. The chain rule applied to $g^{-1}(g(x)) = x$ gives $J_{g^{-1}}(g(x))\,J_g(x) = I$, and the determinant of a product is the product of the determinants, so the coloured factor is $1$.

   $$
   = \int_A p_X(x)\,dx = P(Y \in B) \qquad \blacksquare
   $$

**So.** $|\det J_g(x)|$ is the factor by which $g$ stretches volume near $x$, and the density divides by it. For $n = 1$ the Jacobian is $g'(x)$ and the formula is the one-variable one.

### Remarks

**Maps that are not one-to-one.** If several points $x$ map to the same $y$, their contributions add: $p_Y(y) = \sum_{x:\, g(x) = y} \frac{p_X(x)}{|g'(x)|}$, for example $x = \pm\sqrt{y}$ when $Y = X^2$. If $g$ maps into a space of higher dimension, $Y$ has no density at all, but the [expectation](#expectations) form still holds.

**The reparameterization trick is a different idea.** Change of variables computes the density of a transformed variable. The VAE's trick is about sampling: draw $\epsilon \sim N(0, 1)$ and set $z = \mu + \sigma\epsilon$, so that $\mu$ and $\sigma$ leave the distribution that is sampled and the gradient can pass through $z$. The identity behind it, $E_{z \sim N(\mu, \sigma^2)}[f(z)] = E_{\epsilon \sim N(0, 1)}[f(\mu + \sigma\epsilon)]$, is the [expectation](#expectations) form for the [affine map](#affine-example).

**Chains of invertible maps.** For $g = g_K \circ \dots \circ g_1$ with $x_k = g_k(x_{k-1})$, the Jacobian of the chain is the product of the Jacobians, so the log-density changes by a sum: $\log p_Y(x_K) = \log p_X(x_0) - \sum_{k=1}^{K} \log \left| \det J_{g_k}(x_{k-1}) \right|$. This is how normalizing flows build a density from simple invertible steps.

### Where it is used

- [Auto-Encoding Variational Bayes, reparameterization trick, step 2](../../papers/auto-encoding-variational-bayes/index.md#reparameterization-trick-step-2): the integral over $z$ becomes one over $\epsilon$ by the [substitution rule](#substitution-rule) with $z = \mu + \sigma\epsilon$, $dz = \sigma\,d\epsilon$. Steps 3 to 5 then show that $N(\mu + \sigma\epsilon; \mu, \sigma^2)\,\sigma = N(\epsilon; 0, 1)$, which is the [affine example](#affine-example) of the density formula.
- [Generative Adversarial Nets, Theorem 1, step 3](../../papers/generative-adversarial-networks/index.md#theorem-1-step-3): the average of $\log(1 - D(G(z)))$ over $z$ becomes an average over $x \sim p_g$. This is the [expectation](#expectations) form; the generator need not be invertible, so it holds by the definition of $p_g$, not by the density formula.
<!-- recovered:end -->

## Items to Recheck

- Rewritten; the author has not reviewed this version yet.
- The original was only the substitution rule for integrals, proved through $L(x) = F(g(x))$, the chain rule and the fundamental theorem of calculus. It is kept as "Substitution rule" with the same proof in numbered steps; its hypotheses ($g$ continuously differentiable, $f$ continuous) were added, since the original left them implicit.
- New, not in the original: the density formula as the main fact, with a proof through the distribution function; the expectation form; the two examples; the remarks; the three figures.
- The "Multivariate" subsection was an empty heading in the source. It is now written: the Jacobian formula, why $|\det|$ is the volume factor, polar coordinates, and a proof that takes the multivariable substitution theorem as known (not proved here).
- The one-variable proof assumes a continuous $p_X$ so that $F_X' = p_X$ everywhere; the formula holds without it, up to values on a set of measure zero.
- Prerequisite Taylor Series added for the linearization $g(x + h) \approx g(x) + J_g(x)\,h$; check that the Taylor note covers the first-order term in several variables.
- "Where it is used" links two places that do not link here yet: GAN Theorem 1 step 3 and the VAE's reparameterization trick (the VAE links this note at step 2 already).

## Used in / Applications

- [Auto-Encoding Variational Bayes](../../papers/auto-encoding-variational-bayes/index.md)
- [Generative Adversarial Nets](../../papers/generative-adversarial-networks/index.md)
- [Variational Inference with Normalizing Flows](../../papers/variational-inference-with-normalizing-flows/index.md)

## Reading Series

- [Understanding VAE and Related Generative Models](../../series/understanding-vae/index.md)

## Topic

[Mathematics, Probability & Statistics](../../topics/mathematics/index.md)
