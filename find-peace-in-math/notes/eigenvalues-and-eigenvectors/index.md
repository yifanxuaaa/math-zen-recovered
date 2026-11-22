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

> Eigenvectors, why repeated application of a matrix shrinks or grows a vector by the powers of its eigenvalues, the spectral theorem for symmetric matrices, and the Rayleigh bounds.

## Source

[Archived original writing](../../archive/ai-study-note/math.md) · [Source at the recovered commit](https://github.com/yifanxuaaa/ai-study-note/blob/cbec2c6634bbab56d94af7a3fae70121d02c1f50/math.md#L137-L164)

## Prerequisites

This page has no dedicated prerequisite pages linked yet.

## Writing

<!-- recovered:start -->
### What it is

Let $A \in \mathbb{R}^{n \times n}$ be a square matrix.

<a id="definition"></a>
**Eigenvalue and eigenvector:** a number $\lambda$ is an eigenvalue of $A$, and a vector $v \neq 0$ is an eigenvector of $A$ for $\lambda$, if

$$
A v = \lambda v
$$

$A$ does not turn an eigenvector off its line. It only stretches it, shrinks it, or flips it when $\lambda < 0$. Every nonzero multiple of $v$ is again an eigenvector for $\lambda$.

$Av = \lambda v$ with $v \neq 0$ says that $A - \lambda I$ sends a nonzero vector to zero, so $A - \lambda I$ is singular. The eigenvalues are therefore the roots of the characteristic polynomial $\det(A - \lambda I)$, which has degree $n$: there are at most $n$ of them, and they can be complex. The rotation by a right angle, $\begin{pmatrix} 0 & -1 \\ 1 & 0 \end{pmatrix}$, has $\det(A - \lambda I) = \lambda^2 + 1$ and eigenvalues $\pm i$; it turns every real vector off its line, and its eigenvectors are complex.

Eigenvectors are what make repeated application of a matrix simple.

> <a id="powers"></a>
> **Powers on eigenvectors:** if $A v_i = \lambda_i v_i$ for $i = 1, \dots, m$, then for every $k \geq 0$ and all numbers $c_1, \dots, c_m$
>
> $$
> A^k \Big( \sum_{i=1}^{m} c_i v_i \Big) = \sum_{i=1}^{m} c_i \lambda_i^k v_i
> $$

**Idea.** Each application of $A$ multiplies an eigenvector by its eigenvalue, and $A^k$ is linear.

1. For $k = 0$ there is nothing to do: $A^0 = I$.

   $$
   A^0 v_i = v_i = \lambda_i^0 v_i
   $$

2. If $A^k v_i = \lambda_i^k v_i$, apply $A$ once more; a number moves out of a matrix product.

   $$
   A^{k+1} v_i = A (\lambda_i^k v_i) = \lambda_i^k A v_i = \lambda_i^{k+1} v_i
   $$

3. $A^k$ is linear, so it acts on the sum term by term.

   $$
   A^k \Big( \sum_i c_i v_i \Big) = \sum_i c_i A^k v_i = \sum_i c_i \lambda_i^k v_i \qquad \blacksquare
   $$

**So.** Written in eigenvectors, $A^k$ is no harder than a power of a number: the coefficient of each $v_i$ is multiplied by $\lambda_i^k$, independently of the others. If $A$ has $n$ linearly independent eigenvectors, every vector is such a sum. In matrix form, with $V = [v_1 \cdots v_n]$ and $\Lambda = \mathrm{diag}(\lambda_1, \dots, \lambda_n)$, this is $AV = V\Lambda$, so $A = V \Lambda V^{-1}$ and $A^k = V \Lambda^k V^{-1}$.

### Why we care: shrink or grow

Iterative methods apply one matrix again and again. When the error of a method obeys $e_{k+1} = B e_k$, it is $e_k = B^k e_0$, and the eigenvalues of $B$ say what happens to it. On an eigenvector, $B^k v = \lambda^k v$ has length $|\lambda|^k \lVert v \rVert$.

If $|\lambda| < 1$, the iterates shrink to $0$.

![Four small panels, each with the same dashed eigenvector line through the origin. The arrows are v, Av, A squared v and A cubed v for an eigenvalue of minus one half: each one points the opposite way from the one before and is half as long, from length |v| down to |v|/8.](assets/shrink.svg)

If $|\lambda| > 1$, they grow without bound and the iteration diverges.

![Four small panels with a dashed eigenvector line through the origin. The arrows are v, Av, A squared v and A cubed v for an eigenvalue of three halves: they all point the same way along the line and grow from length |v| to 3.375 |v|.](assets/grow.svg)

A general vector is a mix of eigenvectors, and each part shrinks or grows by itself.

> <a id="shrink-or-grow"></a>
> **Shrink or grow:** let $A$ have $n$ linearly independent eigenvectors $v_1, \dots, v_n$, real or complex, with $A v_i = \lambda_i v_i$, and let $x = \sum_i c_i v_i$.
>
> - If $|\lambda_i| < 1$ for every $i$ with $c_i \neq 0$, then $A^k x \to 0$ as $k \to \infty$.
> - If $|\lambda_i| > 1$ for some $i$ with $c_i \neq 0$, then $\lVert A^k x \rVert \to \infty$.

**Idea.** By [powers on eigenvectors](#powers), the coefficient of $v_i$ in $A^k x$ is $c_i \lambda_i^k$, whose size $|c_i| |\lambda_i|^k$ tends to $0$ or to $\infty$.

1. [Powers on eigenvectors](#powers).

   $$
   A^k x = \sum_i c_i \lambda_i^k v_i
   $$

2. If every $|\lambda_i| < 1$ with $c_i \neq 0$: by the triangle inequality, and $|\lambda_i|^k \to 0$ for each of these finitely many terms,

   $$
   \lVert A^k x \rVert \leq \sum_{c_i \neq 0} |c_i|\, |\lambda_i|^k\, \lVert v_i \rVert \to 0
   $$

3. Otherwise take $i$ with $c_i \neq 0$ and $|\lambda_i| > 1$. With $V = [v_1 \cdots v_n]$, the coefficients of a vector $y$ are $V^{-1} y$, so the coefficient of $v_i$ is $r_i y$, where $r_i$ is row $i$ of $V^{-1}$. By step 1 and the Cauchy–Schwarz inequality,

   $$
   |c_i|\, |\lambda_i|^k = |r_i A^k x| \leq \lVert r_i \rVert\, \lVert A^k x \rVert
   $$

4. $r_i \neq 0$, because $V^{-1}$ is invertible. The left side of step 3 tends to $\infty$, so the right side does too.

   $$
   \lVert A^k x \rVert \geq \frac{|c_i|\, |\lambda_i|^k}{\lVert r_i \rVert} \to \infty \qquad \blacksquare
   $$

**So.** With an eigenbasis, $A^k x \to 0$ from every start $x$ exactly when every $|\lambda_i| < 1$: if some $|\lambda_i| \geq 1$, the start $x = v_i$ keeps its length or grows. The largest $|\lambda_i|$ is the [spectral radius](../spectral-radius/index.md), and it sets how fast the slowest part shrinks. A start that has only a little of a growing eigenvector still diverges in the end:

![Two dashed eigenvector lines through the origin at 45 degrees to each other: v1 along the horizontal, with eigenvalue 5/4, and v2 along the diagonal, with eigenvalue 1/2. The iterates x0 to x12 are dots joined by a dotted path. x0 lies far out near the v2 line; x1, x2 and x3 fall towards the origin along it; then the path turns, and x4 to x12 run out along the v1 line, ending at x12 about 2.2 from the origin.](assets/mixed.svg)

Here $A = \begin{pmatrix} 5/4 & -3/4 \\ 0 & 1/2 \end{pmatrix}$, with $v_1 = (1, 0)$ for $\lambda_1 = \frac{5}{4}$ and $v_2 = (1, 1)$ for $\lambda_2 = \frac{1}{2}$, and $x_0 = 0.15\, v_1 + 2\, v_2$. The part along $v_2$ halves at every step, so the iterates first fall towards $0$, to a length of about $0.51$ at $x_4$. The part along $v_1$ grows by $\frac{5}{4}$ at every step, and from $x_5$ on it takes over.

### Symmetric matrices

For a symmetric matrix, $A^\top = A$, the eigenvalues are real, the eigenvectors can be chosen orthonormal, and the coefficients in them are dot products.

> <a id="real-eigenvalues"></a>
> **Real eigenvalues:** every eigenvalue of a real symmetric matrix $A$ is real and has a real eigenvector.

**Idea.** For a complex eigenvector $v$, the number $\bar{v}^\top A v$ equals both $\lambda \lVert v \rVert^2$ and its complex conjugate.

Write $v^* = \bar{v}^\top$ for the conjugate transpose; $v^* v = \sum_j |v_j|^2 > 0$ when $v \neq 0$.

1. Let $Av = \lambda v$ with $v \in \mathbb{C}^n$, $v \neq 0$. Multiply on the left by $v^*$.

   $$
   v^* A v = \lambda\, v^* v
   $$

2. Take the conjugate transpose of $Av = \lambda v$. $A$ is real and symmetric, so $(Av)^* = v^* A^\top = v^* A$.

   $$
   v^* A = \bar{\lambda}\, v^*
   $$

3. Multiply step 2 on the right by $v$.

   $$
   v^* A v = \bar{\lambda}\, v^* v
   $$

4. Steps 1 and 3 compute the same number; divide by $v^* v > 0$.

   $$
   \lambda = \bar{\lambda}, \quad \text{so } \lambda \in \mathbb{R}
   $$

5. $A$ and $\lambda$ are real, so the real and imaginary parts of $Av = \lambda v$ hold separately. $v \neq 0$, so at least one of $\operatorname{Re} v$, $\operatorname{Im} v$ is a real eigenvector.

   $$
   A (\operatorname{Re} v) = \lambda \operatorname{Re} v, \qquad A (\operatorname{Im} v) = \lambda \operatorname{Im} v \qquad \blacksquare
   $$

> <a id="orthogonal-eigenvectors"></a>
> **Orthogonal eigenvectors:** if $A$ is symmetric, $Av = \lambda v$ and $Aw = \mu w$ with $\lambda \neq \mu$, then $v^\top w = 0$.

**Idea.** Compute $v^\top A w$ twice, once with $A$ acting on $w$ and once on $v$.

1. $A$ acts on $w$.

   $$
   v^\top A w = \mu\, v^\top w
   $$

2. $A^\top = A$, so $A$ can act on $v$ instead.

   $$
   v^\top A w = (A v)^\top w = \lambda\, v^\top w
   $$

3. Subtract step 1 from step 2, and divide by $\lambda - \mu \neq 0$.

   $$
   (\lambda - \mu)\, v^\top w = 0 \implies v^\top w = 0 \qquad \blacksquare
   $$

> <a id="spectral-theorem"></a>
> **Spectral theorem:** if $A \in \mathbb{R}^{n \times n}$ is symmetric, then $\mathbb{R}^n$ has an orthonormal basis $q_1, \dots, q_n$ of eigenvectors of $A$, $A q_i = \lambda_i q_i$ with every $\lambda_i$ real. In matrix form, with $Q = [q_1 \cdots q_n]$ and $\Lambda = \mathrm{diag}(\lambda_1, \dots, \lambda_n)$,
>
> $$
> A = Q \Lambda Q^\top, \qquad Q^\top Q = I
> $$

**Idea.** Take one real unit eigenvector $q_1$. $A$ maps the vectors orthogonal to $q_1$ to vectors orthogonal to $q_1$, and is symmetric there, so the same theorem one dimension lower gives the rest. Induction on $n$.

1. For $n = 1$, take $q_1 = 1$. For $n > 1$, $\det(A - \lambda I)$ has a root $\lambda_1 \in \mathbb{C}$ by the fundamental theorem of algebra. By [real eigenvalues](#real-eigenvalues) it is real with a real eigenvector; scale it to length 1.

   $$
   A q_1 = \lambda_1 q_1, \qquad \lVert q_1 \rVert = 1
   $$

2. Let $W = \{ w : q_1^\top w = 0 \}$. $A$ maps $W$ into $W$: for $w \in W$, since $A^\top = A$,

   $$
   q_1^\top A w = (A q_1)^\top w = \lambda_1\, q_1^\top w = 0
   $$

3. Take an orthonormal basis $p_2, \dots, p_n$ of $W$ and $P = [p_2 \cdots p_n]$, an $n \times (n-1)$ matrix with $P^\top P = I$. The $(n-1) \times (n-1)$ matrix $B = P^\top A P$ is symmetric.

   $$
   B^\top = P^\top A^\top P = P^\top A P = B
   $$

4. By the theorem for $n - 1$, $\mathbb{R}^{n-1}$ has an orthonormal basis $y_2, \dots, y_n$ of eigenvectors of $B$, $B y_i = \lambda_i y_i$ with $\lambda_i$ real. Put $q_i = P y_i$. These are orthonormal, because $P^\top P = I$.

   $$
   q_i^\top q_j = y_i^\top P^\top P\, y_j = y_i^\top y_j
   $$

5. They are eigenvectors of $A$. Every $w \in W$ equals $P P^\top w$, its expansion in $p_2, \dots, p_n$, and $A P y_i \in W$ by step 2.

   $$
   A q_i = P P^\top A P y_i = P B y_i = \lambda_i P y_i = \lambda_i q_i
   $$

6. Each $q_i = P y_i$ lies in $W$, so it is orthogonal to $q_1$. Then $q_1, \dots, q_n$ are $n$ orthonormal vectors in $\mathbb{R}^n$, hence a basis, and $Q$ is square with $Q^\top Q = I$, so $Q^{-1} = Q^\top$. The $n$ equations $A q_i = \lambda_i q_i$ are $AQ = Q\Lambda$; multiply on the right by $Q^\top$.

   $$
   A = Q \Lambda Q^\top \qquad \blacksquare
   $$

**So.** A real symmetric matrix has an orthonormal basis of eigenvectors. The eigenvalues are listed with repetition: an eigenvalue that is a root of multiplicity $m$ has $m$ of the $q_i$. Eigenvectors of different eigenvalues are orthogonal by themselves ([orthogonal eigenvectors](#orthogonal-eigenvectors)); within one eigenvalue, any orthonormal basis of its eigenspace will do. In a picture, $A$ maps the unit circle to an ellipse whose axes lie along the eigenvectors, with half-lengths $|\lambda_i|$:

![The unit circle, dashed, and its image under the symmetric matrix A with rows (5/4, 3/4) and (3/4, 5/4), a solid ellipse along the diagonal. On the diagonal y = x the eigenvector q1 is stretched to Aq1 = 2 q1, the far end of the ellipse. On the other diagonal the eigenvector q2 is shrunk to Aq2 = q2/2, half its length. The unit vector u = (1, 0), which is not an eigenvector, is turned to Au = (5/4, 3/4); the shadow of Au on u, of length uᵀAu = 5/4, is highlighted along the x axis.](assets/ellipse.svg)

> <a id="eigenbasis"></a>
> **Coordinates in the eigenbasis:** let $A$ be symmetric with orthonormal eigenvectors $q_1, \dots, q_n$, $A q_i = \lambda_i q_i$. Every $x \in \mathbb{R}^n$ is $x = \sum_i c_i q_i$ with $c_i = q_i^\top x$, and
>
> $$
> \begin{aligned}
> A^k x &= \textstyle\sum_i c_i \lambda_i^k\, q_i \\
> \lVert x \rVert^2 &= \textstyle\sum_i c_i^2 \\
> x^\top A x &= \textstyle\sum_i \lambda_i c_i^2 \\
> q_i^\top A q_j &= 0 \quad (i \neq j)
> \end{aligned}
> $$

**Idea.** Orthonormality turns each product of two sums into one sum.

1. The $q_i$ are a basis, so $x = \sum_i c_i q_i$ for some numbers $c_i$. Multiply by $q_j^\top$; $q_j^\top q_i$ is $1$ for $i = j$ and $0$ otherwise.

   $$
   q_j^\top x = \textstyle\sum_i c_i\, q_j^\top q_i = c_j
   $$

2. [Powers on eigenvectors](#powers).

   $$
   A^k x = \textstyle\sum_i c_i \lambda_i^k\, q_i
   $$

3. Take $k = 1$ and multiply on the left by $x^\top = \sum_j c_j q_j^\top$. Only the terms with $j = i$ remain.

   $$
   x^\top A x = \textstyle\sum_j \sum_i c_j c_i \lambda_i\, q_j^\top q_i = \sum_i \lambda_i c_i^2
   $$

4. The same with $A = I$, whose eigenvalues are all $1$.

   $$
   \lVert x \rVert^2 = x^\top x = \textstyle\sum_i c_i^2
   $$

5. $A$ acts on $q_j$, and $q_i^\top q_j = 0$ for $i \neq j$.

   $$
   q_i^\top A q_j = \lambda_j\, q_i^\top q_j = 0 \qquad \blacksquare
   $$

**So.** In the coordinates $c_i$, a symmetric matrix is diagonal: it multiplies each $c_i$ by $\lambda_i$ and leaves the others alone, and the quadratic form $x^\top A x$ has no cross terms. The last line says that the eigenvectors of a symmetric matrix are A-orthogonal, or conjugate, as well as orthogonal. Written out, $A = Q \Lambda Q^\top = \sum_i \lambda_i\, q_i q_i^\top$.

<a id="square-root"></a>
**Symmetric square root:** if every $\lambda_i \geq 0$, then $A^{1/2} = Q \Lambda^{1/2} Q^\top$, with $\Lambda^{1/2} = \mathrm{diag}(\sqrt{\lambda_1}, \dots, \sqrt{\lambda_n})$, is symmetric, has the eigenvalues $\sqrt{\lambda_i}$ on the same eigenvectors, and squares to $A$, because $Q^\top Q = I$:

$$
A^{1/2} A^{1/2} = Q \Lambda^{1/2} Q^\top Q \Lambda^{1/2} Q^\top = Q \Lambda Q^\top = A
$$

### The Rayleigh quotient

For a symmetric $A$ and $x \neq 0$, the Rayleigh quotient is $\frac{x^\top A x}{x^\top x}$. For a unit vector $u$ it is $u^\top A u$, the length of the shadow of $Au$ on $u$, as in the picture above.

> <a id="rayleigh"></a>
> **Rayleigh bounds:** let $A$ be symmetric, with smallest eigenvalue $\lambda_{\min}$ and largest $\lambda_{\max}$. For every $x \neq 0$
>
> $$
> \lambda_{\min} \leq \frac{x^\top A x}{x^\top x} \leq \lambda_{\max}
> $$
>
> The upper bound is reached at every eigenvector of $\lambda_{\max}$ and the lower at every eigenvector of $\lambda_{\min}$. For a unit vector $u$, $\lambda_{\min} \leq u^\top A u \leq \lambda_{\max}$.

**Idea.** In the eigenbasis the quotient is an average of the eigenvalues, with the weights $c_i^2 / \sum_j c_j^2$.

1. [Coordinates in the eigenbasis](#eigenbasis), with $\sum_i c_i^2 = x^\top x > 0$ because $x \neq 0$.

   $$
   \frac{x^\top A x}{x^\top x} = \frac{\sum_i \lambda_i c_i^2}{\sum_i c_i^2}
   $$

2. Each $\lambda_i$ lies between $\lambda_{\min}$ and $\lambda_{\max}$, and $c_i^2 \geq 0$. Multiply and add up.

   $$
   \lambda_{\min} \textstyle\sum_i c_i^2 \leq \sum_i \lambda_i c_i^2 \leq \lambda_{\max} \sum_i c_i^2
   $$

3. Divide by $\sum_i c_i^2 > 0$, and use step 1.

   $$
   \lambda_{\min} \leq \frac{x^\top A x}{x^\top x} \leq \lambda_{\max}
   $$

4. At an eigenvector $q$ of $\lambda_{\max}$ the quotient is $\lambda_{\max}$; the same for $\lambda_{\min}$.

   $$
   \frac{q^\top A q}{q^\top q} = \frac{\lambda_{\max}\, q^\top q}{q^\top q} = \lambda_{\max} \qquad \blacksquare
   $$

**So.** Over unit vectors, $u^\top A u$ is largest along an eigenvector of the largest eigenvalue and smallest along one of the smallest. The gap to the upper bound in step 2 is $\sum_i (\lambda_{\max} - \lambda_i) c_i^2$, which is zero only when $c_i = 0$ for every $\lambda_i < \lambda_{\max}$: the bound is reached only at eigenvectors of $\lambda_{\max}$, and the same holds below. In the picture, $u = (1, 0)$ gives $u^\top A u = \frac{5}{4}$, between $\frac{1}{2}$ and $2$.

> <a id="positive-eigenvalues"></a>
> **Positive definite means positive eigenvalues:** a symmetric $A$ is positive definite, $x^\top A x > 0$ for every $x \neq 0$, if and only if every eigenvalue of $A$ is positive.

**Idea.** On an eigenvector the quadratic form is the eigenvalue; in between, the Rayleigh bounds hold.

1. Let $A$ be positive definite and $\lambda$ an eigenvalue. By [real eigenvalues](#real-eigenvalues) it has a real unit eigenvector $q$, and

   $$
   \lambda = \lambda\, q^\top q = q^\top A q > 0
   $$

2. Let every eigenvalue be positive, so $\lambda_{\min} > 0$. For $x \neq 0$, by the [Rayleigh bounds](#rayleigh),

   $$
   x^\top A x \geq \lambda_{\min}\, x^\top x > 0 \qquad \blacksquare
   $$

**So.** The same two steps give: positive semidefinite ($x^\top A x \geq 0$) exactly when every $\lambda_i \geq 0$, negative definite exactly when every $\lambda_i < 0$, and indefinite (both signs occur) exactly when there are eigenvalues of both signs. These classes are the subject of [Quadratic Forms and Positive Definiteness](../quadratic-forms/index.md).

### Example

Take the matrix of the ellipse picture,

$$
A = \frac{1}{4} \begin{pmatrix} 5 & 3 \\ 3 & 5 \end{pmatrix}
$$

- **Eigenvalues.** $\det(A - \lambda I) = (\frac{5}{4} - \lambda)^2 - \frac{9}{16} = \lambda^2 - \frac{5}{2}\lambda + 1 = (\lambda - 2)(\lambda - \frac{1}{2})$, so $\lambda_1 = 2$ and $\lambda_2 = \frac{1}{2}$, both real and positive: $A$ is positive definite.
- **Eigenvectors.** $A(1, 1) = (2, 2)$ and $A(1, -1) = (\frac{1}{2}, -\frac{1}{2})$, so $q_1 = \frac{1}{\sqrt{2}}(1, 1)$ and $q_2 = \frac{1}{\sqrt{2}}(1, -1)$, orthogonal as the theorem says.
- **A vector that is not an eigenvector.** $u = (1, 0)$ has $c_1 = q_1^\top u = \frac{1}{\sqrt{2}}$ and $c_2 = \frac{1}{\sqrt{2}}$. Then $Au = 2 c_1 q_1 + \frac{1}{2} c_2 q_2 = (1, 1) + (\frac{1}{4}, -\frac{1}{4}) = (\frac{5}{4}, \frac{3}{4})$, and $u^\top A u = 2 \cdot \frac{1}{2} + \frac{1}{2} \cdot \frac{1}{2} = \frac{5}{4}$.
- **Powers.** $A^k u = \frac{1}{2}\big(2^k (1, 1) + 2^{-k} (1, -1)\big)$. The part along $q_1$ doubles and the part along $q_2$ halves, so $A^k u$ grows and turns towards $q_1$: $A^3 u = (\frac{65}{16}, \frac{63}{16})$.
- **Square root.** $A^{1/2} = \sqrt{2}\, q_1 q_1^\top + \frac{1}{\sqrt{2}}\, q_2 q_2^\top = \frac{\sqrt{2}}{4} \begin{pmatrix} 3 & 1 \\ 1 & 3 \end{pmatrix}$, and indeed $\frac{2}{16} \begin{pmatrix} 3 & 1 \\ 1 & 3 \end{pmatrix}^2 = \frac{1}{8} \begin{pmatrix} 10 & 6 \\ 6 & 10 \end{pmatrix} = A$.

### Remarks

**Not every matrix has an eigenbasis.** $N = \begin{pmatrix} 1 & 1 \\ 0 & 1 \end{pmatrix}$ has the one eigenvalue $1$, and its eigenvectors are the multiples of $(1, 0)$. $N^k = \begin{pmatrix} 1 & k \\ 0 & 1 \end{pmatrix}$, so $N^k (0, 1) = (k, 1)$ grows although $|\lambda| = 1$. [Shrink or grow](#shrink-or-grow) needs the eigenbasis. Without one it is still true that $A^k \to 0$ exactly when every eigenvalue has $|\lambda| < 1$; this is stated here without proof.

**Distinct eigenvalues give an eigenbasis.** Eigenvectors of distinct eigenvalues are linearly independent, so a matrix with $n$ distinct eigenvalues, like the one in the mixed picture, has an eigenbasis. This is stated here without proof; for symmetric matrices it follows from [orthogonal eigenvectors](#orthogonal-eigenvectors).

**The bounds need symmetry.** For a matrix that is not symmetric, $x^\top A x = x^\top \frac{A + A^\top}{2} x$: the quadratic form sees only the symmetric part, whose eigenvalues differ from those of $A$. The matrix of the mixed picture has eigenvalues $\frac{5}{4}$ and $\frac{1}{2}$, but the unit vector $u = \frac{1}{\sqrt{10}}(3, -1)$ gives $u^\top A u = \frac{7}{5} > \frac{5}{4}$.

### Where it is used

- [Local Minima and Saddle Points, curvature in the eigenbasis](../local-minima-and-saddle-points/index.md#curvature): the Hessian is symmetric, so by the [spectral theorem](#spectral-theorem) it has orthonormal eigenvectors; $h^\top H h = \sum_i \lambda_i c_i^2$ is [coordinates in the eigenbasis](#eigenbasis), and $\lambda_{\min} \leq u^\top H u \leq \lambda_{\max}$ is the [Rayleigh bounds](#rayleigh).
- [Local Minima and Saddle Points, classification, step 1](../local-minima-and-saddle-points/index.md#classification-step-1): the lower [Rayleigh bound](#rayleigh) gives $u^\top H u \geq \lambda > 0$ for every unit $u$ when the smallest eigenvalue $\lambda$ is positive.
- [Local Minima and Saddle Points, classification, step 6](../local-minima-and-saddle-points/index.md#classification-step-6): on a unit eigenvector $q$, $q^\top H q = \lambda$, the curvature along $q$ is the eigenvalue.
- [Local Minima and Saddle Points, remarks](../local-minima-and-saddle-points/index.md#remarks): near a saddle, a gradient step multiplies the eigen-coordinate $c_i$ by $1 - \eta \lambda_i$, which is larger than 1 for $\lambda_i < 0$, so by [shrink or grow](#shrink-or-grow) those coordinates grow and the iterates leave the saddle.
- [Taylor Series, at a stationary point](../taylor-series/index.md#at-a-stationary-point): a Hessian is positive or negative definite exactly when all its eigenvalues are positive or all negative ([positive definite means positive eigenvalues](#positive-eigenvalues)), which links the definite Hessians of the second-derivative test to the signs of eigenvalues in its local version.
- [Steepest Descent, how fast it converges](../steepest-descent/index.md#how-fast-it-converges): $A$ is symmetric positive definite, so it has orthonormal eigenvectors with positive eigenvalues; $\lVert e_i \rVert_A^2$, $r_i^\top r_i$ and $r_i^\top A r_i$ are sums over them by [coordinates in the eigenbasis](#eigenbasis), and $\kappa = \lambda_{\max} / \lambda_{\min}$ is defined from them.
- [Steepest Descent, convergence bound, step 2](../steepest-descent/index.md#convergence-bound-step-2): $I - \alpha A$ multiplies the coefficient of each eigenvector $v_j$ by $1 - \alpha \lambda_j$, by [powers on eigenvectors](#powers).
- [Conjugate Directions, A-orthogonal](../conjugate-directions/index.md#a-orthogonal): the [symmetric square root](#square-root) $A^{1/2}$ turns A-orthogonality into ordinary orthogonality.
- [Conjugate Directions, remarks](../conjugate-directions/index.md#remarks): orthonormal eigenvectors of $A$ are conjugate, $v_i^\top A v_j = 0$ for $i \neq j$, the last line of [coordinates in the eigenbasis](#eigenbasis).
- [Conjugate Gradient, remarks](../conjugate-gradient/index.md#remarks): the convergence bound uses $\kappa = \lambda_{\max} / \lambda_{\min}$, the ratio of the largest and smallest eigenvalues, which are real and positive for a symmetric positive definite $A$.
- [Spectral Radius](../spectral-radius/index.md): the largest $|\lambda_i|$, which decides in [shrink or grow](#shrink-or-grow) whether repeated application of a matrix goes to zero.
- [Jacobi Iteration](../jacobi-iteration/index.md): its error is multiplied by the same matrix at every step, so it converges when that matrix's eigenvalues are smaller than 1 in size.
- [Quadratic Forms and Positive Definiteness](../quadratic-forms/index.md): a symmetric matrix is positive definite exactly when its eigenvalues are positive.
<!-- recovered:end -->

## Items to Recheck

- Rewritten; the author has not reviewed this version yet.
- Kept from the original: the definition $Av = \lambda v$; the intuition (now "$A$ does not turn an eigenvector off its line; it only stretches, shrinks or flips it" in place of "the rotation will be the same"); "Why do we care?" with $A^k v = \lambda^k v$ and the two cases $|\lambda| < 1$ (converges to 0) and $|\lambda| > 1$ (diverges); both listed properties (orthonormal eigenbasis of a symmetric matrix; positive definite implies positive eigenvalues).
- The original wrote $B$ in the pictures and $A$ in the text; the note writes $A$ throughout.
- Changed: the property list became statements with proofs. "Powers on eigenvectors" extends $A^k v = \lambda^k v$ to a sum of eigenvectors. "Shrink or grow" states the two cases for a general vector with an eigenbasis and proves them. The orthonormal eigenbasis is the spectral theorem, proved by induction, with real eigenvalues and orthogonality for distinct eigenvalues proved first. The positive definite property is now "if and only if" for symmetric $A$, with a proof by the Rayleigh bounds.
- Added: the characteristic polynomial and the rotation example; the matrix forms $A = V \Lambda V^{-1}$ and $A = Q \Lambda Q^\top$; coordinates in the eigenbasis (including that the eigenvectors are A-orthogonal); the symmetric square root; the Rayleigh bounds; the worked example; the remarks. These are what the Optimization notes (Local Minima and Saddle Points, Steepest Descent, Conjugate Directions, Conjugate Gradient) use.
- Stated without proof: the fundamental theorem of algebra (step 1 of the spectral theorem), that $A^k \to 0$ exactly when every $|\lambda| < 1$ for a matrix without an eigenbasis, and that eigenvectors of distinct eigenvalues are linearly independent.
- The two hand sketches (`assets/math-eigenvalue-shrink.png`, `assets/math-eigenvalue-diverge.png`) are redrawn as `assets/shrink.svg` (eigenvalue $-\frac{1}{2}$; the sketch also flipped and shrank) and `assets/grow.svg` (eigenvalue $\frac{3}{2}$); please check these eigenvalues match what the sketches meant. The PNGs are no longer shown on the page but are left in `assets/`.
- Added two figures: `assets/mixed.svg` (a general vector: the iterates first shrink, then the eigenvalue $\frac{5}{4}$ takes over) and `assets/ellipse.svg` (a symmetric matrix maps the unit circle to an ellipse on its eigenvectors; the shadow $u^\top A u$). All four are drawn by `math-zen/tools/figures/eigenvalues-and-eigenvectors.py`.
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
