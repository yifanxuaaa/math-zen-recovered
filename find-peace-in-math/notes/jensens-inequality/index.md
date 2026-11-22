---
id: "note-jensens-inequality"
type: "note"
title: "Jensen's Inequality"
primary_topic: "mathematics"
status: "formula"
review_status: "unreviewed"
origin: "rewritten"
source_repository: "https://github.com/yifanxuaaa/ai-study-note"
source_commit: "cbec2c6634bbab56d94af7a3fae70121d02c1f50"
source_path: "note.md"
source_lines: [194, 208]
---

# Jensen's Inequality

> For a convex function, the value at the average is at most the average of the values: the statement, the concave form, when equality holds, and the supporting-line proof.

## Source

[Archived original writing](../../archive/ai-study-note/note.md) · [Source at the recovered commit](https://github.com/yifanxuaaa/ai-study-note/blob/cbec2c6634bbab56d94af7a3fae70121d02c1f50/note.md#L194-L208)

## Prerequisites

This page has no dedicated prerequisite pages linked yet.

## Writing

<!-- recovered:start -->
### What it is

<a id="convex"></a>
**Convex function:** a function $\varphi : I \to \mathbb{R}$ on an interval $I$ is convex if for all $x, y \in I$ and $t \in [0, 1]$

$$
\varphi\big(t x + (1 - t) y\big) \leq t\, \varphi(x) + (1 - t)\, \varphi(y)
$$

Every chord of the graph lies on or above the graph. $\varphi$ is strictly convex if the inequality is strict whenever $x \neq y$ and $0 < t < 1$, and concave if $-\varphi$ is convex. For example $x^2$ and $-\log x$ are strictly convex, and $\log x$ is strictly concave on $(0, \infty)$.

The definition compares the value at a weighted average of two points with the same average of the values. Jensen's inequality says the same for any random variable $X$ with values in $I$:

$$
\varphi\big(E[X]\big) \leq E\big[\varphi(X)\big]
$$

For a concave function the inequality is reversed: the logarithm of an average is at least the average of the logarithms.

![The convex function φ(x) = x squared, and a random variable X that takes the values 0, 1 and 4 with probabilities 1/4, 1/2 and 1/4. The three points of the graph span a shaded triangle that lies above the curve. Its centre, at E[X] = 1.5, has height E[φ(X)] = 4.5, above the point of the curve at height φ(E[X]) = 2.25. The dashed supporting line through that point of the curve lies below the curve, and short segments show the gap between the line and each of the three points.](assets/convex.svg)
![The concave function log x, and a random variable X that takes the values 1 and 4 with probability 1/2 each. The chord between the two points of the graph passes below the curve. At E[X] = 2.5 the chord has height E[log X] = 0.69, below the curve at log E[X] = 0.92. The dashed tangent at 2.5 lies above the curve.](assets/concave.svg)

The pictures show both forms. The point $\big(E[X], E[\varphi(X)]\big)$ is the centre of mass of the points $\big(x, \varphi(x)\big)$ weighted by their probabilities, so it lies in their convex hull, which is above the graph of a convex function and below the graph of a concave one. The proof uses the dashed line instead: it lies below the whole graph and touches it at the mean.

### Why it holds

> <a id="supporting-line"></a>
> **Supporting line:** let $\varphi$ be convex on an open interval $I$, and $\mu \in I$. There is a slope $b$ such that for every $x \in I$
>
> $$
> \varphi(x) \geq \varphi(\mu) + b\,(x - \mu)
> $$
>
> If $\varphi$ is strictly convex, the inequality is strict for every $x \neq \mu$.

**Idea.** By convexity, every chord from $\mu$ to a point on its left is at most as steep as every chord from $\mu$ to a point on its right. A slope between the two families gives a line through $(\mu, \varphi(\mu))$ that stays below the graph on both sides.

1. Take $x < \mu < y$ in $I$. Then $\mu = t x + (1 - t) y$ with $t = \frac{y - \mu}{y - x} \in (0, 1)$, and convexity gives

   $$
   \varphi(\mu) \leq t\, \varphi(x) + (1 - t)\, \varphi(y)
   $$

2. Write the left side as $t\, \varphi(\mu) + (1 - t)\, \varphi(\mu)$ and collect the terms with $t$ on the left.

   $$
   \begin{aligned}
   &t\, (\varphi(\mu) - \varphi(x)) \\
   &\quad \leq (1 - t)\, (\varphi(y) - \varphi(\mu))
   \end{aligned}
   $$

3. Put in $t = \frac{y - \mu}{y - x}$ and $1 - t = \frac{\mu - x}{y - x}$, and divide by $\frac{(y - \mu)(\mu - x)}{y - x} > 0$. Both sides are slopes of chords from $\mu$: with $s(x) = \frac{\varphi(x) - \varphi(\mu)}{x - \mu}$ for $x \neq \mu$, this says $s(x) \leq s(y)$.

   $$
   \frac{\varphi(\mu) - \varphi(x)}{\mu - x} \leq \frac{\varphi(y) - \varphi(\mu)}{y - \mu}
   $$

4. $I$ is open, so there are points on both sides of $\mu$. Every left slope is at most every right slope, so the infimum of the right slopes is a finite number between them.

   $$
   \begin{aligned}
   b &= \inf_{y > \mu} s(y) \\
   s(x) \leq b &\leq s(y) \quad \text{for all } x < \mu < y
   \end{aligned}
   $$

5. For $y > \mu$, multiply $b \leq s(y)$ by $y - \mu > 0$. For $x < \mu$, multiply $s(x) \leq b$ by $x - \mu < 0$, which turns it round. At $x = \mu$ both sides are zero. So for every $x \in I$

   $$
   \varphi(x) - \varphi(\mu) \geq b\,(x - \mu)
   $$

6. Strict case: for $x \neq \mu$ let $m = \frac{\mu + x}{2}$. Use step 5 at $m$, then strict convexity at $m$.

   $$
   \begin{aligned}
   \varphi(\mu) + \tfrac{b}{2}(x - \mu) &\leq \varphi(m) \\
   &< \tfrac{1}{2}\varphi(\mu) + \tfrac{1}{2}\varphi(x)
   \end{aligned}
   $$

7. Drop the middle, multiply by 2 and subtract $\varphi(\mu)$.

   $$
   \varphi(x) > \varphi(\mu) + b\,(x - \mu) \qquad \blacksquare
   $$

> <a id="jensen"></a>
> **Jensen's inequality:** let $\varphi$ be convex on an open interval $I$, and $X$ a random variable with values in $I$ and a finite mean $E[X]$. Then $E[X] \in I$, the expectation $E[\varphi(X)]$ exists, possibly $+\infty$, and
>
> $$
> \varphi\big(E[X]\big) \leq E\big[\varphi(X)\big]
> $$

**Idea.** Put the supporting line at the mean under the graph. $\varphi(X)$ lies above the line, and the line is linear, so its average is its value at the mean, which is $\varphi(E[X])$.

1. $E[X] \in I$. If $I$ has a finite left end $a$, then $X - a > 0$, so $E[X] - a = E[X - a] > 0$, because a nonnegative random variable with mean zero is zero with probability 1. The same holds at a finite right end.

   $$
   \mu = E[X] \in I
   $$

2. Take the [supporting line](#supporting-line) at $\mu$ and put in $x = X$.

   $$
   \varphi(X) \geq \varphi(\mu) + b\,(X - \mu)
   $$

3. The right side has a finite mean because $X$ does. So the negative part of $\varphi(X)$ has a finite mean, $E[\varphi(X)]$ exists in $(-\infty, +\infty]$, and taking expectations keeps the inequality.

   $$
   E\big[\varphi(X)\big] \geq \varphi(\mu) + b\,\big(E[X] - \mu\big)
   $$

4. $E[X] = \mu$, so the last term is zero.

   $$
   E\big[\varphi(X)\big] \geq \varphi\big(E[X]\big) \qquad \blacksquare
   $$

**So.** The average of the values of a convex function is at least its value at the average. With two values, taken with probabilities $t$ and $1 - t$, this is the [definition of convexity](#convex); Jensen's inequality extends it from chords to every distribution with a finite mean.

<a id="concave-form"></a>
**Concave form:** if $\psi$ is concave on an open interval $I$ and $X$ is as above, then $E[\psi(X)]$ exists, possibly $-\infty$, and

$$
\psi\big(E[X]\big) \geq E\big[\psi(X)\big]
$$

Apply [Jensen's inequality](#jensen) to the convex function $-\psi$ and multiply by $-1$. $X$ may be any function of another random variable: for $z \sim q$ and $w(z) > 0$ with a finite mean, $\psi = \log$ and $X = w(z)$ give

$$
\log E_{z \sim q}\big[w(z)\big] \geq E_{z \sim q}\big[\log w(z)\big]
$$

<a id="finite-form"></a>
**Finite form:** for points $x_1, \dots, x_n \in I$ and weights $w_i \geq 0$ with $\sum_i w_i = 1$, a convex $\varphi$ satisfies

$$
\varphi\Big(\sum_{i=1}^{n} w_i x_i\Big) \leq \sum_{i=1}^{n} w_i\, \varphi(x_i)
$$

This is Jensen's inequality for the $X$ that takes the value $x_i$ with probability $w_i$.

> <a id="equality"></a>
> **Equality:** if $\varphi$ is strictly convex and $\varphi(E[X]) = E[\varphi(X)]$, then $X = E[X]$ with probability 1. The same holds for a strictly concave $\psi$.

**Idea.** The gap between $\varphi(X)$ and the supporting line is never negative and has mean zero, so it is zero with probability 1. For a strictly convex $\varphi$ the gap is zero only at the mean.

1. Let $\mu = E[X]$, and $b$ the slope of the [supporting line](#supporting-line) at $\mu$. The gap is a nonnegative random variable.

   $$
   G = \varphi(X) - \varphi(\mu) - b\,(X - \mu) \geq 0
   $$

2. Its mean is zero: $E[\varphi(X)] = \varphi(\mu)$ by assumption, and $E[X - \mu] = 0$.

   $$
   \begin{aligned}
   E[G] &= E\big[\varphi(X)\big] - \varphi(\mu) \\
   &\quad - b\,\big(E[X] - \mu\big) = 0
   \end{aligned}
   $$

3. A nonnegative random variable with mean zero is zero with probability 1. By the strict case of the supporting line, $G > 0$ whenever $X \neq \mu$.

   $$
   P(X \neq \mu) = P(G > 0) = 0 \qquad \blacksquare
   $$

**So.** For a strictly convex or strictly concave function, the inequality is strict unless $X$ is constant. A constant $X$ gives equality for every $\varphi$.

### Example

**Arithmetic and geometric means.** Take the [concave form](#concave-form) with $\log$ and the $X$ that takes the value $x_i > 0$ with probability $w_i$, then take the exponential of both sides:

$$
\begin{aligned}
\log \sum_i w_i x_i &\geq \sum_i w_i \log x_i \\
\sum_i w_i x_i &\geq \prod_i x_i^{w_i}
\end{aligned}
$$

In the second picture $x = 1, 4$ with weights $\frac{1}{2}$: the arithmetic mean is $2.5$ and the geometric mean $\sqrt{1 \cdot 4} = 2$. On the log scale, $\log 2.5 \approx 0.92$ is above $\frac{1}{2}(\log 1 + \log 4) = \log 2 \approx 0.69$. $\log$ is strictly concave, so by [equality](#equality) the two means are equal only when all the $x_i$ with $w_i > 0$ are the same.

**Variance.** For $\varphi(x) = x^2$ the supporting line at $\mu$ is the tangent $\mu^2 + 2\mu(x - \mu)$, and the gap is $x^2 - \mu^2 - 2\mu(x - \mu) = (x - \mu)^2$. So $E[X^2] - (E[X])^2 = E[(X - \mu)^2] = \operatorname{Var}(X) \geq 0$. In the first picture $X = 0, 1, 4$ with probabilities $\frac{1}{4}, \frac{1}{2}, \frac{1}{4}$, $E[X] = 1.5$ and $E[X^2] = 4.5$; the gaps are $2.25, 0.25, 6.25$, and their mean $2.25 = 4.5 - 1.5^2$ is the variance.

### Remarks

**Differentiable functions.** If $\varphi$ is differentiable at $\mu$, the supporting line is the tangent, $b = \varphi'(\mu)$: dividing the line inequality by $x - \mu$ gives $s(x) \leq b$ for $x < \mu$ and $b \leq s(y)$ for $y > \mu$, and both slopes tend to $\varphi'(\mu)$. At a corner, such as $\lvert x \rvert$ at 0, any slope between the left and right derivatives gives a supporting line.

**Infinite values at an end of $I$.** $-\log$ is convex on $(0, \infty)$ and is $+\infty$ at 0. If $X = 0$ with positive probability, then $E[-\log X] = +\infty$ and the inequality holds trivially. The same goes for $\log$ with $-\infty$ at 0 in the concave form.

**The direction.** For a convex function the value at the average is the smaller side; for a concave one it is the larger. A function that is neither, such as $x^3$ on $\mathbb{R}$, gives no inequality either way.

### Where it is used

- [Kullback–Leibler Divergence, why it is never negative](../kl-divergence/index.md#why-it-is-never-negative): $-\log$ is convex, so [Jensen's inequality](#jensen) for $X = \frac{Q(x)}{P(x)}$ with $x \sim P$ gives $D_{KL}(P \,\Vert\, Q) \geq -\log E_{x \sim P}\big[\frac{Q(x)}{P(x)}\big] \geq 0$. Because $-\log$ is strictly convex, [equality](#equality) holds only when the ratio is constant, which gives $P = Q$.
- [Auto-Encoding Variational Bayes, the bound, step 5](../../papers/auto-encoding-variational-bayes/index.md#elbo-step-5): the [concave form](#concave-form) with $\log$ and $w(z) = \frac{p(x, z)}{q(z|x)}$ for $z \sim q(z|x)$: the logarithm of the average, $\log p(x)$, is at least the average of the logarithm, the evidence lower bound. By [equality](#equality), the bound is tight exactly when the ratio is constant in $z$, that is, when $q(z|x) = p(z|x)$.
<!-- recovered:end -->

## Items to Recheck

- Rewritten; the author has not reviewed this version yet. The status is still "formula" (Formula only); the note now has a full statement and proof, so the author may want to change it.
- The original was the single line $\mathbb{E}[f(x)] \geq f(\mathbb{E}[x])$, with no conditions. This answers the earlier recheck item: the statement now asks for $\varphi$ convex on an open interval $I$ and $X$ with values in $I$ and a finite mean, and shows that $E[\varphi(X)]$ then exists (possibly $+\infty$), so $\varphi(X)$ need not be integrable.
- Notation: $f$ is now $\varphi$ (and $\psi$ for a concave function), the random variable is $X$ rather than $x$, and $E$ is written as on the KL Divergence and AEVB pages, not $\mathbb{E}$.
- Added: the definition of a convex, strictly convex and concave function; the supporting line with its proof by chord slopes (for any convex function, not only differentiable ones); the proof of Jensen's inequality; the concave form (used at AEVB step 5), the finite form and the equality case (used by the KL Divergence note) with proofs; the AM–GM and variance examples; the two figures (`tools/figures/jensens-inequality.py`); and the remarks.
- The remark on infinite values covers the case in the KL and AEVB steps where the ratio is 0 with positive probability; the KL Divergence note's own argument relies on it.
- The original line sat in the Statistics section of `note.md`, after KL and JS divergence, with no proof or use; the uses listed here are those on the published pages.

## Used in / Applications

- [Auto-Encoding Variational Bayes](../../papers/auto-encoding-variational-bayes/index.md)
- [Kullback–Leibler Divergence](../kl-divergence/index.md)

## Reading Series

- [Understanding VAE and Related Generative Models](../../series/understanding-vae/index.md)

## Topic

[Mathematics, Probability & Statistics](../../topics/mathematics/index.md)
