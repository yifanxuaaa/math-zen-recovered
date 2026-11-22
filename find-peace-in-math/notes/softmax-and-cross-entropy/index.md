---
id: "note-softmax-and-cross-entropy"
type: "note"
title: "Softmax and Cross-Entropy"
primary_topic: "machine-learning"
status: "draft"
review_status: "unreviewed"
origin: "rewritten"
source_repository: "https://github.com/yifanxuaaa/ai-study-note"
source_commit: "cbec2c6634bbab56d94af7a3fae70121d02c1f50"
source_path: "note.md"
source_lines: [3, 78]
---

# Softmax and Cross-Entropy

> A classifier ends with one score per class. Softmax turns the scores into probabilities, cross-entropy charges the surprise of the true class, and the gradient on each score is just p − y: push each score by how wrong its probability is.

## Source

[Archived original writing](../../archive/ai-study-note/note.md) · [Source at the recovered commit](https://github.com/yifanxuaaa/ai-study-note/blob/cbec2c6634bbab56d94af7a3fae70121d02c1f50/note.md#L3-L78)

## Prerequisites

- [Gradient and Level Curves](../gradient/index.md)
- [Kullback–Leibler Divergence](../kl-divergence/index.md)

## Writing

<!-- recovered:start -->
Classification is predicting a label from a fixed set: is this picture a cat, a dog or a fox? A network for it ends with one number per class, a **score** $z_i$ (also called a logit), which can be any real number. Training needs two things from the scores: probabilities, and a loss to make smaller. Softmax gives the first and cross-entropy the second, and together they give the simplest gradient there is: $p - y$.

### Scores in, probabilities out

![Three scores, cat 2, dog 1 and fox 0.1, drawn as bars from zero, become three probabilities, 0.66, 0.24 and 0.10: each score is exponentiated, then divided by the sum. The largest score gets the largest probability, and the probabilities add up to 1.](assets/softmax.svg)

Softmax makes probabilities in two moves. **Exponentiate** each score: every $e^{z_i}$ is positive, and a gap of 1 between two scores becomes a factor of $e \approx 2.72$. Then **divide by the sum**, so that the results add up to 1.

> <a id="softmax"></a>
> **Softmax:** for scores $z = (z_1, \dots, z_n)$,
>
> $$
> p_i = \operatorname{softmax}(z)_i = \frac{e^{z_i}}{\sum_{l=1}^{n} e^{z_l}}
> $$

The scores $(2, 1, 0.1)$ become the probabilities $(0.66, 0.24, 0.10)$. Drag a score or move its slider: the highest score always gets the highest probability, and no probability is ever exactly 0 or 1.

<a id="shift"></a>
**Only differences matter:** adding the same number $a$ to every score changes no probability, $\operatorname{softmax}(z + a) = \operatorname{softmax}(z)$.

Each $e^{z_i + a}$ is $e^{a} e^{z_i}$, so the factor $e^{a}$ is on the top and on the bottom, and cancels. Press +1 in the picture: the sum is multiplied by $e$, the bars on the right stay. What the scores do fix is ratios: $p_i / p_j = e^{z_i - z_j}$, so a gap in score is a ratio in probability. This is also how softmax is computed without overflow: subtract the largest score $m$ first, $\log p_i = (z_i - m) - \log \sum_l e^{z_l - m}$, and no exponential is larger than 1.

<a id="temperature"></a>
**Temperature:** dividing the scores by a temperature $T > 0$, $p = \operatorname{softmax}(z / T)$, sharpens the probabilities when $T < 1$ and flattens them when $T > 1$.

Dividing by $T$ multiplies every gap by $\frac{1}{T}$. Press Play to sweep it. As $T \to 0$ the largest score takes everything, and softmax becomes "pick the largest": it is a soft version of that hard maximum, hence the name. As $T$ grows the probabilities even out to $\frac{1}{n}$ each. For the scores of the picture:

| $T$ | $p_\text{cat}$ | $p_\text{dog}$ | $p_\text{fox}$ |
| --- | --- | --- | --- |
| 0.25 | 0.982 | 0.018 | 0.000 |
| 0.5 | 0.864 | 0.117 | 0.019 |
| 1 | 0.659 | 0.242 | 0.099 |
| 2 | 0.502 | 0.304 | 0.194 |
| 5 | 0.400 | 0.327 | 0.273 |

### Cross-entropy: the surprise of the true class

Write the label as a one-hot vector $y$: 1 at the true class $c$ and 0 elsewhere. A good model gives the true class a high probability, so the loss charges for a low one.

> <a id="cross-entropy"></a>
> **Cross-entropy loss:** for probabilities $p$ and a one-hot label $y$ with true class $c$,
>
> $$
> L = -\sum_{i=1}^{n} y_i \log p_i = -\log p_c
> $$

![The cross-entropy loss minus log p against p, the probability the model gives the true class. It is 0 at p = 1, 0.11 at p = 0.9, 0.69 at p = 0.5, 2.30 at p = 0.1 and 4.61 at p = 0.01, and it grows without bound as p goes to 0.](assets/surprise.svg)

Every term with $y_i = 0$ drops out, so only the probability of the true class counts. $-\log p_c$ is how surprised the model is by the right answer: not at all when it was sure ($p_c = 1$ costs 0), 0.69 at an even bet, 4.61 at $p_c = 0.01$, and without bound as $p_c \to 0$. Being sure and wrong is expensive.

Two readings say this is the natural loss.

- **It is the negative log-likelihood.** $p_c$ is the probability the model gave to the label that was observed. Over a dataset of independent examples the probability of all the labels is the product of these, and its negative log is the sum of the losses. Making the average cross-entropy small is making the likelihood large.
- **It is a KL divergence, plus a constant.** For any target distribution $y$, one-hot or not, the logarithm splits as on the [KL Divergence page](../kl-divergence/index.md#remarks):

  $$
  -\sum_i y_i \log p_i = H(y) + D_{KL}(y \,\Vert\, p)
  $$

  The entropy of the target, $H(y) = -\sum_i y_i \log y_i$, does not depend on the model, and it is 0 for a one-hot label. So the loss is the KL divergence from the label to the prediction, which is never negative and is 0 only at $p = y$ ([Gibbs' inequality](../kl-divergence/index.md#nonnegative)).

With a one-hot label, $p = y$ would need infinite scores: the loss comes close to 0 but never reaches it.

### Push each score by how wrong its probability is

> <a id="gradient"></a>
> **Gradient:** for $p = \operatorname{softmax}(z)$ and a one-hot label $y$, the gradient of the cross-entropy loss with respect to the scores is
>
> $$
> \frac{\partial L}{\partial z} = p - y
> $$

**Idea.** The log undoes the exp. Minus the log of a softmax is the true score taken away from the log of the total, and each piece has an easy derivative.

1. The log of a quotient is a difference, and $\log e^{z_c} = z_c$.

   $$
   L = -\log \frac{e^{z_c}}{\sum_l e^{z_l}} = -z_c + \log \sum_l e^{z_l}
   $$

2. Differentiate with respect to one score $z_j$. The first term gives $-1$ if $j$ is the true class and 0 otherwise, which is $-y_j$. The second gives $e^{z_j}$ over the sum, which is $p_j$.

   $$
   \frac{\partial L}{\partial z_j} = -y_j + \frac{e^{z_j}}{\sum_l e^{z_l}} = p_j - y_j \qquad \blacksquare
   $$

**So** a gradient step $z \leftarrow z - \eta\,(p - y)$ pulls the true score up by $\eta\,(1 - p_c)$ and pushes every other score down by $\eta\, p_j$: by exactly the probability it should not have. The pushes add up to zero, because $\sum_j p_j = \sum_j y_j = 1$, so a step never moves all the scores together, the one move softmax ignores. And each push lies between $-1$ and $1$ whatever the scores are, which makes the gradient numerically stable and easy to compute.

![A confidently wrong start: the scores of cat, dog and fox are -2, 3 and 0, and the true class is cat. The probabilities are 0.01, 0.95 and 0.05, against the target 1, 0, 0. An arrow on each score shows the push minus (p − y): cat up by 0.99, dog down by 0.95, fox down by 0.05. Below, the probability of cat over 30 gradient steps: with cross-entropy it passes 0.9 at step 9; with squared error it stays under 0.1 until step 17.](assets/push.svg)

Press Play to take steps of size $\eta = 1$ from a confidently wrong start: the scores $(-2, 3, 0)$, with cat the true class. The arrows carry the scores along. Cat's probability climbs from 0.01 past 0.9 by step 9, and the arrows shrink as the error does. Pick another true class or drag a score to start from there. The dashed curve under the picture is squared error from the same start; the next section is about it.

<details>
<summary>The same result through the softmax Jacobian</summary>

The longer route goes through the probabilities with the chain rule. First, how each probability moves with each score:

$$
\frac{\partial p_i}{\partial z_j} = p_i\,(\delta_{ij} - p_j), \qquad \delta_{ij} = \begin{cases} 1 & i = j \\ 0 & i \neq j \end{cases}
$$

Raising $z_j$ raises its own probability by $p_j(1 - p_j)$ and takes $p_i p_j$ from every other one. As a matrix this is $\operatorname{diag}(p) - p p^\top$. At the probabilities of the first picture:

|  | $z_\text{cat}$ | $z_\text{dog}$ | $z_\text{fox}$ |
| --- | --- | --- | --- |
| $p_\text{cat}$ | 0.225 | −0.160 | −0.065 |
| $p_\text{dog}$ | −0.160 | 0.184 | −0.024 |
| $p_\text{fox}$ | −0.065 | −0.024 | 0.089 |

It is symmetric, and each row adds up to 0: what one probability gains, the others lose. The loss changes with each probability by $\frac{\partial L}{\partial p_i} = -\frac{y_i}{p_i}$, so

$$
\begin{aligned}
\frac{\partial L}{\partial z_j} &= \sum_i \left(-\frac{y_i}{p_i}\right) p_i\,(\delta_{ij} - p_j) \\
&= -y_j + p_j \sum_i y_i = p_j - y_j
\end{aligned}
$$

The $\frac{1}{p_i}$ from the log cancels the $p_i$ from the softmax. That cancellation is the whole trick, and it is what squared error lacks.

</details>

### Why not squared error

Squared error, $L = \sum_i (p_i - y_i)^2$, is also 0 at $p = y$ and looks just as reasonable. Through a softmax it learns slowest exactly when the model is most wrong.

The pull on the true score is a product: how fast the loss falls as $p_c$ rises, times how fast $p_c$ rises with $z_c$. The second factor is the diagonal of the softmax Jacobian, $p_c(1 - p_c)$, and it goes to 0 as $p_c \to 0$: a probability near 0 hardly moves when its score moves. Cross-entropy's first factor, $\frac{1}{p_c}$, grows exactly as fast, and the product is the steady $1 - p_c$. Squared error's first factor stays bounded. When all the wrong probability sits on one class, its loss is $2(1 - p_c)^2$ and its slope $4(1 - p_c)$, and the two pulls are

$$
-\frac{\partial L}{\partial z_c} = \begin{cases} 1 - p_c & \text{cross-entropy} \\ 4\,p_c\,(1 - p_c)^2 & \text{squared error} \end{cases}
$$

![The pull on the true score, minus the gradient of the loss, against p, the probability of the true class. For cross-entropy it is 1 − p: largest, nearly 1, when the model is confidently wrong. For squared error it is 4p(1 − p)²: it peaks at 0.59 at p = 1/3 and falls to 0 as p goes to 0. At p = 0.01 the two pulls are 0.99 and 0.04.](assets/compare.svg)

With three classes, scores $(0, s, 0)$ and the first class true, the model grows more confident in the wrong class as $s$ grows. CE is the cross-entropy loss, SE the squared error, and each pull is $-\frac{\partial L}{\partial z_\text{true}}$. At $s = 0$ the wrong probability is split over two classes, so the SE pull is below the curve's $4p(1 - p)^2$; from $s = 4$ on nearly all of it sits on one class and the two agree:

| $s$ | $p_\text{true}$ | CE | CE pull | SE | SE pull |
| --- | --- | --- | --- | --- | --- |
| 0 | 0.3333 | 1.10 | 0.667 | 0.67 | 0.4444 |
| 2 | 0.1065 | 2.24 | 0.893 | 1.43 | 0.3044 |
| 4 | 0.0177 | 4.04 | 0.982 | 1.90 | 0.0670 |
| 6 | 0.0025 | 6.00 | 0.998 | 1.99 | 0.0098 |
| 8 | 0.0003 | 8.00 | 1.000 | 2.00 | 0.0013 |

Reading down, cross-entropy's loss keeps rising with the mistake and its pull stays near 1. Squared error's loss stops at 2, so it cannot tell a bad mistake from a terrible one, and its pull falls to a thousandth. In the [moving picture](#gradient), switch the loss to squared error: from the confidently wrong start it spends 17 steps with $p_\text{cat}$ under 0.1, while cross-entropy is past 0.9 by step 9. At the start it even pushes fox up by more than cat, 0.08 against 0.02.

Near a good answer both losses pull well. The difference is in the corner where the model is sure and wrong, the case that most needs fixing.

### Two classes: the sigmoid

With two classes only the difference of the two scores matters ([only differences matter](#shift)), so one score $s = z_1 - z_2$ is enough:

$$
p_1 = \frac{e^{z_1}}{e^{z_1} + e^{z_2}} = \frac{1}{1 + e^{-(z_1 - z_2)}} = \sigma(s)
$$

<a id="two-classes"></a>
**Two classes:** softmax over two classes is the sigmoid $\sigma$ of the score difference, cross-entropy becomes the [binary cross-entropy](../bernoulli-likelihood/index.md#remarks) for a label $t \in \{0, 1\}$, and the gradient $p - y$ becomes

$$
\begin{aligned}
L &= -\big[t \log \sigma(s) + (1 - t) \log\big(1 - \sigma(s)\big)\big] \\
\frac{\partial L}{\partial s} &= \sigma(s) - t
\end{aligned}
$$

The sigmoid is the usual last step of a network with one output that is a probability; the [Activation Functions](../activation-functions/index.md) note shows its shape. Everything above carries over: the loss is the surprise $-\log$ of the probability given to the right answer, and the score is pushed by how wrong the probability is.

### Where it is used

- [Bernoulli Likelihood and Binary Cross-Entropy, remarks](../bernoulli-likelihood/index.md#remarks): binary cross-entropy is the [two-class case](#two-classes) of this loss. Averaged over examples with the same input, it is smallest when the predicted probability is the share of labels 1.
- [Generative Adversarial Nets, the objective](../../papers/generative-adversarial-networks/index.md#objective): the discriminator is a two-class classifier, real against generated, so maximizing $V$ is minimizing its binary cross-entropy, the [two-class case](#two-classes).
- [Auto-Encoding Variational Bayes, the objective](../../papers/auto-encoding-variational-bayes/index.md#objective): with a Bernoulli decoder, the first term is minus the binary cross-entropy between $x$ and the decoder's output, one [two-class loss](#two-classes) per pixel.
- [Kullback–Leibler Divergence, remarks](../kl-divergence/index.md#remarks): the KL divergence from the data to a model is the [cross-entropy](#cross-entropy) minus the entropy of the data, so minimizing either over the model is the same.
<!-- recovered:end -->

## Items to Recheck

- Rewritten on 23 November 2026 after rule 6; the author has not reviewed it. The status is Draft, as the author set it.
- Kept from the original: the classification setting, the softmax formula, the cross-entropy loss $-\sum_i y_i \log \hat{y}_i$, the softmax derivative $\hat{y}_i(\delta_{ij} - \hat{y}_j)$, the result $\partial L / \partial z_j = \hat{y}_j - y_j$, and the closing point that this gradient is numerically stable and easy to compute.
- Notation: the probabilities are $p_i$, not $\hat{y}_i$, so that the result reads $p - y$; the true class is $c$; the original's sum index clash ($i$ used both as the bound variable and outside) is gone.
- The derivation now leads with the two-step route through $-z_c + \log \sum_l e^{z_l}$. The original route (softmax Jacobian, then the chain rule) is kept, shortened to one line of algebra, in a folded part with the Jacobian as a numbered matrix. The original had a slip in its third line ($\hat{y}_i$ where $\hat{y}_j$ was meant); the cleaned route avoids it.
- The original title question "Why cross entropy as loss function for classification?" was answered only by "numerically stable and easy to compute". Added: the surprise reading, the likelihood and KL readings (linked to the KL note), and the comparison with squared error (picture `compare.svg`, table, and the squared-error run in `push.js`). Check that the comparison is the argument the author wants.
- Added: shift invariance with the stable log-softmax, temperature with a table, and the two-class case (sigmoid and binary cross-entropy, linked to the Bernoulli note and the Activation Functions note).
- Pictures and tables come from `math-zen/tools/figures/softmax-and-cross-entropy.py`, which prints every number in the tables and in the text (the runs use step size 1). The original section referenced no images.
- Dropped: the original's empty "Supervised Learning" heading and the first-person "we".

## Used in / Applications

- [Attention Is All You Need](../../papers/attention-is-all-you-need/index.md)
- [Distributed Representations of Words and Phrases and their Compositionality](../../papers/word2vec/index.md)
- [Neural Machine Translation by Jointly Learning to Align and Translate](../../papers/neural-machine-translation-with-attention/index.md)

## Reading Series

- [From Word Vectors to Attention](../../series/from-word-vectors-to-attention/index.md)

## Topic

[Machine Learning Foundations](../../topics/machine-learning/index.md)
