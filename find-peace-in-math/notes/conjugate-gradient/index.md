---
id: "note-conjugate-gradient"
type: "note"
title: "Conjugate Gradient"
primary_topic: "mathematics"
status: "draft"
review_status: "unreviewed"
origin: "recovered"
source_repository: "https://github.com/yifanxuaaa/ai-study-note"
source_commit: "cbec2c6634bbab56d94af7a3fae70121d02c1f50"
source_path: "math.md"
source_lines: [673, 812]
---

# Conjugate Gradient

> Recovered draft. The original writing is preserved below; its mathematical and implementation claims have not been rechecked during recovery.

## Source

[Archived original writing](../../archive/ai-study-note/math.md) · [Source at the recovered commit](https://github.com/yifanxuaaa/ai-study-note/blob/cbec2c6634bbab56d94af7a3fae70121d02c1f50/math.md#L673-L812)

## Prerequisites

- [Conjugate Directions](../conjugate-directions/index.md)
- [Steepest Descent](../steepest-descent/index.md)

## Recovered Writing

<!-- recovered:start -->
As we can see from the derivation of conjugate direction, we need to cache the whole set of $d_{(k<i)}$ and compute the $\beta_{ij}$ and $d_{(i)}$ for each step, which is not memory efficient.

To avoid this, we can use the conjugate gradient method.

### Preliminaries

**Represent $r_{(i+1)}$ by $r_{(i)}$ and $d_{(i)}$**

$$
\begin{align*}

r_{(i+1)} &= -A e_{(i+1)} \\
&= -A (e{(i)} + \alpha_{(i)}  d_{(i)}) \\
&= r_{(i)} - \alpha_{(i)} A d_{(i)} \\
\end{align*}
$$

**Show that $r_{(i)}$ is orthogonal to all previous search directions $d_{(j)}$ for $j<i$**

$$
\begin{align*}
 d_{(j)}^T r_{(i)} &= - d_{(j)}^T A e_{(i)} \\
 &= - d_{(j)}^T A \sum_{k=i}^{n-1} \delta_k d_{(k)} \\
 &= - \sum_{k=i}^{n-1} \delta_k d_{(j)}^T A d_{(k)} \\
 &= 0 \quad \text{since } d_{(j)} \text{ are conjugate to } d_{(k)} \text{ for }  j < i \ \\
\end{align*}
$$

**Show that $\alpha_{(i)}d_{(i)}^TAd_{(i)}=d_{(i)}^T r_{(i)}$**

$$
\begin{align*}
d_{(i)}^T r_{(i+1)} &= d_{(i)}^T (r_{(i)} - \alpha_{(i)} A d_{(i)}) \\
0&= d_{(i)}^T r_{(i)} - \alpha_{(i)} d_{(i)}^T A d_{(i)} \\
\alpha_{(i)} d_{(i)}^T A d_{(i)} &= d_{(i)}^T r_{(i)} \\
\end{align*}  
$$

**Show that $d_{(i)}^T r_{(i)}  = u_{i}^T r_{(i)}$**

$$
\begin{align*}
d_{(i)} &= u_{(i)} + \sum_{j=0}^{i-1} \beta_{ij} d_{(j)} \\
d_{(i)}^T r_{(i)} &= (u_{(i)} + \sum_{j=0}^{i-1} \beta_{ij} d_{(j)})^T r_{(i)} \\
&= u_{(i)}^T r_{(i)} + \sum_{j=0}^{i-1} \beta_{ij} d_{(j)}^T r_{(i)} \\
&= u_{(i)}^T r_{(i)} \quad \text{since } r_{(i)} \text{ is orthogonal to } d_{(j)} \text{ for } j < i \\
\end{align*}
$$


### Simplify Gram-Schmidt Process

We can replace $u_{(i)}$ with $r_{(i)}$ in the Gram-Schmidt process.

$$
\begin{align*}
\beta_{ij} &= - \frac{u_{(i)}^T A d_{(j)}  }{d_{(j)}^T A d_{(j)}} =- \frac{r_{(i)}^T A d_{(j)}  }{d_{(j)}^T A d_{(j)}} \\
\end{align*}
$$

$$
\begin{align*}
r_{(i)}^T A d_{(j)} &= \frac{r_{(i)}^T[r_{(j)} - r_{(j+1)}] }{\alpha_{(j)}}=
\begin{cases}
\frac{1}{\alpha_{(i)}}r_{(i)}^T r_{(i)} \quad \text{if } j = i \text{ however, not possible since } i > j \\
\frac{1}{\alpha_{(i-1)}}r_{(i)}^T r_{(i)} \quad \text{if } i = j+1 \\
0 \quad \text{if } i > j+1 \\
\end{cases}
\end{align*}
$$

So, we have:

$$
\beta_{ij} = 
\begin{cases}
\frac{r_{(i)}^T r_{(i)} }{\alpha_{(i-1)}d_{(i-1)}^T A d_{(i-1)}} \quad \text{if } i = j+1 \\
0 \quad \text{otherwise} \\
\end{cases}
$$

Let $\beta_{i} = \beta_{i,i-1}$, then we have:

$$
\begin{align*}
\beta_{i} &= \frac{r_{(i)}^T r_{(i)} }{\alpha_{(i-1)}d_{(i-1)}^T A d_{(i-1)}} \\
&= \frac{r_{(i)}^T r_{(i)} }{d_{(i-1)}^T r_{(i-1)}} \quad \text{by the derivation from preliminaries} \\
&= \frac{r_{(i)}^T r_{(i)} }{r_{(i-1)}^T r_{(i-1)}} \quad \text{by the derivation from preliminaries} \\
\end{align*}
$$

Therefore, the Gram-Schmidt process can be simplified as:

$$
\begin{align*}
d_{(i+1)} &= r_{(i)} + \beta_{i} d_{(i)} \\
\end{align*}
$$

$$
\begin{align*}
\text{where,} \quad
\beta_{i} &= \frac{r_{(i)}^T r_{(i)} }{r_{(i-1)}^T r_{(i-1)}} \\
\end{align*}
$$


#### Algorithm

$x_{(0)} \quad \text{initial guess} \\
r_{(0)} = b - A x_{(0)} \quad \text{residual} \\
d_{(0)} = r_{(0)} \quad \text{search direction} \\
\text{for } i =  1, \cdots, n-1 \\
\quad \alpha_{(i)} = \frac{r_{(i)}^T r_{(i)} }{d_{(i)}^T A d_{(i)}} \\
\quad x_{(i+1)} = x_{(i)} + \alpha_{(i)} d_{(i)} \\
\quad r_{(i+1)} = r_{(i)} - \alpha_{(i)} A d_{(i)} \\
\quad \beta_{(i+1)} = \frac{r_{(i+1)}^T r_{(i+1)} }{r_{(i)}^T r_{(i)}} \\
\quad d_{(i+1)} = r_{(i+1)} + \beta_{(i+1)} d_{(i)} \\$
<!-- recovered:end -->

## Items to Recheck

- Recheck the recurrence indices and the algorithm loop initialization.

## Used in / Applications

- [Trust Region Policy Optimization](../../papers/trust-region-policy-optimization/index.md)

## Reading Series

- [Mathematics Behind Policy Optimization](../../series/understanding-policy-optimization/index.md)

## Topic

[Mathematics, Probability & Statistics](../../topics/mathematics/index.md)
