---
id: "note-local-minima-and-saddle-points"
type: "note"
title: "Local Minima and Saddle Points"
primary_topic: "mathematics"
status: "draft"
review_status: "unreviewed"
origin: "rewritten"
source_repository: "https://github.com/yifanxuaaa/ai-study-note"
source_commit: "cbec2c6634bbab56d94af7a3fae70121d02c1f50"
source_path: "note.md"
source_lines: [81, 101]
---

# Local Minima and Saddle Points

> Local minima, local maxima and saddle points of a function of several variables, why the gradient is zero at each of them, and how the eigenvalues of the Hessian tell them apart.

## Source

[Archived original writing](../../archive/ai-study-note/note.md) · [Source at the recovered commit](https://github.com/yifanxuaaa/ai-study-note/blob/cbec2c6634bbab56d94af7a3fae70121d02c1f50/note.md#L81-L101)

## Prerequisites

- [Gradient and Level Curves](../gradient/index.md)
- [Taylor Series](../taylor-series/index.md)
- [Quadratic Forms and Positive Definiteness](../quadratic-forms/index.md)
- [Eigenvalues and Eigenvectors](../eigenvalues-and-eigenvectors/index.md)

## Writing

<!-- recovered:start -->
### What it is

Let $f : U \to \mathbb{R}$ on an open set $U \subseteq \mathbb{R}^n$, and $x^* \in U$.

- $x^*$ is a **local minimum** if $f(x) \geq f(x^*)$ for every $x \in U$ with $\lVert x - x^* \rVert < r$, for some $r > 0$. It is **strict** if $f(x) > f(x^*)$ there for every $x \neq x^*$. A **local maximum** is the same with $\leq$ and $<$.
- A local minimum need not be the global one: $x^3 - 3x$ has a strict local minimum at $x = 1$ and takes every smaller value further left.
- $x^*$ is a **stationary point** (or critical point) if $f$ is differentiable there and $\nabla f(x^*) = 0$.
- A **saddle point** is a stationary point that is neither a local minimum nor a local maximum: every ball around it contains points where $f$ is larger and points where $f$ is smaller. The model is $x^2 - y^2$ at the origin, a minimum along the $x$ axis and a maximum along the $y$ axis.

Every local minimum and maximum is a stationary point ([first-order condition](#first-order-condition)), so the stationary points are the candidates, and the question is which kind each one is. Near a stationary point the gradient term of the [second-order expansion](../taylor-series/index.md#second-order) is gone, and $f$ is decided, to second order, by the Hessian $H = \nabla^2 f(x^*)$.

Let $f$ be twice continuously differentiable. Then $H$ is symmetric, so it has [orthonormal eigenvectors](../eigenvalues-and-eigenvectors/index.md#spectral-theorem) $q_1, \dots, q_n$ with eigenvalues $\lambda_1, \dots, \lambda_n$. Write a step in their coordinates, $h = c_1 q_1 + \cdots + c_n q_n$. Then $Hh = \sum_i \lambda_i c_i q_i$ and $q_i^\top q_j$ is $1$ for $i = j$ and $0$ otherwise, so:

<a id="curvature"></a>
**Curvature in the eigenbasis:** at a stationary point $x^*$, with $h = \sum_i c_i q_i$,

$$
\begin{aligned}
h^\top H h &= \lambda_1 c_1^2 + \cdots + \lambda_n c_n^2 \\
f(x^* + h) &= f(x^*) + \tfrac{1}{2} \textstyle\sum_i \lambda_i c_i^2 + o(\lVert h \rVert^2)
\end{aligned}
$$

Near $x^*$, $f$ is a sum of $n$ independent parabolas, one along each eigenvector, and $\lambda_i$ is the second derivative of $f$ along $q_i$. For a unit vector $u$, $u^\top H u$ is the second derivative of $t \mapsto f(x^* + tu)$ at $0$, the curvature of $f$ in the direction $u$. Its coordinates have $\sum_i c_i^2 = 1$, so $u^\top H u$ is [an average of the eigenvalues](../eigenvalues-and-eigenvectors/index.md#rayleigh) with weights $c_i^2$:

$$
\lambda_{\min} \leq u^\top H u \leq \lambda_{\max}
$$

The eigenvector of the largest eigenvalue is the direction in which $f$ curves up fastest, and the eigenvector of the smallest the direction in which it curves down fastest (or up slowest). The signs of the eigenvalues say whether every direction curves up, every direction curves down, or some do each.

### Why it holds

> <a id="first-order-condition"></a>
> **First-order condition:** if $x^* \in U$ is a local minimum or a local maximum of $f$, and $f$ is differentiable at $x^*$, then $\nabla f(x^*) = 0$.

**Idea.** If the gradient were not zero, a short step against it would lower $f$, and a short step along it would raise $f$.

1. Suppose $x^*$ is a local minimum with $\nabla f(x^*) \neq 0$, and take the direction $u = -\nabla f(x^*) / \lVert \nabla f(x^*) \rVert$. It is the direction of [steepest descent](../gradient/index.md#steepest-ascent), where the rate of change is $-\lVert \nabla f(x^*) \rVert$.

   $$
   \begin{aligned}
   D_u f(x^*) &= \lim_{h \to 0} \frac{f(x^* + hu) - f(x^*)}{h} \\
   &= -\lVert \nabla f(x^*) \rVert < 0
   \end{aligned}
   $$

2. So the quotient is negative for every small enough $h > 0$, and then its numerator is negative.

   $$
   f(x^* + hu) < f(x^*) \qquad (0 < h < h_0)
   $$

3. The points $x^* + hu$ come as close to $x^*$ as we like, which contradicts the local minimum. For a local maximum, apply steps 1 and 2 to $-f$, whose gradient at $x^*$ is $-\nabla f(x^*)$.

   $$
   \nabla f(x^*) = 0 \qquad \blacksquare
   $$

**So.** $\nabla f = 0$ is necessary, not sufficient: at the origin, $x^2 + y^2$, $-x^2 - y^2$ and $x^2 - y^2$ all have zero gradient. The Hessian tells them apart.

The pictures take two functions with a stationary point at the origin and the same eigenvectors $q_1 = \frac{1}{\sqrt{2}}(1, 1)$ and $q_2 = \frac{1}{\sqrt{2}}(1, -1)$: $f(x, y) = x^2 + xy + y^2$, whose Hessian has eigenvalues 3 and 1, and $g(x, y) = x^2 + 4xy + y^2$, with eigenvalues 6 and $-2$. Green arrows point where the function curves up, rust ones where it curves down.

![Level curves of f(x, y) = x² + xy + y² around the origin: three nested ellipses, long along the diagonal y = −x and short along y = x. Green arrows from the origin point both ways along the eigenvector q₁ on y = x, labelled λ₁ = 3, and both ways along q₂ on y = −x, labelled λ₂ = 1. The axes of the ellipses lie along these eigenvectors of the Hessian.](assets/minimum.svg)
![Level curves of g(x, y) = x² + 4xy + y² around the origin: hyperbolas. Two dashed lines through the origin, where g = 0, divide the plane into a region where g is positive, around the diagonal y = x, and a shaded region where g is negative, around y = −x. A green arrow points both ways along q₁ on y = x, labelled λ₁ = 6, and a rust arrow both ways along q₂ on y = −x, labelled λ₂ = −2.](assets/saddle.svg)

Both functions are $x^2$ along the $x$ axis and $y^2$ along the $y$ axis, so in the directions of the axes both curve up. They differ along the eigenvectors. The curvature $u^\top H u$ in every direction $u$ shows it:

![The curvature uᵀHu in the direction u = (cos θ, sin θ), for θ from 0 to 180 degrees. For f, dashed, it is 2 + sin 2θ: between 1 and 3, always positive, with the largest value 3 at 45 degrees, the eigenvector q₁, and the smallest 1 at 135 degrees, q₂. For g, solid, it is 2 + 4 sin 2θ: largest, 6, at 45 degrees and smallest, −2, at 135 degrees, and negative between 105 and 165 degrees, a shaded band. Both curves equal 2 at 0 and 90 degrees, the directions of the axes.](assets/curvature.svg)

> <a id="classification"></a>
> **Classification of a stationary point:** let $f$ be twice continuously differentiable on an open set $U \subseteq \mathbb{R}^n$, with $\nabla f(x^*) = 0$ at $x^* \in U$, and let $\lambda_1, \dots, \lambda_n$ be the eigenvalues of $H = \nabla^2 f(x^*)$.
>
> - If every $\lambda_i > 0$ ($H$ positive definite), $x^*$ is a strict local minimum.
> - If every $\lambda_i < 0$ ($H$ negative definite), $x^*$ is a strict local maximum.
> - If some $\lambda_i > 0$ and some $\lambda_j < 0$ ($H$ indefinite), $x^*$ is a saddle point. Along an eigenvector of a positive eigenvalue, $f$ rises on both sides of the point; along one of a negative eigenvalue, it falls.
> - Otherwise ($H$ semidefinite with an eigenvalue $0$) the eigenvalues [do not decide](#when-an-eigenvalue-is-zero).

**Idea.** A definite Hessian stays definite on a small ball around $x^*$, and the [second-derivative test](../taylor-series/index.md#second-derivative-test) applies on that ball. For an indefinite one, restrict $f$ to the line through $x^*$ along an eigenvector: there it is a function of one variable whose second derivative at $x^*$ is the eigenvalue, and the one-variable test applies.

**Steps 1 to 4: a definite Hessian.** Let $H$ be positive definite.

1. Let $\lambda > 0$ be the smallest eigenvalue. By the [curvature in the eigenbasis](#curvature), for every unit vector $u$,

   $$
   u^\top H u = \sum_i \lambda_i c_i^2 \geq \lambda \sum_i c_i^2 = \lambda
   $$

2. At any $y \in U$, add and subtract $H$, and bound the difference by its operator norm.

   $$
   u^\top \nabla^2 f(y)\, u \geq \lambda - \big\lVert \nabla^2 f(y) - H \big\rVert
   $$

3. $\nabla^2 f$ is continuous at $x^*$ and $U$ is open, so some open ball $B$ around $x^*$ lies in $U$ and has $\lVert \nabla^2 f(y) - H \rVert < \lambda$ on it. By step 2, with $u = v / \lVert v \rVert$, the Hessian is positive definite at every point $y \in B$: for every $v \neq 0$,

   $$
   v^\top \nabla^2 f(y)\, v = \lVert v \rVert^2\, u^\top \nabla^2 f(y)\, u > 0
   $$

4. A ball is open and convex and $\nabla f(x^*) = 0$, so by the [second-derivative test](../taylor-series/index.md#second-derivative-test) $x^*$ is the only minimum of $f$ on $B$: a strict local minimum. For a negative definite $H$, apply steps 1 to 4 to $-f$.

   $$
   f(y) > f(x^*) \qquad (y \in B,\ y \neq x^*)
   $$

**Steps 5 to 8: an indefinite Hessian.**

5. Take a unit eigenvector $q$ with $Hq = \lambda q$, $\lambda < 0$, and let $\varphi(t) = f(x^* + tq)$ for $t$ near $0$. By the chain rule, as in [steps 2 and 3 of the second-order expansion](../taylor-series/index.md#second-order-step-2),

   $$
   \begin{aligned}
   \varphi'(t) &= \nabla f(x^* + tq)^\top q \\
   \varphi''(t) &= q^\top \nabla^2 f(x^* + tq)\, q
   \end{aligned}
   $$

6. At $t = 0$ the gradient is zero and $q$ is a unit eigenvector.

   $$
   \begin{aligned}
   \varphi'(0) &= \nabla f(x^*)^\top q = 0 \\
   \varphi''(0) &= q^\top H q = \lambda \lVert q \rVert^2 = \lambda < 0
   \end{aligned}
   $$

7. $\varphi''$ is continuous, so $\varphi'' < 0$ on some interval $(-\delta, \delta)$. By the [second-derivative test](../taylor-series/index.md#second-derivative-test) in one variable, $0$ is the only maximum of $\varphi$ there.

   $$
   f(x^* + tq) < f(x^*) \qquad (0 < |t| < \delta)
   $$

8. Steps 5 to 7 with a unit eigenvector $p$ of an eigenvalue $\mu > 0$, and the signs reversed, give points where $f$ is larger. For $0 < |t| < \min(\delta, \delta')$ both kinds lie as close to $x^*$ as we like, so $x^*$ is neither a local minimum nor a local maximum.

   $$
   f(x^* + tq) < f(x^*) < f(x^* + tp) \quad \blacksquare
   $$

**So.** When no eigenvalue is zero, the signs of the eigenvalues decide the kind of a stationary point, and the eigenvectors say where to look: $f$ rises on both sides along the eigenvectors of positive eigenvalues and falls along those of negative ones. Steps 5 to 7 use only one negative eigenvalue, so they also give the second-order condition: at a local minimum no eigenvalue of $H$ is negative ($H$ is positive semidefinite), and at a local maximum none is positive.

### When an eigenvalue is zero

Along an eigenvector of a zero eigenvalue the quadratic term vanishes, and the $o(\lVert h \rVert^2)$ term, which the Hessian does not see, decides. Two functions with the same gradient and Hessian at the origin show that it can go either way:

$$
\begin{aligned}
f_1(x, y) &= x^2 + y^4, \qquad f_2(x, y) = x^2 - y^4 \\
\nabla^2 f_1(0) &= \nabla^2 f_2(0) = \begin{pmatrix} 2 & 0 \\ 0 & 0 \end{pmatrix}
\end{aligned}
$$

- $f_1(x, y) > 0 = f_1(0, 0)$ for every $(x, y) \neq 0$: a strict local minimum.
- $f_2(x, 0) = x^2 > 0$ and $f_2(0, y) = -y^4 < 0$ for $x, y \neq 0$: a saddle point.

So a positive semidefinite Hessian with a zero eigenvalue allows both a minimum and a saddle. By the second-order condition above, a positive eigenvalue still rules out a maximum.

### Example

Take $f(x, y) = x^2 + xy + y^2$ and $g(x, y) = x^2 + 4xy + y^2$, as in the pictures.

- **Stationary points.** $\nabla f = (2x + y,\ x + 2y)$ and $\nabla g = (2x + 4y,\ 4x + 2y)$. Each is a linear map with nonzero determinant (3 and $-12$), so the origin is the only stationary point of each.
- **Hessians.** They are constant:

$$
\nabla^2 f = \begin{pmatrix} 2 & 1 \\ 1 & 2 \end{pmatrix}, \qquad \nabla^2 g = \begin{pmatrix} 2 & 4 \\ 4 & 2 \end{pmatrix}
$$

- **Eigenvalues.** Both matrices have the form $\begin{pmatrix} 2 & b \\ b & 2 \end{pmatrix}$, with eigenvectors $q_1 = \frac{1}{\sqrt{2}}(1, 1)$ and $q_2 = \frac{1}{\sqrt{2}}(1, -1)$ and eigenvalues $2 + b$ and $2 - b$. For $f$ they are 3 and 1: a strict local minimum. For $g$ they are 6 and $-2$: a saddle point.
- **Along the eigenvectors.** $g(t, t) = 6t^2$ rises and $g(t, -t) = -2t^2$ falls. In the coordinates $c_1, c_2$ along $q_1, q_2$ the [curvature formula](#curvature) is exact for a quadratic: $f = \frac{1}{2}(3c_1^2 + c_2^2)$, ellipses, and $g = 3c_1^2 - c_2^2$, hyperbolas.
- **The diagonal does not decide.** Both Hessians have 2 and 2 on the diagonal, the curvatures along the axes, and both functions curve up along the axes. For $u = (\cos\theta, \sin\theta)$ the curvature of $g$ is $u^\top \nabla^2 g\, u = 2 + 4 \sin 2\theta$, which is negative for $105^\circ < \theta < 165^\circ$. The two ends of that range are the lines $g = 0$, where $y = (-2 \pm \sqrt{3})\, x$.

### Remarks

**Saddles without a downward direction.** The original idea of a saddle, a minimum in one direction and a maximum in another, is the indefinite case. The definition asks only for neither a minimum nor a maximum, because a saddle can be degenerate. The monkey saddle $x^3 - 3xy^2 = r^3 \cos 3\theta$ has $H = 0$ at the origin, and along every line through it $f$ is $t^3 \cos 3\theta$ or zero: no direction gives a local minimum or maximum, but $f$ takes both signs near the origin.

**Gradient steps near a saddle.** At a saddle point the gradient is zero, so a gradient step from exactly there does not move. Near it, on the quadratic $f(x^*) + \frac{1}{2} h^\top H h$, a step $h \mapsto h - \eta H h$ multiplies the coordinate $c_i$ by $1 - \eta \lambda_i$. For $\lambda_i < 0$ that factor is larger than 1: the coordinates along the downward eigenvectors grow, and [steepest descent](../steepest-descent/index.md) leaves the saddle along them, unless they start at exactly zero.

**Global from local.** If the Hessian is positive definite at every point of a convex set, the [second-derivative test](../taylor-series/index.md#second-derivative-test) makes a stationary point the only minimum on the whole set, not just near it.

### Where it is used

- [Taylor Series, at a stationary point](../taylor-series/index.md#at-a-stationary-point): the local version of the second-derivative test is stated there in one sentence; it is the [classification](#classification), proved here.
- [Lagrange Multipliers, why the equations find the optima](../lagrange-multipliers/index.md#why-the-equations-find-the-optima): the surface $z = xy + 1$ in the first picture is a saddle. At the origin $\nabla f = 0$ and the Hessian $\begin{pmatrix} 0 & 1 \\ 1 & 0 \end{pmatrix}$ has eigenvalues $1$ along $y = x$ and $-1$ along $y = -x$, the two diagonals on which the constrained maxima and minima lie.
- [Gradient and Level Curves, remarks](../gradient/index.md#remarks): the critical point of $f = xy$ at the origin, where the level set $f = 0$ is two crossing lines, is a saddle for the same reason, like the lines $g = 0$ in the saddle picture here.
- [Steepest Descent](../steepest-descent/index.md): the quadratic it minimizes has the constant Hessian $A$, positive definite, so its one stationary point, the solution of $Ax = b$, is the minimum, and the level curves are ellipses along the eigenvectors of $A$, as in the minimum picture.
- [Conjugate Gradient](../conjugate-gradient/index.md): it minimizes the same quadratic, so it relies on the same fact.
<!-- recovered:end -->

## Items to Recheck

- Rewritten; the author has not reviewed this version yet.
- Kept from the original: a local minimum need not be global; at a critical point the Taylor expansion loses its gradient term and leaves $\frac{1}{2}(x - x_0)^\top H (x - x_0)$; positive, negative and mixed eigenvalues give a local minimum, a local maximum and a saddle point. The notation is now $x^*$ and $\nabla^2 f(x^*)$ instead of $x_0$ and $H(x_0)$, and $\approx$ is now $+\, o(\lVert h \rVert^2)$.
- Changed: the original defined a saddle point as "a local minimum in one direction but a local maximum in another direction". The note defines it as a stationary point that is neither a local minimum nor a local maximum, and keeps the original description as what happens in the indefinite case (remark on the monkey saddle). The original's "less than all nearby points" is now $\geq$, with "strict" for $>$.
- Added: the formal definitions, the first-order condition with its proof (via steepest ascent), the curvature formula in the Hessian's eigenbasis, the classification as a statement with a proof that uses the second-derivative test of the Taylor Series note instead of repeating it, the semidefinite case with the counterexample $x^2 \pm y^4$, the second-order necessary condition, the worked example $x^2 + xy + y^2$ against $x^2 + 4xy + y^2$, the three figures and the remarks.
- The worked example uses $x^2 + 4xy + y^2$ instead of $x^2 - y^2$, because its axes look like a minimum and only the eigenvectors show the saddle; $x^2 - y^2$ is named in the definition.
- The section heading "Local Minima vs Saddle Point" became the note title "Local Minima and Saddle Points".
- The links to Steepest Descent and Conjugate Gradient have no anchor; add one when those notes are finished.

## Topic

[Mathematics, Probability & Statistics](../../topics/mathematics/index.md)
