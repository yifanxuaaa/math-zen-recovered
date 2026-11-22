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

> The largest size of an eigenvalue, why the powers of a matrix tend to zero exactly when it is below 1, and why the error of a linear iteration then shrinks by about that factor per step.

## Source

[Archived original writing](../../archive/ai-study-note/math.md) · [Source at the recovered commit](https://github.com/yifanxuaaa/ai-study-note/blob/cbec2c6634bbab56d94af7a3fae70121d02c1f50/math.md#L165-L184)

## Prerequisites

- [Eigenvalues and Eigenvectors](../eigenvalues-and-eigenvectors/index.md)

## Writing

<!-- recovered:start -->
### What it is

Let $B$ be a square matrix, $B \in \mathbb{R}^{n \times n}$ or $\mathbb{C}^{n \times n}$. Its spectrum $\sigma(B)$ is the set of its [eigenvalues](../eigenvalues-and-eigenvectors/index.md), the complex roots of $\det(B - \lambda I) = 0$; a real matrix can have complex eigenvalues. The spectral radius of $B$ is the largest modulus of an eigenvalue:

$$
\rho(B) = \max_{\lambda \in \sigma(B)} |\lambda|
$$

It answers one question: what happens to $B^k$ as $k$ grows. That is the question behind every linear iteration

$$
x_{k+1} = B x_k + c
$$

If $x^*$ is a fixed point, $x^* = B x^* + c$, subtracting the two gives $e_{k+1} = B e_k$ for the error $e_k = x_k - x^*$, so

$$
e_k = B^k e_0
$$

The error tends to zero from every start exactly when $B^k \to 0$, that is when every entry of $B^k$ tends to zero (take $e_0$ to be each column of $I$ in turn). Throughout, $\lVert \cdot \rVert$ is a norm on $\mathbb{C}^n$ and $\lVert M \rVert = \max_{\lVert x \rVert = 1} \lVert M x \rVert$ the matrix norm it induces; $B^k \to 0$ is the same as $\lVert B^k \rVert \to 0$, and the same as $B^k x \to 0$ for every $x$.

<a id="convergence-criterion"></a>
**Convergence criterion:** $B^k \to 0$ if and only if $\rho(B) < 1$. So the iteration $x_{k+1} = B x_k + c$ converges to $x^*$ from every start if and only if $\rho(B) < 1$, and the error then shrinks by [about $\rho(B)$ per step](#rate-per-step).

$$
B^k \to 0 \iff \rho(B) < 1
$$

When $\rho(B) < 1$, the number 1 is not an eigenvalue, so $I - B$ is invertible and the fixed point $x^* = (I - B)^{-1} c$ exists and is unique.

### Why it holds

![The iterates x₀, x₁, x₂, … of x ↦ Bx for a 2 by 2 matrix whose eigenvalues are complex, of modulus 0.9 and at angles plus and minus 35 degrees. Starting at x₀ = (2, 0), each step turns the point by about 35 degrees around the origin and brings it closer: the points lie on an elliptical spiral that winds into 0.](assets/shrink.svg)
![The iterates of x ↦ Bx for a 2 by 2 matrix with eigenvalues 1.2 and 0.5, whose eigenvector lines are drawn dashed. The start x₀ lies almost on the line of 0.5, so the first steps move fast towards 0; the small part along the line of 1.2 grows by 1.2 each step, and the points turn onto that line and run out along it, away from 0.](assets/grow.svg)

In the coordinates of an eigenvector basis, $B$ multiplies each coordinate by its own eigenvalue, so $k$ steps multiply it by $\lambda^k$. A coordinate with $|\lambda| < 1$ dies out and one with $|\lambda| > 1$ grows; a complex pair $r e^{\pm i\theta}$ makes the point turn by about $\theta$ and shrink by $r$ each step, as on the left. On the right the coordinate along the eigenvalue 0.5 vanishes quickly, but the small coordinate along 1.2 keeps growing: one eigenvalue of modulus at least 1 is enough to spoil convergence.

> <a id="diagonalizable-case"></a>
> **Diagonalizable case:** if $B$ has $n$ linearly independent eigenvectors $v_1, \dots, v_n$, $B v_i = \lambda_i v_i$, then $B^k \to 0$ if and only if $\rho(B) < 1$. For every $x = \sum_i \xi_i v_i$,
>
> $$
> \lVert B^k x \rVert \leq \Big( \sum_{i=1}^n |\xi_i|\, \lVert v_i \rVert \Big)\, \rho(B)^k
> $$

**Idea.** Write $x$ in the eigenvectors. Each coordinate is multiplied by $\lambda_i^k$, and the largest $|\lambda_i|$ decides.

1. The eigenvectors are a basis of $\mathbb{C}^n$, so every $x$ has coordinates $\xi_i$ in it.

   $$
   x = \sum_{i=1}^n \xi_i v_i
   $$

2. Apply $B v_i = \lambda_i v_i$ $k$ times.

   $$
   B^k v_i = \lambda_i^k v_i
   $$

3. $B^k$ is linear.

   $$
   B^k x = \sum_{i=1}^n \xi_i \lambda_i^k v_i
   $$

4. Triangle inequality, and $|\lambda_i| \leq \rho(B)$ for every $i$.

   $$
   \begin{aligned}
   \lVert B^k x \rVert &\leq \sum_{i=1}^n |\xi_i|\, |\lambda_i|^k \lVert v_i \rVert \\
   &\leq \Big( \sum_{i=1}^n |\xi_i|\, \lVert v_i \rVert \Big)\, \rho(B)^k
   \end{aligned}
   $$

5. If $\rho(B) < 1$, then $\rho(B)^k \to 0$, so by step 4 $B^k x \to 0$ for every $x$.

   $$
   \rho(B) < 1 \implies B^k \to 0
   $$

6. If $\rho(B) \geq 1$, take $i$ with $|\lambda_i| = \rho(B)$. By step 2 the vector $B^k v_i$ never gets shorter than $v_i \neq 0$, so $B^k \not\to 0$.

   $$
   \lVert B^k v_i \rVert = |\lambda_i|^k \lVert v_i \rVert \geq \lVert v_i \rVert > 0 \qquad \blacksquare
   $$

**So.** After many steps the coordinates with the largest $|\lambda_i|$ dominate the error, and they shrink by $\rho(B)$ per step. The constant in front can be large: when the eigenvectors are nearly parallel, a short $x$ can have large coordinates $\xi_i$, and $B^k x$ can grow for a while before $\rho(B)^k$ wins.

Not every matrix has $n$ independent eigenvectors: $\begin{pmatrix} \lambda & 1 \\ 0 & \lambda \end{pmatrix}$ has only one direction of them. The criterion still holds.

> <a id="general-case"></a>
> **Any square matrix:** for every $B \in \mathbb{C}^{n \times n}$, $B^k \to 0$ if and only if $\rho(B) < 1$.

**Idea.** Every square matrix is similar to its Jordan form, whose blocks are $\lambda I + N$ with $N$ nilpotent. The powers of a block are $\lambda^k$ times polynomials in $k$, and a geometric sequence with $|\lambda| < 1$ beats every polynomial.

1. By the Jordan normal form theorem (a standard fact, not proved here), $B = P J P^{-1}$ with $J$ block diagonal. Each block $J_t$, of size $m_t$, has an eigenvalue $\lambda_t$ of $B$ on its diagonal, ones just above it, and zeros elsewhere; every eigenvalue of $B$ appears in some block.

   $$
   \begin{aligned}
   J &= \operatorname{diag}(J_1, \dots, J_s) \\
   J_t &= \lambda_t I + N_t, \qquad N_t^{m_t} = 0
   \end{aligned}
   $$

2. In $B^k = (P J P^{-1}) \cdots (P J P^{-1})$ each $P^{-1} P$ cancels, and powers of a block diagonal matrix are taken block by block. Since also $J^k = P^{-1} B^k P$, $B^k \to 0$ if and only if every $J_t^k \to 0$.

   $$
   \begin{aligned}
   B^k &= P J^k P^{-1} \\
   J^k &= \operatorname{diag}(J_1^k, \dots, J_s^k)
   \end{aligned}
   $$

3. $\lambda_t I$ and $N_t$ commute, so the binomial theorem applies, and the terms with $j \geq m_t$ vanish.

   $$
   J_t^k = \sum_{j=0}^{m_t - 1} \binom{k}{j} \lambda_t^{k-j} N_t^j
   $$

4. If $|\lambda_t| < 1$: $N_t^j$ has its ones on the $j$-th line above the diagonal, a different line for each $j$, so every entry of $J_t^k$ is $0$ or one term $\binom{k}{j} \lambda_t^{k-j}$ with $j < m_t$. With $\binom{k}{j} \leq k^j$, each tends to zero.

   $$
   \Big| \binom{k}{j} \lambda_t^{k-j} \Big| \leq k^j\, |\lambda_t|^{k-j} \to 0
   $$

5. If $|\lambda_t| \geq 1$: only the term $j = 0$ reaches the diagonal, so the diagonal entries of $J_t^k$ are $\lambda_t^k$, and they do not tend to zero.

   $$
   |(J_t^k)_{11}| = |\lambda_t|^k \geq 1
   $$

6. Steps 2, 4 and 5: $B^k \to 0$ exactly when every $|\lambda_t| < 1$, which is $\rho(B) < 1$.

   $$
   B^k \to 0 \iff \rho(B) < 1 \qquad \blacksquare
   $$

**So.** This proves the [convergence criterion](#convergence-criterion) for every square matrix. The factor $\binom{k}{j} \leq k^{m_t - 1}$ is how a matrix without a full set of eigenvectors grows before it decays: $\begin{pmatrix} 0.9 & 1 \\ 0 & 0.9 \end{pmatrix}^k$ has the entry $k \cdot 0.9^{k-1}$, which rises to about $3.9$ before it falls.

### How fast

![The norm of B to the power k, on a log scale from 10⁻⁴ to 10, for k from 0 to 40, for two matrices with the same eigenvalues 0.8 and 0.7. For the symmetric S = diag(0.8, 0.7) the norm is exactly 0.8ᵏ, a straight line of slope log 0.8. For N with rows (0.8, 3) and (0, 0.7) the norm first grows, to about 5.1 at k = 3, then falls and runs along the dashed line 30 · 0.8ᵏ, parallel to the first line.](assets/norms.svg)

On a log scale, $\rho^k$ is a straight line of slope $\log \rho$. Both curves end up with that slope, the one set by the spectral radius; what differs is the constant, and the hump before it.

> <a id="rate-per-step"></a>
> **Rate per step (Gelfand's formula):** for every square matrix $B$ and every induced norm,
>
> $$
> \lim_{k \to \infty} \lVert B^k \rVert^{1/k} = \rho(B)
> $$

**Idea.** An eigenvector keeps $\lVert B^k \rVert$ above $\rho^k$. For the bound above, the [criterion](#general-case) applied to $B / (\rho + \varepsilon)$ keeps its powers bounded.

1. Let $\lambda$ be an eigenvalue with $|\lambda| = \rho(B)$ and $v \neq 0$ an eigenvector. Then $B^k v = \lambda^k v$, so for every $k$

   $$
   \lVert B^k \rVert \geq \frac{\lVert B^k v \rVert}{\lVert v \rVert} = \rho(B)^k
   $$

2. Fix $\varepsilon > 0$ and scale $B$. The eigenvalues of $M$ are those of $B$ divided by $\rho(B) + \varepsilon$.

   $$
   \begin{aligned}
   M &= \frac{B}{\rho(B) + \varepsilon} \\
   \rho(M) &= \frac{\rho(B)}{\rho(B) + \varepsilon} < 1
   \end{aligned}
   $$

3. By [any square matrix](#general-case), $M^k \to 0$; a convergent sequence is bounded, so some $C_\varepsilon \geq \lVert M^0 \rVert = 1$ bounds all its norms.

   $$
   \lVert M^k \rVert \leq C_\varepsilon \quad \text{for all } k
   $$

4. $M^k = B^k / (\rho(B) + \varepsilon)^k$.

   $$
   \rho(B)^k \leq \lVert B^k \rVert \leq C_\varepsilon\, (\rho(B) + \varepsilon)^k
   $$

5. Take $k$-th roots; $C_\varepsilon^{1/k} \to 1$. So every limit point of $\lVert B^k \rVert^{1/k}$ lies in $[\rho(B), \rho(B) + \varepsilon]$, for every $\varepsilon > 0$.

   $$
   \lim_{k \to \infty} \lVert B^k \rVert^{1/k} = \rho(B) \qquad \blacksquare
   $$

**So.** By step 4, the error of the iteration obeys $\lVert e_k \rVert \leq C_\varepsilon (\rho + \varepsilon)^k \lVert e_0 \rVert$, and by step 1 no smaller factor than $\rho$ works for all starts: in the long run the error shrinks by a factor $\rho(B)$ per step. Reducing it by $10^{-d}$ takes about

$$
k \approx \frac{d \ln 10}{\ln (1 / \rho(B))}
$$

steps, after any hump. A spectral radius near 1 means a slow iteration: $\rho = 0.99$ needs about 230 steps per digit.

For a symmetric matrix there is no hump and no constant, and the bound holds at every step.

> <a id="symmetric-case"></a>
> **Symmetric matrices:** if $B$ is real and symmetric, its Euclidean norm is its spectral radius, and the same holds for its powers:
>
> $$
> \lVert B \rVert_2 = \rho(B), \qquad \lVert B^k \rVert_2 = \rho(B)^k
> $$

**Idea.** In an orthonormal eigenvector basis, lengths are computed from the coordinates, and $B$ multiplies each coordinate by an eigenvalue of size at most $\rho$.

1. A real symmetric matrix has real eigenvalues $\lambda_i$ and orthonormal eigenvectors $q_1, \dots, q_n$ (the spectral theorem, in [Eigenvalues and Eigenvectors](../eigenvalues-and-eigenvectors/index.md)). Write $x$ in them; orthonormality gives its length.

   $$
   x = \sum_{i=1}^n \xi_i q_i, \qquad \lVert x \rVert_2^2 = \sum_{i=1}^n \xi_i^2
   $$

2. $B q_i = \lambda_i q_i$, the same orthonormality, and $\lambda_i^2 \leq \rho(B)^2$.

   $$
   \lVert B x \rVert_2^2 = \sum_{i=1}^n \lambda_i^2 \xi_i^2 \leq \rho(B)^2 \lVert x \rVert_2^2
   $$

3. Step 2 gives $\lVert B \rVert_2 \leq \rho(B)$, and $x = q_i$ with $|\lambda_i| = \rho(B)$ reaches it.

   $$
   \begin{aligned}
   \lVert B q_i \rVert_2 &= |\lambda_i| = \rho(B) \\
   \text{so} \quad \lVert B \rVert_2 &= \rho(B)
   \end{aligned}
   $$

4. $B^k$ is symmetric too, with the same eigenvectors and the eigenvalues $\lambda_i^k$, so $\rho(B^k) = \rho(B)^k$. Steps 1 to 3 for $B^k$:

   $$
   \lVert B^k \rVert_2 = \rho(B^k) = \rho(B)^k \qquad \blacksquare
   $$

**So.** For a symmetric iteration matrix, $\lVert e_{k+1} \rVert_2 \leq \rho(B) \lVert e_k \rVert_2$ at every step, as for $S$ in the picture. For other matrices step 1 of the rate still gives $\rho(B) \leq \lVert B \rVert$, and the norm can be much larger: $\lVert N \rVert_2 \approx 3.18$ while $\rho(N) = 0.8$.

### Example

The Jacobi matrix of $A = \begin{pmatrix} 3 & 2 \\ 2 & 6 \end{pmatrix}$ and $b = (2, -8)$ from [Jacobi Iteration](../jacobi-iteration/index.md) gives the iteration

$$
\begin{gathered}
B = \begin{pmatrix} 0 & -\frac{2}{3} \\ -\frac{1}{3} & 0 \end{pmatrix} \\
c = \begin{pmatrix} \frac{2}{3} \\ -\frac{4}{3} \end{pmatrix}, \qquad x^* = \begin{pmatrix} 2 \\ -2 \end{pmatrix}
\end{gathered}
$$

and $B x^* + c = (\frac{4}{3}, -\frac{2}{3}) + (\frac{2}{3}, -\frac{4}{3}) = x^*$.

- **The spectral radius.** $\det(B - \lambda I) = \lambda^2 - \frac{2}{9}$, so $\lambda = \pm \frac{\sqrt{2}}{3}$ and $\rho(B) = \frac{\sqrt{2}}{3} \approx 0.471 < 1$: the iteration converges from every start.
- **Two steps at a time.** $B^2 = \frac{2}{9} I = \rho(B)^2 I$, so $e_{k+2} = \frac{2}{9} e_k$ exactly: every two steps the error shrinks by $\rho^2$. From $x_0 = 0$, $e_0 = (-2, 2)$, $e_1 = B e_0 = (-\frac{4}{3}, \frac{2}{3})$ and $e_2 = (-\frac{4}{9}, \frac{4}{9}) = \frac{2}{9} e_0$.
- **One step.** $B$ is not symmetric, and $B^\top B = \operatorname{diag}(\frac{1}{9}, \frac{4}{9})$, so $\lVert B \rVert_2 = \frac{2}{3} > \rho(B)$: a single step can shrink the error by as little as $\frac{2}{3}$, for $e$ along $(0, 1)$. On average over two steps it is exactly $\rho$.
- **How many steps.** $(\frac{2}{9})^{10} \approx 2.9 \times 10^{-7}$, so 20 steps reduce every error more than a millionfold; the estimate $\frac{6 \ln 10}{\ln (1/\rho)} \approx 18.4$ is close.

### Remarks

**Not a norm.** $\rho(B) = 0$ for $B = \begin{pmatrix} 0 & 1 \\ 0 & 0 \end{pmatrix} \neq 0$, and $\rho$ is not subadditive in general. It is a lower bound for every induced norm, $\rho(B) \leq \lVert B \rVert$, so $\lVert B \rVert < 1$ in any one such norm is a quick sufficient test for convergence.

**When $\rho(B) = 1$.** The powers do not tend to zero. They may stay bounded (a rotation, or $I$, for which every start is a fixed point) or grow (the block $\begin{pmatrix} 1 & 1 \\ 0 & 1 \end{pmatrix}$, whose powers have the entry $k$).

**Normal matrices.** The symmetric case extends to every normal matrix, $B^\top B = B B^\top$ (or $B^* B = B B^*$), since it also has an orthonormal basis of eigenvectors, possibly complex. The hump in the picture comes from $N$ being far from normal: its eigenvectors $(1, 0)$ and $(-30, 1)/\sqrt{901}$ are nearly parallel.

**Real matrices, complex eigenvalues.** For real $B$ the complex eigenvalues come in pairs $r e^{\pm i\theta}$, and on the plane of the pair $B$ acts as a turn by $\theta$ combined with a scaling by $r$, seen in a skewed basis: the spiral in the first picture.

### Where it is used

- [Jacobi Iteration](../jacobi-iteration/index.md): the error of the Jacobi iteration obeys $e_{k+1} = B e_k$ with the Jacobi matrix $B = -D^{-1}(A - D)$, so by the [convergence criterion](#convergence-criterion) it converges from every start exactly when $\rho(B) < 1$, and [about $\rho(B)$ per step](#rate-per-step) is its speed.
- [Steepest Descent, convergence bound, step 4](../steepest-descent/index.md#convergence-bound-step-4): the fixed step $\alpha = \frac{2}{\lambda_{\min} + \lambda_{\max}}$ maps the error by the symmetric matrix $I - \alpha A$, whose eigenvalues are $1 - \alpha \lambda_j$. Step 4 bounds its spectral radius by $\frac{\kappa - 1}{\kappa + 1}$, and step 5 is the argument of the [symmetric case](#symmetric-case), in the energy norm instead of the Euclidean one.
<!-- recovered:end -->

## Items to Recheck

- Rewritten; the author has not reviewed this version yet.
- Notation: the original wrote $A$ for the matrix; the note writes $B$, the iteration matrix, as Jacobi Iteration does, and $\lVert \cdot \rVert$ for a norm on $\mathbb{C}^n$ (eigenvalues and eigenvectors may be complex).
- Kept from the original: the definition $\rho = \max |\lambda|$ and the eigenvector expansion $A^k x = \sum_i \lambda_i^k v_i$. The original took the particular vector $x = \sum_i v_i$; the expansion is now for every $x = \sum_i \xi_i v_i$, and it is the proof of "Diagonalizable case", in numbered steps, with the bound $\lVert B^k x \rVert \leq (\sum_i |\xi_i| \lVert v_i \rVert) \rho^k$.
- The original said that $A^k x$ diverges "if $|\lambda_i| > 1$ for some $i$". That holds when the coordinate $\xi_i$ is not zero, and it left out $|\lambda_i| = 1$. The note proves the converse for $\rho \geq 1$ by taking $x$ to be the eigenvector (step 6), and treats $\rho = 1$ in a remark.
- Added: the link to linear iterations ($e_k = B^k e_0$) and the "Convergence criterion" as the main fact; the general case by the Jordan normal form, which is cited as a standard fact without proof; Gelfand's formula with a short proof from the general case; $\lVert B \rVert_2 = \rho(B)$ for symmetric $B$; the step estimate $d \ln 10 / \ln(1/\rho)$; the remarks. The statement on normal matrices is given without proof.
- The worked example is the Jacobi matrix of the author's example $A = [[3, 2], [2, 6]]$, $b = (2, -8)$ (math.md lines 249–304, now the Jacobi Iteration note). It does not compare $\rho(B) = \sqrt{2}/3$ with the 7 of $A$, as the original Jacobi section does: $\rho(A)$ is not the rate of any iteration there.
- Added three figures, drawn by `math-zen/tools/figures/spectral-radius.py`: `shrink.svg`, `grow.svg`, `norms.svg`. The original eigenvalue pictures (`math-eigenvalue-shrink.png`, `math-eigenvalue-diverge.png`) belong to the eigenvalues section and are not used here.
- "Where it is used": the Steepest Descent page does not link here; the bullet describes its step 4 (the factor $\max_j |1 - \alpha\lambda_j|$ is $\rho(I - \alpha A)$). Please check you want that row.

## Used in / Applications

- [Jacobi Iteration](../jacobi-iteration/index.md)
- [Steepest Descent](../steepest-descent/index.md)

## Topic

[Mathematics, Probability & Statistics](../../topics/mathematics/index.md)
