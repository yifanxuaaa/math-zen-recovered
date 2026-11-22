---
id: "note-steepest-descent"
type: "note"
title: "Steepest Descent"
primary_topic: "mathematics"
status: "draft"
review_status: "unreviewed"
origin: "rewritten"
source_repository: "https://github.com/yifanxuaaa/ai-study-note"
source_commit: "cbec2c6634bbab56d94af7a3fae70121d02c1f50"
source_path: "math.md"
source_lines: [379, 580]
---

# Steepest Descent

> Steepest descent with exact line search on a quadratic: the step size, why successive residuals are orthogonal, and why the error shrinks by at least (κ − 1)/(κ + 1) per step.

## Source

[Archived original writing](../../archive/ai-study-note/math.md) · [Source at the recovered commit](https://github.com/yifanxuaaa/ai-study-note/blob/cbec2c6634bbab56d94af7a3fae70121d02c1f50/math.md#L379-L580)

## Prerequisites

- [Gradient and Level Curves](../gradient/index.md)
- [Quadratic Forms and Positive Definiteness](../quadratic-forms/index.md)
- [Eigenvalues and Eigenvectors](../eigenvalues-and-eigenvectors/index.md)

## Writing

<!-- recovered:start -->
### What it is

Let $A \in \mathbb{R}^{n \times n}$ be symmetric positive definite and $b \in \mathbb{R}^n$. The problem is to minimize the quadratic

$$
f(x) = \tfrac{1}{2} x^\top A x - b^\top x
$$

Two facts about it are used throughout; both are proved in Quadratic Forms and Positive Definiteness. Its [gradient](../quadratic-forms/index.md#gradient) is $\nabla f(x) = Ax - b$, and its [only minimizer](../quadratic-forms/index.md#minimizer) $x^*$ is the solution of $Ax = b$. Around $x^*$, expanding $f(x^* + e)$ and using $Ax^* = b$ leaves

$$
f(x^* + e) = f(x^*) + \tfrac{1}{2} e^\top A e
$$

So minimizing $f$ and solving $Ax = b$ are the same problem. Steepest descent solves it by a sequence of points $x_0, x_1, x_2, \dots$, each lower than the one before. At the point $x_i$ write

$$
\begin{aligned}
e_i &= x_i - x^* \\
r_i &= b - A x_i = -\nabla f(x_i) = -A e_i
\end{aligned}
$$

the error and the residual. The last equality is $b = Ax^*$. The residual is the negative gradient, the direction in which $f$ [decreases fastest](../gradient/index.md#steepest-ascent), and it can be computed without knowing $x^*$.

<a id="iteration"></a>
**Steepest descent:** from a starting point $x_0$, repeat until $r_i$ is small enough (at $r_i = 0$ the point is $x^*$):

$$
\begin{aligned}
r_i &= b - A x_i \\
\alpha_i &= \frac{r_i^\top r_i}{r_i^\top A r_i} \\
x_{i+1} &= x_i + \alpha_i r_i
\end{aligned}
$$

Each step goes downhill along $r_i$, as far as $f$ keeps decreasing on that line. The step size $\alpha_i$ is [the exact line search](#exact-line-search), and the path turns by a right angle at every step because [successive residuals are orthogonal](#orthogonal-residuals).

![Six steps of steepest descent on the elliptical contours of f, for A with eigenvalues 7 and 2, from x₀ = (−2, −2) to the minimizer x* = (2, −2). The path zigzags: each segment ends where it touches a contour, and the next segment leaves at a right angle. The dashed lines through x* are the two eigenvector directions.](assets/zigzag.svg)

### The step size

![The contours of f and the first search line, through x₀ in the direction r₀. Gradient arrows are drawn at points along the line. Before x₁ they lean back against the direction of the line, after x₁ they lean forward, and at x₁ the gradient is at a right angle to the line, where the line touches the contour through x₁.](assets/line-search.svg)
![The height f(x₀ + α r₀) along the same line, against the step size α: a parabola that opens upward. Its slope at α = 0 is −r₀ᵀr₀, and its lowest point, at α₀, is x₁, where the slope is 0. The dots are the points of the first picture.](assets/line-parabola.svg)

On the search line through $x_i$ in the direction $r_i$, $f$ is a parabola in the step $\alpha$. Its slope at a point of the line is the gradient there dotted with $r_i$: negative while the gradient leans against the line, positive after, and zero where the gradient is at a right angle to it.

> <a id="exact-line-search"></a>
> **Exact line search:** if $r_i \neq 0$, then $f(x_i + \alpha r_i)$ is smallest at exactly one $\alpha$,
>
> $$
> \alpha_i = \frac{r_i^\top r_i}{r_i^\top A r_i}
> $$

**Idea.** The slope along the line is linear in $\alpha$ and increasing, so the parabola has one lowest point, where the slope is zero.

1. Write the height of $f$ along the search line as a function of $\alpha$.

   $$
   \varphi(\alpha) = f(x_i + \alpha r_i)
   $$

2. Chain rule, [the directional derivative](../gradient/index.md#directional-derivative), with $\nabla f(x) = Ax - b$.

   $$
   \begin{aligned}
   \varphi'(\alpha) &= \nabla f(x_i + \alpha r_i)^\top r_i \\
   &= -\big(b - A(x_i + \alpha r_i)\big)^\top r_i
   \end{aligned}
   $$

3. $b - A x_i = r_i$, and $(A r_i)^\top r_i = r_i^\top A r_i$.

   $$
   \begin{aligned}
   \varphi'(\alpha) &= -(r_i - \alpha A r_i)^\top r_i \\
   &= -r_i^\top r_i + \alpha\, r_i^\top A r_i
   \end{aligned}
   $$

4. The slope $r_i^\top A r_i$ of $\varphi'$ is positive, since $A$ is positive definite and $r_i \neq 0$. So $\varphi$ decreases while $\varphi' < 0$ and increases after: its only minimum is where $\varphi' = 0$.

   $$
   \varphi'(\alpha) = 0 \iff \alpha = \frac{r_i^\top r_i}{r_i^\top A r_i} \qquad \blacksquare
   $$

**So.** The line search needs no search: one formula gives the step, and $\alpha_i > 0$, so the step goes downhill.

### The zigzag

> <a id="orthogonal-residuals"></a>
> **Orthogonal residuals:** if $r_i \neq 0$, the next residual is orthogonal to this one,
>
> $$
> r_{i+1}^\top r_i = 0
> $$

**Idea.** At the lowest point of the line the slope along the line is zero, and that slope is the new gradient dotted with the line's direction.

1. At $\alpha_i$, the lowest point, the slope is zero, by step 4 of the [exact line search](#exact-line-search).

   $$
   \varphi'(\alpha_i) = 0
   $$

2. Step 2 of the line search at $\alpha_i$, where $x_i + \alpha_i r_i = x_{i+1}$ and so $b - A x_{i+1} = r_{i+1}$.

   $$
   \varphi'(\alpha_i) = -r_{i+1}^\top r_i
   $$

3. Steps 1 and 2.

   $$
   r_{i+1}^\top r_i = 0 \qquad \blacksquare
   $$

**So.** Each step stops where the search line touches a contour of $f$, and the next step leaves at a right angle, along the new negative gradient: the path zigzags. In two dimensions $r_{i+2}$ and $r_i$ are both orthogonal to $r_{i+1}$, so they are parallel, and the path uses only two directions, again and again. A method that never searches a direction twice is the subject of [Conjugate Directions](../conjugate-directions/index.md#n-steps).

### How fast it converges

<a id="energy-norm"></a>
**Energy norm:** $\lVert e \rVert_A = \sqrt{e^\top A e}$, a norm because $A$ is positive definite ([energy inner product](../quadratic-forms/index.md#energy-inner-product)). By the expansion around $x^*$,

$$
f(x) - f(x^*) = \tfrac{1}{2} \lVert x - x^* \rVert_A^2
$$

so the energy norm of the error measures how far $f$ is above its minimum, and the exact line search makes $\lVert e_{i+1} \rVert_A$ as small as it can be on the search line.

$A$ is symmetric, so it has orthonormal eigenvectors $v_1, \dots, v_n$, with eigenvalues $\lambda_1, \dots, \lambda_n$, all positive. Write $\lambda_{\min}$ and $\lambda_{\max}$ for the smallest and the largest, and

$$
\kappa = \frac{\lambda_{\max}}{\lambda_{\min}} \geq 1
$$

for the condition number of $A$. [Expand the error in the eigenvectors](../eigenvalues-and-eigenvectors/index.md#eigenbasis), $e_i = \sum_j \xi_j v_j$ (the coefficients $\xi_j$ depend on $i$). Then $r_i = -A e_i = -\sum_j \xi_j \lambda_j v_j$, and since $v_j^\top v_k$ is 1 for $j = k$ and 0 otherwise,

$$
\begin{aligned}
\lVert e_i \rVert_A^2 &= \textstyle\sum_j \xi_j^2 \lambda_j \\
r_i^\top r_i &= \textstyle\sum_j \xi_j^2 \lambda_j^2 \\
r_i^\top A r_i &= \textstyle\sum_j \xi_j^2 \lambda_j^3
\end{aligned}
$$

> <a id="error-after-one-step"></a>
> **Error after one step:** if $r_i \neq 0$, then $\lVert e_{i+1} \rVert_A = \omega_i \lVert e_i \rVert_A$ with
>
> $$
> \begin{aligned}
> \omega_i^2 &= 1 - \frac{(r_i^\top r_i)^2}{(r_i^\top A r_i)\, \lVert e_i \rVert_A^2} \\
> &= 1 - \frac{\left(\sum_j \xi_j^2 \lambda_j^2\right)^2}{\left(\sum_j \xi_j^2 \lambda_j^3\right)\left(\sum_j \xi_j^2 \lambda_j\right)}
> \end{aligned}
> $$

**Idea.** Expand the energy norm of $e_{i+1} = e_i + \alpha_i r_i$ and put in $\alpha_i$.

1. Subtract $x^*$ from both sides of $x_{i+1} = x_i + \alpha_i r_i$.

   $$
   e_{i+1} = e_i + \alpha_i r_i
   $$

2. Expand the energy norm. $A$ is symmetric, so the two cross terms are equal.

   $$
   \lVert e_{i+1} \rVert_A^2 = \lVert e_i \rVert_A^2 + 2 \alpha_i\, r_i^\top A e_i + \alpha_i^2\, r_i^\top A r_i
   $$

3. $A e_i = -r_i$.

   $$
   \lVert e_{i+1} \rVert_A^2 = \lVert e_i \rVert_A^2 - 2 \alpha_i\, r_i^\top r_i + \alpha_i^2\, r_i^\top A r_i
   $$

4. Put in $\alpha_i = \frac{r_i^\top r_i}{r_i^\top A r_i}$: the last two terms are $-2\frac{(r_i^\top r_i)^2}{r_i^\top A r_i} + \frac{(r_i^\top r_i)^2}{r_i^\top A r_i}$.

   $$
   \lVert e_{i+1} \rVert_A^2 = \lVert e_i \rVert_A^2 - \frac{(r_i^\top r_i)^2}{r_i^\top A r_i}
   $$

5. Factor out $\lVert e_i \rVert_A^2$, which is not zero because $e_i = -A^{-1} r_i \neq 0$, and write each term with the sums above.

   $$
   \begin{aligned}
   \lVert e_{i+1} \rVert_A^2 &= \lVert e_i \rVert_A^2\, \omega_i^2 \\
   \omega_i^2 &= 1 - \frac{\left(\sum_j \xi_j^2 \lambda_j^2\right)^2}{\left(\sum_j \xi_j^2 \lambda_j^3\right)\left(\sum_j \xi_j^2 \lambda_j\right)} \qquad \blacksquare
   \end{aligned}
   $$

**So.** With $a_j = \xi_j \lambda_j^{3/2}$ and $b_j = \xi_j \lambda_j^{1/2}$ the fraction is $\frac{(\sum_j a_j b_j)^2}{(\sum_j a_j^2)(\sum_j b_j^2)}$, which lies in $(0, 1]$ by the Cauchy–Schwarz inequality. So $0 \leq \omega_i < 1$: every step lowers the error. $\omega_i = 0$ exactly when the vectors $a$ and $b$ are parallel, that is when all $\lambda_j$ with $\xi_j \neq 0$ are one value $\lambda$: then $e_i$ is an eigenvector, $r_i = -\lambda e_i$, $\alpha_i = \frac{1}{\lambda}$, and $x_{i+1} = x^*$ in one step. But $\omega_i < 1$ alone does not make the error tend to zero, since $\omega_i$ could creep towards 1 from step to step. The next bound rules that out.

> <a id="convergence-bound"></a>
> **Convergence bound:** at every step,
>
> $$
> \begin{aligned}
> \lVert e_{i+1} \rVert_A &\leq \frac{\kappa - 1}{\kappa + 1} \lVert e_i \rVert_A \\
> \text{so} \quad \lVert e_i \rVert_A &\leq \left(\frac{\kappa - 1}{\kappa + 1}\right)^{i} \lVert e_0 \rVert_A
> \end{aligned}
> $$

**Idea.** The exact step does at least as well as any other step along $r_i$. The fixed step $\alpha = \frac{2}{\lambda_{\min} + \lambda_{\max}}$ multiplies the part of the error along each eigenvector by $1 - \alpha \lambda_j$, and all these factors are at most $\frac{\kappa - 1}{\kappa + 1}$ in size.

1. If $r_i = 0$, then $e_i = 0$ and there is nothing to prove. Otherwise $x_{i+1}$ is the lowest point of $f$ on the search line, and $f(x) - f(x^*) = \frac{1}{2}\lVert x - x^* \rVert_A^2$ by the [energy norm](#energy-norm). So for every real $\alpha$

   $$
   \begin{aligned}
   \tfrac{1}{2}\lVert e_i + \alpha r_i \rVert_A^2 &= f(x_i + \alpha r_i) - f(x^*) \\
   &\geq f(x_{i+1}) - f(x^*) \\
   &= \tfrac{1}{2}\lVert e_{i+1} \rVert_A^2
   \end{aligned}
   $$

2. $r_i = -A e_i$, and $A v_j = \lambda_j v_j$.

   $$
   \begin{aligned}
   e_i + \alpha r_i &= (I - \alpha A) e_i \\
   &= \textstyle\sum_j \xi_j (1 - \alpha \lambda_j)\, v_j
   \end{aligned}
   $$

3. The energy norm in the eigenvectors, as for $\lVert e_i \rVert_A^2$ above, with $\xi_j (1 - \alpha \lambda_j)$ in place of $\xi_j$.

   $$
   \lVert e_i + \alpha r_i \rVert_A^2 = \sum_j \xi_j^2 \lambda_j (1 - \alpha \lambda_j)^2
   $$

4. Take $\alpha = \frac{2}{\lambda_{\min} + \lambda_{\max}}$. Then $1 - \alpha \lambda$ decreases in $\lambda$ from $\frac{\lambda_{\max} - \lambda_{\min}}{\lambda_{\max} + \lambda_{\min}}$ at $\lambda_{\min}$ to its negative at $\lambda_{\max}$; divide above and below by $\lambda_{\min}$. For every $j$:

   $$
   |1 - \alpha \lambda_j| \leq \frac{\lambda_{\max} - \lambda_{\min}}{\lambda_{\max} + \lambda_{\min}} = \frac{\kappa - 1}{\kappa + 1}
   $$

5. Put step 4 into step 3, and $\sum_j \xi_j^2 \lambda_j = \lVert e_i \rVert_A^2$.

   $$
   \lVert e_i + \alpha r_i \rVert_A^2 \leq \left(\frac{\kappa - 1}{\kappa + 1}\right)^2 \lVert e_i \rVert_A^2
   $$

6. Steps 1 and 5, and the square root. Applied to the iterations $0, 1, \dots, i - 1$ in turn, it gives the second inequality.

   $$
   \lVert e_{i+1} \rVert_A \leq \frac{\kappa - 1}{\kappa + 1} \lVert e_i \rVert_A \qquad \blacksquare
   $$

**So.** The error shrinks at least geometrically, at a rate set only by $\kappa$. If $\kappa = 1$, $A$ is a multiple of $I$, every error is an eigenvector and one step reaches $x^*$. If $\kappa$ is large, $\frac{\kappa - 1}{\kappa + 1} \approx 1 - \frac{2}{\kappa}$, and reducing the error by a factor $\varepsilon$ takes about $\frac{\kappa}{2} \ln \frac{1}{\varepsilon}$ steps: long, thin contours make steepest descent slow.

![The factor ω of one step, from the error after one step, against the angle between the error and the eigenvector of the largest eigenvalue, from 0 to 90 degrees, for κ = 2, 3.5 and 10. Each curve is 0 at both ends, where the error is an eigenvector, and rises to a peak that touches its dashed line (κ − 1)/(κ + 1): 1/3, 5/9 and 9/11. The larger κ, the higher and later the peak. The start of the example, at 63 degrees with ω ≈ 0.50, is marked on the κ = 3.5 curve.](assets/rate.svg)
![Ten steps of steepest descent for a matrix with eigenvalues 10 and 1, from the worst start. The contours are long, thin ellipses, and the path zigzags across the narrow direction many times while it creeps along the long one towards x*.](assets/slow.svg)

The first picture plots $\omega$ in two dimensions. The bound is reached: with eigenvalues $\kappa$ and $1$ and $\xi_1 = 1$, $\xi_2 = \kappa$ (the error leans towards the eigenvector of the small eigenvalue by the factor $\kappa$), the sums are $2\kappa^2$, $\kappa^2(\kappa + 1)$ and $\kappa(\kappa + 1)$, and $\omega^2 = 1 - \frac{4\kappa}{(\kappa + 1)^2} = \left(\frac{\kappa - 1}{\kappa + 1}\right)^2$. The second picture starts there, for $\kappa = 10$.

### Example

The pictures take

$$
A = \begin{pmatrix} 3 & 2 \\ 2 & 6 \end{pmatrix}, \qquad b = \begin{pmatrix} 2 \\ -8 \end{pmatrix}, \qquad x^* = \begin{pmatrix} 2 \\ -2 \end{pmatrix}
$$

with eigenvalues $7$ and $2$, so $\kappa = 3.5$ and the bound is $\frac{2.5}{4.5} = \frac{5}{9} \approx 0.556$. Start at $x_0 = (-2, -2)$, so $e_0 = (-4, 0)$ and $\lVert e_0 \rVert_A = \sqrt{48} \approx 6.93$.

- **The first step.** $r_0 = b - Ax_0 = (12, 8)$, $r_0^\top r_0 = 208$, $A r_0 = (52, 72)$ and $r_0^\top A r_0 = 1200$, so $\alpha_0 = \frac{208}{1200} = \frac{13}{75} \approx 0.173$ and $x_1 = x_0 + \alpha_0 r_0 \approx (0.08, -0.613)$.
- **The turn.** $r_1 = b - A x_1 \approx (2.99, -4.48)$, and $r_1^\top r_0 \approx 12 \cdot 2.99 - 8 \cdot 4.48 = 0$.
- **The rate.** $\lVert e_1 \rVert_A \approx 3.456$, so $\omega_0 \approx 0.499$. Here every step multiplies the error by the same $0.499$, below the bound $0.556$ because $e_0$ is not the worst direction: $\lVert e_6 \rVert_A \approx 0.107$.

### Remarks

**One product per step.** Multiplying $x_{i+1} = x_i + \alpha_i r_i$ by $-A$ and adding $b$ gives $r_{i+1} = r_i - \alpha_i A r_i$. The product $A r_i$ is already needed for $\alpha_i$, so a step costs one product of $A$ with a vector. Rounding errors build up in this recurrence; computing $r_i = b - A x_i$ directly now and then removes them.

**The bound is per step.** The bound uses only the step just taken. The exact $\omega_i$ depends on where the error points, and from a good start it is smaller, as in the example.

**Other functions.** For a smooth $f$ that is not quadratic, steepest descent steps along $-\nabla f(x_i)$ and finds $\alpha_i$ by a one-dimensional search. Near a minimum $f$ is close to its [second-order expansion](../taylor-series/index.md#second-order), a quadratic with the Hessian in place of $A$, and the condition number of the Hessian governs the speed in the same way. This is stated here without proof.

### Where it is used

- [Conjugate Directions](../conjugate-directions/index.md): starts from the zigzag. Steepest descent keeps returning to directions it has already searched and in general does not reach $x^*$ in finitely many steps; conjugate directions search each of $n$ directions once and reach $x^*$ in at most $n$ steps.
- [Conjugate Gradient](../conjugate-gradient/index.md): uses the same residual $r_i = b - A x_i$ and an exact line search along each direction. Its first direction is $r_0$, so its first step is a steepest descent step.
<!-- recovered:end -->

## Items to Recheck

- Rewritten; the author has not reviewed this version yet.
- Notation: the original wrote $x_{(i)}$, $e_{(i)}$, $r_{(i)}$, $\alpha_{(i)}$ and $x$ for the solution, and $f'$ for the gradient; the note writes $x_i$, $e_i$, $r_i$, $\alpha_i$, $x^*$ and $\nabla f$. The quadratic has no constant $c$ (it does not change the minimizer). The separate "direction" $d_{(i)}$ was dropped: it equals $r_{(i)}$.
- The background ($\nabla f = Ax - b$, the minimizer solves $Ax = b$, $f(x^* + e) = f(x^*) + \frac{1}{2}e^\top A e$) is proved in the Quadratic Forms note (the author's lines 305–378) and linked from here.
- Step size: the original's chain-rule derivation is kept as the proof of "Exact line search", now with the reason that it is a minimum ($\varphi'' = r_i^\top A r_i > 0$). The original went through $r_{(i+1)}^\top r_{(i)} = 0$ inside that derivation; orthogonality of residuals is now its own statement with a three-step proof, and the zigzag is explained from it.
- The single-eigenvector section said "consider an eigenvector $x_{(i)}$"; the condition that makes the step exact is that the *error* $e_i$ is an eigenvector (then $r_i = -\lambda e_i$, $\alpha_i = 1/\lambda$). It is now a consequence of "Error after one step" ($\omega_i = 0$ exactly then), in its "So" line. The original's chain also used $b = \lambda x$, which does not hold in general.
- The energy-norm analysis is kept: the eigen-expansion sums and the derivation of $\lVert e_{i+1} \rVert_A^2 = \lVert e_i \rVert_A^2 - (r^\top r)^2 / r^\top A r$ are the proof of "Error after one step"; the Cauchy–Schwarz argument is kept in its "So" line. The original concluded from $w^2 \leq 1$ that the error converges to 0; that does not follow (the factor could approach 1). Added: the bound $\frac{\kappa - 1}{\kappa + 1}$ with a complete proof, by comparing the exact step with the fixed step $2/(\lambda_{\min} + \lambda_{\max})$. This is not the original's route; please check you are happy with it.
- Added: the condition number, the two-dimensional worst case that reaches the bound, the $\frac{\kappa}{2}\ln\frac{1}{\varepsilon}$ estimate, the worked example and the remarks. The example ($A = [[3, 2], [2, 6]]$, $b = (2, -8)$, $x_0 = (-2, -2)$) is the standard one from Shewchuk's "An Introduction to the Conjugate Gradient Method Without the Agonizing Pain", which the original's figure appears to come from.
- The original's picture (`assets/math-steepest-gradient-descent.png`, gradient arrows along a search line, apparently taken from that tutorial) is redrawn as `assets/line-search.svg` with the example's numbers. The PNG is no longer shown on the page but is left in `assets/`.
- Added five figures, drawn by `math-zen/tools/figures/steepest-descent.py`: `zigzag.svg`, `line-search.svg`, `line-parabola.svg`, `rate.svg`, `slow.svg`.
- The remark on non-quadratic functions is stated without proof.
- Spelling fixed ("satsfied", "minizing", "sqaure", "convegence").

## Used in / Applications

- [Conjugate Directions](../conjugate-directions/index.md)
- [Conjugate Gradient](../conjugate-gradient/index.md)
- [Gradient Descent with Momentum](../momentum/index.md)

## Reading Series

- [Mathematics Behind Policy Optimization](../../series/understanding-policy-optimization/index.md)

## Topic

[Mathematics, Probability & Statistics](../../topics/mathematics/index.md)
