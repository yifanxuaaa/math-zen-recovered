---
id: "paper-word2vec"
type: "paper"
title: "Distributed Representations of Words and Phrases and their Compositionality"
primary_topic: "language-models"
status: "draft"
review_status: "unreviewed"
origin: "recovered"
source_repository: "https://github.com/yifanxuaaa/ai-study-note"
source_commit: "cbec2c6634bbab56d94af7a3fae70121d02c1f50"
source_path: "papers/nlp/nlp-paper.md"
source_lines: [3, 121]
paper_url: "https://arxiv.org/abs/1310.4546"
---

# Distributed Representations of Words and Phrases and their Compositionality

> Recovered draft. The original writing is preserved below; its mathematical and implementation claims have not been rechecked during recovery.

## Source

[Archived original writing](../../archive/ai-study-note/papers/nlp/nlp-paper.md) · [Source at the recovered commit](https://github.com/yifanxuaaa/ai-study-note/blob/cbec2c6634bbab56d94af7a3fae70121d02c1f50/papers/nlp/nlp-paper.md#L3-L121)

[Original paper](https://arxiv.org/abs/1310.4546) · [Archived paper PDF](../../archive/ai-study-note/papers/nlp/Distributed-Word-2-Vec.pdf)

[Original Word2Vec notebook](../../archive/ai-study-note/papers/nlp/word2vec.ipynb)

## Prerequisites

- [Softmax and Cross-Entropy](../../notes/softmax-and-cross-entropy/index.md)
- [Sigmoid](../../notes/sigmoid/index.md)

## Recovered Writing

<!-- recovered:start -->
### Novelty

- Negative Sampling: Use the negative sampling to approximate the softmax function, which is computationally efficient.


### Architecture

#### Skip-gram

It predicts the probability of the context words from the center word.
<img src="assets/skip-n-gram.png" alt="word2vec architecture" width="500"/>


**Objective function:**
$$
- \sum_{t=1}^{T} \sum_{-m \leq j \leq m, j \neq 0} \log P(w_{t+j} | w_t; \theta)
$$

#### Computation of Probability

**Naive softmax:**
$$
\begin{align*}
P(o | c) &= \frac{\exp(u_o^T v_c)}{\sum_{w\in V} \exp(u_w^T v_c)}\\
\end{align*}
$$

where $u_o$ is the output vector of the context word, and $v_c$ is the input vector of the center word.

From the above "softmax" function, we see that the denominator (normalization factor) is the sum of the dot product of the output vector and the input vector of all the words in the vocabulary, which could be computationally expensive.

**Noise Contrastive Estimation (NCE):**

NCE provides an efficient way to approximate the softmax function.

It defines a binary classification problem between the target word and the noise words (sampled from the noise distribution).

Denote $P(C=1)$ to be the probability of the "real"word. And $P(C=0)$ to be the probability of the noise word. And suppose that $u$ is sampled from a dataset where as the number of noise words is $k$ times the number of real words in the dataset.

Then, we have the following posterior probability:
$$
\begin{align*}
P(C=1|u) &= \frac{P(u; C=1)}{P(u)}\\
&= \frac{P(u|C=1)P(C=1)}{P(u|C=1)P(C=1) + P(u|C=0)P(C=0)}\\
&= \frac{P(u|C=1)P(C=1)}{P(u|C=1)P(C=1) + kP(u|C=0)P(C=0)}\\
&= \frac{1}{1 + \frac{kP(u|C=0)}{P(u|C=1)}}\\
&= \frac{1}{1 + e^{ -(\ln P(u|C=1) - k\ln P(u|C=0))}}\\
&= \sigma(\ln P(u|C=1) - k\ln P(u|C=0))\\


\end{align*}
$$

Similarly, we have:
$$
\begin{align*}
P(C=0|u) &= \sigma(-\frac{1}{k}\ln P(u|C=1) + \ln P(u|C=0))\\

\end{align*}
$$

**Negative Sampling(NEG):**


We want to have "precise" prediction of  Based on the above NCE, construct the following loss function which maxize the log-likelihood of the real word prediction when the real word is sampled and maximized the log-likelihood of the noise word prediction when the noise word is sampled. Denote $u^+$ to be the real word, and $u^-$ to be the noise word. (Note that the there are $k$ times more noise words than real words in the dataset, so we need to sample $k$ noise words for each draw of the real word ):
$$
\begin{align*}
-\mathcal{L} &=  \mathbb{E}_{u^+ \sim P(u^+)} \log P(C=1|u^+) + \sum_{i=1}^{k} \mathbb{E}_{u_i^- \sim P(u^-)} \log P(C=0|u_i^-)\\

&= \mathbb{E}_{u^+ \sim P(u^+)} \log \sigma(\ln P(u^+|C=1) - k\ln P(u^+|C=0)) + \sum_{i=1}^{k} \mathbb{E}_{u_i^- \sim P(u^-)} \log \sigma(\ln P(u_i^-|C=0) -\frac{1}{k} \ln P(u_i^-|C=1))\\
&\approx \mathbb{E}_{u^+ \sim P(u^+)} \log \sigma(\ln P(u^+|C=1)) + \sum_{i=1}^{k} \mathbb{E}_{u_i^- \sim P(u^-)} \log \sigma(\ln P(u_i^-|C=0)) \quad \text{(we assume the chance of wrong prediction is negligible)}\\
\end{align*}
$$

(Translate to the softmax function of the original word2vec heuristically)

So, if we consider $u_o^Tv_c \text{ as } \ln P(u^+|C=1)$ and $-u_i^Tv_c \text{ as } \ln P(u_i^-|C=0)$, we have:
$$
\begin{align*}
-\mathcal{L} &= \log \sigma(u_o^Tv_c) + \sum_{i=1}^{k} \mathbb{E}_{u_i^ \sim P(u^-)} \log \sigma(-u_i^Tv_c)\\

\end{align*}
$$


**Subsampling of Frequent Words:**

The intuition is that frequent words are more likely to be sampled as noise words, so we want to subsample them by discarding them with a probability:

$$
P(w_i) = 1- \sqrt{\frac{t}{f(w_i)}}\\
$$

where $f(w_i)$ is the frequency of the word $w_i$ in the dataset, and $t$ is a hyperparameter. In the paper, $t=10^{-5}$. So, if the frequency of the word $w_i$ is greater than $10^{-5}$, we completely ignore it.
<!-- recovered:end -->

## Items to Recheck

- The page title follows the linked arXiv record; the original heading remains in the archive. Recheck the NCE posterior algebra and the distinction between NCE and negative sampling.

## Related Papers

- [Neural Machine Translation by Jointly Learning to Align and Translate](../neural-machine-translation-with-attention/index.md)
- [Attention Is All You Need](../attention-is-all-you-need/index.md)

## Referenced by

- [Attention Is All You Need](../attention-is-all-you-need/index.md)

## Reading Series

- [From Word Vectors to Attention](../../series/from-word-vectors-to-attention/index.md)

## Topic

[Language Models](../../topics/language-models/index.md)
