---
id: "note-jacobi-iteration"
type: "note"
title: "Jacobi Iteration"
primary_topic: "mathematics"
status: "draft"
review_status: "unreviewed"
origin: "rewritten"
source_repository: "https://github.com/yifanxuaaa/ai-study-note"
source_commit: "cbec2c6634bbab56d94af7a3fae70121d02c1f50"
source_path: "math.md"
source_lines: [185, 304]
---

# Jacobi Iteration

> The Jacobi method for Ax = b: split off the diagonal of A, iterate the fixed-point equation, and converge exactly when the iteration matrix has spectral radius below 1, as it does for a strictly diagonally dominant A.

## Source

[Archived original writing](../../archive/ai-study-note/math.md) · [Source at the recovered commit](https://github.com/yifanxuaaa/ai-study-note/blob/cbec2c6634bbab56d94af7a3fae70121d02c1f50/math.md#L185-L304)

## Prerequisites

- [Spectral Radius](../spectral-radius/index.md)

## Writing

<!-- recovered:start -->
### What it is

Let $A \in \mathbb{R}^{n \times n}$ have no zero on its diagonal, and $b \in \mathbb{R}^n$. Split $A$ into its diagonal part and the rest:

$$
\begin{aligned}
A &= D + E \\
D &= \operatorname{diag}(a_{11}, \dots, a_{nn}), \quad E = A - D
\end{aligned}
$$

$D$ is invertible, since its diagonal entries are not zero, and $E$ has zeros on its diagonal. Moving $Ex$ to the right side turns the equation into a fixed-point equation:

$$
\begin{aligned}
Ax = b &\iff Dx = b - Ex \\
&\iff x = -D^{-1}E\,x + D^{-1} b
\end{aligned}
$$

Write $B = -D^{-1}E$ and $z = D^{-1}b$. The solutions of $Ax = b$ are exactly the fixed points of $x \mapsto Bx + z$. The Jacobi method iterates that map. The splitting is chosen so that $D$ is trivial to invert and, for the matrices the method is used on, $B$ has a small [spectral radius](../spectral-radius/index.md).

<a id="iteration"></a>
**Jacobi iteration:** from a starting point $x_0$, repeat

$$
x_{k+1} = B x_k + z, \qquad B = -D^{-1}E, \quad z = D^{-1}b
$$

Coordinate by coordinate, $x_{k+1}$ solves row $i$ of $Ax = b$ for its own unknown, with the other unknowns kept at their old values:

$$
(x_{k+1})_i = \frac{1}{a_{ii}} \Big( b_i - \sum_{j \neq i} a_{ij}\, (x_k)_j \Big)
$$

![The Jacobi iterates of the example in the plane, with coordinates u and v. The two rust lines are the rows of Ax = b, 3u + 2v = 2 and 2u + 6v = −8, and they cross at the solution x* = (2, −2). From x₀ = (−2, −2), a dashed line goes across to row 1 and another goes up to row 2; x₁ = (2, −2/3) takes its first coordinate from the first and its second from the second. The green arrows then jump between the horizontal and the vertical line through x*, x₂ = (10/9, −2), x₃ = (2, −46/27), closing in on x*.](assets/iterates.svg)

### Why it converges

![The error ‖e_k‖ of the example against the step k from 0 to 12, on a log scale. The dots fall from 4 to about 0.0005. The even steps lie exactly on the green dashed line 4 ρ(B)ᵏ with ρ(B) = √2/3; the odd steps lie a little below it. The rust dashed line 4 (2/3)ᵏ, the bound from diagonal dominance, stays above all the dots and falls more slowly.](assets/error.svg)

The error of each iterate is the error of the one before, multiplied by $B$. So the error goes to zero exactly when the powers of $B$ do, and the speed is set by $\rho(B)$: in the picture the error falls along the line $\rho(B)^k \lVert e_0 \rVert$.

> <a id="error-recursion"></a>
> **Error recursion:** let $Ax^* = b$ and $e_k = x_k - x^*$. Then the Jacobi iterates satisfy
>
> $$
> e_{k+1} = B e_k, \qquad e_k = B^k e_0
> $$

**Idea.** $x^*$ is a fixed point of the map, so subtracting the fixed-point equation from a step leaves $B$ applied to the error.

1. $x^*$ solves $Ax = b$, so it is a fixed point, by the equivalence above.

   $$
   x^* = Bx^* + z
   $$

2. Subtract this from the step $x_{k+1} = Bx_k + z$; the $z$ cancels.

   $$
   x_{k+1} - x^* = Bx_k + \textcolor{#b2573f}{z} - Bx^* - \textcolor{#b2573f}{z}
   $$

3. $B$ is linear.

   $$
   e_{k+1} = B(x_k - x^*) = B e_k
   $$

4. Apply step 3 $k$ times, from $e_0$.

   $$
   e_k = B^k e_0 \qquad \blacksquare
   $$

> <a id="convergence"></a>
> **Convergence:** let $A$ be invertible, with no zero on its diagonal, and $x^* = A^{-1}b$. The Jacobi iterates converge to $x^*$ from every starting point $x_0$ if and only if
>
> $$
> \rho(B) < 1
> $$

**Idea.** By the error recursion this is a question about the powers of $B$ alone, which the Spectral Radius note answers.

1. By the [error recursion](#error-recursion), $x_k \to x^*$ exactly when $e_k = B^k e_0 \to 0$.

   $$
   x_k \to x^* \iff B^k e_0 \to 0
   $$

2. As $x_0$ runs over $\mathbb{R}^n$, so does $e_0 = x_0 - x^*$.

   $$
   \text{every } x_0 \iff \text{every } e_0 \in \mathbb{R}^n
   $$

3. By the [convergence criterion](../spectral-radius/index.md#convergence-criterion) of the Spectral Radius note, $B^k v \to 0$ for every vector $v$ if and only if $\rho(B) < 1$.

   $$
   \begin{aligned}
   & B^k e_0 \to 0 \ \text{for every } e_0 \\
   \iff\ & \rho(B) < 1 \qquad \blacksquare
   \end{aligned}
   $$

**So.** Whether the method works depends only on $B$, not on $b$ or $x_0$. The condition also makes the system solvable: $I - B = D^{-1}(D + E) = D^{-1}A$, and if $\rho(B) < 1$ then $1$ is not an eigenvalue of $B$, so $I - B$ and $A$ are invertible. How fast it converges is set by $\rho(B)$ as well: from a typical start the error shrinks by about the factor $\rho(B)$ per step in the long run (stated here without proof; in the example it is exact over every two steps).

### A test on the entries

Computing $\rho(B)$ means finding eigenvalues, which is harder than solving $Ax = b$. A condition on the entries of $A$ is enough. Write $\lVert v \rVert_\infty = \max_i |v_i|$ for the largest coordinate of a vector and $\lVert B \rVert_\infty = \max_i \sum_j |b_{ij}|$ for the largest absolute row sum of a matrix. $A$ is **strictly diagonally dominant** if in every row the diagonal entry outweighs the rest of the row: $|a_{ii}| > \sum_{j \neq i} |a_{ij}|$ for every $i$.

> <a id="diagonal-dominance"></a>
> **Diagonal dominance:** if $A$ is strictly diagonally dominant, then $A$ is invertible, $q = \lVert B \rVert_\infty < 1$, and from every $x_0$ the Jacobi iterates converge to $x^* = A^{-1}b$, with
>
> $$
> \lVert e_k \rVert_\infty \leq q^k \lVert e_0 \rVert_\infty
> $$

**Idea.** Every row of $B$ has absolute sum below $1$, so $B$ shrinks the largest coordinate of every vector by at least the factor $q$.

1. $|a_{ii}| > \sum_{j \neq i} |a_{ij}| \geq 0$, so the diagonal has no zero and $B = -D^{-1}E$ is defined. Its entries are $E$'s, row $i$ divided by $-a_{ii}$.

   $$
   b_{ii} = 0, \qquad b_{ij} = -\frac{a_{ij}}{a_{ii}} \quad (j \neq i)
   $$

2. Each absolute row sum of $B$, for every $i$, is below $1$ by dominance. The largest of these $n$ numbers is then below $1$ too.

   $$
   \begin{aligned}
   \sum_j |b_{ij}| &= \frac{\sum_{j \neq i} |a_{ij}|}{|a_{ii}|} < 1 \\
   q &= \max_i \sum_j |b_{ij}| < 1
   \end{aligned}
   $$

3. For any vector $v$, bound coordinate $i$ of $Bv$ by the triangle inequality and $|v_j| \leq \lVert v \rVert_\infty$. Take the largest over $i$.

   $$
   \begin{aligned}
   |(Bv)_i| &\leq \sum_j |b_{ij}|\, |v_j| \\
   &\leq \Big( \sum_j |b_{ij}| \Big) \lVert v \rVert_\infty \leq q \lVert v \rVert_\infty \\
   \lVert Bv \rVert_\infty &\leq q \lVert v \rVert_\infty
   \end{aligned}
   $$

4. $A$ is invertible. If $Av = 0$, then $Dv = -Ev$, so $v = Bv$, and step 3 with $q < 1$ leaves only $v = 0$.

   $$
   \begin{aligned}
   \lVert v \rVert_\infty = \lVert Bv \rVert_\infty &\leq q \lVert v \rVert_\infty \\
   (1 - q) \lVert v \rVert_\infty &\leq 0 \implies v = 0
   \end{aligned}
   $$

5. So $x^*$ exists. By the [error recursion](#error-recursion) and step 3, each step shrinks the error by at least $q$; apply this $k$ times. Since $0 \leq q < 1$, $q^k \to 0$.

   $$
   \begin{aligned}
   \lVert e_{k+1} \rVert_\infty &= \lVert B e_k \rVert_\infty \leq q \lVert e_k \rVert_\infty \\
   \lVert e_k \rVert_\infty &\leq q^k \lVert e_0 \rVert_\infty \to 0 \qquad \blacksquare
   \end{aligned}
   $$

**So.** The test reads the entries of $A$ and needs no eigenvalue. It also bounds the spectral radius: for an eigenvector $v$ of $B$ with eigenvalue $\lambda$, step 3 gives $|\lambda| \lVert v \rVert_\infty = \lVert Bv \rVert_\infty \leq q \lVert v \rVert_\infty$, so $\rho(B) \leq q$. The bound can be loose: in the example $q = \frac{2}{3}$ and $\rho(B) \approx 0.471$. The condition is sufficient, not necessary.

### Example

Take the system of the pictures, the one of the [Steepest Descent](../steepest-descent/index.md) note,

$$
A = \begin{pmatrix} 3 & 2 \\ 2 & 6 \end{pmatrix}, \qquad b = \begin{pmatrix} 2 \\ -8 \end{pmatrix}, \qquad x^* = \begin{pmatrix} 2 \\ -2 \end{pmatrix}
$$

- **The splitting.** $D = \operatorname{diag}(3, 6)$, $D^{-1} = \operatorname{diag}(\frac{1}{3}, \frac{1}{6})$ and $E = \begin{pmatrix} 0 & 2 \\ 2 & 0 \end{pmatrix}$, so $B = -D^{-1}E$ and $z = D^{-1}b$ are
  $$
  B = \begin{pmatrix} 0 & -\frac{2}{3} \\ -\frac{1}{3} & 0 \end{pmatrix}, \qquad z = \begin{pmatrix} \frac{2}{3} \\ -\frac{4}{3} \end{pmatrix}
  $$
- **The spectral radius.** $\det(B - \lambda I) = \lambda^2 - \frac{2}{9}$, so the eigenvalues of $B$ are $\pm \frac{\sqrt{2}}{3}$ and $\rho(B) = \frac{\sqrt{2}}{3} \approx 0.471 < 1$: the method converges. $A$ is also strictly diagonally dominant, $3 > 2$ and $6 > 2$, with $q = \max(\frac{2}{3}, \frac{1}{3}) = \frac{2}{3}$.
- **The steps.** From $x_0 = (-2, -2)$: $x_1 = \big(\frac{2 - 2 \cdot (-2)}{3}, \frac{-8 - 2 \cdot (-2)}{6}\big) = (2, -\frac{2}{3})$, then $x_2 = (\frac{10}{9}, -2)$ and $x_3 = (2, -\frac{46}{27})$.
- **The errors.** $e_0 = (-4, 0)$, $e_1 = (0, \frac{4}{3})$, $e_2 = (-\frac{8}{9}, 0)$. Here $B^2 = \frac{2}{9} I$, so $e_{k+2} = \frac{2}{9} e_k$: every two steps the error shrinks by exactly $\rho(B)^2 = \frac{2}{9}$, and the single steps alternate between the factors $\frac{1}{3}$ and $\frac{2}{3}$. After six steps $\lVert e_6 \rVert = 4 \cdot (\frac{2}{9})^3 \approx 0.044$. One coordinate of each $e_k$ is zero, so its Euclidean length is also $\lVert e_k \rVert_\infty$, and the bound $4 \cdot (\frac{2}{3})^k$ of diagonal dominance applies to the dots of the second picture.

### Remarks

<a id="cost"></a>
**Cost per step.** A step is one product of $E$ with $x_k$, $n$ subtractions from $b$ and $n$ divisions by the diagonal. If $A$ has $m$ nonzero entries, a step costs $O(m + n)$, the same order as one product $Av$. It needs no inner products, only two vectors, $x_k$ and $x_{k+1}$, are stored, and the $n$ coordinates of $x_{k+1}$ can be computed independently, in parallel.

**Why split off the diagonal.** Any splitting $A = M + N$ with $M$ easy to invert gives an iteration $x_{k+1} = -M^{-1}N x_k + M^{-1}b$, and everything above holds with $B = -M^{-1}N$. The simplest choice, $M = I$, gives $x_{k+1} = (I - A)x_k + b$. In the example $I - A$ has the eigenvalues $1 - 7 = -6$ and $1 - 2 = -1$, so $\rho(I - A) = 6$ and that iteration converges from no start but $x^*$ itself. Dividing each row by its own diagonal entry instead brings the spectral radius down to $\frac{\sqrt{2}}{3}$.

**Compared with steepest descent and conjugate gradient.** On the example, from the same $x_0$, steepest descent shrinks the error in the $A$-norm by $0.499$ per step and reaches $\lVert e_6 \rVert_A \approx 0.107$; Jacobi reaches $\lVert e_6 \rVert_A = \sqrt{48} \cdot (\frac{2}{9})^3 \approx 0.076$; [conjugate gradient](../conjugate-gradient/index.md) reaches $x^*$ in $n = 2$ steps. Jacobi needs neither symmetry nor positive definiteness, only a nonzero diagonal and $\rho(B) < 1$. Positive definiteness alone does not ensure it: the symmetric positive definite matrix with $1$ on the diagonal and $0.8$ everywhere else in $\mathbb{R}^{3 \times 3}$ has $B = -(A - I)$ with eigenvalues $-1.6, 0.8, 0.8$, so Jacobi diverges there, while steepest descent and conjugate gradient converge on every symmetric positive definite matrix.

### Where it is used

No published page uses Jacobi iteration yet.
<!-- recovered:end -->

## Items to Recheck

- Rewritten; the author has not reviewed this version yet.
- Fixed: the original called $E$ "a strict upper triangular matrix". For Jacobi, $E = A - D$ is everything off the diagonal (both triangles); with only the upper triangle, $D + E \neq A$. In the example the original wrote $E = \begin{pmatrix} 0 & 2 \\ -2 & 0 \end{pmatrix}$; the lower entry is $+2$. The eigenvalues it gave for $B$, $\pm\frac{\sqrt{2}}{3}$, are those of the correct $E$; the eigenvalues $7$ and $2$ of $A$ are right.
- Changed: the original's closing line said the method reduces the spectral radius "from 7 to $\frac{\sqrt{2}}{3}$". $\rho(A) = 7$ is not the spectral radius of any iteration, so the remark "Why split off the diagonal" now compares with the iteration matrix $I - A$ of the splitting $M = I$, $\rho = 6$. Please check this is the comparison you meant.
- Notation: the original wrote $x_{(k)}$, $e_{(i)}$ and $x$ for the solution; the note writes $x_k$, $e_k$ and $x^*$, as in the Steepest Descent note. The original's error derivation is kept as the proof of "Error recursion".
- The original said the number of iterations "is dependent on the spectral radius of $B$". It is now the statement "Convergence" ($\rho(B) < 1$ if and only if convergence from every start), proved by citing the Spectral Radius note's theorem ($B^k v \to 0$ for every $v$ iff $\rho(B) < 1$), linked to the page without an anchor because that note was being rewritten at the same time. Please add the anchor once its theorem has one, and check that its statement matches step 3.
- The claim that the error shrinks by about $\rho(B)$ per step in the long run (Gelfand's formula) is stated without proof.
- Added, with a proof: strict diagonal dominance implies $A$ invertible, $\lVert B \rVert_\infty < 1$ and convergence; and $\rho(B) \leq \lVert B \rVert_\infty$ in its "So" line.
- Added: the coordinate form, the start $x_0 = (-2, -2)$ for the example (the one of the Steepest Descent note), its steps and errors, $B^2 = \frac{2}{9}I$, and the remarks (cost per step, other splittings, the comparison with steepest descent and conjugate gradient, the positive definite matrix on which Jacobi diverges). Numbers checked by `math-zen/tools/figures/jacobi-iteration.py`; the steepest descent figures $0.499$ and $0.107$ are from that note.
- New pictures: `assets/iterates.svg` and `assets/error.svg`, drawn by `math-zen/tools/figures/jacobi-iteration.py`.
- No published page uses Jacobi iteration; "Where it is used" says so.

## Topic

[Mathematics, Probability & Statistics](../../topics/mathematics/index.md)
