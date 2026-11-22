---
id: "paper-generative-adversarial-networks"
type: "paper"
title: "Generative Adversarial Nets"
primary_topic: "generative-models"
status: "complete"
review_status: "unreviewed"
origin: "rewritten"
source_repository: "https://github.com/yifanxuaaa/ai-study-note"
source_commit: "cbec2c6634bbab56d94af7a3fae70121d02c1f50"
source_path: "papers/generative/generative-paper.md"
source_lines: [3, 137]
paper_url: "https://arxiv.org/abs/1406.2661"
tags: ["Adversarial", "Minimax game", "Deep fake"]
paper_authors: ["Ian J. Goodfellow", "Jean Pouget-Abadie", "Mehdi Mirza", "Bing Xu", "David Warde-Farley", "Sherjil Ozair", "Aaron Courville", "Yoshua Bengio"]
---

# Generative Adversarial Nets

> Two networks are trained against each other: a generator that makes samples, and a discriminator that tells them from real data. The paper shows that this game has one solution, in which the generator reproduces the data distribution.

## Source

[Archived original writing](../../archive/ai-study-note/papers/generative/generative-paper.md) · [Source at the recovered commit](https://github.com/yifanxuaaa/ai-study-note/blob/cbec2c6634bbab56d94af7a3fae70121d02c1f50/papers/generative/generative-paper.md#L3-L137)

[Original paper](https://arxiv.org/abs/1406.2661) · [Archived paper PDF](../../archive/ai-study-note/papers/generative/Generative%20Adversarial%20Nets.pdf)

## Prerequisites

- [Kullback–Leibler Divergence](../../notes/kl-divergence/index.md)
- [Jensen–Shannon Divergence](../../notes/jensen-shannon-divergence/index.md)
- [Bernoulli Likelihood and Binary Cross-Entropy](../../notes/bernoulli-likelihood/index.md)
- [Lagrange Multipliers](../../notes/lagrange-multipliers/index.md)

## Writing

<!-- recovered:start -->
### What it does

The basic idea behind GANs is very simple. One model tries to generate images that look as real as possible, while another checks whether those images are real. The two are trained by competing against each other.

![Red Claude, the generator, paints a fake picture. Blue Claude, the discriminator, inspects it and says how sure it is that the picture is fake. Between them are Red's fake and a real picture, and one score that Blue pushes up and Red pulls down.](assets/duel.svg)

Red Claude is the first model, the generator. Blue Claude is the second, the discriminator. Press Play: they take turns.

- **Blue's turn:** Blue studies real pictures and Red's fakes, and gets better at telling them apart.
- **Red's turn:** Red changes how it paints, so that Blue is less sure.

They fight over one score. Blue is trained to push it up and Red to pull it down, which makes the training a minimax game. Both get better along the way, and the game is even only when Red's fakes cannot be told from real pictures. Then the best Blue can say is 50%.

**What was new.** Earlier generative models were trained by maximum likelihood. That needs a formula for how probable the model makes each data point, or at least a bound on it as in [Auto-Encoding Variational Bayes](../auto-encoding-variational-bayes/index.md), and this limits which models can be used. The paper drops the requirement. The generator learns only from the discriminator's verdicts (adversarial training), and its distribution is never written down: training uses nothing but samples (an implicit density).

### What I think

GANs don't get used much these days. But this is the pioneering work that led generative models out of the Stone Age, so its underlying logic deserves a proper refresher.

If all you want to know is what a GAN is, you can pretty much stop here. There isn't anything terribly complicated about the basic idea. When I first read the paper, my reaction was: isn't this just two models playing a minimax game?

On my second read, the sections on the global minimum and on the convergence of the algorithm gave me a much deeper understanding of the issues around sampling distributions in GANs, and of why GANs ultimately became a relic of a bygone era.

One frustration: the proof of the global minimum does not spell out its steps, as if the authors assumed that readers and reviewers know all these theorems by heart. [Why it works](#why-it-works) fills them in, including the Lagrange multipliers and the Bernoulli log-likelihood it leans on.

### The method

**Setup:**

- $p_d(x)$: the distribution of the real data.
- $p_z(z)$: a fixed, simple prior over the noise $z$.
- $G(z)$: the generator network. It maps noise $z$ to a sample $x$. The distribution of $G(z)$ for $z \sim p_z$ is written $p_g$.
- $D(x)$: the discriminator network. It outputs a number in $(0, 1)$, the probability that $x$ is real rather than generated.

<a id="objective"></a>
**Objective:** the two networks play a minimax game over one value function $V$, the score that Red and Blue fight over in [the opening](#what-it-does),

$$ \min_{G} \max_{D} V(D, G) = E_{x \sim p_{d}}[\log D(x)] + E_{z \sim p_z}[\log (1 - D(G(z)))] $$

- **The discriminator maximizes $V$.** The first term is large when $D(x)$ is close to 1 on real data, the second when $D(G(z))$ is close to 0 on generated samples. $V$ is the [log-likelihood of a binary classifier](../../notes/bernoulli-likelihood/index.md) that labels data as real and samples as fake, so maximizing $V$ is minimizing the binary cross-entropy.
- **The generator minimizes $V$.** Only the second term depends on $G$. It is small when $D(G(z))$ is close to 1, that is, when the discriminator takes generated samples for real.

<a id="algorithm"></a>
**Algorithm:** both networks are trained by minibatch stochastic gradient steps, in alternation. Each iteration has two parts.

First, $k$ times: draw $m$ noise samples $z_i$ and $m$ data samples $x_i$, and update the discriminator's parameters $\theta_d$ by [ascending](../../notes/gradient/index.md#steepest-ascent)

$$ \nabla_{\theta_d} \frac{1}{m}\sum_{i=1}^{m}\left[\log D(x_i) + \log(1 - D(G(z_i)))\right] $$

Then, once: draw $m$ new noise samples and update the generator's parameters $\theta_g$ by [descending](../../notes/gradient/index.md#steepest-ascent)

$$ \nabla_{\theta_g} \frac{1}{m}\sum_{i=1}^{m}\log(1 - D(G(z_i))) $$

The paper uses $k = 1$. The discriminator is not trained to its optimum inside the loop: that would be too expensive, and on a finite data set it would overfit. Alternating keeps $D$ near its optimum as long as $G$ changes slowly.

### Why it works

The claim is that the game has exactly one solution, $p_g = p_d$: the generator reproduces the data distribution. The proof has two steps. Find the best discriminator for a fixed generator, then see what the generator minimizes against it. Both results treat $D$ and $p_g$ as free functions; they say nothing about what a particular network can represent.

> <a id="theorem-1"></a>
> **Theorem 1: optimal discriminator.** For any generator $G$, the value $V(D, G)$ is maximized by the discriminator
>
> $$
> D_G^*(x) = \frac{p_{d}(x)}{p_{d}(x) + p_g(x)}
> $$

**Idea.** Write $V$ as a single integral over $x$. The discriminator may choose its value at every $x$ separately, so the integral is maximized by maximizing the integrand at each $x$.

**Steps 1 to 4: write $V$ as one integral over $x$.**

1. Start from the [objective](#objective).

   $$
   V(D, G) = E_{x \sim p_{d}}[\log D(x)] + E_{z \sim p_z}[\log (1 - D(G(z)))]
   $$

2. Write each expectation as an integral.

   $$
   = \textcolor{#2d6a4f}{\int_x p_{d}(x)} \log D(x)\, \textcolor{#2d6a4f}{dx} + \textcolor{#2d6a4f}{\int_z p_z(z)} \log (1 - D(G(z)))\, \textcolor{#2d6a4f}{dz}
   $$

3. [Change the variable](../../notes/change-of-variables/index.md#expectations) from $z$ to $x = G(z)$. By definition, $p_g$ is the density of the samples $G(z)$ when $z \sim p_z$, so averaging a function of $G(z)$ over $z$ is averaging that function over $x \sim p_g$.

   $$
   = \int_x p_{d}(x) \log D(x)\, dx + \textcolor{#2d6a4f}{\int_x p_{g}(x)} \log (1 - D(\textcolor{#2d6a4f}{x}))\, \textcolor{#2d6a4f}{dx}
   $$

4. Both integrals are over $x$, so join them.

   $$
   = \int_x \big( p_{d}(x) \log D(x) + p_{g}(x) \log (1 - D(x)) \big)\, dx
   $$

**Steps 5 to 10: maximize the integrand at each $x$.**

5. Move the maximum inside the integral. $D$ may take any value at each $x$, whatever its values at the other $x$, so the integral is largest when the integrand is largest at every $x$.

   $$
   \max_{D} V(D, G) = \int_x \textcolor{#2d6a4f}{\max_{D(x)}} \big( p_{d}(x) \log D(x) + p_{g}(x) \log (1 - D(x)) \big)\, dx
   $$

6. Now look at a single $x$. The generator is fixed, so $p_d(x)$ and $p_g(x)$ are two fixed numbers there, and the only unknown is the number $D(x)$ between 0 and 1. Name the three numbers $a = p_d(x)$, $b = p_g(x)$ and $y = D(x)$. The integrand becomes a function of the one variable $y$, a [Bernoulli log-likelihood](../../notes/bernoulli-likelihood/index.md#maximum).

   $$
   \underbrace{p_{d}(x)}_{a} \log \underbrace{D(x)}_{y} + \underbrace{p_{g}(x)}_{b} \log (1 - \underbrace{D(x)}_{y}) = \textcolor{#2d6a4f}{a\log y + b\log(1-y)} = h(y), \qquad 0 < y < 1
   $$

7. Differentiate with respect to $y$.

   $$
   h'(y) = \frac{a}{y} - \frac{b}{1-y}
   $$

8. Set the derivative to zero and solve for $y$, at an $x$ where $a + b > 0$. Call the solution $y^*$. (Where $a = b = 0$ the integrand is zero whatever $D(x)$ is, so those $x$ do not matter.)

   $$
   \begin{aligned}
   \frac{a}{y} = \frac{b}{1-y} &\implies a(1 - y) = by \\
   &\implies a = (a + b)\,y \implies \textcolor{#2d6a4f}{y^* = \frac{a}{a+b}}
   \end{aligned}
   $$

9. Check that $y^*$ is the maximum of $h$ and not a minimum. The second derivative is negative for every $y$ between 0 and 1, so $h$ is concave and [its one stationary point is its maximum](../../notes/taylor-series/index.md#second-derivative-test).

   $$
   h''(y) = -\frac{a}{y^2} - \frac{b}{(1-y)^2} < 0 \implies \max_{0 < y < 1} h(y) = h(\textcolor{#2d6a4f}{y^*})
   $$

10. Undo the renaming of [step 6](#theorem-1-step-6): $y$ stood for $D(x)$, $a$ for $p_d(x)$ and $b$ for $p_g(x)$. So the value of $D(x)$ that maximizes the integrand is $y^*$, written with the original names.

    $$
    D_G^*(x) = \textcolor{#2d6a4f}{y^*} = \frac{a}{a+b} = \frac{p_{d}(x)}{p_{d}(x) + p_g(x)} \qquad \blacksquare
    $$

**So.** The best discriminator reports, at each $x$, the share of the density that comes from the data. Where $p_g = p_d$ it answers $\frac{1}{2}$: it can no longer tell the two apart. This is Blue's 50% from [the opening](#what-it-does).

> <a id="theorem-2"></a>
> **Theorem 2: global optimum.** Against the [optimal discriminator $D^*$](#theorem-1), the smallest value the generator can reach is
>
> $$
> \min_{G} V(D^*, G) = -2\log 2
> $$
>
> and it is reached exactly when $p_g = p_d$.

**Idea.** Put $D^*$ into the objective, so that only the two distributions are left. Each term then compares $p_d$ or $p_g$ with their sum. Half of that sum is itself a distribution, the mixture $m$, and the two terms become divergences from $p_d$ and from $p_g$ to $m$. Such a divergence is zero only between equal distributions.

1. Put the optimal discriminator into the objective. By [Theorem 1](#theorem-1), $D^* = \frac{p_d}{p_d + p_g}$, so $1 - D^* = \frac{p_g}{p_d + p_g}$. The second expectation is over $x \sim p_g$, as in [step 3 of Theorem 1](#theorem-1-step-3).

   $$
   V(D^*, G) = E_{x \sim p_{d}}\left[\log \textcolor{#2d6a4f}{\frac{p_{d}(x)}{p_{d}(x) + p_g(x)}}\right] + E_{x \sim p_{g}}\left[\log \textcolor{#2d6a4f}{\frac{p_g(x)}{p_{d}(x) + p_g(x)}}\right]
   $$

2. Name the mixture $m(x) = \frac{p_d(x) + p_g(x)}{2}$. It is a distribution: it is never negative and it integrates to 1. Replace each sum $p_d + p_g$ by $2m$.

   $$
   = E_{x \sim p_{d}}\left[\log \frac{p_{d}(x)}{\textcolor{#2d6a4f}{2m(x)}}\right] + E_{x \sim p_{g}}\left[\log \frac{p_g(x)}{\textcolor{#2d6a4f}{2m(x)}}\right]
   $$

3. Split each logarithm, $\log \frac{p}{2m} = \log \frac{p}{m} - \log 2$. The constant $-\log 2$ comes out of each expectation.

   $$
   = \textcolor{#2d6a4f}{-2\log 2} + E_{x \sim p_{d}}\left[\log \frac{p_{d}(x)}{m(x)}\right] + E_{x \sim p_{g}}\left[\log \frac{p_g(x)}{m(x)}\right]
   $$

4. Each expectation is a [KL divergence](../../notes/kl-divergence/index.md), by its definition.

   $$
   = -2\log 2 + D_{KL}(p_{d} \,\Vert\, m) + D_{KL}(p_{g} \,\Vert\, m)
   $$

5. The two together are twice the [JS divergence](../../notes/jensen-shannon-divergence/index.md), by its definition.

   $$
   = -2\log 2 + 2 D_{JS}(p_{d} \,\Vert\, p_{g})
   $$

6. The JS divergence [is never negative, and it is zero only between equal distributions](../../notes/jensen-shannon-divergence/index.md#bounds).

   $$
   V(D^*, G) \geq -2\log 2, \quad \text{with equality exactly when } p_g = p_d \qquad \blacksquare
   $$

**Second proof: by Lagrange multipliers.** It reaches the same point without the JS divergence, by treating the generator's probabilities as unknowns under a constraint.

**Steps 1 to 4: set up a minimization with a constraint.**

1. Take the discrete case: $x$ takes the values $x_1, \dots, x_n$. Let $a_i$ and $b_i$ denote the probability of $x_i$ under $p_d$ and under $p_g$. The cost of [step 1 of the first proof](#theorem-2-step-1) becomes a sum.

   $$
   C(b) = \sum_{i=1}^{n} \left[a_i \log \frac{a_i}{a_i + b_i} + b_i \log \frac{b_i}{a_i + b_i}\right]
   $$

2. The data probabilities $a_i$ are fixed. The generator chooses the $b_i$, and the probabilities of a distribution sum to 1. This is the constraint.

   $$
   \sum_{i=1}^{n} b_i = 1
   $$

3. Form the [Lagrangian](../../notes/lagrange-multipliers/index.md), with a multiplier $\mu$ for the constraint.

   $$
   L(b, \mu) = \sum_{i=1}^{n} \left[a_i \log \frac{a_i}{a_i + b_i} + b_i \log \frac{b_i}{a_i + b_i}\right] \textcolor{#2d6a4f}{{} - \mu \left(\sum_{i=1}^{n} b_i - 1\right)}
   $$

4. By the [Lagrange condition](../../notes/lagrange-multipliers/index.md#lagrange-condition), at the minimum $\frac{\partial L}{\partial b_i} = 0$ for every $i$. Differentiate term by term, after writing $a_i \log \frac{a_i}{a_i + b_i} = a_i \log a_i - a_i \log(a_i + b_i)$ and the same for $b_i$.

   $$
   \frac{\partial L}{\partial b_i} = \textcolor{#b2573f}{-\frac{a_i}{a_i + b_i}} + \log \frac{b_i}{a_i + b_i} \textcolor{#b2573f}{{} + 1 - \frac{b_i}{a_i + b_i}} - \mu
   $$

**Steps 5 to 9: solve it.**

5. The three coloured terms add up to zero, because $\frac{a_i}{a_i + b_i} + \frac{b_i}{a_i + b_i} = 1$. Set what is left to zero.

   $$
   \log \frac{b_i}{a_i + b_i} - \mu = 0 \implies \frac{b_i}{a_i + b_i} = e^{\mu}
   $$

6. The right side is the same for every $i$. Write the ratio as $b_i = e^{\mu}(a_i + b_i)$ and sum over $i$. Both lists of probabilities sum to 1.

   $$
   \sum_{i=1}^{n} b_i = e^{\mu}\left(\sum_{i=1}^{n} a_i + \sum_{i=1}^{n} b_i\right) \implies 1 = 2e^{\mu} \implies \textcolor{#2d6a4f}{e^{\mu} = \frac{1}{2}}
   $$

7. Put $e^{\mu} = \frac{1}{2}$ back into the ratio.

   $$
   \frac{b_i}{a_i + b_i} = \frac{1}{2} \implies 2b_i = a_i + b_i \implies \textcolor{#2d6a4f}{b_i = a_i} \quad \text{for every } i
   $$

8. This is the only point that satisfies the Lagrange condition, and it is the minimum: the constraint is linear and $C$ [is convex](../../notes/taylor-series/index.md#second-order) in $b$, because each second derivative is positive (take every $a_i > 0$) and the mixed ones are zero.

   $$
   \frac{\partial^2 C}{\partial b_i^2} = \frac{1}{b_i} - \frac{1}{a_i + b_i} = \frac{a_i}{b_i(a_i + b_i)} > 0
   $$

9. So $p_g = p_d$. There every logarithm in the sum of step 1 equals $\log \frac{1}{2}$.

   $$
   C = \sum_{i=1}^{n} \left[a_i \log \frac{1}{2} + a_i \log \frac{1}{2}\right] = 2 \log \frac{1}{2} \sum_{i=1}^{n} a_i = -2\log 2 \qquad \blacksquare
   $$

**So.** Against the best discriminator, training the generator minimizes the JS divergence between the data and the model. The solution of the game is $p_g = p_d$. There $D^* = \frac{1}{2}$ everywhere and $V = -2\log 2$.

### Problems and limitations

The two theorems describe an ideal training run. The picture below computes one, with $x$ a single number: in each round the discriminator goes to its optimum, as in [Theorem 1](#theorem-1), and then the generator takes one gradient step.

![Three moments of one training run in one dimension. At the start the generator's samples lie far from the data and the discriminator answers one half. After four rounds the samples have spread toward the data, and the discriminator is high where the data is and low elsewhere. After fifteen rounds the samples are distributed like the data and the discriminator answers one half again.](assets/run.svg)
![The same training run started far from the data, in three rows. At the start the samples hardly overlap the data. After fifteen rounds with the loss log of one minus D the samples have not moved, and the discriminator is zero on all of them. After fifteen rounds with the loss log D the samples are distributed like the data.](assets/stall.svg)

Three runs to try, with the two switches under the picture:

- **The ideal run:** Start "near", loss $\log(1 - D)$. It ends where [Theorem 2](#theorem-2) says it must: $p_g = p_d$, the discriminator answers $\frac{1}{2}$ everywhere and $V = -2\log 2 \approx -1.39$.
- **The stalled run:** Start "far", the same loss. $D$ is 0 on every sample, and after 15 rounds the samples have not moved.
- **The rescued run:** Start "far", loss $\log D$. The samples reach the data.

Real training is not the ideal run. The discriminator is never carried all the way to its optimum, and the stalled run shows two ways in which the generator is left without a gradient.

**The generator's loss saturates early.** At the start the discriminator rejects the generator's samples with confidence, $D(G(z)) \approx 0$. Write $D = \sigma(s)$, a [sigmoid](../../notes/activation-functions/index.md#sigmoid-slope), where $s$ is the discriminator's output before the sigmoid. The generator's loss is flat there, so the paper replaces it by one that is steep at the same point:

$$
\frac{\partial}{\partial s} \log(1 - \sigma(s)) = -\sigma(s) \approx 0 \qquad \longrightarrow \qquad \frac{\partial}{\partial s} \log \sigma(s) = 1 - \sigma(s) \approx 1
$$

$G$ is trained to maximize $\log D(G(z))$ instead of minimizing $\log(1 - D(G(z)))$. The aim is the same, $D(G(z)) \to 1$, but the two theorems are about the original objective, not this one. In the stalled run the readout "G's gradient" shows 0.00; the rescued run uses the replacement, and the same readout starts at 12.50.

**The JS divergence does not see distance without overlap.** By [Theorem 2](#theorem-2), the generator minimizes $-2\log 2 + 2 D_{JS}(p_d \,\Vert\, p_g)$. If $p_d$ and $p_g$ do not overlap, their JS divergence [equals $\log 2$, its largest value](../../notes/jensen-shannon-divergence/index.md#bounds), however near or far apart they are. The cost is then the constant $-2\log 2 + 2\log 2 = 0$, and the generator gets no gradient that tells it which way to move. In the stalled run JS reads 0.69, which is $\log 2$, and $V$ reads 0.00 in every round. (The two bell curves overlap a little in their tails, so this is $\log 2$ to two decimals, not exactly.)

**What came next.** Later work, notably Wasserstein GAN, replaces the JS divergence by a distance that keeps changing as two distributions that do not overlap move closer.
<!-- recovered:end -->

## Items to Recheck

- Rewritten; the author has not reviewed this version yet.
- "What I think" is taken from the author's recap of 12 October 2026, lightly edited. It is the author's to revise.
- The algorithm, the paragraph on the saturating loss, the sentence on Wasserstein GAN and the far-start runs in the picture are new. They were not in the notebook entry and are summarized from the paper and its follow-up.
- Step 5 of Theorem 1, why it is enough to maximize the integrand at each $x$, is new. The notebook entry went straight from the integral to the function of $y$.
- The proofs are written as numbered steps, one move per line.
- The note under the title and "What was new" are rewritten and shorter.
- Theorem 2 leads with the JS proof. It is the notebook entry's "Findings" with the misplaced factor 2 corrected and the mixture named $m$.
- The Lagrangian proof comes second and varies only $p_g$, with one multiplier. The notebook entry varied $p_d$ as well, with two. Its step 6 replaces "if we let $e^{\lambda} = e^{\mu} = \frac{1}{2}$" by summing over $i$, and its step 8, that the candidate is the minimum, is new.

## Related Papers

- [Auto-Encoding Variational Bayes](../auto-encoding-variational-bayes/index.md)

## Referenced by

- [Auto-Encoding Variational Bayes](../auto-encoding-variational-bayes/index.md)

## Topic

[Generative Models](../../topics/generative-models/index.md)
