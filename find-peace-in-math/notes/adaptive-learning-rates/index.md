---
id: "note-adaptive-learning-rates"
type: "note"
title: "Adaptive Learning Rates"
primary_topic: "deep-learning"
status: "draft"
review_status: "unreviewed"
origin: "recovered"
source_repository: "https://github.com/yifanxuaaa/ai-study-note"
source_commit: "cbec2c6634bbab56d94af7a3fae70121d02c1f50"
source_path: "note.md"
source_lines: [133, 170]
---

# Adaptive Learning Rates

> Recovered draft. The original writing is preserved below; its mathematical and implementation claims have not been rechecked during recovery.

## Source

[Archived original writing](../../archive/ai-study-note/note.md) · [Source at the recovered commit](https://github.com/yifanxuaaa/ai-study-note/blob/cbec2c6634bbab56d94af7a3fae70121d02c1f50/note.md#L133-L170)

## Prerequisites

- [Gradient and Level Curves](../gradient/index.md)

## Recovered Writing

<!-- recovered:start -->
Why need adaptive learning rate?

- (Need for Gradually Decreased Learning Rate) At the final stage of training, we might not need the learning rate to be as large as the initial stage. Because a plausible trajectory of training of loss function goes like at the initial stage, we want the parameters to explore the space more. Thus, parameters need to have a larger learning rate to jump from one area to another. However, at the final stage, most parameters are likely to be stuck at a area such that they are unlikely to get out with more iterations of training. Thus, we want them to converge to the local minima. And for this case, smaller learning rate is preferred to get the result more accurate.
- (Different Learning Rate for Different Parameters) Different parameters have different gradients. For example, parameters with large gradient, they are likely do not need large learning rate to get out of the local minima. Instead, a large learning rate might lead to overshoot and oscillation. 

Thus, we want to introduce a learning rate hyper parameter for adaptive adjustment. And turn the parameter update into:

$$
\theta^{t+1} = \theta^t - \frac{\eta }{\sigma^t} g^t
$$




### AdaGrad

$$
\sigma^t =\sqrt{\frac{1}{t+1}\sum_{i=0}^{t} (g_i)^2}
$$

### RMSProp

$$
\sigma^t = \sqrt{\alpha(\sigma^{t-1})^2 + (1-\alpha)(g^t)^2}
$$

### Adam

<img src="assets/image-20250208124130344.png" alt="image-20250208124130344" style="zoom:50%;" />


### Learning Rate Scheduling
<!-- recovered:end -->

## Items to Recheck

- Recheck the AdaGrad and RMSProp formulas and distinguish adaptation from scheduling. The scheduling subsection was empty.

## Used in / Applications

- [Adam: A Method for Stochastic Optimization](../../papers/adam/index.md)

## Topic

[Deep Learning Foundations](../../topics/deep-learning/index.md)
