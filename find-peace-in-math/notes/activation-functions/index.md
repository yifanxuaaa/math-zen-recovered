---
id: "note-activation-functions"
type: "note"
title: "Activation Functions"
primary_topic: "deep-learning"
status: "draft"
review_status: "unreviewed"
origin: "rewritten"
source_repository: "https://github.com/yifanxuaaa/ai-study-note"
source_commit: "cbec2c6634bbab56d94af7a3fae70121d02c1f50"
source_path: "note.md"
source_lines: [280, 389]
---

# Activation Functions

> Sigmoid, tanh and ReLU side by side: three ways to bend a weighted sum, and what each one does to a gradient on its way back.

## Source

[Archived original writing](../../archive/ai-study-note/note.md) · [Source at the recovered commit](https://github.com/yifanxuaaa/ai-study-note/blob/cbec2c6634bbab56d94af7a3fae70121d02c1f50/note.md#L280-L389)

## Prerequisites

- [Gradient and Level Curves](../gradient/index.md)
- [Taylor Series](../taylor-series/index.md)

## Writing

<!-- recovered:start -->
### The idea

A unit of a neural network adds up its inputs with weights, $z = w^\top x + b$, and passes the sum through a fixed function $\varphi$, the **activation function**. Without that bend a network is no more than a line: a stack of linear layers is one linear map. Three bends are classic: the sigmoid $\sigma$, tanh and ReLU.

![Top panel: the sigmoid, an S-curve from 0 to 1 that crosses one half at x = 0; tanh, a steeper S-curve from −1 to 1 through the origin; and ReLU, zero for negative x and the line y = x for positive x. Bottom panel: their slopes. The slope of the sigmoid is a low bump that peaks at one quarter at 0; the slope of tanh is a taller bump that peaks at 1; the slope of ReLU is 0 for negative x and 1 for positive x. Both bumps fall to almost 0 by x = ±4.](assets/curves.svg)

How well a network trains depends mostly on the lower panel, the slopes. Move the point along $x$: the sigmoid is never steeper than $\frac14$, tanh reaches $1$ at $0$, and ReLU's slope is exactly $1$ on the right and exactly $0$ on the left. Far from $0$ both S-curves go flat.

### Why the slope matters

Training needs the [gradient](../gradient/index.md) of the loss $L$ with respect to every weight, and backpropagation finds it by the chain rule, from the output back towards the input. Take one unit per layer, $a_k = \varphi(z_k)$ and $z_{k+1} = w_{k+1} a_k$. Going back through a layer multiplies the gradient by that layer's slope, then by its weight:

$$
\frac{\partial L}{\partial z_1} = \varphi'(z_1)\, w_2\, \varphi'(z_2)\, w_3 \cdots w_n\, \varphi'(z_n)\, \frac{\partial L}{\partial a_n}
$$

The gradient that reaches the first layer is a product with one slope per layer. Wide layers turn the numbers into matrices, but the slopes still multiply in, layer after layer.

<a id="vanishing-gradient"></a>
**Vanishing gradient:** a sigmoid's slope is at most $\frac14$, so with weights no larger than $1$, ten sigmoid layers scale the gradient by at most

$$
\left(\tfrac14\right)^{10} \approx 9.5 \times 10^{-7}
$$

The first layers then hardly learn, however long training runs.

![Three bar charts on a log scale from 1 down to 10 to the minus 8, one for each function, for a network of 10 layers. Each bar is the size of the gradient that a layer passes down, relative to the one at the output. For the sigmoid the bars fall steadily from the output to the input, to 6 times 10 to the minus 7 at layer 1. For tanh they stay near 1 and reach 0.3 at layer 1. For ReLU they stay near 1, 0.9 at layer 1.](assets/depth.svg)

The picture computes this in a real network: 96 units per layer, random weights at the usual scale for each function (variance $1/96$ for sigmoid and tanh, $2/96$ for ReLU), one random input. Each bar is the size of the gradient that a layer passes down, relative to the one that arrived at the output, and the dots under it are eight of the layer's units, filled by their slope. Through 10 sigmoid layers the gradient falls to $6 \times 10^{-7}$ of its size, about $0.24$ per layer; through 20, to $2 \times 10^{-13}$. Through tanh it keeps $0.34$, because the units sit near $0$ where the slope is close to $1$. Through ReLU it keeps $0.9$, even though about half of each layer's units pass nothing back. Press Play to send the gradient back one layer at a time.

### Sigmoid

$$
\sigma(x) = \frac{1}{1 + e^{-x}}
$$

The sigmoid squeezes any number into $(0, 1)$, so its output reads as a probability: the probability of class $1$ in a classifier trained with [binary cross-entropy](../bernoulli-likelihood/index.md#remarks), or, the same thing, [softmax over two classes](../softmax-and-cross-entropy/index.md#two-classes).

<a id="sigmoid-slope"></a>
**Sigmoid slope:** the slope is the output times one minus the output, and so at most $\frac14$:

$$
\sigma'(x) = \frac{e^{-x}}{(1 + e^{-x})^2} = \sigma(x)\big(1 - \sigma(x)\big) \leq \tfrac14
$$

The middle step is $1 - \sigma(x) = \frac{e^{-x}}{1 + e^{-x}}$. The bound holds because two numbers that add up to $1$ have a product of at most $\frac14$, reached when both are $\frac12$: the slope peaks where the curve crosses one half, at $x = 0$.

Two more weak points. **It saturates:** for $|x| > 5$ the slope is below $0.007$, and a unit pushed out there passes almost nothing back. **It is not centred at zero:** its outputs are all positive, so the gradients of the weights going into the next unit, $\frac{\partial L}{\partial w_i} = \delta\, a_i$, all have the sign of that unit's $\delta$. Those weights can only all grow or all shrink in one step, and training zig-zags towards a mix of the two.

### Tanh

<a id="tanh-from-sigmoid"></a>
**Tanh from the sigmoid:** tanh is the sigmoid run twice as fast, $\sigma(2x)$, then stretched from $(0, 1)$ to $(-1, 1)$:

$$
\tanh x = \frac{e^x - e^{-x}}{e^x + e^{-x}} = 2\sigma(2x) - 1
$$

To see the second form, write $2\sigma(2x) - 1 = \frac{1 - e^{-2x}}{1 + e^{-2x}}$ and multiply above and below by $e^x$. Differentiating it, by the [sigmoid slope](#sigmoid-slope):

$$
\tanh'(x) = 4\,\sigma'(2x) = 1 - \tanh^2 x
$$

At $0$ that is $4 \cdot \frac14 = 1$: by [Taylor's formula](../taylor-series/index.md) at degree $1$, $\tanh x \approx x$ near $0$ while $\sigma(x) \approx \frac12 + \frac{x}{4}$. A tanh unit near $0$ passes values and gradients through almost unchanged, and its outputs are centred at zero.

The tails are another matter. Far from $0$, $\tanh'(x) \approx 4e^{-2|x|}$ while $\sigma'(x) \approx e^{-|x|}$, so tanh goes flat faster:

| $x$ | $\sigma'(x)$ | $\tanh'(x)$ |
| --- | --- | --- |
| $0$ | $0.25$ | $1$ |
| $\pm 1$ | $0.197$ | $0.420$ |
| $\pm 2$ | $0.105$ | $0.071$ |
| $\pm 5$ | $0.0067$ | $0.00018$ |
| $\pm 10$ | $4.5 \times 10^{-5}$ | $8.2 \times 10^{-9}$ |

Beyond $|x| \approx 1.66$ tanh is the flatter of the two. So tanh beats the sigmoid while its units stay near $0$, which its centred outputs help with, and a saturated tanh unit is worse off than a saturated sigmoid.

### ReLU

$$
\mathrm{ReLU}(x) = \max(0, x)
$$

<a id="relu-slope"></a>
**ReLU slope:** exactly $1$ on the right of $0$ and exactly $0$ on the left (at $0$ itself libraries take $0$):

$$
\mathrm{ReLU}'(x) = \begin{cases} 1 & x > 0 \\ 0 & x < 0 \end{cases}
$$

Through units that are on, the product of slopes is $1 \cdot 1 \cdots 1$: the gradient passes whole however deep the network, and nothing saturates on the right. A unit whose input is negative passes nothing. For one input that is normal: about half the units are off (the hollow dots in the picture above), the gradient flows through the others, and which units are off changes from one input to the next.

<a id="dead-unit"></a>
**Dead unit:** a ReLU unit whose input is negative for every example gets a zero gradient on every example, so its weights never change again. One large step of training, or a large negative bias, can push a unit there. Leaky ReLU keeps a slope of $0.01$ on the left so that no unit is ever completely off.

<a id="piecewise-linear"></a>
**Piecewise linear:** a network of ReLUs computes a piecewise-linear function, since each unit is a line with one kink and sums and compositions of such functions are again piecewise linear. In one variable, any piecewise-linear function on $[x_0, x_m]$ with kinks at $x_1 < \dots < x_{m-1}$ is a constant plus $m$ units:

$$
g(x) = g(x_0) + \sum_{i=0}^{m-1} c_i\, \mathrm{ReLU}(x - x_i)
$$

where $c_0$ is the slope of the first piece and each later $c_i$ is how much the slope changes at $x_i$.

![The curve sin(x + 1) on −π to π, dashed, and a sum of 8 ReLU units that follows it with 8 straight pieces through points of the curve. Under the plot each unit is drawn as a small hinge at its kink, rising for a positive weight and falling for a negative one.](assets/hinges.svg)

To follow a curve, join points of it by straight pieces: one unit per piece. Press Play to add the units one at a time; each new one splits the widest piece at its middle. With $2$, $4$, $8$ and $16$ units the largest error is $0.61$, $0.29$, $0.075$ and $0.019$. Once the pieces are short, halving them cuts the error by about four, because a chord strays from a smooth curve by an amount that grows like the square of its length. Any continuous curve on an interval can be followed as closely as one likes in this way: this is the idea behind the universal approximation theorem, in one variable.

### Side by side

Leaky ReLU and GELU, two common variants of ReLU, are added for comparison; $\Phi$ and $\varphi$ are the distribution function and the density of the standard normal distribution.

| | sigmoid | tanh | ReLU | leaky ReLU | GELU |
| --- | --- | --- | --- | --- | --- |
| Formula | $\frac{1}{1 + e^{-x}}$ | $2\sigma(2x) - 1$ | $\max(0, x)$ | $\max(0.01x, x)$ | $x\, \Phi(x)$ |
| Range | $(0, 1)$ | $(-1, 1)$ | $[0, \infty)$ | $(-\infty, \infty)$ | $[-0.17, \infty)$ |
| Derivative | $\sigma(1 - \sigma)$ | $1 - \tanh^2$ | $0$ or $1$ | $0.01$ or $1$ | $\Phi(x) + x\, \varphi(x)$ |
| Largest slope | $\frac14$ at $0$ | $1$ at $0$ | $1$ for $x > 0$ | $1$ for $x > 0$ | $1.13$ at $x \approx 1.41$ |
| Slope at $-3$ and $3$ | $0.045$, $0.045$ | $0.0099$, $0.0099$ | $0$, $1$ | $0.01$, $1$ | $-0.012$, $1.01$ |
| Centred at zero | no | yes | no | no | no |
| Saturates | both sides | both sides | no | no | on the left |
| Dead units | no | no | yes | no | no |
| Cost | an exponential | an exponential | a comparison | a comparison | an error function |
| Used today | yes-or-no outputs, LSTM gates | LSTM states | most networks | GAN discriminators | Transformers |

The sigmoid survives where a number must be a probability or a share: the output of a yes-or-no classifier, and the gates of LSTM and GRU cells, which let through a fraction between $0$ and $1$ of what passes them. Tanh holds the state of those cells. ReLU has been the default in convolutional and fully connected networks since the early 2010s: it is the cheapest of all, and deep stacks of it still train. Leaky ReLU is common in GAN discriminators, and GELU, a smooth ReLU, in Transformers such as BERT and GPT.

### Where it is used

- [Generative Adversarial Nets, Problems and limitations](../../papers/generative-adversarial-networks/index.md#problems-and-limitations): the discriminator ends in a sigmoid, $D = \sigma(s)$. When it rejects the generator's samples with confidence, $\sigma(s) \approx 0$, and the generator's loss $\log(1 - \sigma(s))$ has slope $-\sigma(s) \approx 0$ in $s$; the paper switches to $\log \sigma(s)$, whose slope $1 - \sigma(s)$ is close to $1$ there.
- [Softmax and Cross-Entropy, two classes](../softmax-and-cross-entropy/index.md#two-classes): with two classes, softmax is the sigmoid of the difference of the two scores, the usual last step of a network whose one output is a probability.
<!-- recovered:end -->

## Items to Recheck

- Written on 23 November 2026 as one page that compares the three functions, replacing the separate drafts `notes/sigmoid`, `notes/tanh` and `notes/relu` (left as they were). The author has not reviewed it.
- Kept from the originals: the sigmoid and its derivative $\sigma(1 - \sigma)$ (now with the bound $\frac14$ and why); the author's tanh derivations, $\tanh x = 2\sigma(2x) - 1 = \frac{e^x - e^{-x}}{e^x + e^{-x}}$ and $\tanh' = 4\sigma'(2x)$ (now also written $1 - \tanh^2$); the table comparing the two derivatives; "tanh is (slightly) better than sigmoid"; the vanishing gradient; ReLU's formula.
- Corrected: the derivative table. Recomputed by `tools/figures/activation-functions.py`, $\tanh'(\pm 1)$ is $0.420$ (the original had $0.240$), $\tanh'(\pm 5)$ is $0.00018$ (had $0.0018$) and $\tanh'(\pm 10)$ is $8.2 \times 10^{-9}$ (had $0.000004$). The sigmoid column was right.
- Changed: the original said tanh's derivative ranges over $[0, 1]$ against $[0, 0.25]$ for the sigmoid, and that tanh "has a worse gradient vanishing problem". Both stay, made precise: tanh is four times as steep at $0$, but beyond $|x| \approx 1.66$ it is the flatter of the two.
- Dropped from "Issue of sigmoid and tanh": "sensitive to weight initialization" (the depth picture shows the scale of the weights instead, without the claim), and "less sparse activation, which might lead to overfitting" (the sparsity of ReLU is mentioned; the overfitting claim is not made). "Computational complexity" became the Cost row of the table.
- New, not in the originals: why the slope matters (the product of slopes), the depth and hinges pictures, dead units, leaky ReLU and GELU, the piecewise-linear fact and the comparison table. The table's "Used today" row and the remark on universal approximation are general knowledge, not from the author.
- The hinges picture follows sin(x + 1), not sin x: for sin x on [−π, π] the first kinks (at 0 and at the two ends) all get weight 0, so the first units would change nothing on screen.
- The depth picture is a real computation with seeded random numbers; the same network is computed by the figure script for the plain picture. The numbers quoted in the text (6 × 10⁻⁷, 0.34, 0.9, 2 × 10⁻¹³) come from it.

## Used in / Applications

- [Generative Adversarial Nets](../../papers/generative-adversarial-networks/index.md)
- [Distributed Representations of Words and Phrases and their Compositionality](../../papers/word2vec/index.md)
- [Neural Machine Translation by Jointly Learning to Align and Translate](../../papers/neural-machine-translation-with-attention/index.md)
- [Variational Inference with Normalizing Flows](../../papers/variational-inference-with-normalizing-flows/index.md)
- [Spatial Transformer Networks](../../papers/spatial-transformer-networks/index.md)
- [Understanding disentangling in β-VAE](../../papers/understanding-disentangling-in-beta-vae/index.md)

## Topic

[Deep Learning Foundations](../../topics/deep-learning/index.md)
