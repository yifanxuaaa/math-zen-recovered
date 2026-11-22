---
id: "note-taylor-series"
type: "note"
title: "Taylor Series"
primary_topic: "mathematics"
status: "draft"
review_status: "unreviewed"
origin: "recovered"
source_repository: "https://github.com/yifanxuaaa/ai-study-note"
source_commit: "cbec2c6634bbab56d94af7a3fae70121d02c1f50"
source_path: "math.md"
source_lines: [3, 42]
---

# Taylor Series

> Recovered draft. The original writing is preserved below; its mathematical and implementation claims have not been rechecked during recovery.

## Source

[Archived original writing](../../archive/ai-study-note/math.md) · [Source at the recovered commit](https://github.com/yifanxuaaa/ai-study-note/blob/cbec2c6634bbab56d94af7a3fae70121d02c1f50/math.md#L3-L42)

## Prerequisites

This recovered page has no dedicated prerequisite pages linked yet.

## Recovered Writing

<!-- recovered:start -->
$$
f(x) = \sum_{n} \frac{f^{n}(a)(x-a)^n}{n!}
$$

Simple Proof:

Suppose $f(x)$ is a polynomial of $c_0 + c_1(x-a) + c_2(x-a)^2 + c_3(x-a)^3 + \cdots$

Their derivatives are:

$$
\begin{align*}
f'(x) &= c_1 + 2c_2(x-a) + 3c_3(x-a)^2 + \cdots \\
f''(x) &= 2c_2 + 6c_3(x-a) + 12c_4(x-a)^2 + \cdots \\
f'''(x) &= 6c_3 + 24c_4(x-a) + 60c_5(x-a)^2 + \cdots \\
\end{align*}
$$

Let $x = a$, we get:

$$
\begin{align*}
f(a) &= c_0 \\
f'(a) &= c_1 \\
f''(a) &= 2c_2 \\
f'''(a) &= 6c_3 \\
\end{align*}
$$


Thus, we can get the coefficients of the polynomial by the derivatives at $x = a$. And the function can be rewritten as:

$$
\begin{align*}
f(x) &= f(a) + f'(a)(x-a) + \frac{f''(a)}{2}(x-a)^2 + \frac{f'''(a)}{6}(x-a)^3 + \cdots \\
\end{align*}
$$
<!-- recovered:end -->

## Items to Recheck

- State the conditions under which a Taylor expansion represents the function; the recovered argument starts from a polynomial.

## Used in / Applications

- [Local Minima and Saddle Points](../local-minima-and-saddle-points/index.md)
- [Trust Region Policy Optimization](../../papers/trust-region-policy-optimization/index.md)

## Reading Series

- [Mathematics Behind Policy Optimization](../../series/understanding-policy-optimization/index.md)

## Topic

[Mathematics, Probability & Statistics](../../topics/mathematics/index.md)
