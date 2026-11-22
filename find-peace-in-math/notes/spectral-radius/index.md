---
id: "note-spectral-radius"
type: "note"
title: "Spectral Radius"
primary_topic: "mathematics"
status: "draft"
review_status: "unreviewed"
origin: "rewritten"
source_repository: "https://github.com/yifanxuaaa/ai-study-note"
source_commit: "cbec2c6634bbab56d94af7a3fae70121d02c1f50"
source_path: "math.md"
source_lines: [165, 184]
---

# Spectral Radius

> Apply one matrix again and again: whether the result dies out or runs off, and how fast, is decided by the largest size of an eigenvalue.

## Source

[Archived original writing](../../archive/ai-study-note/math.md) · [Source at the recovered commit](https://github.com/yifanxuaaa/ai-study-note/blob/cbec2c6634bbab56d94af7a3fae70121d02c1f50/math.md#L165-L184)

## Prerequisites

- [Eigenvalues and Eigenvectors](../eigenvalues-and-eigenvectors/index.md)

## Writing

<!-- recovered:start -->
### Again and again

Apply one matrix to a vector again and again: $x, Bx, B^2x, \dots$ Do the points die out at $0$, or run off? Every linear iteration asks this, because its error is multiplied by one matrix $B$ at every step.

![The points x, Bx, B²x and so on for a matrix with complex eigenvalues of size 0.9: each step turns the point by about 35 degrees and shrinks it, so the points spiral in to 0.](assets/spiral.svg)
![The length of the points on a log scale against the step, for two matrices with spectral radius 0.9. The turning matrix shrinks with a small wobble along a straight dashed line. The skewed matrix first grows to more than four times its start, then falls along a line parallel to its dashed line.](assets/lengths.svg)

Press Play to apply $B$ one step at a time, and move the slider to change $\rho$. On the right, the lengths are on a log scale, where shrinking by a fixed factor per step is a straight line.

- **Turning:** $B$ has complex eigenvalues $\rho e^{\pm 35° i}$. Each step turns the point by about $35°$ and scales it by about $\rho$. Below $\rho = 1$ it spirals in, above it spirals out, and at exactly $1$ it goes round one closed loop.
- **Skewed:** $B$ has real eigenvalues $\rho$ and $\frac{\rho}{2}$ on two eigenvectors only $8°$ apart. The point first runs away, to more than four times its start, and only then comes back. In the long run its length still falls by $\rho$ per step.

In both, one number decides the long run.

<a id="definition"></a>
**Spectral radius:** the largest size of an eigenvalue of $B$, complex eigenvalues included,

$$
\rho(B) = \max_{\lambda \text{ eigenvalue of } B} |\lambda|
$$

### Below 1 means it dies out

> <a id="convergence-criterion"></a>
> **Convergence criterion:** $B^k \to 0$ if and only if $\rho(B) < 1$. So the iteration $x_{k+1} = B x_k + c$ converges to its fixed point from every start if and only if $\rho(B) < 1$.

The second sentence is the first one in disguise. If $x^* = B x^* + c$ is the fixed point, subtracting gives $e_{k+1} = B e_k$ for the error $e_k = x_k - x^*$, so $e_k = B^k e_0$.

**Idea.** Write the start in eigenvectors. Each part is multiplied by its own eigenvalue at every step, a geometric sequence, and the largest one decides.

**Proof, when $B$ has a basis of eigenvectors.**

1. Write $x = \sum_i c_i v_i$ with $B v_i = \lambda_i v_i$. By [powers on eigenvectors](../eigenvalues-and-eigenvectors/index.md#powers), each part is multiplied by $\lambda_i$ per step.

   $$
   B^k x = \sum_i c_i \lambda_i^k v_i
   $$

2. If $\rho(B) < 1$, every part shrinks at least as fast as $\rho^k$, and so does their sum.

   $$
   \lVert B^k x \rVert \leq \Big( \sum_i |c_i|\, \lVert v_i \rVert \Big)\, \rho(B)^k \to 0
   $$

3. If $\rho(B) \geq 1$, start on an eigenvector $v$ with $|\lambda| = \rho(B)$. It never gets shorter.

   $$
   \lVert B^k v \rVert = |\lambda|^k \lVert v \rVert \geq \lVert v \rVert \qquad \blacksquare
   $$

**So.** A complex pair $r e^{\pm i\theta}$ of a real matrix works the same way: on its plane, $B$ turns by $\theta$ and scales by $r$, which is the spiral. Not every matrix has a basis of eigenvectors, but the criterion still holds for every square matrix. That is stated here without proof (it follows from the Jordan normal form): the powers then carry factors like $k^j \lambda^k$, and a geometric $|\lambda|^k$ with $|\lambda| < 1$ beats every power of $k$. Such a factor can make a hump of its own: $\begin{pmatrix} 0.9 & 1 \\ 0 & 0.9 \end{pmatrix}^k$ has the entry $k \cdot 0.9^{k-1}$, which climbs to about $3.9$ before it falls.

### How fast

<a id="rate-per-step"></a>
**Rate per step:** in the long run the error shrinks by a factor $\rho(B)$ per step. In symbols, $\lVert B^k \rVert^{1/k} \to \rho(B)$ for every norm (Gelfand's formula, stated here without proof).

The reason is on the right of the picture. Once the smaller parts have died out, the part with the largest $|\lambda|$ is all that is left, and it shrinks by exactly $\rho$ per step: the length ends parallel to the dashed line. What $\rho$ does not tell is the constant in front, or the hump before it. To gain $d$ digits takes about

$$
k \approx \frac{d \ln 10}{\ln (1 / \rho)}
$$

steps after any hump: $\rho = 0.5$ gains a digit every $3.3$ steps, and $\rho = 0.99$ needs $230$.

The spectral radius is never above a norm of the matrix: an eigenvector gives $\lVert Bv \rVert = |\lambda| \lVert v \rVert$, so $\rho(B) \leq \lVert B \rVert$. A norm below 1 is therefore a quick sufficient test. The norm can be much larger than $\rho$, though, and that is the hump: a single step of the skewed matrix can stretch a vector many times over.

<a id="symmetric-case"></a>
**Symmetric matrices have no hump:** if $B$ is real and symmetric, then $\lVert B^k x \rVert_2 \leq \rho(B)^k \lVert x \rVert_2$ at every step, and $\lVert B^k \rVert_2 = \rho(B)^k$.

Its eigenvectors can be taken orthonormal ([coordinates in the eigenbasis](../eigenvalues-and-eigenvectors/index.md#eigenbasis)), so lengths are computed from coordinates, $\lVert x \rVert_2^2 = \sum_i c_i^2$, and

$$
\lVert B^k x \rVert_2^2 = \sum_i \lambda_i^{2k} c_i^2 \leq \rho(B)^{2k} \sum_i c_i^2
$$

with equality on an eigenvector of the largest $|\lambda_i|$. Nearly parallel eigenvectors, the cause of the hump, cannot happen at right angles.

### Example: a Jacobi iteration

For $A = \begin{pmatrix} 3 & 2 \\ 2 & 6 \end{pmatrix}$, the [Jacobi iteration](../jacobi-iteration/index.md) multiplies the error by

$$
B = \begin{pmatrix} 0 & -\frac{2}{3} \\ -\frac{1}{3} & 0 \end{pmatrix}
$$

- $\det(B - \lambda I) = \lambda^2 - \frac{2}{9}$, so $\rho(B) = \frac{\sqrt{2}}{3} \approx 0.47 < 1$: it converges from every start.
- $B^2 = \frac{2}{9} I$, so every two steps shrink the error by exactly $\rho^2 = \frac{2}{9}$, and 20 steps gain more than six digits.
- $B$ is not symmetric, and a single step can shrink the error by as little as $\lVert B \rVert_2 = \frac{2}{3}$, for an error along $(0, 1)$.

### Where it is used

- [Jacobi Iteration, convergence](../jacobi-iteration/index.md#convergence): the error is multiplied by the Jacobi matrix $B$ at every step, so by the [convergence criterion](#convergence-criterion) the iteration converges from every start exactly when $\rho(B) < 1$, and [about $\rho(B)$ per step](#rate-per-step) is its speed.
- [Steepest Descent, convergence bound](../steepest-descent/index.md#convergence-bound): with a fixed step $\alpha$, the error is multiplied by the symmetric matrix $I - \alpha A$, whose eigenvalues are $1 - \alpha \lambda_j$; its spectral radius bounds the shrinking at every step, as for [symmetric matrices](#symmetric-case), there in the energy norm.
<!-- recovered:end -->

## Items to Recheck

- Rewritten a second time (23 November 2026) in the intuitive register of rule 6; the author has not reviewed either version.
- Notation: the original wrote $A$ for the matrix; the note writes $B$, the iteration matrix, as Jacobi Iteration does.
- Kept from the original: the definition $\rho = \max |\lambda|$ and the eigenvector expansion $A^k x = \sum_i \lambda_i^k v_i$, now for every $x = \sum_i c_i v_i$ and as the proof of the convergence criterion. The original said that $A^k x$ diverges "if $|\lambda_i| > 1$ for some $i$"; that needs the coefficient $c_i \neq 0$, and it left out $|\lambda_i| = 1$. The proof takes $x$ to be the eigenvector instead.
- Stated without proof: the criterion for a matrix without a basis of eigenvectors (Jordan normal form), and Gelfand's formula. The previous version proved both; the proofs were cut as heavier than the idea.
- Cut: the remarks (not a norm, $\rho = 1$, normal matrices, complex pairs); what mattered is now one sentence each in the text or in the movable picture.
- Figures: `assets/spiral.svg` and `assets/lengths.svg`, with their movable version `assets/spiral.js` (Play applies $B$ step by step, a slider for $\rho$, a choice of a turning and a skewed matrix). Drawn by `math-zen/tools/figures/spectral-radius.py`; the script and `spiral.js` compute the same runs.
- The worked example is the Jacobi matrix of the author's example $A = [[3, 2], [2, 6]]$, $b = (2, -8)$ (math.md lines 249–304, now the Jacobi Iteration note).
- "Where it is used": the Steepest Descent row describes its convergence bound (the factor $\max_j |1 - \alpha\lambda_j|$ is $\rho(I - \alpha A)$); that page does not link here. Please check you want that row.

## Used in / Applications

- [Jacobi Iteration](../jacobi-iteration/index.md)
- [Steepest Descent](../steepest-descent/index.md)

## Topic

[Mathematics, Probability & Statistics](../../topics/mathematics/index.md)
