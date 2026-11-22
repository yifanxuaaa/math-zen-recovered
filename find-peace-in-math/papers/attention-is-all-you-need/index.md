---
id: "paper-attention-is-all-you-need"
type: "paper"
title: "Attention Is All You Need"
primary_topic: "language-models"
status: "draft"
review_status: "unreviewed"
origin: "recovered"
source_repository: "https://github.com/yifanxuaaa/ai-study-note"
source_commit: "cbec2c6634bbab56d94af7a3fae70121d02c1f50"
source_path: "papers/Attention/attention-paper.md"
source_lines: [110, 203]
paper_url: "https://arxiv.org/abs/1706.03762"
coverage: "partial"
---

# Attention Is All You Need

> Recovered draft. The original writing is preserved below; its mathematical and implementation claims have not been rechecked during recovery.

## Source

[Archived original writing](../../archive/ai-study-note/papers/Attention/attention-paper.md) · [Source at the recovered commit](https://github.com/yifanxuaaa/ai-study-note/blob/cbec2c6634bbab56d94af7a3fae70121d02c1f50/papers/Attention/attention-paper.md#L110-L203)

[Original paper](https://arxiv.org/abs/1706.03762) · [Archived paper PDF](../../archive/ai-study-note/papers/Attention/transformer.pdf)

## Prerequisites

- [Softmax and Cross-Entropy](../../notes/softmax-and-cross-entropy/index.md)

## Recovered Writing

<!-- recovered:start -->
### Novelty

- Eliminates the need of recurrent networks for sequnetial processing. This shifts enable parallelization and faster training.
- It introduces the concept of self-attention. It allows each token to attend to all other tokens in the sequence.

### Architecture

#### Word Embedding

In the original experiment, the word embeddings are trained during the training, and the word embeddings are scaled by $\sqrt{d_k}$ where $d_k$ is the dimension of the word embeddings. 

Scaling down the embeddings helps with the stability of the training. Because the attention scores are calculated by the dot product of the linear transformations of the embeddings, scaling down the embeddings prevents the dot product from becoming too large, and thus preventing the softmax saturation.

```python
class WordEmbedding(nn.Module):
    
    def __init__(self, vocab_size, d_model, dropout=0.1):
        
        super().__init__()
        self.d_model = d_model
        self.embedding = nn.Embedding(vocab_size, d_model)
        self.dropout = nn.Dropout(dropout)
    def forward(self, x):
        
        return self.embedding(x) * math.sqrt(self.d_model)

```

### Positional Encoding

Without positional encoding, the attention model would not be able to capture the position of the tokens in the sequence. For instance, the attention score between "I" and "you" would be the same in "I love you" and "You love me".

In the original paper, the positional encoding is a sine and cosine function:

$$
PE(pos, 2i) = sin(pos / 10000^{2i/d_{model}})\\
PE(pos, 2i+1) = cos(pos / 10000^{2i/d_{model}})
$$


The choice of $10000^{2i/d_{model}}$ is to control the wavelength of the sine and cosine functions, and therefore covers both the short-range and long-range dependencies.

$$
\begin{align*}
& \text{For } d_{model} = 512, \\

& \bullet \text{At i = 0, the wavelength is } 10000^{0/512} \cdot 2 \pi = 2 \pi \\
& \bullet \text{At i = 512, the wavelength is } 10000^{512/512} \cdot 2 \pi = 20000 \pi \\
\end{align*}
$$

<img src="assets/positional_encoding.png" alt="Positional Encoding" width="500" />

As we can see, for lower dimensions, the positional encoding oscillates faster, which means it captures the short-range dependencies better. And for higher dimensions, the positional encoding oscillates slower, which means it captures the broader-range dependencies better.

```python
class Positional_Encoding(nn.Module):
    
    def __init__(self, max_seq_len, d_model, dropout):
        
        super().__init__()
        
        pe = torch.zeros((max_seq_len, d_model))
        
        pos = torch.arange(0, max_seq_len, 1).unsqueeze(1).repeat(1, d_model)
        
        div = torch.arange(0, d_model, 2) / d_model
        
        div = torch.pow(10000, div).unsqueeze(0)
        
        pe[:, 0::2] = torch.sin(pos[:, 0::2] / div)
        
        pe[:, 1::2] = torch.cos(pos[:, 0::2]/div)
        
        self.pe = pe.unsqueeze(0).to('cuda')
        self.dropout = nn.Dropout(dropout)
    
    def forward(self, x):
        
        return self.dropout(x + self.pe[:, 0: x.shape[1], :].requires_grad_(False))
```
<!-- recovered:end -->

## Items to Recheck

- The recovered reading is partial: it discusses novelty, embeddings, and positional encoding.

## Related Papers

- [Neural Machine Translation by Jointly Learning to Align and Translate](../neural-machine-translation-with-attention/index.md)
- [Distributed Representations of Words and Phrases and their Compositionality](../word2vec/index.md)

## Referenced by

- [Distributed Representations of Words and Phrases and their Compositionality](../word2vec/index.md)
- [Neural Machine Translation by Jointly Learning to Align and Translate](../neural-machine-translation-with-attention/index.md)

## Reading Series

- [From Word Vectors to Attention](../../series/from-word-vectors-to-attention/index.md)

## Topic

[Language Models](../../topics/language-models/index.md)
