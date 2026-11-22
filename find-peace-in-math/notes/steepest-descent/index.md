---
id: "note-steepest-descent"
type: "note"
title: "Steepest Descent"
primary_topic: "mathematics"
status: "draft"
review_status: "unreviewed"
origin: "recovered"
source_repository: "https://github.com/yifanxuaaa/ai-study-note"
source_commit: "cbec2c6634bbab56d94af7a3fae70121d02c1f50"
source_path: "math.md"
source_lines: [379, 580]
---

# Steepest Descent

> Recovered draft. The original writing is preserved below; its mathematical and implementation claims have not been rechecked during recovery.

## Source

[Archived original writing](../../archive/ai-study-note/math.md) · [Source at the recovered commit](https://github.com/yifanxuaaa/ai-study-note/blob/cbec2c6634bbab56d94af7a3fae70121d02c1f50/math.md#L379-L580)

## Prerequisites

- [Gradient and Level Curves](../gradient/index.md)
- [Quadratic Forms and Positive Definiteness](../quadratic-forms/index.md)

## Recovered Writing

<!-- recovered:start -->
We take a series of steps $x_{(1)}, x_{(2)}, \cdots, x_{(k)}$ until we are satsfied that $x_{(k)}$ is close enough to the minimum of $f(x)$.


When we take a step, we choose the direction in which decreases most quickly, which is the direction opposite to $f'(x)$. According to the notation we used in the previous section, the direction is $-f'(x_{(i)})=b - Ax_{(i)}$.

### Notation

- Direction of the steepest descent: $d_{(i)} = -f'(x_{(i)}) = b - Ax_{(i)}$
- error: $e_{(i)} = x_{(i)} - x$
- residual: $r_{(i)} = b - Ax_{(i)} = -Ae_{(i)} = -f'(x_{(i)})$
- $\alpha_{(i)}$: step size at $i$-th iteration
- $x_{(i+1)} = x_{(i)} + \alpha_{(i)} r_{(i)} \quad $ the update of $x$ at $i$-th iteration

### Choice of step size

We can choose the step size $\alpha_{(i)}$ to be the one that minimizes $f(x_{(i+1)})$. From basic calculus, we know that the minimum of $f(x_{(i+1)})$ is found when the derivative of $f(x_{(i+1)})$ with respect to $\alpha_{(i)}$ is 0.

By chain rule, we have:

$$
\begin{align*}
\frac{d}{d\alpha_{(i)}} f(x_{(i+1)}) &= \frac{d}{d\alpha_{(i)}} f(x_{(i)} + \alpha_{(i)} r_{(i)}) \\
&= f'(x_{(i)} + \alpha_{(i)} r_{(i)}) \cdot r_{(i)} \\
&= f'(x_{(i+1)}) \cdot r_{(i)} \\
\end{align*}
$$

From the derivation we can see that the step size $\alpha_{(i)}$ is the solution to the following equation:

$$
\begin{align*}
f'(x_{(i+1)}) \cdot r_{(i)} &= 0 \\
r_{(i+1)}^T \cdot r_{(i)} &= 0 \\
(b-Ax_{(i+1)})^T \cdot r_{(i)} &= 0 \\
(b-A(x_{(i)} + \alpha_{(i)} r_{(i)}))^T \cdot r_{(i)} &= 0 \\
(r_{(i)} - \alpha_{(i)} A r_{(i)})^T \cdot r_{(i)} &= 0 \\
r_{(i)}^T r_{(i)} - \alpha_{(i)} r_{(i)}^T A r_{(i)} &= 0 \\
\alpha_{(i)} &= \frac{r_{(i)}^T r_{(i)}}{r_{(i)}^T A r_{(i)}}
\end{align*}
$$


Putting it all together, we have:

$$
\begin{align*}
r_{(i)} &= b - A x_{(i)} \\
\alpha_{(i)} &= \frac{r_{(i)}^T r_{(i)}}{r_{(i)}^T A r_{(i)}} \\
x_{(i+1)} &= x_{(i)} + \alpha_{(i)} r_{(i)} \\
\end{align*}
$$

<img src="assets/math-steepest-gradient-descent.png" alt="steepest gradient descent"  style="zoom:50%;" />

Based on the illustration, where as the linear line through the graph is the line of search direction,  we see that $f$ is minimized along the search line where the gradient is perpendicular to the search line.


### Convergence Analysis

#### Single Eigenvector

Consider a eigenvector $x_{(i)}$ with eigenvalue $\lambda$ of $A$, we have:

$$
\begin{align*}
x_{(i+1)} &= x_{(i)} + \alpha_{(i)} r_{(i)} \\
&= x_{(i)} + \frac{r_{(i)}^T r_{(i)}}{r_{(i)}^T A r_{(i)}} r_{(i)} \\
&= x_{(i)} + \frac{r_{(i)}^T r_{(i)}}{\lambda r_{(i)}^T r_{(i)}} (b-\lambda x_{(i)}) \\
&= x_{(i)} + \frac{1}{\lambda} (b-\lambda x_{(i)}) \\
&= \frac{1}{\lambda} b \\
&= \frac{1}{\lambda}  Ax  \\
&= \frac{1}{\lambda} \lambda x \\
&= x \\
\end{align*}
$$

So as we can see that $x_{(i+1)} = x \implies e_{(i+1)} = 0$.

This means by choosing the step size $\alpha_{(i)} = \frac{1}{\lambda}$, we can converge to the minimum of $f(x)$ in one iteration.



#### General Convergence with Energy Norm

**Notation:**

Energy norm:
$
\left\| e \right\|_A = \sqrt{e^T A e}
$

Let $A$ be a symmetric matrix of $R^{n \times n}$, then we have n orthonormal eigenvectors $v_1, v_2, \cdots, v_n$ with corresponding eigenvalues $\lambda_1, \lambda_2, \cdots, \lambda_n$. And we scale each eigenvector to be of unit length.

$$
\begin{align*}
v_i^T v_j &= 1 \quad \text{if } i = j \\
v_i^T v_j &= 0 \quad \text{if } i \neq j \\
\end{align*}
$$

Express $e_{(i)}$ as a linear combination of the eigenvectors:

$$
\begin{align*}
e_{(i)} &= \sum_{j=1}^n \xi_j v_j \\
\end{align*}
$$

Then we have the following result:
$$
\begin{align*}
\left\| e_{(i)} \right\|^2 = \sum_{j=1}^n \xi_j^2 
\end{align*}
$$


$$
\begin{align*}
\left\| e_{(i)} \right\|_A^2 = \sum_{j=1}^n \xi_j^2 \lambda_j 
\end{align*}
$$


$$
r(i) = -A e_{(i)}  = - \sum_{j=1}^n \xi_j \lambda_j v_j
$$



$$
\begin{align*}
\left\| r_{(i)} \right\|^2  = \sum_{j=1}^n \xi_j^2 \lambda_j^2
\end{align*}
$$

$$
\begin{align*}
\left\| r_{(i)} \right\|_A^2 & = \sum_{j=1}^n \xi_j^2 \lambda_j^3
\end{align*}
$$

##### Analysis from the energy norm

Based on the result that $f(x_{(i)}) = f(x) + \frac{1}{2} (e_{(i)})^T A (e_{(i)})$. We know that minizing $f(x_{(i)})$ is equivalent to minizing $e_{(i)}^T A e_{(i)}$.

And we derive the sqaure of the energy norm of the error:

$$
\begin{align*}
\left\| e_{(i+1)} \right\|_A^2 &= \left\| e_{(i)} +\alpha_{(i)} r_{(i)} \right\|_A^2 \\
&= \left\| e_{(i)} \right\|_A^2 + 2 \alpha_{(i)}r_{(i)}^T A e_{(i)}  + \alpha_{(i)}^2 \left\| r_{(i)} \right\|_A^2 \\
&= \left\| e_{(i)} \right\|_A^2 - 2 \alpha_{(i)}r_{(i)}^T r_{(i)}  + \alpha_{(i)}^2 r_{(i)}^T A r_{(i)} \\
&= \left\| e_{(i)} \right\|_A^2 +  \alpha_{(i)}[ \alpha_{(i)} r_{(i)}^T A r_{(i)} - 2r_{(i)}^T r_{(i)} ] \\
&=  \left\| e_{(i)} \right\|_A^2 + \frac{r_{(i)}^T r_{(i)}}{r_{(i)}^T A r_{(i)}}[ \frac{r_{(i)}^T r_{(i)}}{r_{(i)}^T A r_{(i)}}r_{(i)}^TA r_{(i)} - 2r_{(i)}^T r_{(i)} ] \\
&=  \left\| e_{(i)} \right\|_A^2 + \frac{r_{(i)}^T r_{(i)}}{r_{(i)}^T A r_{(i)}}[r_{(i)}^T r_{(i)} - 2r_{(i)}^T r_{(i)} ] \\
&= \left\| e_{(i)} \right\|_A^2  - \frac{(r_{(i)}^T r_{(i)})^2}{r_{(i)}^T A r_{(i)}} \\
&= \left\| e_{(i)} \right\|_A^2  - \frac{(r_{(i)}^T r_{(i)})^2}{\left\| r_{(i)} \right\|_A^2} \\
& = \left\| e_{(i)} \right\|_A^2(1-\frac{(r_{(i)}^T r_{(i)})^2}{\left\|e_{(i)} \right\|_A^2 \left\| r_{(i)} \right\|_A^2}) \\
\end{align*}
$$

So the convegence depends on the upper bound for $w^2=1- \frac{(r_{(i)}^T r_{(i)})^2}{\left\|e_{(i)} \right\|_A^2 \left\| r_{(i)} \right\|_A^2}$

From the derivation from the notation section, we have:

$$
\begin{align*}
w^2 &= 1- \frac{(r_{(i)}^T r_{(i)})^2}{\left\|e_{(i)} \right\|_A^2 \left\| r_{(i)} \right\|_A^2}
&= 1- \frac{(\sum_{j} \xi_j^2 \lambda_j^2)^2}{(\sum_{j} \xi_j^2 \lambda_j^3)(\sum_{j} \xi_j^2 \lambda_j)}
\end{align*}
$$

If we can show that the upper bound of $w^2 \leq 1$, then we can show that the error will converge to 0.

Let $a_{j} = \xi_j \lambda_j^{3/2}$ and $b_{j} = \xi_j \lambda_j^{1/2}$, then we can rewrite $w^2$ as:

$$
\begin{align*}
w^2 &= 1- \frac{(\sum_{j} a_jb_j)^2}{(\sum_{j} a_j^2)(\sum_{j} b_j^2)}
\end{align*}
$$

By Cauchy-Schwarz inequality, we have:

$$
\begin{align*}
(\sum_{j} a_jb_j)^2 \leq (\sum_{j} a_j^2)(\sum_{j} b_j^2)
\end{align*}
$$

Therefore, we have:

$$
\begin{align*}
 0\leq w^2 \leq 1
\end{align*}
$$

Therefore, $e_{(i)}$ will converge to 0 as $i$ increases.
<!-- recovered:end -->

## Items to Recheck

- Recheck the single-eigenvector argument and the convergence bound; make all matrix assumptions explicit.

## Used in / Applications

- [Conjugate Directions](../conjugate-directions/index.md)
- [Conjugate Gradient](../conjugate-gradient/index.md)
- [Gradient Descent with Momentum](../momentum/index.md)

## Reading Series

- [Mathematics Behind Policy Optimization](../../series/understanding-policy-optimization/index.md)

## Topic

[Mathematics, Probability & Statistics](../../topics/mathematics/index.md)
