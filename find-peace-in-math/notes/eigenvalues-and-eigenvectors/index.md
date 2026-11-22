---
id: "note-eigenvalues-and-eigenvectors"
type: "note"
title: "Eigenvalues and Eigenvectors"
primary_topic: "mathematics"
status: "draft"
review_status: "unreviewed"
origin: "rewritten"
source_repository: "https://github.com/yifanxuaaa/ai-study-note"
source_commit: "cbec2c6634bbab56d94af7a3fae70121d02c1f50"
source_path: "math.md"
source_lines: [137, 164]
---

# Eigenvalues and Eigenvectors

> The directions a matrix only stretches, why they make its powers easy, and the frame at right angles that every symmetric matrix has.

## Source

[Archived original writing](../../archive/ai-study-note/math.md) · [Source at the recovered commit](https://github.com/yifanxuaaa/ai-study-note/blob/cbec2c6634bbab56d94af7a3fae70121d02c1f50/math.md#L137-L164)

## Prerequisites

- [Lagrange Multipliers](../lagrange-multipliers/index.md), for one step of the spectral theorem

## Writing

<!-- recovered:start -->
### Directions a matrix does not turn

A square matrix $A$ moves every vector. Most vectors are turned as well as stretched, but a few directions come out on their own line: $A$ only stretches them, shrinks them, or flips them. Those directions are the eigenvectors, and the factor is the eigenvalue.

To find them, turn a unit vector $u$ once around the circle and watch where $Au$ points.

![A unit vector u and its image Au under a symmetric matrix. The circle of all unit vectors is mapped to an ellipse. Along the two dashed eigen-directions Au stays on the line of u, stretched by 2 along one and shrunk to half along the other; elsewhere Au is turned away from u.](assets/turn.svg)

Press Play, drag $u$, or move the slider. While $u$ goes once around the circle, the tip of $Au$ goes once around an ellipse. Most of the time $Au$ is turned away from $u$. Where the angle between them drops to zero, $u$ is an eigenvector, and a dashed line marks the direction.

- **Symmetric:** two eigen-directions at right angles, and they are the long and the short axis of the ellipse.
- **Not symmetric:** this one still has two eigen-directions, but they are no longer at right angles, and no longer the axes.
- **Rotation:** every direction is turned by the same angle, so there is none.

<a id="definition"></a>
**Eigenvalue and eigenvector:** a number $\lambda$ and a vector $v \neq 0$ with

$$
A v = \lambda v
$$

Any nonzero multiple of $v$ works too, so an eigenvector is really a direction. When $\lambda < 0$, $A$ flips the direction over.

**Finding them.** $Av = \lambda v$ says $(A - \lambda I) v = 0$ for some $v \neq 0$: the matrix $A - \lambda I$ flattens a direction to zero, so $\det(A - \lambda I) = 0$. This is a polynomial in $\lambda$ of degree $n$, so there are at most $n$ eigenvalues, and some may be complex. For the rotation by $\theta$ the roots are $\cos\theta \pm i \sin\theta$: complex roots are the algebra's way of saying that no real direction stays on its line.

### Why they matter: powers are easy along them

Iterative methods apply one matrix again and again. Along an eigenvector that is just multiplying by a number, $A^k v = \lambda^k v$: the vector shrinks to $0$ when $|\lambda| < 1$ and grows without bound when $|\lambda| > 1$. A general vector is a mix of eigenvectors, and each part follows its own eigenvalue, untouched by the others.

> <a id="powers"></a>
> **Powers on eigenvectors:** if $A v_i = \lambda_i v_i$ for $i = 1, \dots, m$, then for every $k$
>
> $$
> A^k \big( c_1 v_1 + \cdots + c_m v_m \big) = c_1 \lambda_1^k v_1 + \cdots + c_m \lambda_m^k v_m
> $$

**Idea.** Each application of $A$ multiplies each part by its eigenvalue, and $A$ is linear, so it never mixes the parts.

**So.** Written in eigenvectors, $A^k$ is no harder than a power of a number.

![A vector x drawn as its part along the eigenvector v1, eigenvalue 3/2, plus its part along the eigenvector v2, eigenvalue −1/2; and its image Ax, where the v1 part is half again as long and the v2 part is flipped and halved.](assets/powers-1.svg)
![A²x and A³x: the v1 part keeps growing by half again, the v2 part keeps flipping and halving, and almost only the v1 part is left.](assets/powers-2.svg)

<a id="shrink-or-grow"></a>
**Shrink or grow:** after a few steps, the part with the largest $|\lambda|$ is all that is visible. So the long-run fate of $A^k x$ is set by the largest size of an eigenvalue: every part dies out if all $|\lambda_i| < 1$, and the vector runs off if some part with $|\lambda_i| > 1$ is present. That number is the [spectral radius](../spectral-radius/index.md), which has its own note.

If $A$ has $n$ independent eigenvectors, put them in $V = [v_1 \cdots v_n]$ and the eigenvalues in $\Lambda = \mathrm{diag}(\lambda_1, \dots, \lambda_n)$. Then $AV = V\Lambda$, so $A = V \Lambda V^{-1}$ and $A^k = V \Lambda^k V^{-1}$: change to eigen-coordinates, scale each one, change back. Not every matrix has enough eigenvectors: the shear $\begin{pmatrix} 1 & 1 \\ 0 & 1 \end{pmatrix}$ keeps only the direction $(1, 0)$.

### Symmetric matrices: a frame at right angles

In the first picture, the symmetric matrix had its eigen-directions at right angles, along the axes of the ellipse. That is always so.

> <a id="spectral-theorem"></a>
> **Spectral theorem:** if $A \in \mathbb{R}^{n \times n}$ is symmetric, $A^\top = A$, then $A$ has real eigenvalues $\lambda_1, \dots, \lambda_n$ and orthonormal eigenvectors $q_1, \dots, q_n$, a basis of $\mathbb{R}^n$. With $Q = [q_1 \cdots q_n]$ and $\Lambda = \mathrm{diag}(\lambda_1, \dots, \lambda_n)$,
>
> $$
> A = Q \Lambda Q^\top, \qquad Q^\top Q = I
> $$

**Idea.** Look for the unit vector that $A$ pushes furthest along itself, the one with the largest $u^\top A u$. It is an eigenvector (in the picture, the long axis). Then do the same again at right angles to it.

**Proof: find the axes one at a time.**

1. On the unit sphere, a closed and bounded set, the continuous function $u^\top A u$ has a largest value. Call a unit vector where it is reached $q_1$.

   $$
   q_1 = \arg\max_{\lVert u \rVert = 1} u^\top A u
   $$

2. This is a maximum under the constraint $u^\top u = 1$. By the [Lagrange condition](../lagrange-multipliers/index.md#lagrange-condition), the gradient of $u^\top A u$, which is $2Au$ because $A$ is symmetric, lies on one line with the gradient $2u$ of the constraint. So $q_1$ is an eigenvector, with a real eigenvalue.

   $$
   2 A q_1 = \lambda_1 \cdot 2 q_1
   $$

3. $A$ keeps the directions at right angles to $q_1$ at right angles to it. If $q_1^\top w = 0$, then, moving $A$ across by symmetry,

   $$
   q_1^\top (A w) = (A q_1)^\top w = \lambda_1\, q_1^\top w = 0
   $$

4. So $A$ maps the space at right angles to $q_1$ into itself, and is symmetric there. Steps 1 to 3 in that space give $q_2$, at right angles to $q_1$; then again for $q_3$, until there are $n$. The $n$ equations $A q_i = \lambda_i q_i$ read $AQ = Q\Lambda$, and $Q^{-1} = Q^\top$ because the columns are orthonormal.

   $$
   A = Q \Lambda Q^\top \qquad \blacksquare
   $$

**So.** Symmetry is used twice: to make the gradient $2Au$ in step 2, and to move $A$ across in step 3. The same move shows that eigenvectors of two different eigenvalues are always at right angles: $\lambda\, v^\top w = (Av)^\top w = v^\top A w = \mu\, v^\top w$ forces $v^\top w = 0$ when $\lambda \neq \mu$. In the picture, $A = \frac{1}{4}\begin{pmatrix} 5 & 3 \\ 3 & 5 \end{pmatrix}$, with $q_1 = \frac{1}{\sqrt{2}}(1, 1)$ for $\lambda_1 = 2$ and $q_2 = \frac{1}{\sqrt{2}}(1, -1)$ for $\lambda_2 = \frac{1}{2}$.

In the frame of the $q_i$, a symmetric matrix does nothing but scale each axis, and everything is computed coordinate by coordinate.

> <a id="eigenbasis"></a>
> **Coordinates in the eigenbasis:** let $A$ be symmetric with orthonormal eigenvectors $q_1, \dots, q_n$, $A q_i = \lambda_i q_i$. Every $x$ is $x = \sum_i c_i q_i$ with $c_i = q_i^\top x$, and
>
> $$
> \begin{aligned}
> A^k x &= \textstyle\sum_i c_i \lambda_i^k\, q_i \\
> \lVert x \rVert^2 &= \textstyle\sum_i c_i^2 \\
> x^\top A x &= \textstyle\sum_i \lambda_i c_i^2 \\
> q_i^\top A q_j &= 0 \quad (i \neq j)
> \end{aligned}
> $$

**Idea.** Every line comes from multiplying out: $q_i^\top q_j$ is $1$ when $i = j$ and $0$ otherwise, so all the cross terms vanish.

**So.** The quadratic form $x^\top A x$ has no cross terms in these coordinates, and the last line says that the eigenvectors are A-orthogonal, or conjugate, as well as orthogonal.

<a id="rayleigh"></a>
**Rayleigh bounds:** for symmetric $A$ and every unit vector $u$,

$$
\lambda_{\min} \leq u^\top A u \leq \lambda_{\max}
$$

with equality on the eigenvectors of $\lambda_{\min}$ and of $\lambda_{\max}$. For any $x \neq 0$ the same holds for $\frac{x^\top A x}{x^\top x}$.

Here is why. A unit vector has $\sum_i c_i^2 = 1$, so $u^\top A u = \sum_i \lambda_i c_i^2$ is an average of the eigenvalues, with weights $c_i^2$. An average lies between the smallest and the largest value, and reaches the largest only when all the weight sits on it. In the picture, the number $u^\top A u$ under the plot moves between $\frac{1}{2}$ and $2$ and hits the ends exactly on the eigen-directions. Step 1 of the proof chose the top end.

<a id="positive-eigenvalues"></a>
**Positive definite means positive eigenvalues:** a symmetric $A$ has $x^\top A x > 0$ for every $x \neq 0$ exactly when every $\lambda_i > 0$. If they are, $x^\top A x \geq \lambda_{\min} \lVert x \rVert^2 > 0$ by the Rayleigh bound; if one is not, its eigenvector $q$ has $q^\top A q = \lambda \leq 0$. In the same way, semidefinite means every $\lambda_i \geq 0$, and indefinite means eigenvalues of both signs. These classes are the subject of [Quadratic Forms and Positive Definiteness](../quadratic-forms/index.md).

<a id="square-root"></a>
**Symmetric square root:** if every $\lambda_i \geq 0$, take the square root along each axis, $A^{1/2} = Q \Lambda^{1/2} Q^\top$ with $\Lambda^{1/2} = \mathrm{diag}(\sqrt{\lambda_1}, \dots, \sqrt{\lambda_n})$. It is symmetric, has the eigenvalues $\sqrt{\lambda_i}$ on the same eigenvectors, and squares to $A$ because $Q^\top Q = I$:

$$
A^{1/2} A^{1/2} = Q \Lambda^{1/2} Q^\top Q \Lambda^{1/2} Q^\top = Q \Lambda Q^\top = A
$$

### Where it is used

- [Local Minima and Saddle Points, curvature in the eigenbasis](../local-minima-and-saddle-points/index.md#curvature): the Hessian is symmetric, so it has orthonormal eigenvectors by the [spectral theorem](#spectral-theorem); near a stationary point $f$ is a sum of independent parabolas along them, and the curvature $u^\top H u$ in a direction $u$ is the [Rayleigh](#rayleigh) average of the eigenvalues.
- [Quadratic Forms and Positive Definiteness, eigenvalue test](../quadratic-forms/index.md#eigenvalue-test): a symmetric matrix is positive definite exactly when its eigenvalues are [positive](#positive-eigenvalues).
- [Steepest Descent, how fast it converges](../steepest-descent/index.md#how-fast-it-converges): the error is expanded in the eigenvectors of $A$ ([coordinates in the eigenbasis](#eigenbasis)), and the speed depends on $\kappa = \lambda_{\max} / \lambda_{\min}$.
- [Conjugate Directions, A-orthogonal](../conjugate-directions/index.md#a-orthogonal): the [symmetric square root](#square-root) turns A-orthogonality into ordinary orthogonality.
- [Spectral Radius](../spectral-radius/index.md): the largest $|\lambda_i|$, which decides whether repeated application of a matrix goes to zero; its proof is [powers on eigenvectors](#powers).
<!-- recovered:end -->

## Items to Recheck

- Rewritten a second time (23 November 2026) in the intuitive register of rule 6; the author has not reviewed either version.
- Kept from the original: the definition $Av = \lambda v$; the intuition that $A$ does not turn an eigenvector off its line; "why we care", $A^k v = \lambda^k v$ with $|\lambda| < 1$ shrinking and $|\lambda| > 1$ growing; both listed properties (orthonormal eigenbasis of a symmetric matrix; positive definite means positive eigenvalues).
- The original wrote $B$ in the pictures and $A$ in the text; the note writes $A$ throughout.
- The spectral theorem is now proved by maximizing $u^\top A u$ on the sphere (with Lagrange multipliers) instead of by induction with complex eigenvalues; existence of the maximum (a continuous function on a closed bounded set) is used without proof. The separate statements "real eigenvalues" and "orthogonal eigenvectors" are gone; orthogonality for distinct eigenvalues is one line in the "So" of the spectral theorem.
- Cut: the worked example section, the remarks, the proofs of "powers on eigenvectors" (now one sentence) and "shrink or grow" (now a paragraph that hands the long-run question to the Spectral Radius note), and the rotation-by-a-right-angle example (now the rotation in the movable picture). "Real eigenvalues" and "orthogonal eigenvectors" no longer have anchors; nothing linked to them.
- Figures: `assets/turn.svg` with its movable version `assets/turn.js` (a unit vector turning around the circle, $Au$ beside it, three matrices to choose), and the pair `assets/powers-1.svg` and `assets/powers-2.svg` (the author's two sketches, flip-and-shrink and grow, combined in one vector with eigenvalues $-\frac{1}{2}$ and $\frac{3}{2}$). Drawn by `math-zen/tools/figures/eigenvalues-and-eigenvectors.py`. The two hand sketches (`assets/math-eigenvalue-shrink.png`, `assets/math-eigenvalue-diverge.png`) stay in `assets/` but are not shown.
- The Spectral Radius section of the original (line 162 on) is left to the Spectral Radius note.

## Used in / Applications

- [Spectral Radius](../spectral-radius/index.md)
- [Jacobi Iteration](../jacobi-iteration/index.md)
- [Quadratic Forms and Positive Definiteness](../quadratic-forms/index.md)
- [Local Minima and Saddle Points](../local-minima-and-saddle-points/index.md)
- [Steepest Descent](../steepest-descent/index.md)
- [Conjugate Directions](../conjugate-directions/index.md)
- [Conjugate Gradient](../conjugate-gradient/index.md)

## Topic

[Mathematics, Probability & Statistics](../../topics/mathematics/index.md)
