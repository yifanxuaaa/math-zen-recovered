---
id: "paper-neural-machine-translation-with-attention"
type: "paper"
title: "Neural Machine Translation by Jointly Learning to Align and Translate"
primary_topic: "language-models"
status: "draft"
review_status: "unreviewed"
origin: "recovered"
source_repository: "https://github.com/yifanxuaaa/ai-study-note"
source_commit: "cbec2c6634bbab56d94af7a3fae70121d02c1f50"
source_path: "papers/Attention/attention-paper.md"
source_lines: [1, 109]
paper_url: "https://arxiv.org/abs/1409.0473"
---

# Neural Machine Translation by Jointly Learning to Align and Translate

> Recovered draft. The original writing is preserved below; its mathematical and implementation claims have not been rechecked during recovery.

## Source

[Archived original writing](../../archive/ai-study-note/papers/Attention/attention-paper.md) · [Source at the recovered commit](https://github.com/yifanxuaaa/ai-study-note/blob/cbec2c6634bbab56d94af7a3fae70121d02c1f50/papers/Attention/attention-paper.md#L1-L109)

[Original paper](https://arxiv.org/abs/1409.0473) · [Archived paper PDF](../../archive/ai-study-note/papers/Attention/attention.pdf)

## Prerequisites

- [Softmax and Cross-Entropy](../../notes/softmax-and-cross-entropy/index.md)

## Recovered Writing

<!-- recovered:start -->
### Novelty

- The first paper to introduce the attention mechanism in neural machine translation.
- It proposed an attention mechanism that dynamically computes a context vector for each target word with respect to the source sentence, allowing the decoder to focus on the relevant parts of the source sentence.
- It shifts from static encoding to a flexible alignment-based approach. Minicing human translation by "attending" the target to the relevant parts of the source.

### Architecture

**Attention**

1. Alignment Scores: For each decoder step i, compute an alignment score $e_{ij}$ between the decoder's previous hidden state $s_{i-1}$ and each encoder hidden state $h_j$

$$
\begin{align*}
&e_{ij} = a(s_{i-1}, h_j) \\
&  a(s_{i-1}, h_j) = v^T \tanh(W_1 s_{i-1} + W_2 h_j) \\
\end{align*}
$$


$$
\begin{align*}
& \text{where:} \\
&\bullet \quad s_{i-1} \in \mathbb{R}^{h} \text{ (decoder hidden state at time step i-1)} \\
&\bullet \quad h_j \in \mathbb{R}^{h} \text{ (encoder hidden state at time step j)} \\
&\bullet \quad v \in \mathbb{R}^{h} \text{ (learned alignment model parameters)} \\
&\bullet \quad W_1 \in \mathbb{R}^{h \times h} \text{ (learned alignment model parameters)} \\
&\bullet \quad W_2 \in \mathbb{R}^{h \times h} \text{ (learned alignment model parameters)} \\
\end{align*}

$$

2. Attention Weights: Compute the attention weights $\alpha_{ij}$ as the softmax of the alignment scores:

$$
\alpha_{ij} = \frac{\exp(e_{ij})}{\sum_{k=1}^{T_x} \exp(e_{ik})}
$$

3. Context Vector: Compute the context vector $c_i$ as the weighted sum of the encoder hidden states:

$$
c_i = \sum_{j=1}^{T_x} \alpha_{ij} h_j
$$

4. Decoder Update: Update the decoder hidden state $s_i$ using the context vector $c_i$ and the previous hidden state $s_{i-1} and the previous target word $y_{i-1}$:

$$
s_i = f(s_{i-1}, y_{i-1}, c_i)\\
$$


$$
\quad \quad \text{where $f$ is typically a RNN}
$$

5. Output Prediction: Compute the output prediction $y_i$ as the result of the decoder hidden state $s_i$, the context vector $c_i$ and the previous target word $y_{i-1}$:

$$
p(y_i = j | y_{<i}, x) = g(s_i, y_{i-1}, c_i)
$$


### Code Implementation

** Attention Mechanism in PyTorch **

```python
import torch
import torch.nn as nn

class Attention(nn.Module):
    def __init__(self, decoder_dim, encoder_dim, attention_dim):
        super().__init__()
        self.W_a = nn.Linear(decoder_dim, attention_dim)  # Transform decoder state
        self.U_a = nn.Linear(encoder_dim, attention_dim)  # Transform encoder states
        self.v_a = nn.Linear(attention_dim, 1)            # Score projection

    def forward(self, s_prev, encoder_outputs):
        # s_prev: [batch_size, decoder_dim]
        # encoder_outputs: [batch_size, seq_len, encoder_dim]
        
        # Expand s_prev for broadcasting: [batch_size, 1, decoder_dim]
        s_prev = s_prev.unsqueeze(1)
        
        # Compute alignment scores
        energy = torch.tanh(self.W_a(s_prev) + self.U_a(encoder_outputs))  # [batch_size, seq_len, attention_dim]
        scores = self.v_a(energy).squeeze(-1)  # [batch_size, seq_len]
        
        # Attention weights
        attn_weights = torch.softmax(scores, dim=-1)  # [batch_size, seq_len]
        
        # Context vector
        context = torch.bmm(attn_weights.unsqueeze(1), encoder_outputs)  # [batch_size, 1, encoder_dim]
        return context.squeeze(1), attn_weights

# Example usage
batch_size, seq_len, enc_dim, dec_dim = 2, 5, 64, 128
encoder_outputs = torch.randn(batch_size, seq_len, enc_dim)
s_prev = torch.randn(batch_size, dec_dim)
attention = BahdanauAttention(dec_dim, enc_dim, 256)
context, weights = attention(s_prev, encoder_outputs)
print(context.shape)  # [batch_size, enc_dim]
print(weights.shape)  # [batch_size, seq_len]
```
<!-- recovered:end -->

## Related Papers

- [Attention Is All You Need](../attention-is-all-you-need/index.md)

## Referenced by

- [Attention Is All You Need](../attention-is-all-you-need/index.md)
- [Distributed Representations of Words and Phrases and their Compositionality](../word2vec/index.md)

## Reading Series

- [From Word Vectors to Attention](../../series/from-word-vectors-to-attention/index.md)

## Topic

[Language Models](../../topics/language-models/index.md)
