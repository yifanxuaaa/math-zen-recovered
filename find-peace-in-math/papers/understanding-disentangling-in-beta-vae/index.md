---
id: "paper-understanding-disentangling-in-beta-vae"
type: "paper"
title: "Understanding disentangling in β-VAE"
primary_topic: "generative-models"
status: "draft"
review_status: "unreviewed"
origin: "recovered"
source_repository: "https://github.com/yifanxuaaa/ai-study-note"
source_commit: "cbec2c6634bbab56d94af7a3fae70121d02c1f50"
source_path: "papers/generative/generative-paper.md"
source_lines: [287, 432]
paper_url: "https://arxiv.org/abs/1804.03599"
---

# Understanding disentangling in β-VAE

> Recovered draft. The original writing is preserved below; its mathematical and implementation claims have not been rechecked during recovery.

## Source

[Archived original writing](../../archive/ai-study-note/papers/generative/generative-paper.md) · [Source at the recovered commit](https://github.com/yifanxuaaa/ai-study-note/blob/cbec2c6634bbab56d94af7a3fae70121d02c1f50/papers/generative/generative-paper.md#L287-L432)

[Original paper](https://arxiv.org/abs/1804.03599) · [Archived paper PDF](../../archive/ai-study-note/papers/generative/Understanding%20disentangling%20in%20%CE%B2-VAE.pdf)

## Prerequisites

- [Kullback–Leibler Divergence](../../notes/kl-divergence/index.md)
- [Lagrange Multipliers](../../notes/lagrange-multipliers/index.md)

## Recovered Writing

<!-- recovered:start -->
### Novelty:

- Disentangling: The authors suggested with large $\beta$, the latent space is disentangled into different independent factors of variation.
- Weighted factor of KL Divergence: The authors used the lagrangian multiplier to regularize the KL divergence between the posterior distribution and the prior distribution of latent variables.


### Architecture:

**Objective:**

$$
\max_{\phi, \theta} \mathbb{E}_{z \sim q_{\phi}(z|x)}[\log p_{\theta}(x|z)] - \beta |\text{KL}(q_{\phi}(z|x) || p_{\theta}(z)) - C|
$$

**Intuition:**

We can think the original VAE objective function as maximization problem of reconstruction log likelihood with constraint of KL divergence between the posterior distribution and the prior distribution of latent variables:

$$
\max_{\phi, \theta} \mathbb{E}_{z \sim q_{\phi}(z|x)}[\log p_{\theta}(x|z)], \quad \text{with constraint: } \text{KL}(q_{\phi}(z|x) || p_{\theta}(z)) - C = 0
$$

By applying the lagrangian multiplier, we can rewrite the objective function as:

$$
\max_{\phi, \theta} \mathbb{E}_{z \sim q_{\phi}(z|x)}[\log p_{\theta}(x|z)] - \beta (\text{KL}(q_{\phi}(z|x) || p_{\theta}(z)) - C)
$$

By modifying $(q_{\phi}(z|x) || p_{\theta}(z)) - C)$, to be $|(q_{\phi}(z|x) || p_{\theta}(z)) - C|$, we are making the constraint constant term $C$ differentiable. Because it will make the gradient of $\text{KL}(q_{\phi}(z|x) || p_{\theta}(z))$ dependent on the sign of $\text{KL}(q_{\phi}(z|x) || p_{\theta}(z)) - C$.

**Comparison between different $\beta$ and $C$:**

<img src="assets/beta-vae-small-beta.png" alt="image-20250217124206828" style="zoom:100%;" />

- When $\beta$ is small, it is more likely to have a larger $\text{KL}(q_{\phi}(z|x) || p_{\theta}(z))$, which means that the posterior distribution $q_{\phi}(z|x)$ is more likely to be distant to the prior distribution $p_{\theta}(z)$. We can get a decent reconstruction network without having it learning the disentangling property of the latent space.

<img src="assets/beta-vae-large-beta.png" alt="image-20250217124206828" style="zoom:100%;" />

- When $\beta$ is large, it is more likely to have a smaller $\text{KL}(q_{\phi}(z|x) || p_{\theta}(z))$, which means that the posterior distribution $q_{\phi}(z|x)$ is more likely to be close to the prior distribution $p_{\theta}(z)$. We can get a better disentangling property of the latent space. However, it is at the cost of the reconstruction quality because the distribution between the latent space of different classes is more likely to be tightly overlapped.

<img src="assets/beta-vae-large-beta-with-constant.png" alt="image-20250217124206828" style="zoom:50%;" />

- By introducing a constant $C$, we can control the trade-off between the reconstruction quality and the disentangling property of the latent space. Because it keeps the distribution of the latent space of different classes apart from $N(0, 1)$, which can also be seen as an act to keep the latent space of different classes apart from each other. It can help to maintain a good quality of reconstruction while having a disentangling property of the latent space.

**Analysis of $\beta$ and $C$ from the perspective of Lagrangian multiplier:**

Consider the objective function $L$ with respect to $\beta$:

$$
\frac{d L}{d \beta} = C
$$

That means if we increase $\beta$ by a small amount $\Delta \beta$, we will have $L$ increased by $\Delta \beta * C$.

Therefore, by introducing a constant $C$, we make log likelihood of reconstruction higher.

### Experiment of disentangling on Dsprites dataset:

**Original VAE (Beta=0, C=0):**

<img src="assets/original-vae-latent-traversal.png" alt="image-20250217124206828" style="zoom:100%;" />

**Beta-VAE (Beta=100, C=37):**

<img src="assets/beta-vae-latent-traversal.png" alt="image-20250217124206828" style="zoom:100%;" />

Based on the results, we can see that the latent traversal of beta-vae is more smooth and has better representation. Alought the authors did not provide detailed theoretical analysis on why increasing $\beta$ can lead to better disentangling, based on the empirical results, we can conclude that it is more likely to have a better disentangling property of the latent space when $\beta$ is larger.

### Code Implementation:

```python
import torch
import torch.nn as nn
import torch.optim as optim
import numpy as np
import matplotlib.pyplot as plt


# --- Define a simple convolutional VAE architecture ---
class VAE(nn.Module):
    def __init__(self, latent_dim=10):
        super(VAE, self).__init__()
        self.latent_dim = latent_dim
        # Encoder: input (1, 64, 64) -> feature vector
        self.encoder = nn.Sequential(
            nn.Conv2d(1, 32, kernel_size=4, stride=2, padding=1),  # -> (32, 32, 32)
            nn.ReLU(),
            nn.Conv2d(32, 32, kernel_size=4, stride=2, padding=1), # -> (32, 16, 16)
            nn.ReLU(),
            nn.Conv2d(32, 32, kernel_size=4, stride=2, padding=1),# -> (32, 8, 8)
            nn.ReLU(),
            nn.Conv2d(32, 32, kernel_size=4, stride=2, padding=1),# -> (32, 4, 4)
            nn.ReLU(),
            nn.Flatten()  # 32*4*4 = 512
        )
        # Linear layers to output the mean and log-variance of z
        self.fc_mu = nn.Linear(32 * 4 * 4, latent_dim)
        self.fc_logvar = nn.Linear(32 * 4 * 4, latent_dim)
        # Decoder: project latent vector back to image space
        self.decoder_input = nn.Linear(latent_dim, 32 * 4 * 4)
        self.decoder = nn.Sequential(
            nn.Unflatten(1, (32, 4, 4)),
            nn.ConvTranspose2d(32, 32, kernel_size=4, stride=2, padding=1),  # -> (32, 8, 8)
            nn.ReLU(),
            nn.ConvTranspose2d(32, 32, kernel_size=4, stride=2, padding=1),   # -> (32, 16, 16)
            nn.ReLU(),
            nn.ConvTranspose2d(32, 32, kernel_size=4, stride=2, padding=1),    # -> (32, 32, 32)
            nn.ReLU(),
            nn.ConvTranspose2d(32, 1, kernel_size=4, stride=2, padding=1),     # -> (1, 64, 64)
            nn.Sigmoid()
        )
    
    def encode(self, x):
        h = self.encoder(x)
        mu = self.fc_mu(h)
        logvar = self.fc_logvar(h)
        return mu, logvar
    
    def reparameterize(self, mu, logvar):
        std = torch.exp(0.5 * logvar)
        eps = torch.randn_like(std)
        return mu + eps * std
    
    def decode(self, z):
        h = self.decoder_input(z)
        return self.decoder(h)
    
    def forward(self, x):
        mu, logvar = self.encode(x)
        z = self.reparameterize(mu, logvar)
        x_recon = self.decode(z)
        return x_recon, mu, logvar

# Loss function with adjustable beta (β = 1 for VAE; β > 1 for β-VAE)
def loss_function(x, x_recon, mu, logvar, beta=1.0, C=0.0):
    # Binary cross entropy for reconstruction
    recon_loss = nn.functional.binary_cross_entropy(x_recon, x, reduction='sum') / x.size(0)
    # KL divergence loss
    kl_loss = -0.5 * torch.sum(1 + logvar - mu.pow(2) - logvar.exp()) / x.size(0)
    kl_loss = kl_loss - C
    return recon_loss + beta * torch.abs(kl_loss), recon_loss, torch.abs(kl_loss)

```
<!-- recovered:end -->

## Items to Recheck

- Recheck the Lagrange-multiplier interpretation and which disentanglement claims are demonstrated by the cited experiments.

## Related Papers

- [Auto-Encoding Variational Bayes](../auto-encoding-variational-bayes/index.md)

## Referenced by

- [Auto-Encoding Variational Bayes](../auto-encoding-variational-bayes/index.md)

## Reading Series

- [Understanding VAE and Related Generative Models](../../series/understanding-vae/index.md)

## Topic

[Generative Models](../../topics/generative-models/index.md)
