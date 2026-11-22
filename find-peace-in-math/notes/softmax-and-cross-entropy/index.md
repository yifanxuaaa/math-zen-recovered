---
id: "note-softmax-and-cross-entropy"
type: "note"
title: "Softmax and Cross-Entropy"
primary_topic: "machine-learning"
status: "draft"
review_status: "unreviewed"
origin: "recovered"
source_repository: "https://github.com/yifanxuaaa/ai-study-note"
source_commit: "cbec2c6634bbab56d94af7a3fae70121d02c1f50"
source_path: "note.md"
source_lines: [3, 78]
---

# Softmax and Cross-Entropy

> Recovered draft. The original writing is preserved below; its mathematical and implementation claims have not been rechecked during recovery.

## Source

[Archived original writing](../../archive/ai-study-note/note.md) · [Source at the recovered commit](https://github.com/yifanxuaaa/ai-study-note/blob/cbec2c6634bbab56d94af7a3fae70121d02c1f50/note.md#L3-L78)

## Prerequisites

- [Gradient and Level Curves](../gradient/index.md)

## Recovered Writing

<!-- recovered:start -->
Classification is a type of supervised learning where the goal is to predict a categorical label for a given input.

### Softmax Function and Cross Entropy Loss

Softmax function $\frac{e^{z_i}}{\sum_{l=1}^{n} e^{z_l}}$ is a function generally used in the final layer of a classification model. It takes the logits at the final layer and normalizes them to a probability distribution.

Derivative:

Let $\hat{y_i} = \frac{e^{z_i}}{\sum_{l=1}^{n} e^{z_l}}$ 

$$
\begin{align*}
\frac{\partial}{\partial z_j} \hat{y_i} &= \frac{\partial}{\partial z_j} \frac{e^{z_i}}{\sum_{l=1}^{n} e^{z_l}} \\
&= \frac{ \frac{\partial}{\partial z_j} e^{z_i} \cdot \sum_{l=1}^{n} e^{z_l} - e^{z_i} \cdot \frac{\partial}{\partial z_j} \sum_{l=1}^{n} e^{z_l}}{(\sum_{l=1}^{n} e^{z_l})^2} \\
&= \frac{\frac{\partial}{\partial z_j} e^{z_i} \cdot \sum_{l=1}^{n} e^{z_l}}{(\sum_{l=1}^{n} e^{z_l})^2} - \frac{e^{z_i} \cdot e^{z_j}}{(\sum_{l=1}^{n} e^{z_l})^2} \\
&= \frac{\frac{\partial}{\partial z_j} e^{z_i}}{(\sum_{l=1}^{n} e^{z_l})} - \hat{y_i} \hat{y_j} \\
&= \begin{cases} 
\hat{y_i}(1-\hat{y_i}) & \text{if } i=j \text{ because } \frac{\partial}{\partial z_j} e^{z_i} = e^{z_i} \text{ and }  \frac{e^{z_i}}{(\sum_{l=1}^{n} e^{z_l})} = \hat{y_i}\\
-\hat{y_i}\hat{y_j} & \text{if } i \neq j \text{ because } \frac{\partial}{\partial z_j} e^{z_i} = 0
\end{cases}
\end{align*}
$$


#### Why Cross Entropy as loss function for classification problem?

To understand why cross entropy is a good loss function for classification problem, we need to understand how it works with the softmax function.

$$
\begin{align*}
L &= -\sum_{i=1}^{n} y_i \log(\hat{y_i}) \\
\end{align*}
$$

Take the derivative of the loss function with respect to the logits $z_i$:

$$
\begin{align*}
\frac{\partial L}{\partial \hat{y_i}} &= \frac{\partial}{\partial \hat{y_i}} (-\sum_{i=1}^{n} y_i \log(\hat{y_i})) \\
&= -\frac{y_i}{\hat{y_i}}
\end{align*}
$$



Combine the result with the softmax function, we get:

$$
\begin{align*}
\frac{\partial L}{\partial \hat{y_i}} \cdot \frac{\partial \hat{y_i}}{\partial z_j} = \begin{cases} 
y_i(\hat{y_j} - 1) & \text{if } i=j  \\
y_i\hat{y_j} & \text{if } i \not=j  \\
\end{cases}
\end{align*}
$$

$$
\begin{align*}
\frac{\partial L}{\partial z_j} &= \sum_{i=1}^{n} \frac{\partial L}{\partial \hat{y_i}} \cdot \frac{\partial \hat{y_i}}{\partial z_j} \\
&= \sum_{i=1, i\not=j}^{n} y_i(\hat{y_j})  +  (\hat{y_j} - 1)y_j  \\
&= (\hat{y_i}) [(\sum_{i=1}^{n} y_i) - y_j] +  (\hat{y_j}y_j - y_j)  \\
&= \hat{y_j}(1- y_j) +  (\hat{y_j}y_j - y_j) &\text{ because } \sum_{i=1}^{n} y_i = 1 \\
&= \hat{y_j} - y_j
\end{align*}
$$

As we can see, the gradient of the loss function with respect to the logits is numerically stable and easy to compute.
<!-- recovered:end -->

## Used in / Applications

- [Attention Is All You Need](../../papers/attention-is-all-you-need/index.md)
- [Distributed Representations of Words and Phrases and their Compositionality](../../papers/word2vec/index.md)
- [Neural Machine Translation by Jointly Learning to Align and Translate](../../papers/neural-machine-translation-with-attention/index.md)

## Reading Series

- [From Word Vectors to Attention](../../series/from-word-vectors-to-attention/index.md)

## Topic

[Machine Learning Foundations](../../topics/machine-learning/index.md)
