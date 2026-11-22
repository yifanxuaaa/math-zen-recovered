---
id: "note-batch-size"
type: "note"
title: "Small Batches and Large Batches"
primary_topic: "deep-learning"
status: "draft"
review_status: "unreviewed"
origin: "rewritten"
source_repository: "https://github.com/yifanxuaaa/ai-study-note"
source_commit: "cbec2c6634bbab56d94af7a3fae70121d02c1f50"
source_path: "note.md"
source_lines: [104, 109]
---

# Small Batches and Large Batches

> Each training step looks at a batch of examples, not all of them. The batch's gradient points the right way on average and wobbles around it; a larger batch wobbles less, but makes fewer steps per pass over the data.

## Source

[Archived original writing](../../archive/ai-study-note/note.md) · [Source at the recovered commit](https://github.com/yifanxuaaa/ai-study-note/blob/cbec2c6634bbab56d94af7a3fae70121d02c1f50/note.md#L104-L109)

## Prerequisites

- [Gradient and Level Curves](../gradient/index.md)
- [Steepest Descent](../steepest-descent/index.md)

## Writing

<!-- recovered:start -->
<a id="the-idea"></a>

### The idea

The loss of a network is an average over its $N$ training examples, $L(\theta) = \frac{1}{N} \sum_{i=1}^{N} \ell_i(\theta)$, so its [gradient](../gradient/index.md) is the average of $N$ gradients, one per example. Computing all of them for every step is slow. A **batch** of $B$ examples drawn at random gives a cheaper estimate,

$$
g = \frac{1}{B} \sum_{i \in \text{batch}} \nabla \ell_i(\theta)
$$

Each example's gradient is the true one plus that example's own opinion, $\nabla \ell_i = \nabla L + \varepsilon_i$, where the $\varepsilon_i$ average to zero over the data. Averaging $B$ of them does two things.

- **The same direction on average:** $\mathbb{E}[g] = \nabla L$.
- **Less noise:** if each $\varepsilon_i$ has variance $\sigma^2$ in every coordinate and the draws are independent, the average has variance $\frac{1}{B^2} \cdot B \sigma^2 = \frac{\sigma^2}{B}$, so its typical size is $\sigma / \sqrt{B}$. Four times the batch, half the noise.

![One step of gradient descent from a point θ on the contours of a long valley. A dark arrow is the true step −η∇f. Around its tip, 40 hollow orange circles are the steps taken with batches of one sample, scattered widely, and 40 solid orange dots are the steps taken with batches of 16, packed four times closer. Dashed circles of two standard deviations surround each cloud.](assets/average.svg)

The step $-\eta g$ from one point, forty times with a batch of one and forty times with a batch of sixteen: the clouds are centred on the true step, and the second is a quarter the size of the first.

<a id="sgd"></a>

### A noisy walk down the long valley

Take the long valley $f(x, y) = \frac{1}{2}(x^2 + 25 y^2)$, a bowl with condition number $\kappa = 25$, start at $\theta_0 = (-4, 1)$ and step $\theta \leftarrow \theta - \eta g$ with $\eta = 0.07$. A batch of $B$ samples gives $g = \nabla f + \xi$, with noise $\xi$ normal with variance $\sigma^2 / B$ in each coordinate and $\sigma = 4$. This is **stochastic gradient descent** (SGD); with the exact gradient it is plain [gradient descent](../steepest-descent/index.md#convergence-bound), which zigzags across the valley and crawls along it.

![The contours of the long valley, x from −5 to 1. From θ₀ = (−4, 1), the grey path of plain gradient descent zigzags across the valley and slides along it to the minimum. The orange path with batches of 16 follows it with a little jitter and ends near the minimum; the faint orange path with batches of 1 scatters widely around the bottom. Two dashed orange ellipses around the minimum, a large one for B = 1 and a small one for B = 16, show where each settles.](assets/sgd.svg)

Press Play, and move $B$ from 1 to 256. The random draws are the same for every $B$, only scaled by $1/\sqrt{B}$, so the path does not change its character, only its jitter. The two budgets are the two ways to compare batch sizes: the same number of updates, or the same data.

<a id="where-it-settles"></a>
**Where it settles:** far from the bottom the gradient is large, $\lVert \nabla f(\theta_0) \rVert \approx 25$ against noise of typical size $\sigma/\sqrt{B} \le 4$ in each coordinate, and every batch size goes downhill. Near the bottom $\nabla f$ goes to zero but the noise does not, so the point never stops; it settles into a cloud. Along a direction of curvature $\lambda$ an update is $c \leftarrow (1 - \eta \lambda)\, c - \eta \xi$: the position shrinks and fresh noise is added. The noise of every earlier update is still there, shrunk once per update since, so the variances add up as a geometric series,

$$
\operatorname{Var}(c) = \frac{\eta^2 \sigma^2}{B} \left( 1 + q + q^2 + \cdots \right) = \frac{\eta^2 \sigma^2}{B\, (1 - q)}, \qquad q = (1 - \eta \lambda)^2
$$

In the valley that is a spread of $0.76/\sqrt{B}$ along it and $0.42/\sqrt{B}$ across it (the dashed ellipses are twice that), and an average loss of $2.53/B$ once settled. Only a larger batch or a smaller step shrinks the cloud.

<a id="trade-offs"></a>

### Three trade-offs

1. **Time per update.** A GPU computes the examples of a batch in parallel, so up to the size where the hardware is full, a batch of 64 takes about as long as a batch of 1; beyond it, the time grows in proportion to $B$. This is a fact about hardware, measured in practice, not a result of the math: where the bend comes depends on the device and the model.
2. **Updates per epoch.** One pass over the data, an **epoch**, has $N / B$ updates. While the time per update is flat, an epoch takes time in proportion to $N/B$: larger batches finish an epoch faster, but they also make fewer updates in it.
3. **Noise per update.** $\sigma / \sqrt{B}$: smaller batches are noisier, and settle in a wider cloud.

Which batch wins depends on what is held fixed. The table is the long valley with $N = 1024$ samples, starting from the loss $f(\theta_0) = 20.5$. The losses are averages over the noise, from the exact formula behind the series above (checked against 2000 simulated runs).

| $B$ | Noise<br>$\sigma/\sqrt{B}$ | Updates<br>per epoch | Loss after<br>one epoch | Loss after<br>100 updates |
| ---: | ---: | ---: | ---: | ---: |
| 1 | 4 | 1024 | 2.53 | 2.53 |
| 4 | 2 | 256 | 0.63 | 0.63 |
| 16 | 1 | 64 | **0.16** | 0.16 |
| 64 | 0.5 | 16 | 0.83 | 0.040 |
| 256 | 0.25 | 4 | 5.7 | 0.0099 |
| 1024 (all) | 0 | 1 | 14.0 | 0.000004 |

- **The same number of updates**, which is the same time while an update costs the same: only the noise differs, and the larger batch always ends lower. Read down the last column.
- **The same data**, one epoch: a small batch spends its many updates on noise, and a large batch has too few updates to get down the valley. Here $B = 16$ is best.

In practice the step size is raised with the batch: Goyal et al. (2017) multiply $\eta$ by $k$ when the batch grows by $k$, with a warm-up, and trained on ImageNet with batches of 8192. Measurements across many models (Shallue et al., 2019) find that a larger batch cuts the number of steps almost in proportion up to some size, and buys little beyond it. The long valley cannot show this: its step must stay below $2/25 = 0.08$, or the walk blows up across the valley.

<a id="generalization"></a>

### Small batches and generalization

The original note said that small batches converge better and are less likely to get stuck in a sharp local minimum. Two different things are behind it.

- **Noise moves the point off flat places.** Plain gradient descent started exactly on the ridge of a saddle stays at the saddle; any noise knocks it off, and the curvature does the rest ([why the ball leaves a saddle](../local-minima-and-saddle-points/index.md#remarks)).
- **Sharp minima cost a noisy walk more.** By the series above, the settled loss along a direction of curvature $\lambda$ is $\frac{1}{2} \lambda \operatorname{Var}(c) = \frac{\eta \sigma^2}{2B\, (2 - \eta \lambda)}$, which grows without bound as $\lambda$ nears $2/\eta$. In the valley the sharp direction holds $2.24/B$ of the $2.53/B$. A noisy walk cannot sit quietly at the bottom of a very sharp minimum, and the smaller the batch, the more it pays there.

That is a hint, not a theorem. That small batches find flatter minima that do better on test data is an observation: Keskar et al. (2017) saw large batches end in sharper minima and generalize worse. Later work closed much of that gap by training large batches for longer and tuning the step size (Hoffer et al., 2017; Goyal et al., 2017), and showed that sharpness can be changed by rescaling a network's weights without changing what it computes (Dinh et al., 2017). The long valley has one minimum, so it cannot show any of this.

### Where it is used

Few pages build on it so far.

- [Gradient Descent with Momentum, momentum and noise](../momentum/index.md#noise): averaging past gradients also averages their noise, like a larger batch.
- [Adam: A Method for Stochastic Optimization](../../papers/adam/index.md): its objective is stochastic; each step sees the gradient of a random batch, the $g$ of this note.
<!-- recovered:end -->

## Items to Recheck

- Rewritten (23 November) in the intuitive register of rule 6; the author has not reviewed it. The heading "Batch Normalization" of the source is dropped: the text was about batch size, and normalization was an empty heading.
- Kept from the original, made precise: the three points. "Calculation speed per batch" is now "Time per update", said as a fact of hardware from practice. "Training speed per epoch" is now $N/B$ updates per epoch, with the caveat that a faster epoch also has fewer updates; the table shows that per epoch a middle batch wins in the valley. "Convergence" is now the noise $\sigma/\sqrt{B}$ and the settled cloud; the original claim that small batches are less likely to stay in a sharp local minimum is reported as an observation from practice (Keskar et al.), with the counter-evidence, plus the one-line hint from the settled loss.
- The noise model is a model: Gaussian, the same variance in every coordinate, independent of $\theta$ and between examples, drawn with replacement. Real per-example gradients are none of these exactly.
- Notation: $N$ examples, $B$ batch size, $\sigma$ per-example noise, $\eta$ step size, $\theta$ parameters, as in the Training series.
- Citations to check: Goyal et al. 2017, "Accurate, Large Minibatch SGD: Training ImageNet in 1 Hour"; Shallue et al. 2019, "Measuring the Effects of Data Parallelism on Neural Network Training" (JMLR); Keskar et al. 2017, "On Large-Batch Training for Deep Learning: Generalization Gap and Sharp Minima" (ICLR); Hoffer, Hubara and Soudry 2017, "Train longer, generalize better" (NeurIPS); Dinh et al. 2017, "Sharp Minima Can Generalize for Deep Nets" (ICML).
- Pictures, drawn by `math-zen/tools/figures/batch-size.py`, which also prints the table (exact expectations, checked by simulation): `average.svg` and `sgd.svg`, with the moving version `sgd.js` (Play, a batch-size slider from 1 to 256, two budgets). Both use the same random numbers (mulberry32, seed 7).
- Questions for the author: is $N = 1024$ a good size for the toy epoch? Should the "time per update" point get a measured curve from a real GPU instead of a sentence?

## Used in / Applications

- [Adam: A Method for Stochastic Optimization](../../papers/adam/index.md)

## Topic

[Deep Learning Foundations](../../topics/deep-learning/index.md)
