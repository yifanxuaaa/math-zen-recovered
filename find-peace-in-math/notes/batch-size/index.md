---
id: "note-batch-size"
type: "note"
title: "Small Batches and Large Batches"
primary_topic: "deep-learning"
status: "draft"
review_status: "unreviewed"
origin: "recovered"
source_repository: "https://github.com/yifanxuaaa/ai-study-note"
source_commit: "cbec2c6634bbab56d94af7a3fae70121d02c1f50"
source_path: "note.md"
source_lines: [104, 109]
---

# Small Batches and Large Batches

> Recovered draft. The original writing is preserved below; its mathematical and implementation claims have not been rechecked during recovery.

## Source

[Archived original writing](../../archive/ai-study-note/note.md) · [Source at the recovered commit](https://github.com/yifanxuaaa/ai-study-note/blob/cbec2c6634bbab56d94af7a3fae70121d02c1f50/note.md#L104-L109)

## Prerequisites

This recovered page has no dedicated prerequisite pages linked yet.

## Recovered Writing

<!-- recovered:start -->
- Calculation Speed Per Batch: Due to the advancement of matrix parallelization, the training speed per batch is almost the same for small and large batch. The performance difference would become noticiable when the batch size became too large.
- Training Speed Per Epoch: Because larger batch size calculation can be almost as fast as small batch, the training speed per epoch depeding how many updates needed to be performed per batch. Thus, larger batch size has a faster training speed per epoch.
- Convergence: Small batch in general has a better convergence. Due to the noise in the gradient, small batch has a higher variance in the gradient. It is less likely to get stuck in a local&sharp minimum.
<!-- recovered:end -->

## Items to Recheck

- The source placed this under Batch Normalization, but the written material discusses batch size; normalization itself was an empty heading. Recheck the general performance claims.

## Topic

[Deep Learning Foundations](../../topics/deep-learning/index.md)
