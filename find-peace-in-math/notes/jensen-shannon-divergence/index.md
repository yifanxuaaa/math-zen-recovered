---
id: "note-jensen-shannon-divergence"
type: "note"
title: "Jensen–Shannon Divergence"
primary_topic: "mathematics"
status: "complete"
review_status: "unreviewed"
origin: "rewritten"
source_repository: "https://github.com/yifanxuaaa/ai-study-note"
source_commit: "cbec2c6634bbab56d94af7a3fae70121d02c1f50"
source_path: "note.md"
source_lines: [185, 193]
coverage: "fragment"
---

# Jensen–Shannon Divergence

> The definition, why it lies between 0 and log 2, and what happens when the two distributions stop overlapping.

## Source

[Archived original writing](../../archive/ai-study-note/note.md) · [Source at the recovered commit](https://github.com/yifanxuaaa/ai-study-note/blob/cbec2c6634bbab56d94af7a3fae70121d02c1f50/note.md#L185-L193)

## Prerequisites

- [Kullback–Leibler Divergence](../kl-divergence/index.md)

## Writing

<!-- recovered:start -->
### What it measures

Let $P$ and $Q$ be two probability distributions over the same space, and let $M = \frac{P + Q}{2}$ be their mixture. The JS divergence between $P$ and $Q$ is

$$
D_{JS}(P \,\Vert\, Q) = \frac{1}{2}D_{KL}(P \,\Vert\, M) + \frac{1}{2}D_{KL}(Q \,\Vert\, M)
$$

The [KL divergence](../kl-divergence/index.md) has two defects as a measure of difference: it is not symmetric, and it is infinite when one distribution has mass where the other has none. The JS divergence removes both by comparing each distribution with the mixture instead of with the other one.

- **Symmetric:** exchanging $P$ and $Q$ exchanges the two terms and leaves $M$ unchanged.
- **Always finite:** $M(x) > 0$ wherever $P(x) > 0$ or $Q(x) > 0$, so neither KL divergence can be infinite.

<a id="bounds"></a>
**Bounds:** $0 \leq D_{JS}(P \,\Vert\, Q) \leq \log 2$. It is $0$ if and only if $P = Q$, and it is $\log 2$ if and only if $P$ and $Q$ do not overlap.

### Why the bounds hold

**The lower bound.** Both terms are KL divergences, and [a KL divergence is never negative](../kl-divergence/index.md#nonnegative). The sum is zero only when both terms are zero, which means $P = M$ and $Q = M$, that is, $P = Q$.

**The upper bound.** The mixture contains half of $P$, so the density ratio inside the first term cannot exceed 2:

$$
\frac{P(x)}{M(x)} = \frac{2P(x)}{P(x) + Q(x)} \leq 2 \implies D_{KL}(P \,\Vert\, M) = E_{x \sim P}\left[\log\frac{P(x)}{M(x)}\right] \leq \log 2
$$

The same holds for $Q$, and half of each bound adds up to $\log 2$.

**When the upper bound is reached.** The ratio equals 2 exactly where $Q(x) = 0$. So $D_{KL}(P \,\Vert\, M) = \log 2$ requires $Q(x) = 0$ wherever $P$ has mass, and the same with the roles exchanged: $P$ and $Q$ do not overlap. Conversely, if they do not overlap, $M = \frac{P}{2}$ on the support of $P$ and $M = \frac{Q}{2}$ on the support of $Q$, both ratios are 2, and $D_{JS}(P \,\Vert\, Q) = \log 2$. The value does not depend on how far apart the two supports are.

![Two normal densities P and Q with means 0 and 3, and their mixture M, which is half of each.](assets/mixture.svg)
![The JS divergence between a standard normal and a normal with mean d, as a function of d. It rises from 0 and levels off at log 2, about 0.693, once d is larger than about 6.](assets/saturation.svg)

### Example with two normal distributions moving apart

Take $P = \mathcal{N}(0, 1)$ and $Q = \mathcal{N}(d, 1)$, and let the distance $d$ between the means grow. The values below are computed numerically.

| $d$ | 0 | 1 | 2 | 4 | 6 | 8 |
| --- | --- | --- | --- | --- | --- | --- |
| $D_{JS}(P \,\Vert\, Q)$ | 0 | 0.111 | 0.337 | 0.633 | 0.689 | 0.693 |

As the overlap disappears the divergence approaches $\log 2 \approx 0.693$ and stops changing. Between $d = 6$ and $d = 8$ it moves by $0.004$. Past that point the JS divergence cannot tell far from farther, and its derivative with respect to $d$ is almost zero.

### Remarks

**The base of the logarithm sets the upper bound.** With the natural logarithm it is $\log 2$. With logarithms in base 2 it is 1.

### Where it is used

- [Generative Adversarial Nets, Theorem 2, step 5](../../papers/generative-adversarial-networks/index.md#theorem-2-step-5): against the optimal discriminator, the generator's cost is $-2\log 2 + 2D_{JS}(p_d \,\Vert\, p_g)$. The [bounds](#bounds) then give the minimum, in [step 6](../../papers/generative-adversarial-networks/index.md#theorem-2-step-6).
- [Generative Adversarial Nets, Problems and limitations](../../papers/generative-adversarial-networks/index.md#problems-and-limitations): the flat part of the curve above is the limit of that objective. While the data and the samples do not overlap, the JS divergence stays at $\log 2$ and the generator gets no signal.
<!-- recovered:end -->

## Items to Recheck

- Rewritten; the author has not reviewed this version yet.
- The values in the example are computed numerically by `tools/figures/jensen-shannon-divergence.py` in the site folder.

## Used in / Applications

- [Generative Adversarial Nets](../../papers/generative-adversarial-networks/index.md)

## Topic

[Mathematics, Probability & Statistics](../../topics/mathematics/index.md)
