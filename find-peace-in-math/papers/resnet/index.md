---
id: "paper-resnet"
type: "paper"
title: "Deep Residual Learning for Image Recognition"
primary_topic: "deep-learning"
status: "draft"
review_status: "unreviewed"
origin: "recovered"
source_repository: "https://github.com/yifanxuaaa/ai-study-note"
source_commit: "cbec2c6634bbab56d94af7a3fae70121d02c1f50"
source_path: "papers/convolutional-neural-network/cnn-paper.md"
source_lines: [99, 177]
paper_url: "https://arxiv.org/abs/1512.03385"
coverage: "partial"
---

# Deep Residual Learning for Image Recognition

> Recovered draft. The original writing is preserved below; its mathematical and implementation claims have not been rechecked during recovery.

## Source

[Archived original writing](../../archive/ai-study-note/papers/convolutional-neural-network/cnn-paper.md) · [Source at the recovered commit](https://github.com/yifanxuaaa/ai-study-note/blob/cbec2c6634bbab56d94af7a3fae70121d02c1f50/papers/convolutional-neural-network/cnn-paper.md#L99-L177)

[Original paper](https://arxiv.org/abs/1512.03385) · [Archived paper PDF](../../archive/ai-study-note/papers/convolutional-neural-network/Res-Net.pdf)

## Prerequisites

- [Convolutional Neural Networks](../../notes/convolutional-neural-networks/index.md)
- [Gradient and Level Curves](../../notes/gradient/index.md)

## Recovered Writing

<!-- recovered:start -->
<img src="assets/resnet-architecture.png" alt="image-20250218124206828" style="zoom:100%;" />

### Novelty:

- Identity Mapping: The theory of the residual block is based on the idea that adding extra layers of identity mapping will not make the performance of the network degrade. Thus, the network can be made deeper without the degradation of the performance.
- Residual Block: The authors leveraged the identiy mapping theory in a clearer way and transformed the problem to be learning residual mappings, which has imrpoved gradient flow.

### Architecture:

**Residual Block:**

<img src="assets/resnet-residual-block.png" alt="image-20250218124206828" style="zoom:100%;" />

As the above image shows, the residual block is a building block of the ResNet. It takes  input $x$ and first outputs $F(x)$. The $F(x)$ is the residual mapping that is learned by the network. By adding the identity mapping $x$, it makes $F(x) + x = H(x)$, where $H(x)$ is the final output and the desired underlying mapping of the residual block.

**Intuition:**

- **Why authors suggested that adding extra layers of identity mapping will not make the performance of the network degrade?**

<img src="assets/resnet-shallow-deepnetwork-comparison.png" alt="image-20250218124206828" style="zoom:100%;" />

Suppose we have a shallow network, and a deeper network that is a composition of the shallow network and with added layers of identity mapping, plus a final layer of linear transformation.

As shown in the above image, if the extra layers are identity mapping, then the deeper network will generate the same output at extra layer 2 as the output of the shallow network at layer 2. And theoretically, layer 3 and output layer will get better result with sophisticated training.

Therefore, theoretically, the deeper network with extra layers ofidentity mapping will not degrade the performance of the shallow network.

- **Why $H(x)=F(x)+x$ is better than $F(x)$ from gradient analysis perspective?**

Let $x$ be the output of the previous layers. And $L$ is the loss function of the block.

Gradient of Loss with respect to $x$ for $F(x)$:

$$
\frac{\partial L}{\partial x} = \frac{\partial L}{\partial F(x)} \cdot \frac{\partial F(x)}{\partial x}
$$

Gradient of Loss with respect to $x$ for $H(x)=F(x)+x$:

$$
\frac{\partial L}{\partial x} = \frac{\partial L}{\partial H(x)} \cdot \frac{\partial H(x)}{\partial x} = \frac{\partial L}{\partial H(x)} \cdot (1 + \frac{\partial F(x)}{\partial x})
$$


As we can see that the RHS of the product for $H(x)$ has extra term of 1, this will guarentee the gradient more resilient to be vanished. It becomes obvious with a longer sequence.
Let $(F_1,F_2,F_3,..., F_n)$ be the sequence of identity mapping functions, and  $(H_1,H_2,H_3,..., H_n)$ be the sequence of residual functions, where $H_i(x)=H_{i-1}(x)+F_i(x)$, and $H_0(x)=x$.

Gradient of Loss with respect to $x$ for $(F_1,F_2,F_3,..., F_n)$:



$$
\begin{align*}
\frac{\partial L}{\partial x}
& = \frac{\partial L}{\partial F_n(x)} \cdot ( \frac{\partial F_{n}(x)}{\partial F_{n-1}(x)}) \cdot ( \frac{\partial F_{n-1}(x)}{\partial F_{n-2}(x)}) \cdots ( \frac{\partial F_1(x)}{\partial x}) \\
& =  \frac{\partial L}{\partial F_n(x)} \cdot  \frac{\partial F_1(x)}{\partial x}  \prod_{i=2}^{n-1}  \frac{\partial F_i(x)}{\partial F_{i-1}(x)}
\end{align*}
$$

Gradient of Loss with respect to $x$ for $(H_1,H_2,H_3,..., H_n)$:

$$
\begin{align*}
\frac{\partial L}{\partial x} 
& = \frac{\partial L}{\partial H_n(x)} \cdot (\frac{\partial H_{n}(x)}{\partial H_{n-1}(x)}) \cdot ( \frac{\partial H_{n-1}(x)}{\partial H_{n-2}(x)}) \cdots ( \frac{\partial H_1(x)}{\partial x})\\
&= \frac{\partial L}{\partial H_n(x)} \cdot (\frac{\partial H_{n-1}(x) + F_{n}(x)}{\partial H_{n-1}(x)}) \cdot ( \frac{\partial H_{n-2}(x) + F_{n-1}(x)}{\partial H_{n-2}(x)}) \cdots ( \frac{\partial H_0(x) + F_1(x)}{\partial x})\\
& = \frac{\partial L}{\partial H_n(x)} (1+ \frac{\partial F_1(x)}{\partial x}) \prod_{i=2}^{n-1} (1 + \frac{\partial F_i(x)}{\partial H_{i-1}(x)})
\end{align*}
$$  


As we can see, the graident for identity mapping function is more likely to be vanished. On the other hand, the gradient for residual function will not face the vanishing gradient problem. However, the gradient for residual function is more likely to explode. Based on the empirical experiements, applying the batch normalization to each convolution layer can help to stabilize the gradient.
<!-- recovered:end -->

## Items to Recheck

- The source reading covers novelty and architecture; it is not a full paper review.

## Related Papers

- [Spatial Transformer Networks](../spatial-transformer-networks/index.md)

## Referenced by

- [Spatial Transformer Networks](../spatial-transformer-networks/index.md)

## Topic

[Deep Learning Foundations](../../topics/deep-learning/index.md)
