---
id: "note-total-variation-and-pinsker"
type: "note"
title: "Total Variation and Pinsker's Inequality"
primary_topic: "mathematics"
status: "draft"
origin: "new"
tags: []
---

# Total Variation and Pinsker's Inequality

> How far apart two distributions are, read as the probability they do not share; why that is exactly how often two dice rolled together must disagree; and Pinsker's inequality, by which a small KL divergence forces a small total variation.

## Prerequisites

- [Kullback–Leibler Divergence](../kl-divergence/index.md)
- [Jensen's Inequality](../jensens-inequality/index.md)

## Writing

<!-- recovered:start -->
Take two distributions over the same outcomes: a fair die $P$ and a loaded die $Q$. How different are they? The [KL divergence](../kl-divergence/index.md) answers with an average log-ratio. Total variation answers more plainly: lay one bar chart over the other and measure what does not overlap. The answer is a probability, between 0 and 1, and it has a second meaning: how often two dice, rolled together as cleverly as possible, must show different faces. [Trust Region Policy Optimization](../../papers/trust-region-policy-optimization/index.md) uses that second meaning in its proof, and Pinsker's inequality to trade total variation for KL.

### The probability two dice do not share

![A fair die P, 1/6 on every face, and a loaded die Q with probabilities 0.05, 0.10, 0.15, 0.20, 0.20 and 0.30, drawn side by side on each face. The part of the two bars that both reach is shaded green: the overlap, 0.80 in all. Above it, the part of the higher bar is in that die's colour: P is higher on faces 1, 2 and 3 by 0.20 in all, Q is higher on faces 4, 5 and 6 by 0.20 in all. The total variation distance is this 0.20. On the event A = 1, 2, 3, P(A) − Q(A) = 0.50 − 0.30 = 0.20, the largest difference any event can show.](assets/overlap.svg)

On every face, part of the two bars is common to both: the smaller of $P(x)$ and $Q(x)$, shaded green. Over the six faces it adds up to 0.80. The rest is where the dice part ways: $P$ sticks out above $Q$ on faces 1, 2 and 3, and $Q$ above $P$ on faces 4, 5 and 6. Both leftovers are 0.20, and they have to be equal: each die has 1 in all, and both share the same 0.80.

> <a id="total-variation"></a>
> **Total variation distance:** for two distributions $P$ and $Q$ on the same finite or countable set of outcomes,
>
> $$
> \begin{aligned}
> D_{\mathrm{TV}}(P, Q) &= \frac{1}{2} \sum_x \big\lvert P(x) - Q(x) \big\rvert \\
> &= 1 - \sum_x \min\big(P(x), Q(x)\big) \\
> &= \max_A \big\lvert P(A) - Q(A) \big\rvert
> \end{aligned}
> $$
>
> where the maximum is over events $A$, that is, sets of outcomes.

The three forms are three ways to read the picture.

- **Half the $L^1$ distance.** $\sum_x \lvert P(x) - Q(x) \rvert$ adds both leftovers, $P$'s and $Q$'s. They are equal, so half the sum is one of them.
- **One minus the overlap.** Take the green part away from $P$'s total of 1, and $P$'s leftover is what remains.
- **The largest difference an event can show.** $P(A) - Q(A)$ adds $P(x) - Q(x)$ over the outcomes in $A$. It is largest when $A$ takes every face where $P$ is higher and none where it is lower: here $A = \{1, 2, 3\}$ and $P(A) - Q(A) = 0.50 - 0.30 = 0.20$, all of $P$'s leftover. The other faces give the same 0.20 with the opposite sign. So no yes-or-no question about the outcome tells the dice apart by more than $D_{\mathrm{TV}}$.

For densities the sum becomes an integral, $\frac{1}{2} \int \lvert p(x) - q(x) \rvert \, dx$, and the same readings hold. $D_{\mathrm{TV}}$ is 0 only when $P = Q$, and 1 when the two have no outcome in common. It is symmetric, and it obeys the triangle inequality, because $\lvert P(x) - R(x) \rvert \leq \lvert P(x) - Q(x) \rvert + \lvert Q(x) - R(x) \rvert$ on every outcome: it is a true distance between distributions. For the dice, $D_{\mathrm{TV}}(P, Q) = 0.20$, while $D_{\mathrm{KL}}(P \,\Vert\, Q) = 0.145$ (in nats, as everywhere on this page).

### Two dice that agree as often as possible

A **coupling** of $P$ and $Q$ is a way of rolling the two dice together: a pair $(X, Y)$ in which $X$ alone has distribution $P$ and $Y$ alone has distribution $Q$. How the two are tied to each other is free. Rolled independently, our dice show the same face with probability $\sum_x P(x)\,Q(x) = \frac{1}{6}$, so they differ in 0.83 of rolls. Can they be made to agree more often?

They can, by sharing the overlap. Lay each die out on a ruler from 0 to 1: first the overlap of every face, at the same place on both rulers, then the die's own leftover. Draw one random point $U$ in $[0, 1]$ and read both rulers there. Each die alone still has its own distribution, since its ruler gives every face its probability. Inside the shared stretch, of length $1 - D_{\mathrm{TV}}$, both rulers show the same face. Only in the last stretch, of length $D_{\mathrm{TV}}$, do they differ, and there they always do: $X$ reads a face where $P$ is higher, $Y$ a face where $Q$ is higher, and no face is both.

![The same two dice, P fair and Q loaded, and a way to roll them together so that they agree as often as possible. Two rulers from 0 to 1 hold the probabilities of the faces: first the overlap of each face, at the same place on both rulers, then the excess of P on one ruler and the excess of Q on the other, the last stretch, 0.20 long. One random pointer is read on both rulers: inside the overlap the dice show the same face, in the last stretch they differ. Below, over 500 rolls, the share of rolls where the two dice differ settles at 0.19, near the total variation distance 0.20.](assets/dice.svg)

Press Play to roll 500 pairs: the share of rolls where the dice differ settles near 0.20. Switch to independent rolls and it settles near 0.83. Drag the top of a bar to change a die: the rulers, the line of $D_{\mathrm{TV}}$ and the numbers follow.

> <a id="coupling"></a>
> **Maximal coupling:** every coupling $(X, Y)$ of $P$ and $Q$ has $\Pr(X \neq Y) \geq D_{\mathrm{TV}}(P, Q)$, and the coupling of the two rulers reaches it: $\Pr(X \neq Y) = D_{\mathrm{TV}}(P, Q)$.

**Why no coupling does better.** Both dice show face $x$ only if $X = x$, which has probability $P(x)$, and only if $Y = x$, which has probability $Q(x)$. So $\Pr(X = Y = x) \leq \min\big(P(x), Q(x)\big)$: on each face the dice can agree at most as much as the green part. Adding over the faces, $\Pr(X = Y) \leq 1 - D_{\mathrm{TV}}(P, Q)$. The rulers use all of the green, so they reach the bound.

**So** total variation is a statement about samples, not only about probabilities: when $D_{\mathrm{TV}}(P, Q) \leq \alpha$, one draw from $P$ and one from $Q$ can be made together so that they differ with probability at most $\alpha$. Two copies of a random process can then run side by side and stay identical, except on the rolls where the coupling lets them part.

That is how [Trust Region Policy Optimization](../../papers/trust-region-policy-optimization/index.md) compares an old policy $\pi$ with a new one $\tilde\pi$. In every state it rolls the two choices of action with the maximal coupling, so they differ with probability at most $\alpha = \max_s D_{\mathrm{TV}}\big(\pi(\cdot \mid s), \tilde\pi(\cdot \mid s)\big)$; the paper calls such policies $\alpha$-coupled. Two walks that choose the same actions stay in the same states, so they are still together after $t$ steps with probability at least $(1 - \alpha)^t$. The same trick bounds a pair of independent parts: couple each part maximally, and the pairs differ only if one of the parts does, so $D_{\mathrm{TV}}(P_1 \otimes P_2, Q_1 \otimes Q_2) \leq D_{\mathrm{TV}}(P_1, Q_1) + D_{\mathrm{TV}}(P_2, Q_2)$.

### Pinsker: a small KL means a small total variation

KL and total variation measure different things, but one holds the other down.

> <a id="pinsker"></a>
> **Pinsker's inequality:** for any distributions $P$ and $Q$, with the KL divergence in nats,
>
> $$
> D_{\mathrm{TV}}(P, Q) \leq \sqrt{\tfrac{1}{2}\, D_{\mathrm{KL}}(P \,\Vert\, Q)}
> $$
>
> that is, $2\, D_{\mathrm{TV}}(P, Q)^2 \leq D_{\mathrm{KL}}(P \,\Vert\, Q)$.

For the dice: $0.20 \leq \sqrt{0.145 / 2} = 0.27$.

**Idea.** Ask a single yes-or-no question about the outcome: "did it land where $P$ is higher?" The answer is a coin. It keeps all of the total variation (the third reading above) and only part of the KL divergence, so it is enough to prove the inequality for coins. For coins it is a comparison of two curves in one variable, which start together and then separate.

![For two coins, one with heads probability p = 0.5 and one with heads probability q, the KL divergence kl(0.5, q) and the parabola 2(p − q) squared, drawn against q. Both are 0 at q = 0.5, with the same slope there, and the KL curve is above the parabola everywhere else: at q = 0.3 it is 0.087 against 0.080, and near q = 0 or 1 it grows without bound while the parabola stays below 0.5.](assets/pinsker.svg)

Write $\operatorname{kl}(p, q) = p \log \frac{p}{q} + (1 - p) \log \frac{1 - p}{1 - q}$ for the KL divergence between a coin with heads probability $p$ and one with $q$.

1. Let $A$ be the outcomes where $P(x) > Q(x)$, and $p = P(A)$, $q = Q(A)$, so $q < p$ (or $P = Q$, and there is nothing to prove). By the [third reading](#total-variation), the coin "in $A$ or not" carries the whole distance.

   $$
   D_{\mathrm{TV}}(P, Q) = p - q
   $$

2. Grouping outcomes cannot raise the KL divergence. Inside $A$, draw $x$ from $P$ given $A$ and apply [Jensen's inequality](../jensens-inequality/index.md#jensen) to the convex $-\log$, as in [Gibbs' inequality](../kl-divergence/index.md#nonnegative); the average of $\frac{Q(x)}{P(x)}$ is then $\frac{q}{p}$. Outside $A$ the same argument gives $(1 - p) \log \frac{1 - p}{1 - q}$ (the average there is at most $\frac{1 - q}{1 - p}$, which only helps). Adding the two parts:

   $$
   \begin{aligned}
   D_{\mathrm{KL}}(P \,\Vert\, Q) &\geq p \log \frac{p}{q} \\
   &\quad + (1 - p) \log \frac{1 - p}{1 - q} \\
   &= \operatorname{kl}(p, q)
   \end{aligned}
   $$

3. For the coins, let $g(q) = \operatorname{kl}(p, q) - 2(p - q)^2$, the gap between the two curves of the picture, as a function of $q \leq p$. It is 0 at $q = p$. Its slope is never positive, because $q(1 - q) \leq \frac{1}{4}$, the top of that parabola.

   $$
   \begin{aligned}
   g'(q) &= -\frac{p}{q} + \frac{1 - p}{1 - q} + 4(p - q) \\
   &= -(p - q)\Big(\frac{1}{q(1 - q)} - 4\Big) \leq 0
   \end{aligned}
   $$

4. So $g$ only falls as $q$ rises to $p$, where it is 0: $g(q) \geq 0$ for every $q \leq p$. Put the steps together.

   $$
   \begin{aligned}
   D_{\mathrm{KL}}(P \,\Vert\, Q) &\geq \operatorname{kl}(p, q) \geq 2(p - q)^2 \\
   &= 2\, D_{\mathrm{TV}}(P, Q)^2 \qquad \blacksquare
   \end{aligned}
   $$

**So** for the dice the chain reads $0.145 \geq 0.087 \geq 0.080$: grouping the faces into $A = \{1, 2, 3\}$ and the rest lost some KL, the coins lost a little more. The picture also shows where the inequality is tight: around $p = q = \frac{1}{2}$ the two curves agree to second order, since there $\frac{1}{q(1 - q)} = 4$ exactly. At $p = 0.51$, $q = 0.5$ the ratio $\operatorname{kl}(p, q) / 2(p - q)^2$ is 1.0001, so the constant 2 cannot be made larger. Because $D_{\mathrm{TV}}$ is symmetric, the bound holds with either order of the KL divergence, $D_{\mathrm{KL}}(P \,\Vert\, Q)$ or $D_{\mathrm{KL}}(Q \,\Vert\, P)$.

<a id="trpo-form"></a>
**The form TRPO uses:** $D_{\mathrm{TV}}(P, Q)^2 \leq \frac{1}{2} D_{\mathrm{KL}}(P \,\Vert\, Q) \leq D_{\mathrm{KL}}(P \,\Vert\, Q)$.

The paper writes Pinsker as $D_{\mathrm{TV}}^2 \leq D_{\mathrm{KL}}$, without the $\frac{1}{2}$. Dropping it loosens the bound, still true, and keeps the formula plain: it turns the penalty $\alpha^2$ of the policy improvement bound into a KL penalty with the same constant. Keeping the $\frac{1}{2}$ would halve that constant.

**How loose it is.** For coins near a fair one the bound is almost exact; for a lopsided $Q$ it is not.

![Coins: Q has heads probability 0.5, P has heads probability p, drawn across. The total variation distance |p − 0.5| is a V with its tip at p = 0.5; the bound from Pinsker, the square root of half of KL(P‖Q), lies on or above it. The two nearly agree everywhere: at p = 1 the distance is 0.50 and the bound 0.59.](assets/loose-half.svg)
![Coins: Q has heads probability 0.05, P has heads probability p, drawn across. The total variation distance |p − 0.05| is a V with its tip at p = 0.05; the bound from Pinsker, the square root of half of KL(P‖Q), lies on or above it. Here the bound is loose: at p = 0.5 the distance is 0.45 and the bound 0.64; from p = 0.82 on, the bound is above 1 and says nothing, since no distance is above 1.](assets/loose-small.svg)

Once $D_{\mathrm{KL}} > 2$ the bound is above 1 and says nothing. And it runs one way only: a small total variation does not make the KL divergence small. For $P = (0.01, 0.99)$ and $Q = (0, 1)$, $D_{\mathrm{TV}} = 0.01$ but $D_{\mathrm{KL}}(P \,\Vert\, Q) = \infty$, because $Q$ gives no chance to an outcome $P$ can have.

### Total variation and KL side by side

|  | $D_{\mathrm{TV}}(P, Q)$ | $D_{\mathrm{KL}}(P \,\Vert\, Q)$ |
| --- | --- | --- |
| Symmetric | yes | no (dice: 0.145, 0.122) |
| Values | 0 to 1 | 0 to $\infty$ |
| Infinite | never | if $Q(x) = 0 < P(x)$ |
| A metric | yes | no |
| In samples | least $\Pr(X \neq Y)$ | mean log-ratio |
| Product of two | at most the sum | exactly the sum |
| Near $P = Q$ | a corner, like $\lvert x \rvert$ | quadratic ([Fisher](../fisher-information/index.md#kl-curvature)) |
| From samples of $P$ | average $\big(1 - \frac{Q(x)}{P(x)}\big)^{+}$ | average $\log \frac{P(x)}{Q(x)}$ |
| In TRPO | the proof | the algorithm |

Each has what the other lacks. Total variation is the quantity a coupling argument needs, and KL is smooth where total variation has a corner, so an algorithm can differentiate it and expand it to second order. Pinsker's inequality is the bridge from the first to the second.

### Where it is used

- [Trust Region Policy Optimization](../../papers/trust-region-policy-optimization/index.md): the policy improvement bound is proved by rolling the old and new policies' actions with the [maximal coupling](#coupling) in every state, so that they differ with probability at most $\alpha = \max_s D_{\mathrm{TV}}\big(\pi(\cdot \mid s), \tilde\pi(\cdot \mid s)\big)$; then [Pinsker's inequality](#pinsker), in the [form](#trpo-form) $D_{\mathrm{TV}}^2 \leq D_{\mathrm{KL}}$, replaces $\alpha^2$ by the largest KL divergence, which gives the KL penalty and the trust region.
<!-- recovered:end -->

## Items to Recheck

- New note (23 November 2026), written for the Trust Region Policy Optimization reading. There is nothing on total variation or Pinsker in the author's notebook; the author has not reviewed this page. Status Draft, no tags.
- Notation follows the TRPO page: $D_{\mathrm{TV}}(P, Q) = \frac{1}{2} \sum \lvert P - Q \rvert$. The paper writes $D_{\mathrm{TV}}(p \,\Vert\, q)$ with a double bar.
- The Pinsker proof reduces to two outcomes and then uses a derivative. Step 2 handles the outcomes outside $A$ in a parenthesis (outcomes with $P(x) = 0$, and $q = 0$ where both sides are infinite), not in steps; check that this is the right trade.
- Review of 23 November 2026: $D_{\mathrm{TV}}$ and $D_{\mathrm{KL}}$ now have roman subscripts, as on the TRPO page and in Natural Gradient; the $D_{\mathrm{TV}}$ label in the dice picture was lifted off its dashed line.
- KL is in nats. In bits the constant changes: $\frac{2}{\ln 2} D_{\mathrm{TV}}^2 \leq D_{\mathrm{KL}}$ with $D_{\mathrm{KL}}$ in bits.
- The Fisher information link in the table points at `#kl-curvature` (added in the review of 23 November 2026, once that note existed). The same review replaced the table's "From samples of $P$: needs $Q$ everywhere", which was wrong: $D_{\mathrm{TV}} = \mathbb{E}_{x \sim P}\big[(1 - Q(x)/P(x))^{+}\big]$ needs only the ratio at the samples, as KL does; the real difference is smoothness.
- `dice.svg` is one seeded run (seed 7): 97 of 500 rolls differ, 0.194. The moving version rolls with `Math.random`, so its numbers vary from run to run.

## Used in / Applications

- [Trust Region Policy Optimization](../../papers/trust-region-policy-optimization/index.md)

## Topic

[Mathematics, Probability & Statistics](../../topics/mathematics/index.md)
