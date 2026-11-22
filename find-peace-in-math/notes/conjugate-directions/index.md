---
id: "note-conjugate-directions"
type: "note"
title: "Conjugate Directions"
primary_topic: "mathematics"
status: "draft"
review_status: "unreviewed"
origin: "rewritten"
source_repository: "https://github.com/yifanxuaaa/ai-study-note"
source_commit: "cbec2c6634bbab56d94af7a3fae70121d02c1f50"
source_path: "math.md"
source_lines: [581, 672]
---

# Conjugate Directions

> A-orthogonal search directions, the step size that needs no knowledge of the minimum, why n such steps reach the minimum of a quadratic, and how Gram–Schmidt conjugation builds the directions.

## Source

[Archived original writing](../../archive/ai-study-note/math.md) · [Source at the recovered commit](https://github.com/yifanxuaaa/ai-study-note/blob/cbec2c6634bbab56d94af7a3fae70121d02c1f50/math.md#L581-L672)

## Prerequisites

- [Quadratic Forms and Positive Definiteness](../quadratic-forms/index.md)
- [Eigenvalues and Eigenvectors](../eigenvalues-and-eigenvectors/index.md)
- [Steepest Descent](../steepest-descent/index.md)
- [Gradient and Level Curves](../gradient/index.md)

## Writing

<!-- recovered:start -->
### What it is

Let $A \in \mathbb{R}^{n \times n}$ be symmetric positive definite, $b \in \mathbb{R}^n$, and

$$
f(x) = \tfrac{1}{2} x^\top A x - b^\top x
$$

Its [gradient](../quadratic-forms/index.md#gradient) is $\nabla f(x) = Ax - b$, so $f$ has [exactly one minimizer](../quadratic-forms/index.md#minimizer), $x^* = A^{-1} b$, the solution of $Ax = b$. For an iterate $x_i$ write the error and the residual

$$
\begin{aligned}
e_i &= x_i - x^* \\
r_i &= b - A x_i = -A e_i = -\nabla f(x_i)
\end{aligned}
$$

The residual can be computed; the error cannot, because it needs $x^*$.

<a id="a-orthogonal"></a>
**A-orthogonal:** two vectors $u, v$ are A-orthogonal, or conjugate with respect to $A$, if

$$
u^\top A v = 0
$$

Because $A$ is symmetric positive definite, $\langle u, v \rangle_A = u^\top A v$ is an [inner product](../quadratic-forms/index.md#energy-inner-product), and conjugate means orthogonal in this inner product. With the [symmetric square root](../eigenvalues-and-eigenvectors/index.md#square-root) $A^{1/2}$ it is ordinary orthogonality after a change of variables: $u^\top A v = (A^{1/2} u)^\top (A^{1/2} v)$.

The method of conjugate directions takes nonzero, mutually conjugate directions $d_0, \dots, d_{n-1}$, starts anywhere at $x_0$, and moves once along each direction, $x_{i+1} = x_i + \alpha_i d_i$, with the step size

<a id="step-size"></a>
**Step size:** the step along $d_i$ uses only the residual,

$$
\alpha_i = \frac{d_i^\top r_i}{d_i^\top A d_i}
$$

<a id="main-fact"></a>
**Main fact:** after $n$ such steps the method stands at $x^*$, for every starting point; [the conjugate direction theorem](#n-steps) below. Each step removes, for good, the part of the error that lies along its own direction.

### Why conjugate, not orthogonal

[Steepest descent](../steepest-descent/index.md) steps along the residual, and [its next residual is orthogonal to the last one](../steepest-descent/index.md#orthogonal-residuals). On elongated contours this makes it zigzag, and in general it never lands exactly on $x^*$. A better plan would be $n$ orthogonal directions with one step each, where each step makes the error orthogonal to its direction, so that the error has nothing left along it. That step size, however, needs the error:

$$
d_i^\top e_{i+1} = d_i^\top (e_i + \alpha_i d_i) = 0
\;\Rightarrow\;
\alpha_i = -\frac{d_i^\top e_i}{d_i^\top d_i}
$$

Ask instead for the error to be A-orthogonal to the direction. Since $A e_i = -r_i$, the unknown error drops out:

$$
\begin{aligned}
d_i^\top A e_{i+1} = d_i^\top A (e_i + \alpha_i d_i) &= 0 \\
\Rightarrow\; \alpha_i = -\frac{d_i^\top A e_i}{d_i^\top A d_i} &= \frac{d_i^\top r_i}{d_i^\top A d_i}
\end{aligned}
$$

This is the [step size](#step-size), and it is not an arbitrary choice: it is the step that goes to the lowest point of $f$ on the search line.

> <a id="exact-line-search"></a>
> **Exact line search:** for any point $x_i$ and any direction $d_i \neq 0$, the function $\alpha \mapsto f(x_i + \alpha d_i)$ is smallest at $\alpha_i = \frac{d_i^\top r_i}{d_i^\top A d_i}$, and at $x_{i+1} = x_i + \alpha_i d_i$
>
> $$
> d_i^\top r_{i+1} = 0, \quad \text{that is} \quad d_i^\top A e_{i+1} = 0
> $$

**Idea.** Along a line, $f$ is a parabola that opens upwards. Its lowest point is where its derivative, the gradient's component along the line, is zero.

1. Write $\varphi(\alpha) = f(x_i + \alpha d_i)$ and differentiate by the chain rule, with $\nabla f(x) = Ax - b$.

   $$
   \varphi'(\alpha) = d_i^\top \big( A (x_i + \alpha d_i) - b \big)
   $$

2. Separate the terms in $\alpha$, with $b - A x_i = r_i$.

   $$
   = -d_i^\top r_i + \alpha\, d_i^\top A d_i
   $$

3. The slope $d_i^\top A d_i$ is positive because $A$ is positive definite and $d_i \neq 0$. So $\varphi'$ increases, $\varphi$ is a parabola that opens upwards, and its minimum is where $\varphi' = 0$.

   $$
   \alpha_i = \frac{d_i^\top r_i}{d_i^\top A d_i}
   $$

4. At $\alpha_i$, step 1 reads $d_i^\top (A x_{i+1} - b) = 0$, and $A x_{i+1} - b = -r_{i+1} = A e_{i+1}$.

   $$
   d_i^\top r_{i+1} = 0, \qquad d_i^\top A e_{i+1} = 0 \qquad \blacksquare
   $$

**So.** The method stops on each line at the point where the line [touches a contour](../gradient/index.md#normal-to-level-set) of $f$: the gradient there is perpendicular to the line. The step size holds for any direction; what conjugacy adds is that later steps do not undo the work of earlier ones.

### Why n steps suffice

![The contour ellipses of f(x) = ½xᵀAx − bᵀx with A = [[3, 2], [2, 6]] and b = (2, −8). From x₀ = (−4, 2) a green step along d₀ = (1, 0) stops at x₁ = (−2/3, 2), where the horizontal line touches a contour; a second green step along the conjugate direction d₁ = (−2/3, 1) ends exactly at the minimum x* = (2, −2). A dashed grey path from the same start, steepest descent, zigzags towards x* and has not reached it after nine steps.](assets/two-steps.svg)
![The same picture after the change of variables y = A^(1/2) x. The contours become circles around y*. The first step ends where it touches a circle, and the second step goes along the radius to the centre; the two steps meet at a right angle.](assets/stretched.svg)

In the first picture the two steps are not perpendicular, yet two steps are enough. The second picture explains why. With $y = A^{1/2} x$, the function is $f(x) = f(x^*) + \frac{1}{2} \lVert y - y^* \rVert^2$, so its contours are circles, and the conjugate directions become perpendicular ones. On circles, one step along each of $n$ perpendicular directions, each to the lowest point on its line, reaches the centre: every step clears one coordinate of $y - y^*$ and leaves the others alone. The theorem says the same thing without changing variables.

> <a id="n-steps"></a>
> **Conjugate direction theorem:** let $d_0, \dots, d_{n-1}$ be nonzero and mutually A-orthogonal, let $x_0$ be any point, and let $x_{i+1} = x_i + \alpha_i d_i$ with the [step size](#step-size) $\alpha_i$. Then the directions are a basis of $\mathbb{R}^n$, and if $e_0 = \sum_{j=0}^{n-1} \delta_j d_j$, then for $k = 0, \dots, n$
>
> $$
> e_k = \sum_{j=k}^{n-1} \delta_j d_j, \qquad d_j^\top r_k = 0 \ \text{ for all } j < k
> $$
>
> In particular $x_n = x^*$: the method reaches the minimum in at most $n$ steps.

**Idea.** Write the first error in the conjugate basis. Multiplying by $d_k^\top A$ picks out one coordinate, and the step along $d_k$ turns out to be exactly minus that coordinate. So each step deletes one term of the expansion, and the terms left are conjugate to every direction already used.

1. Suppose a combination of the directions is zero. Multiply it on the left by $d_k^\top A$; by conjugacy every term with $j \neq k$ vanishes.

   $$
   \sum_{j} c_j d_j = 0 \;\Rightarrow\; c_k\, d_k^\top A d_k = 0
   $$

2. $d_k^\top A d_k > 0$, because $A$ is positive definite and $d_k \neq 0$. So every $c_k = 0$: the $n$ directions are linearly independent, a basis of $\mathbb{R}^n$, and $e_0$ has coordinates $\delta_j$ in it.

   $$
   e_0 = \sum_{j=0}^{n-1} \delta_j d_j
   $$

3. Multiply the expansion by $d_k^\top A$; conjugacy again leaves one term.

   $$
   d_k^\top A e_0 = \delta_k\, d_k^\top A d_k
   $$

4. Each step adds $\alpha_i d_i$ to $x$, and so to the error: $e_{i+1} = e_i + \alpha_i d_i$. After $k$ steps:

   $$
   e_k = e_0 + \sum_{i=0}^{k-1} \alpha_i d_i
   $$

5. Multiply by $d_k^\top A$. Every added term has $i < k$ and vanishes by conjugacy.

   $$
   d_k^\top A e_k = d_k^\top A e_0
   $$

6. Write the step size with $r_k = -A e_k$.

   $$
   \alpha_k = \frac{d_k^\top r_k}{d_k^\top A d_k} = -\frac{d_k^\top A e_k}{d_k^\top A d_k}
   $$

7. Replace the numerator by step 5, then use step 3.

   $$
   = -\frac{d_k^\top A e_0}{d_k^\top A d_k} = -\delta_k
   $$

8. Put $\alpha_i = -\delta_i$ into step 4. The first $k$ terms of the expansion cancel.

   $$
   \begin{aligned}
   e_k &= \textcolor{#b2573f}{\sum_{j=0}^{k-1} \delta_j d_j} + \sum_{j=k}^{n-1} \delta_j d_j - \textcolor{#b2573f}{\sum_{i=0}^{k-1} \delta_i d_i} \\
   &= \sum_{j=k}^{n-1} \delta_j d_j
   \end{aligned}
   $$

9. For $j < k$, multiply by $d_j^\top A$. Every remaining term has an index $i \geq k > j$, so it vanishes by conjugacy; and $A e_k = -r_k$.

   $$
   \begin{aligned}
   d_j^\top r_k &= -d_j^\top A e_k \\
   &= -\sum_{i=k}^{n-1} \delta_i\, d_j^\top A d_i = 0
   \end{aligned}
   $$

10. At $k = n$ the sum in step 8 is empty.

    $$
    e_n = 0, \qquad x_n = x^* \qquad \blacksquare
    $$

**So.** The error after $k$ steps is A-orthogonal to all $k$ directions used, and the residual is orthogonal to them. The method never has to revisit a direction, and the iteration finishes in at most $n$ steps; it stops early only if the remaining coordinates $\delta_k, \dots, \delta_{n-1}$ are already zero. [Conjugate Gradient](../conjugate-gradient/index.md) relies on the second identity, $d_j^\top r_k = 0$, to make its directions cheap.

### Gram–Schmidt conjugation

The theorem needs $n$ mutually conjugate directions. Ordinary Gram–Schmidt, done in the inner product $\langle u, v \rangle_A$, makes them out of any linearly independent vectors.

![Gram–Schmidt conjugation with A = [[3, 2], [2, 6]] and the coordinate axes as u₀ and u₁. The first direction d₀ = u₀ = (1, 0) ends on the ellipse xᵀAx = d₀ᵀAd₀. The vector u₁ = (0, 1) is corrected by β₁₀d₀ = (−2/3, 0), drawn as a dashed rust arrow, which gives d₁ = (−2/3, 1). The dashed tangent of the ellipse at the tip of d₀ is parallel to d₁.](assets/gram-schmidt.svg)

> <a id="gram-schmidt-conjugation"></a>
> **Gram–Schmidt conjugation:** let $u_0, \dots, u_{n-1}$ be linearly independent. Set $d_0 = u_0$ and, for $i \geq 1$,
>
> $$
> d_i = u_i + \sum_{j=0}^{i-1} \beta_{ij} d_j, \qquad \beta_{ij} = -\frac{u_i^\top A d_j}{d_j^\top A d_j}
> $$
>
> Then $d_0, \dots, d_{n-1}$ are nonzero and mutually A-orthogonal, and $\operatorname{span}\{d_0, \dots, d_k\} = \operatorname{span}\{u_0, \dots, u_k\}$ for every $k$.

**Idea.** $-\beta_{ij} d_j$ is the A-projection of $u_i$ on $d_j$. Subtracting the projections on all earlier directions leaves the part of $u_i$ that is A-orthogonal to them. The proof is by induction on $i$.

1. Start: $d_0 = u_0$, which is nonzero because the $u_j$ are linearly independent. Assume that $d_0, \dots, d_{i-1}$ are nonzero, mutually conjugate and span $\operatorname{span}\{u_0, \dots, u_{i-1}\}$.

   $$
   d_0 = u_0 \neq 0
   $$

2. For $j < i$, multiply the definition of $d_i$ by $d_j^\top A$. The earlier directions are conjugate, so only the term with $d_j$ is left.

   $$
   d_j^\top A d_i = d_j^\top A u_i + \beta_{ij}\, d_j^\top A d_j
   $$

3. Put in $\beta_{ij}$. $A$ is symmetric, so $d_j^\top A u_i = u_i^\top A d_j$.

   $$
   = u_i^\top A d_j - u_i^\top A d_j = 0
   $$

4. The sum in the definition lies in $\operatorname{span}\{d_0, \dots, d_{i-1}\} = \operatorname{span}\{u_0, \dots, u_{i-1}\}$, so $d_i$ and $u_i$ differ by a vector of that span.

   $$
   \operatorname{span}\{d_0, \dots, d_i\} = \operatorname{span}\{u_0, \dots, u_i\}
   $$

5. If $d_i$ were zero, then $u_i = -\sum_j \beta_{ij} d_j$ would lie in $\operatorname{span}\{u_0, \dots, u_{i-1}\}$, against the linear independence of the $u_j$.

   $$
   d_i \neq 0 \qquad \blacksquare
   $$

**So.** Any basis can be turned into conjugate directions, and the method of conjugate directions can then run.

**The cost.** Step $i$ needs every earlier direction $d_j$ and its product $A d_j$, and $i$ coefficients $\beta_{ij}$. For a dense $A$, the products $A d_j$ cost $n^2$ multiplications each, the coefficients and the update $2in$ more at step $i$; in all

$$
\sum_{i=0}^{n-1} \big( n^2 + 2in \big) = 2n^3 - n^2
$$

multiplications, and $n^2$ numbers of memory to keep the directions. That is of the order of solving $Ax = b$ directly by elimination, so with an arbitrary basis the method offers no saving. [Conjugate Gradient](../conjugate-gradient/index.md#one-term) chooses $u_i = r_i$, the residuals; then all but the last coefficient $\beta_{ij}$ are zero, and only the last direction has to be kept.

### Example

Take $A = \begin{pmatrix} 3 & 2 \\ 2 & 6 \end{pmatrix}$, $b = (2, -8)$, so $x^* = (2, -2)$, as in the pictures.

- **Directions.** Conjugate the coordinate axes $u_0 = (1, 0)$, $u_1 = (0, 1)$. Then $d_0 = (1, 0)$, $d_0^\top A d_0 = 3$, $u_1^\top A d_0 = 2$, so $\beta_{10} = -\frac{2}{3}$ and $d_1 = (-\frac{2}{3}, 1)$. Check: $A d_1 = (0, \frac{14}{3})$, and $d_0^\top A d_1 = 0$.
- **First step.** From $x_0 = (-4, 2)$: $r_0 = b - A x_0 = (10, -12)$, $\alpha_0 = \frac{10}{3}$, and $x_1 = (-\frac{2}{3}, 2)$. The new residual $r_1 = (0, -\frac{56}{3})$ is orthogonal to $d_0$.
- **Second step.** $\alpha_1 = \frac{d_1^\top r_1}{d_1^\top A d_1} = \frac{-56/3}{14/3} = -4$, and $x_2 = x_1 - 4 d_1 = (2, -2) = x^*$.
- **The coordinates of the error.** $e_0 = (-6, 4) = -\frac{10}{3} d_0 + 4 d_1$, so $\delta_0 = -\alpha_0$ and $\delta_1 = -\alpha_1$, as in step 7 of the theorem.

### Remarks

**Each iterate is the best one so far.** Since $f(x) = f(x^*) + \frac{1}{2} e^\top A e$ and the directions are conjugate, an error $e = \sum_j c_j d_j$ gives $f(x) - f(x^*) = \frac{1}{2} \sum_j c_j^2\, d_j^\top A d_j$. On $x_0 + \operatorname{span}\{d_0, \dots, d_{k-1}\}$ the coordinates $c_0, \dots, c_{k-1}$ are free and the others are fixed at $\delta_k, \dots, \delta_{n-1}$; the sum is smallest with the free ones zero, which is $e_k$. So $x_k$ minimizes $f$ over all of $x_0 + \operatorname{span}\{d_0, \dots, d_{k-1}\}$, not only along the last line.

**Eigenvectors are conjugate.** Orthonormal eigenvectors $v_i$ of $A$ satisfy $v_i^\top A v_j = \lambda_j v_i^\top v_j = 0$ for $i \neq j$, so they are both orthogonal and conjugate. With them the method steps along the axes of the ellipses. Finding them, however, costs more than solving $Ax = b$.

**Exact arithmetic.** The $n$-step guarantee assumes exact arithmetic. In floating point, rounding slowly destroys conjugacy, and in practice the method is stopped when the residual is small, often well before $n$ steps.

### Where it is used

- [Conjugate Gradient](../conjugate-gradient/index.md): the method of conjugate directions with Gram–Schmidt conjugation of the residuals, $u_i = r_i$. The conjugate direction theorem gives its $n$-step guarantee, and the orthogonality $d_j^\top r_k = 0$ for $j < k$ is what makes all but one coefficient $\beta_{ij}$ vanish.
<!-- recovered:end -->

## Items to Recheck

- Rewritten; the author has not reviewed this version yet. Status left at Draft.
- Notation: $d_{(i)}, e_{(i)}, r_{(i)}, \alpha_{(i)}$ are now $d_i, e_i, r_i, \alpha_i$; the minimizer is $x^*$ instead of $x$; $f'$ is $\nabla f$; transposes are $^\top$. The constant $c$ of the archive's quadratic is dropped (it does not change the minimizer).
- Added a formal setting and the definition of A-orthogonality, with the inner product $\langle u, v \rangle_A$ and the view through $A^{1/2}$.
- "Why need conjugate direction" and "Orthogonal Direction" are kept as one section, "Why conjugate, not orthogonal": the orthogonal step $\alpha_i = -d_i^\top e_i / d_i^\top d_i$ needs the error, the A-orthogonal one does not.
- The archive's derivation of $\alpha_i$ from $\frac{d}{d\alpha} f(x_{(i+1)}) = 0$ is now the "Exact line search" statement with a four-step proof. It holds for any direction, not only conjugate ones.
- The proof that the procedure reaches $x$ in $n$ steps keeps the archive's argument (expand $e_0$ in the conjugate basis, $\delta_k = -\alpha_k$, $e_k = \sum_{j \geq k} \delta_j d_j$) as a ten-step proof. Added: the proof that conjugate directions are linearly independent (the archive assumed the expansion exists), and $d_j^\top r_k = 0$ for $j < k$, which the Conjugate Gradient draft proves separately.
- The archive's step "$d_{(k)}^T A(e_{(0)} + \sum_{j<k} \alpha_{(j)} d_{(j)})$ since $d_{(j<k)}$ are conjugate to $d_{(k)}$" is now steps 4 and 5; the sign of $\delta_k$ relative to $\alpha_k$ is checked in the example.
- Gram–Schmidt conjugation: the formulas are kept; added a statement with an inductive proof (conjugacy, equal spans, nonzero directions) and the cost count $2n^3 - n^2$ multiplications for dense $A$ and $n^2$ numbers of memory. The archive's remark that caching all earlier directions is not memory efficient was at the start of its Conjugate Gradient section; it is now the cost paragraph here.
- Added: three pictures (`two-steps.svg`, `stretched.svg`, `gram-schmidt.svg`, drawn by `math-zen/tools/figures/conjugate-directions.py`), the worked example with $A = \begin{pmatrix} 3 & 2 \\ 2 & 6 \end{pmatrix}$, $b = (2, -8)$, and three remarks. The remark on floating point and the comparison with elimination are stated without proof.
- Spelling fixed ("guareenee", "Orthognal").

## Used in / Applications

- [Conjugate Gradient](../conjugate-gradient/index.md)

## Reading Series

- [Mathematics Behind Policy Optimization](../../series/understanding-policy-optimization/index.md)

## Topic

[Mathematics, Probability & Statistics](../../topics/mathematics/index.md)
