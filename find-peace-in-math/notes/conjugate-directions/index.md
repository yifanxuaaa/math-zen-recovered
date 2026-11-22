---
id: "note-conjugate-directions"
type: "note"
title: "Conjugate Directions"
primary_topic: "mathematics"
status: "draft"
review_status: "unreviewed"
origin: "recovered"
source_repository: "https://github.com/yifanxuaaa/ai-study-note"
source_commit: "cbec2c6634bbab56d94af7a3fae70121d02c1f50"
source_path: "math.md"
source_lines: [581, 672]
---

# Conjugate Directions

> Recovered draft. The original writing is preserved below; its mathematical and implementation claims have not been rechecked during recovery.

## Source

[Archived original writing](../../archive/ai-study-note/math.md) · [Source at the recovered commit](https://github.com/yifanxuaaa/ai-study-note/blob/cbec2c6634bbab56d94af7a3fae70121d02c1f50/math.md#L581-L672)

## Prerequisites

- [Quadratic Forms and Positive Definiteness](../quadratic-forms/index.md)
- [Steepest Descent](../steepest-descent/index.md)

## Recovered Writing

<!-- recovered:start -->
### Why need conjugate direction when we have steepest descent?

Based on the convergence analysis of steepest descent, although it converges to the minimum of $f(x)$, however, there is no guareenee of convergence in a finite number of steps. Thus, an algorithm that guarantees convergence in a finite number of steps is desirable.
### Orthognal Direction

Suppose we have a set of orthogonal search directions $d_{(0)}, d_{(1)}, \cdots, d_{(n-1)}$. In each search direction, we take exactly one step so that $e_{(i+1)}$ is perpendicular to $d_{(i)}$ for all $i$. And by taking n steps, $x_{n-1}$ converges to the true $x$ 

$$
\begin{align*}
x_{(i+1)} &= x_{(i)} + \alpha_{(i)} d_{(i)} \\
\end{align*}
$$

To find the step size $\alpha_{(i)}$, we use the fact that $e_{(i+1)}$ is perpendicular to $d_{(i)}$.

$$
\begin{align*}
 d_{(i)}^T e_{(i+1)} &= 0 \\
 d_{(i)}^T (e_{(i)} + \alpha_{(i)} d_{(i)}) &= 0 \\
 \alpha_{(i)} &= - \frac{d_{(i)}^T e_{(i)}}{d_{(i)}^T d_{(i)}}
\end{align*}
$$

**However e(i) is not known because x is not known.**

**Thus, we will introduce Conjugacy to compute $\alpha_{(i)}$ without knowing $e_{(i)}$ or $x$.**

### Conjugacy

The solution is to use a set of search directions that are conjugate(A-orthogonal $d_{(i)}^T A d_{(j)} = 0$) to each other.

From steepest descent, we know:

$$
\begin{align*}
\frac{d}{d\alpha_{(i)}} f(x_{(i+1)} ) &= 0 \\
f'(x_{(i+1)})^T \cdot \frac{d}{d\alpha_{(i)}} (x_{(i+1)} ) &= 0 \\
-r_{(i+1)}^T \cdot d_{(i)} &= 0 \\
d_{(i)}^T A e_{(i+1)} &= 0 \\
d_{(i)}^T A (e_{(i)} + \alpha_{(i)} d_{(i)}) &= 0 \\
d_{(i)}^T A e_{(i)} + \alpha_{(i)} d_{(i)}^T A d_{(i)} &= 0 \\
\alpha_{(i)} &= - \frac{d_{(i)}^T A e_{(i)}}{d_{(i)}^T A d_{(i)}}\\
&= \frac{d_{(i)}^T r_{(i)}}{d_{(i)}^T A d_{(i)}}
\end{align*}
$$

#### Prove that this procedure leads to $x$ in n steps

Let $e_{(0)} = \sum_{j=0}^{n-1} \delta_j d_{(j)}$, then we have:

$$
\begin{align*}
d_{(k)}^TA e_{(0)} &= \sum_{j=0}^{n-1} \delta_j d_{(k)}^T A d_{(j)} \\
d_{(k)}^TA e_{(0)}&= \delta_k d_{(k)}^T A d_{(k)} \\
\delta_k &= \frac{d_{(k)}^T A e_{(0)}}{d_{(k)}^T A d_{(k)}}\\
&= \frac{d_{(k)}^T A(e_{(0)} + \sum_{j=0}^{k-1} \alpha_{(j)} d_{(j)})}{d_{(k)}^T A d_{(k)}} \quad \text{ since } d_{(j<k)} \text{ are conjugate to } d_{(k)} \\
&= \frac{d_{(k)}^T A e_{(k)}}{d_{(k)}^T A d_{(k)}} \\
\end{align*}
$$

Thus, we can tell that $\delta_{k} = -\alpha_{(k)}$. And it leads to show that:

$$
\begin{align*}
e_{(k)} &= e_{(0)} + \sum_{i=0}^{k-1} \alpha_{(i)} d_{(i)} \\
&= \sum_{j=0}^{n-1} \delta_j d_{(j)} - \sum_{j=0}^{k-1} \delta_j d_{(j)} \\
&= \sum_{j=k}^{n-1} \delta_j d_{(j)} \\
\end{align*}
$$

So, when $k=n$, we have $e_{(n)} = 0$. Thus, the proof is complete.

### Gram-Schmidt Conjugate Direction

All we need now is to find a set of A-orthogonal search directions $\{d_0, d_1, \cdots, d_{n-1}\}$ from a set of linearly independent vectors $\{u_0, u_1, \cdots, u_{n-1}\}$.

By Gram-Schmidt process, we have:

$$
\begin{align*}
d_{(0)} &= u_{(0)} \\
d_{(1)} &= u_{(1)} - \frac{u_{(1)}^T A d_{(0)}  }{d_{(0)}^T A d_{(0)}} d_{(0)} \\
d_{(2)} &= u_{(2)} - \frac{u_{(2)}^T A d_{(0)}  }{d_{(0)}^T A d_{(0)}} d_{(0)} - \frac{u_{(2)}^T A d_{(1)}  }{d_{(1)}^T A d_{(1)}} d_{(1)} \\
\vdots \\
d_{(n-1)} &= u_{(n-1)} - \sum_{i=0}^{n-2} \frac{u_{(n-1)}^T A d_{(i)}  }{d_{(i)}^T A d_{(i)}} d_{(i)} \\
\end{align*}
$$

So, $d_{(i)} = u_{(i)} + \sum_{j=0}^{i-1} \beta_{ij} d_{(j)}$, where $\beta_{ij} = - \frac{u_{(i)}^T A d_{(j)}  }{d_{(j)}^T A d_{(j)}}$ for $i>j$ and $\beta_{ij} = 0$ for $i \leq j$.
<!-- recovered:end -->

## Used in / Applications

- [Conjugate Gradient](../conjugate-gradient/index.md)

## Reading Series

- [Mathematics Behind Policy Optimization](../../series/understanding-policy-optimization/index.md)

## Topic

[Mathematics, Probability & Statistics](../../topics/mathematics/index.md)
