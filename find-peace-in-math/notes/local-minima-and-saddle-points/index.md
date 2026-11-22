---
id: "note-local-minima-and-saddle-points"
type: "note"
title: "Local Minima and Saddle Points"
primary_topic: "mathematics"
status: "draft"
review_status: "unreviewed"
origin: "recovered"
source_repository: "https://github.com/yifanxuaaa/ai-study-note"
source_commit: "cbec2c6634bbab56d94af7a3fae70121d02c1f50"
source_path: "note.md"
source_lines: [81, 101]
---

# Local Minima and Saddle Points

> Recovered draft. The original writing is preserved below; its mathematical and implementation claims have not been rechecked during recovery.

## Source

[Archived original writing](../../archive/ai-study-note/note.md) · [Source at the recovered commit](https://github.com/yifanxuaaa/ai-study-note/blob/cbec2c6634bbab56d94af7a3fae70121d02c1f50/note.md#L81-L101)

## Prerequisites

- [Taylor Series](../taylor-series/index.md)
- [Quadratic Forms and Positive Definiteness](../quadratic-forms/index.md)

## Recovered Writing

<!-- recovered:start -->
A local minimum is a point where the function value is less than all nearby points, but may not be the global minimum. A saddle point is a point that is a local minimum in one direction but a local maximum in another direction.

To distinguish between them, we can look at the Taylor series expansion around a critical point (where gradient is zero):

$$
\begin{align*}
f(x) &\approx f(x_0) + \nabla f(x_0)^T(x-x_0) + \frac{1}{2}(x-x_0)^T H(x_0)(x-x_0)  \\
&\approx f(x_0) + \frac{1}{2}(x-x_0)^T H(x_0)(x-x_0) 
\end{align*}
$$

where H(x_0) is the Hessian matrix at x_0. At a critical point:

- If all eigenvalues of H(x_0) are positive → Local minimum
- If all eigenvalues of H(x_0) are negative → Local maximum  
- If eigenvalues have mixed signs → Saddle point
<!-- recovered:end -->

## Topic

[Mathematics, Probability & Statistics](../../topics/mathematics/index.md)
