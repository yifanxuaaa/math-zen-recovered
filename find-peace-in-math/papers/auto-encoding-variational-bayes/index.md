---
id: "paper-auto-encoding-variational-bayes"
type: "paper"
title: "Auto-Encoding Variational Bayes"
primary_topic: "generative-models"
status: "draft"
review_status: "unreviewed"
origin: "rewritten"
source_repository: "https://github.com/yifanxuaaa/ai-study-note"
source_commit: "cbec2c6634bbab56d94af7a3fae70121d02c1f50"
source_path: "papers/generative/generative-paper.md"
source_lines: [138, 286]
paper_url: "https://arxiv.org/abs/1312.6114"
paper_authors: ["Diederik P. Kingma", "Max Welling"]
---

# Auto-Encoding Variational Bayes

> A model that squeezes data into a short random code and rebuilds the data from it. The paper shows how to train such a model with ordinary gradient steps, by raising a lower bound on the likelihood.

## Source

[Archived original writing](../../archive/ai-study-note/papers/generative/generative-paper.md) · [Source at the recovered commit](https://github.com/yifanxuaaa/ai-study-note/blob/cbec2c6634bbab56d94af7a3fae70121d02c1f50/papers/generative/generative-paper.md#L138-L286)

[Original paper](https://arxiv.org/abs/1312.6114) · [Archived paper PDF](../../archive/ai-study-note/papers/generative/Auto-Encoding%20Variational%20Bayes.pdf)

## Prerequisites

- [Kullback–Leibler Divergence](../../notes/kl-divergence/index.md)
- [Jensen's Inequality](../../notes/jensens-inequality/index.md)
- [Bernoulli Likelihood and Binary Cross-Entropy](../../notes/bernoulli-likelihood/index.md)
- [Change of Variables](../../notes/change-of-variables/index.md)

## Writing

<!-- recovered:start -->
### What it does

A VAE is a network shaped like an hourglass. The first half, the encoder, squeezes a picture down to a few numbers. The second half, the decoder, draws the picture again from those few numbers alone. The narrow middle is the bottleneck, and the numbers that pass through it are the picture's code.

![A network shaped like an hourglass. A triangle and a rectangle go in on the left. The encoder squeezes each down to a spot in the bottleneck, drawn as a small map on which triangles, rectangles and circles each have a region around a dashed circle. The decoder draws from the spot halfway between the two, and a shape between a triangle and a rectangle comes out.](assets/hourglass.svg)

Take a world with three kinds of pictures: triangles, rectangles and circles. Draw the bottleneck as a small map, so that a code is a spot on it. Press Play: the shapes go in two at a time, six pairs in all, and at the end all three together.

- **Encoder:** it takes one shape at a time and squeezes it to a spot. The spot lands in the region of its own kind, give or take a little, because the encoder names a small area and the spot is drawn from it at random.
- **Bottleneck:** take the spot halfway between the two, or in the middle of the three. This step is done by hand, on the map. The network itself never mixes two pictures.
- **Decoder:** it sees only that spot, and draws the shape it thinks the spot stands for.

Two triangles give a triangle back. A triangle and a rectangle give something in between, and all three give a shape with a little of each. That is the part an ordinary copying machine could not do. It works because two things are asked of the network at once during training. The copy should match the original, and the codes of all pictures together should fill one standard bell-shaped cloud around the centre of the map, the standard normal distribution, drawn as the dashed circle. The second request pulls the three regions together until they touch, with no gap between them, so the spot halfway between two shapes is still a spot the decoder can read. It is also what turns the copying machine into a generator: pick any spot from the dashed circle at random, and the decoder draws a picture that nobody showed it.

**What was new.** Models with a hidden code behind every picture were not new. Training them was the problem: to score one picture, the model has to consider every code that could have produced it, and that sum cannot be computed. Earlier methods worked around this separately for each data point, and slowly. The paper trains everything with ordinary gradient steps, by three moves: a second network that writes the code for any picture, a quantity that both networks can raise and that never exceeds the true score, and a way to take a gradient through the random draw.

### What I think

Most people remember one line of this paper, $z = \mu + \sigma\epsilon$, and I think that is fair. The lower bound itself was already known. What was missing was a way to send a gradient through a random draw, and the [reparameterization trick](#reparameterization-trick) does it with nothing more than a change of variables.

What took me longer was a plainer question: why does an autoencoder with a penalty on its code count as a generative model at all? This is how I picture it. Suppose the training set holds only images of circles. Give the model a circle: its code lands near the centre of the latent distribution, and the decoder returns something close to a circle. Now give it a triangle. I would expect something with circle-like features, not a strict triangle, and maybe something quite unlike a triangle. The encoder can only place the triangle somewhere in the region it has learned. That may be far from the centre, but it should not be far outside the region; if it is, the encoder has overfitted. And from a code inside the region, the decoder can only draw what it knows.

Unlike the GAN, this one never became a relic. The samples of a plain VAE are blurry and nobody generates images with it alone, but an encoder and a decoder with a tidy code between them are still the first stage of today's latent diffusion models.

### The method

**Setup:**

- $x$: a data point. $z$: its latent variable, the code that passes through the bottleneck. It is never observed.
- $p_{\theta}(z)$: the prior over the latent variable. In the paper it is the standard normal distribution $N(0, I)$, the dashed circle of the opening picture.
- $p_{\theta}(x|z)$: the decoder network. It takes $z$ and outputs the parameters of a distribution over $x$.
- $q_{\phi}(z|x)$: the encoder network. It takes $x$ and outputs a mean $\mu$ and a standard deviation $\sigma$ for each coordinate of $z$. Its distribution over $z$ is the normal distribution $N(\mu, \sigma^2)$ with independent coordinates, the small area around each spot in the opening picture.

![The VAE as a graphical model: latent z and observed x inside a plate of N datapoints. Solid arrows show the generative model with parameters θ; dashed arrows show the encoder with parameters φ.](assets/vae.png)

<a id="objective"></a>
**Objective:** for every data point $x$, both networks maximize one quantity,

$$
\max_{\phi, \theta} \; E_{z \sim q_{\phi}(z|x)}[\log p_{\theta}(x|z)] - D_{KL}(q_{\phi}(z|x) \,\Vert\, p_{\theta}(z))
$$

- **The first term rewards a good copy.** It is large when the decoder gives high probability to $x$ from the codes that the encoder writes for $x$. With a normal decoder it is minus a squared error, and with a Bernoulli decoder it is minus the [binary cross-entropy](../../notes/bernoulli-likelihood/index.md).
- **The second term keeps the codes in one region.** It is the [KL divergence](../../notes/kl-divergence/index.md) from the encoder's distribution for this $x$ to the prior. It is small when $q_{\phi}(z|x)$ stays close to $N(0, I)$.
- **Why this quantity.** It is a lower bound of $\log p_{\theta}(x)$, the log-likelihood of the data: the [evidence lower bound](#elbo), or ELBO.

<a id="algorithm"></a>
**Algorithm:** both networks are trained by minibatch stochastic gradient steps. For each data point $x$ in the minibatch:

1. The encoder computes $\mu$ and $\sigma$ from $x$.
2. Draw noise $\epsilon \sim N(0, I)$ and set $z = \mu + \sigma \odot \epsilon$, one coordinate at a time. This is the [reparameterization trick](#reparameterization-trick).
3. The decoder computes $\log p_{\theta}(x|z)$.
4. Estimate the objective. The KL term is computed [in closed form](#kl-solution), with $J$ the number of coordinates of $z$:

$$
\tilde{L}(\theta, \phi; x) = \log p_{\theta}(x|z) + \frac{1}{2}\sum_{j=1}^{J}\left(1 + \log \sigma_j^2 - \mu_j^2 - \sigma_j^2\right)
$$

Then update $\theta$ and $\phi$ by [ascending the gradient](../../notes/gradient/index.md#steepest-ascent) of $\tilde{L}$, averaged over the minibatch. The paper uses one draw of $\epsilon$ per data point and minibatches of 100.

### Why it works

Three results carry the method. The objective is a lower bound of the log-likelihood. The random draw can be moved out of the way of the gradient. And the KL term needs no sampling at all.

> <a id="elbo"></a>
> **Evidence lower bound (ELBO):** for any data point $x$ and any distribution $q(z|x)$ over the latent variable,
>
> $$
> \log p(x) \geq E_{z \sim q(z|x)}[\log p(x|z)] - D_{KL}(q(z|x) \,\Vert\, p(z))
> $$

**Idea.** Write $p(x)$ as an average over codes drawn from $q$. The logarithm of an average is at least the average of the logarithm, and that average splits into the two terms.

**Steps 1 to 3: write $p(x)$ as an expectation under $q$.**

1. The probability of $x$ is the joint probability of $x$ and $z$, summed over every $z$.

   $$
   p(x) = \int_{z} p(x, z)\,dz
   $$

2. Multiply and divide by $q(z|x)$. This needs $q(z|x) > 0$ wherever $p(x, z) > 0$.

   $$
   = \int_{z} \textcolor{#2d6a4f}{q(z|x)}\,\frac{p(x, z)}{\textcolor{#2d6a4f}{q(z|x)}}\,dz
   $$

3. An integral against the density $q(z|x)$ is an expectation over $z \sim q(z|x)$.

   $$
   = E_{z \sim q(z|x)}\left[\frac{p(x, z)}{q(z|x)}\right]
   $$

**Steps 4 to 8: take the logarithm and split it.**

4. Take the logarithm of both sides.

   $$
   \log p(x) = \log E_{z \sim q(z|x)}\left[\frac{p(x, z)}{q(z|x)}\right]
   $$

5. The logarithm is concave, so by [Jensen's inequality](../../notes/jensens-inequality/index.md#concave-form) the logarithm of an average is at least the average of the logarithm.

   $$
   \textcolor{#2d6a4f}{\geq} E_{z \sim q(z|x)}\left[\log \frac{p(x, z)}{q(z|x)}\right]
   $$

6. Factor the joint probability, $p(x, z) = p(x|z)\,p(z)$, and split the logarithm of the product.

   $$
   = E_{z \sim q(z|x)}\left[\log \textcolor{#2d6a4f}{p(x|z)} + \log \frac{\textcolor{#2d6a4f}{p(z)}}{q(z|x)}\right]
   $$

7. Split the expectation, and turn the second fraction over, which changes its sign.

   $$
   = E_{z \sim q(z|x)}[\log p(x|z)] \textcolor{#2d6a4f}{{} - E_{z \sim q(z|x)}\left[\log \frac{q(z|x)}{p(z)}\right]}
   $$

8. The second expectation is a [KL divergence](../../notes/kl-divergence/index.md), by its definition.

   $$
   = E_{z \sim q(z|x)}[\log p(x|z)] - D_{KL}(q(z|x) \,\Vert\, p(z)) \qquad \blacksquare
   $$

**So.** The right side is the [objective](#objective). The log-likelihood $\log p_{\theta}(x)$ cannot be computed, but it is never below this bound, so raising the bound over $\theta$ and $\phi$ raises a floor under it. The inequality holds for every $q$, which is why the encoder may be any network.

> <a id="reparameterization-trick"></a>
> **Reparameterization trick:** let $z \sim N(\mu, \sigma^2)$ and $\epsilon \sim N(0, 1)$. Then for any function $f$,
>
> $$
> E_{z \sim N(\mu, \sigma^2)}[f(z)] = E_{\epsilon \sim N(0, 1)}[f(\mu + \sigma\epsilon)]
> $$

**Idea.** Change the variable from $z$ to $\epsilon$ with $z = \mu + \sigma\epsilon$. The normal density of $z$, together with the factor that the change of variable brings, is the standard normal density of $\epsilon$.

**Steps 1 to 2: change the variable.**

1. Write the expectation as an integral. $N(z; \mu, \sigma^2)$ denotes the normal density at $z$.

   $$
   E_{z \sim N(\mu, \sigma^2)}[f(z)] = \int_{z} N(z; \mu, \sigma^2)\,f(z)\,dz
   $$

2. [Change the variable](../../notes/change-of-variables/index.md#substitution-rule) to $\epsilon$ with $z = g(\epsilon) = \mu + \sigma\epsilon$. Then $dz = g'(\epsilon)\,d\epsilon = \sigma\,d\epsilon$.

   $$
   = \int_{\epsilon} \textcolor{#2d6a4f}{N(\mu + \sigma\epsilon; \mu, \sigma^2)\,\sigma}\;f(\mu + \sigma\epsilon)\,d\epsilon
   $$

**Steps 3 to 5: the density of $z$ becomes the density of $\epsilon$.**

3. Look at the coloured factor alone, and write out the normal density.

   $$
   N(\mu + \sigma\epsilon; \mu, \sigma^2)\,\sigma = \frac{1}{\sqrt{2\pi}\,\sigma}\,e^{-\frac{(\mu + \sigma\epsilon - \mu)^2}{2\sigma^2}}\,\sigma
   $$

4. In the exponent $\mu$ cancels and $\frac{(\sigma\epsilon)^2}{2\sigma^2} = \frac{\epsilon^2}{2}$. Outside it, the two factors $\sigma$ cancel.

   $$
   = \frac{1}{\sqrt{2\pi}\,\textcolor{#b2573f}{\sigma}}\,e^{-\frac{\epsilon^2}{2}}\,\textcolor{#b2573f}{\sigma} = \frac{1}{\sqrt{2\pi}}\,e^{-\frac{\epsilon^2}{2}}
   $$

5. This is the standard normal density at $\epsilon$.

   $$
   = N(\epsilon; 0, 1)
   $$

**Step 6: put it back.**

6. Replace the coloured factor in step 2. What is left is an expectation over $\epsilon$.

   $$
   E_{z \sim N(\mu, \sigma^2)}[f(z)] = \int_{\epsilon} \textcolor{#2d6a4f}{N(\epsilon; 0, 1)}\,f(\mu + \sigma\epsilon)\,d\epsilon = E_{\epsilon \sim N(0, 1)}[f(\mu + \sigma\epsilon)] \qquad \blacksquare
   $$

**So.** On the left, $\mu$ and $\sigma$ sit inside the distribution that is sampled, and a sample gives no gradient with respect to them. On the right they sit inside $f$, and the randomness comes from $\epsilon$, which does not depend on them. The gradient can then go inside the expectation, $\nabla_{\mu, \sigma} E_{z}[f(z)] = E_{\epsilon}[\nabla_{\mu, \sigma} f(\mu + \sigma\epsilon)]$, and one draw of $\epsilon$ estimates it. In the method $f(z)$ is $\log p_{\theta}(x|z)$ and $\mu$, $\sigma$ are the encoder's outputs, so the first term of the objective is trained by backpropagation through $z$.

> <a id="kl-solution"></a>
> **KL term in closed form:** for the encoder's distribution $q = N(\mu, \sigma^2)$ and the prior $p = N(0, 1)$,
>
> $$
> D_{KL}(q \,\Vert\, p) = \frac{1}{2}\left(\mu^2 + \sigma^2 - \log \sigma^2 - 1\right)
> $$

**Idea.** The logarithm of the ratio of two normal densities is a polynomial of degree 2 in $z$. Its expectation needs only the mean and the variance of $z$.

**Steps 1 to 3: the logarithm of the ratio.**

1. Start from the definition of the [KL divergence](../../notes/kl-divergence/index.md).

   $$
   D_{KL}(q \,\Vert\, p) = E_{z \sim q}\left[\log \frac{q(z)}{p(z)}\right]
   $$

2. Inside the expectation, write out both normal densities.

   $$
   \log \frac{q(z)}{p(z)} = \log \frac{\frac{1}{\sqrt{2\pi}\,\sigma}\,e^{-\frac{(z - \mu)^2}{2\sigma^2}}}{\frac{1}{\sqrt{2\pi}}\,e^{-\frac{z^2}{2}}}
   $$

3. The factors $\frac{1}{\sqrt{2\pi}}$ cancel. The logarithm of what is left is a sum of three terms.

   $$
   = -\log \sigma - \frac{(z - \mu)^2}{2\sigma^2} + \frac{z^2}{2}
   $$

**Steps 4 to 6: its expectation.**

4. Put this back into step 1 and take the expectation term by term. $\mu$ and $\sigma$ are constants.

   $$
   D_{KL}(q \,\Vert\, p) = -\log \sigma - \frac{1}{2\sigma^2}\,\textcolor{#2d6a4f}{E_{z \sim q}[(z - \mu)^2]} + \frac{1}{2}\,\textcolor{#2d6a4f}{E_{z \sim q}[z^2]}
   $$

5. The first expectation is the variance of $z$, which is $\sigma^2$. The second is the variance plus the square of the mean, $\sigma^2 + \mu^2$.

   $$
   = -\log \sigma - \frac{1}{2\sigma^2}\,\textcolor{#2d6a4f}{\sigma^2} + \frac{1}{2}\,\textcolor{#2d6a4f}{(\sigma^2 + \mu^2)} = -\log \sigma - \frac{1}{2} + \frac{1}{2}\mu^2 + \frac{1}{2}\sigma^2
   $$

6. Write $-\log \sigma = -\frac{1}{2}\log \sigma^2$ and take out the factor $\frac{1}{2}$.

   $$
   = \frac{1}{2}\left(\mu^2 + \sigma^2 - \log \sigma^2 - 1\right) \qquad \blacksquare
   $$

**So.** The second term of the objective needs no sampling. When $z$ has $J$ independent coordinates, both densities are products over the coordinates, the logarithm of their ratio is a sum, and the KL divergence is the sum of the same expression over $j = 1, \dots, J$. With its sign flipped, that sum is the second term in the [algorithm](#algorithm). It is zero exactly when every $\mu_j = 0$ and every $\sigma_j = 1$, that is, when the encoder's distribution is the prior itself.

### Problems and limitations

What is trained is the bound, not the likelihood, and each of its two terms has a way to go wrong.

**The copies are blurry.** Take a normal decoder with mean $\hat{x}(z)$ and a fixed variance $s^2$. Its log-probability is a squared error:

$$
\log p_{\theta}(x|z) = -\frac{\lVert x - \hat{x}(z) \rVert^2}{2s^2} + \text{const}
$$

Many pictures share nearby codes, and a squared error is smallest at their average. An average of pictures is blurry. [Generative Adversarial Nets](../generative-adversarial-networks/index.md) has no such term, and for some years GANs made the sharper images.

**The code can be ignored.** The KL term is zero exactly when $\mu = 0$ and $\sigma = 1$ for every $x$, by [the closed form](#kl-solution). The code then says nothing about $x$. A decoder that is strong enough to model the data without the code can accept that trade, and the latent variable goes unused. [Understanding disentangling in β-VAE](../understanding-disentangling-in-beta-vae/index.md) studies what the code learns when the weight of this term is changed.

**The bound is not tight.** The gap between $\log p_{\theta}(x)$ and the bound is itself a KL divergence, $D_{KL}(q_{\phi}(z|x) \,\Vert\, p_{\theta}(z|x))$, from the encoder's distribution to the true posterior. A normal distribution with independent coordinates cannot match a complicated posterior, so some gap always remains. This fact is stated here without proof.

**What came next.** [Variational Inference with Normalizing Flows](../variational-inference-with-normalizing-flows/index.md) gives the encoder's distribution a richer shape, to close that gap.
<!-- recovered:end -->

## Items to Recheck

- Rewritten in the paper layout; the author has not reviewed this version yet.
- "What I think" was written for the author, at their request, because there is no recap for this paper. Its second paragraph, the circles and the triangle, is the notebook entry's own "Intuition", lightly edited. The first and third paragraphs are not the author's words yet.
- The opening picture (the hourglass, with shapes going in as six pairs and then all three together) is a storyboard. The regions and the blends are drawn by hand, not computed, and the three coloured regions follow the sketches in the notebook's β-VAE entry. The shapes of a case go through the encoder one after the other, since it takes one picture at a time. Taking the spot in the middle of two or three codes is an illustration of the packed latent space; the paper does not do it.
- "What was new" replaces the notebook entry's "Novelty". The entry called the model an implicit density estimator; that describes the GAN, not the VAE.
- The objective had $z \sim p_{\phi}(z|x)$ under the expectation; it is $q_{\phi}(z|x)$.
- The algorithm, with the paper's estimator for $J$ coordinates, is new.
- The proofs are written as numbered steps, one move per line. Each follows the notebook entry's own route.
- ELBO, step 5: the notebook entry quoted Jensen's inequality for a convex function. The logarithm is concave, so the inequality is used in the other direction.
- Reparameterization, step 2: the notebook entry wrote $p(\epsilon|\mu, \sigma)$ in one line where it meant $p(\mu + \sigma\epsilon|\mu, \sigma)$.
- KL term: the sentence on $J$ coordinates in "So" is new.
- "Problems and limitations" is new. The gap of the bound is stated without proof.

## Related Papers

- [Understanding disentangling in β-VAE](../understanding-disentangling-in-beta-vae/index.md)
- [Variational Inference with Normalizing Flows](../variational-inference-with-normalizing-flows/index.md)
- [Generative Adversarial Nets](../generative-adversarial-networks/index.md)

## Referenced by

- [Generative Adversarial Nets](../generative-adversarial-networks/index.md)
- [Understanding disentangling in β-VAE](../understanding-disentangling-in-beta-vae/index.md)
- [Variational Inference with Normalizing Flows](../variational-inference-with-normalizing-flows/index.md)

## Reading Series

- [Understanding VAE and Related Generative Models](../../series/understanding-vae/index.md)

## Topic

[Generative Models](../../topics/generative-models/index.md)
