---
id: "note-bernoulli-likelihood"
type: "note"
title: "Bernoulli Likelihood and Binary Cross-Entropy"
primary_topic: "mathematics"
status: "complete"
review_status: "unreviewed"
origin: "new"
---

# Bernoulli Likelihood and Binary Cross-Entropy

> The log-likelihood of a yes-or-no outcome, where its maximum is, and why.

## Prerequisites

This page has no dedicated prerequisite pages linked yet.

## Writing

<!-- recovered:start -->
### What it does and the problem it solves

A Bernoulli variable takes the value 1 with probability $y$ and the value 0 with probability $1 - y$. Suppose the outcome 1 has been observed with weight $a \geq 0$ and the outcome 0 with weight $b \geq 0$. The weights may be counts, or probabilities. The problem is to choose the $y$ that explains these observations best, by maximizing the log-likelihood

$$
h(y) = a\log y + b\log(1 - y), \qquad 0 < y < 1
$$

<a id="maximum"></a>
**Maximum:** for $a, b > 0$, the function $h$ has exactly one maximum, at

$$
y^* = \frac{a}{a + b}
$$

The best $y$ is the share of the total weight that lies on the outcome 1.

### Why the maximum is at $a/(a+b)$

The two terms pull in opposite directions. $a\log y$ increases with $y$ and falls to $-\infty$ as $y \to 0$. $b\log(1 - y)$ decreases with $y$ and falls to $-\infty$ as $y \to 1$. The maximum is where the two rates of change cancel:

$$
h'(y) = \frac{a}{y} - \frac{b}{1 - y} = 0 \iff a(1 - y) = by \iff y = \frac{a}{a + b}
$$

It is a maximum, and the only one, because $h$ is [strictly concave](../taylor-series/index.md#second-derivative-test):

$$
h''(y) = -\frac{a}{y^2} - \frac{b}{(1 - y)^2} < 0
$$

![The function h(y) for two choices of the weights. With a = 1 and b = 1 the curve is symmetric and peaks at y = 0.5. With a = 3 and b = 1 the peak moves to y = 0.75. Both curves fall to minus infinity at y = 0 and at y = 1.](assets/likelihood.svg)

### Example

A coin lands heads 3 times and tails once, so $a = 3$ and $b = 1$. The log-likelihood $3\log y + \log(1 - y)$ is largest at $y^* = \frac{3}{4}$: the maximum-likelihood estimate of the probability of heads is the observed frequency. With $a = b$ the estimate is $\frac{1}{2}$, whatever the common value of the weights.

### Remarks

**Binary cross-entropy.** For a label $t \in \{0, 1\}$ and a predicted probability $y$, the binary cross-entropy loss, the two-class case of [cross-entropy](../softmax-and-cross-entropy/index.md#two-classes), is $-[t\log y + (1 - t)\log(1 - y)]$. Averaged over examples that share the same input, it is $-h(y)$ with $a$ the share of labels 1 and $b$ the share of labels 0. Minimizing it therefore drives the prediction to $\frac{a}{a + b}$, the probability that the label is 1.

**A zero weight.** If $b = 0$, $h(y) = a\log y$ has no maximum inside $(0, 1)$. It increases all the way to $y = 1$, which is still $\frac{a}{a + b}$. The case $a = 0$ is the mirror image.

### Where it is used

- [Auto-Encoding Variational Bayes, the objective](../../papers/auto-encoding-variational-bayes/index.md#objective): with a Bernoulli decoder, the first term of the objective is minus the binary cross-entropy between $x$ and the decoder's output.
- [Generative Adversarial Nets, the objective](../../papers/generative-adversarial-networks/index.md#objective): the value function $V$ is the log-likelihood of a binary classifier that labels data as real and samples as fake.
- [Generative Adversarial Nets, Theorem 1, step 6](../../papers/generative-adversarial-networks/index.md#theorem-1-step-6): at each $x$ the integrand is $a \log y + b \log(1 - y)$ with the two densities as weights, $a = p_d(x)$ and $b = p_g(x)$. Its maximum is the optimal discriminator $\frac{p_d(x)}{p_d(x) + p_g(x)}$.
<!-- recovered:end -->

## Items to Recheck

- Newly written; the author has not reviewed this page yet.

## Used in / Applications

- [Generative Adversarial Nets](../../papers/generative-adversarial-networks/index.md)

## Topic

[Mathematics, Probability & Statistics](../../topics/mathematics/index.md)
