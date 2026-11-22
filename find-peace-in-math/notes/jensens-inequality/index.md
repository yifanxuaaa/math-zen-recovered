---
id: "note-jensens-inequality"
type: "note"
title: "Jensen's Inequality"
primary_topic: "mathematics"
status: "draft"
review_status: "unreviewed"
origin: "rewritten"
source_repository: "https://github.com/yifanxuaaa/ai-study-note"
source_commit: "cbec2c6634bbab56d94af7a3fae70121d02c1f50"
source_path: "note.md"
source_lines: [194, 208]
---

# Jensen's Inequality

> Weights hung on a bowl-shaped curve balance above it. Read the two coordinates of their centre of mass and you have the inequality: for a convex function, the value at the average is at most the average of the values.

## Source

[Archived original writing](../../archive/ai-study-note/note.md) · [Source at the recovered commit](https://github.com/yifanxuaaa/ai-study-note/blob/cbec2c6634bbab56d94af7a3fae70121d02c1f50/note.md#L194-L208)

## Prerequisites

This page has no dedicated prerequisite pages linked yet.

## Writing

<!-- recovered:start -->
### The centre of mass floats above the bowl

Put a few weights on a bowl-shaped curve and find their centre of mass. However you place them, it lies inside the shape they span, and that shape lies above the curve: the centre is never below the bowl.

Now read its two coordinates. Let $X$ take the value $x_i$ with probability $w_i$, and hang weight $w_i$ at the point $(x_i, \varphi(x_i))$ of the curve. The centre of mass is $E[X]$ across and $E[\varphi(X)]$ up. Straight under it, the curve has height $\varphi(E[X])$. "The centre is above the curve" says exactly

$$
\varphi\big(E[X]\big) \leq E\big[\varphi(X)\big]
$$

![The convex curve x squared with three points on it, at x = -1.5, 0.5 and 2, weighted 1/2, 1/4 and 1/4. Their centre of mass, a ring at E[X] = -0.13 and height E[φ(X)] = 2.19, lies above the curve point φ(E[X]) = 0.02. The dashed tangent at the mean runs below the curve and below every point.](assets/convex.svg)
![The concave curve log x with three points on it, at x = 0.5, 1.5 and 4, weighted 1/4, 1/4 and 1/2. Their centre of mass, a ring at E[X] = 2.5 and height E[log X] = 0.62, lies below the curve point log E[X] = 0.92. The dashed tangent at the mean runs above the curve.](assets/concave.svg)

Drag the points along the curve, change their weights, or press Play to let them wander: the ring stays above the curve. The gap closes only when all the weight sits at one place. Switch to $\log x$, a curve that bends the other way, and the ring stays below.

A bowl-shaped curve is a **convex** function: every chord lies on or above the graph, $\varphi(tx + (1 - t)y) \leq t\,\varphi(x) + (1 - t)\,\varphi(y)$ for $t \in [0, 1]$. That is the picture with two weights, $t$ and $1 - t$. Jensen's inequality says the same holds for any number of weights, and for any distribution.

> <a id="jensen"></a>
> **Jensen's inequality:** if $\varphi$ is convex on an interval $I$, and $X$ takes values in $I$ and has a finite mean, then
>
> $$
> \varphi\big(E[X]\big) \leq E\big[\varphi(X)\big]
> $$

**Idea.** Lay a straight line under the curve that touches it at the mean: the dashed tangent in the picture. Every point is above the line, and the average of a straight line is easy.

1. Let $\mu = E[X]$. A convex curve bends upwards, so its slope only grows. To the right of $\mu$ its slope is at least the tangent's slope $b$, so it climbs at least as fast as the tangent; to the left its slope is at most $b$, so going leftwards it rises at least as fast. Either way the curve stays on or above the tangent, at every $x$ in $I$.

   $$
   \varphi(x) \geq \varphi(\mu) + b\,(x - \mu)
   $$

2. Every value $\varphi(X)$ is above the line, so their average is above the average of the line. The line is straight, so its average is its value at the average, $E[X] = \mu$, where it touches the curve.

   $$
   \begin{aligned}
   E\big[\varphi(X)\big] &\geq \varphi(\mu) + b\,\big(E[X] - \mu\big) \\
   &= \varphi\big(E[X]\big) \qquad \blacksquare
   \end{aligned}
   $$

**So.** The gap $E[\varphi(X)] - \varphi(E[X])$ is the average height of the points above the tangent. For $\varphi(x) = x^2$ that height is $(x - \mu)^2$, so the gap is the variance: $E[X^2] - E[X]^2 = \operatorname{Var}(X) \geq 0$.

The slope $b$ is $\varphi'(\mu)$ when the curve is smooth at $\mu$. At a corner, such as $|x|$ at 0, any slope between the slopes on the two sides gives a line that stays below, and the proof is unchanged.

> <a id="equality"></a>
> **Equality:** if $\varphi$ is strictly convex (it has no straight piece), then $\varphi(E[X]) = E[\varphi(X)]$ only when $X$ is constant: $X = E[X]$ with probability 1.

A strictly convex curve touches its tangent at $\mu$ and nowhere else, so every point away from $\mu$ sits strictly above the line. A gap that is never negative and averages to zero must be zero with probability 1, so all the weight is at $\mu$. In the picture: the ring meets the curve only when the weights sit at one place.

### Turned over: concave functions

<a id="concave-form"></a>
**Concave form:** for a concave $\psi$, one that bends down like $\log x$, the inequality turns round:

$$
\psi\big(E[X]\big) \geq E\big[\psi(X)\big]
$$

Turn the picture upside down: $-\psi$ is convex, so Jensen's inequality for $-\psi$, multiplied by $-1$, gives this. The weights now hang below the curve. For the logarithm it reads: **the log of an average is at least the average of the logs**. $X$ can be any function of another random variable: for $z \sim q$ and $w(z) > 0$,

$$
\log E_{z \sim q}\big[w(z)\big] \geq E_{z \sim q}\big[\log w(z)\big]
$$

Equality again needs $w(z)$ to be constant, since $\log$ is strictly concave.

**Arithmetic and geometric means.** Take positive $x_i$ with weights $w_i$, apply the log form and exponentiate both sides: $\sum_i w_i x_i \geq \prod_i x_i^{w_i}$. For 1 and 4 with weight $\frac{1}{2}$ each, $2.5 \geq \sqrt{1 \cdot 4} = 2$.

A function may be infinite at an end of its interval, as $-\log x$ is at 0. If $X$ lands there with positive probability, the right side of Jensen's inequality is $+\infty$, and the inequality holds trivially.

### Where it is used

- [Kullback–Leibler Divergence, why it is never negative](../kl-divergence/index.md#why-it-is-never-negative): $-\log$ is convex, so [Jensen's inequality](#jensen) for $X = \frac{Q(x)}{P(x)}$ with $x \sim P$ gives $D_{KL}(P \,\Vert\, Q) \geq -\log E_{x \sim P}\big[\frac{Q(x)}{P(x)}\big] \geq 0$. Because $-\log$ is strictly convex, [equality](#equality) holds only when the ratio is constant, which gives $P = Q$.
- [Auto-Encoding Variational Bayes, the bound, step 5](../../papers/auto-encoding-variational-bayes/index.md#elbo-step-5): the [concave form](#concave-form) with $\log$ and $w(z) = \frac{p(x, z)}{q(z|x)}$ for $z \sim q(z|x)$: the logarithm of the average, $\log p(x)$, is at least the average of the logarithm, the evidence lower bound. By [equality](#equality), the bound is tight exactly when the ratio is constant in $z$, that is, when $q(z|x) = p(z|x)$.
<!-- recovered:end -->

## Items to Recheck

- Rewritten twice; the author has not reviewed either version. The second rewrite (23 November 2026) follows rule 6: the centre-of-mass picture first, with a moving version (`assets/convex.js`), and the tangent-line argument as the proof. The status is Draft, as the author set it.
- The original was the single line $\mathbb{E}[f(x)] \geq f(\mathbb{E}[x])$, with no conditions. The statement now asks for $\varphi$ convex on an interval $I$ and $X$ with values in $I$ and a finite mean.
- Notation: $f$ is now $\varphi$ (and $\psi$ for a concave function), the random variable is $X$ rather than $x$, and $E$ is written as on the KL Divergence and AEVB pages, not $\mathbb{E}$.
- The proof is the tangent-line picture in two steps. Step 1 (a convex curve lies above its tangent) is argued from growing slopes, not proved; the first rewrite proved it for any convex function by comparing chord slopes (seven steps), and also proved that $E[X] \in I$ and that $E[\varphi(X)]$ exists, possibly $+\infty$. Those details were cut as more than a reader needs; check that this is the right trade.
- The equality case is argued in a paragraph instead of three numbered steps. The KL Divergence note and AEVB step 5 rely on it.
- Removed in the second rewrite: the finite form as its own statement (it is the picture itself), the remark on the direction of the inequality, and the separate "Remarks" section; the corner and infinite-value remarks are now one sentence each.
- The original line sat in the Statistics section of `note.md`, after KL and JS divergence, with no proof or use; the uses listed here are those on the published pages.

## Used in / Applications

- [Auto-Encoding Variational Bayes](../../papers/auto-encoding-variational-bayes/index.md)
- [Kullback–Leibler Divergence](../kl-divergence/index.md)

## Reading Series

- [Understanding VAE and Related Generative Models](../../series/understanding-vae/index.md)

## Topic

[Mathematics, Probability & Statistics](../../topics/mathematics/index.md)
