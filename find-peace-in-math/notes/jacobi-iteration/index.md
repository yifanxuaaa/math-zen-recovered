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

> Solve each equation for its own unknown, using the old values of the others, and repeat. It converges exactly when the iteration matrix has spectral radius below 1, which a heavy diagonal guarantees.

## Source

[Archived original writing](../../archive/ai-study-note/math.md) · [Source at the recovered commit](https://github.com/yifanxuaaa/ai-study-note/blob/cbec2c6634bbab56d94af7a3fae70121d02c1f50/math.md#L185-L304)

## Prerequisites

- [Spectral Radius](../spectral-radius/index.md)

## Writing

<!-- recovered:start -->
### The idea

Row $i$ of $Ax = b$ could be solved for its own unknown $x_i$ if the others were known. Jacobi uses their old values instead: it solves every row for its own unknown, all at once, and repeats.

$$
(x_{k+1})_i = \frac{1}{a_{ii}} \Big( b_i - \sum_{j \neq i} a_{ij}\, (x_k)_j \Big)
$$

In the plane this is a walk between two lines. Take the example of these notes,

$$
3u + 2v = 2, \qquad 2u + 6v = -8
$$

two lines that cross at the solution $x^* = (2, -2)$. From $x_k$, the first row gives the new $u$: go across, keeping $v$, to its line. The second gives the new $v$: go up or down, keeping $u$, to its line. $x_{k+1}$ takes its $u$ from the first move and its $v$ from the second.

![The two lines 3u + 2v = 2 (rust, solved for u) and 2u + 6v = −8 (blue, solved for v), crossing at x* = (2, −2). From x₀ = (−2, −3.5) a dashed move goes across to the rust line and another up to the blue line; x₁ = (3, −2/3) takes u from the first and v from the second. The iterates x₂, x₃, … close in on x*. Below, their distance to x* on a log scale falls along the dashed line ρ(B)ᵏ|e₀| with ρ(B) ≈ 0.47.](assets/hop.svg)

Press Play to watch the hops and, below them, the distance to $x^*$. From $x_0 = (-2, -3.5)$: $x_1 = (3, -\tfrac{2}{3})$, $x_2 = (\tfrac{10}{9}, -\tfrac{7}{3})$, $x_3 = (\tfrac{20}{9}, -\tfrac{46}{27})$, closer each time.

<a id="iteration"></a>
**Jacobi iteration:** split $A = D + E$ into its diagonal $D$, with no zero on it, and the rest $E$. Then $Ax = b$ reads $Dx = b - Ex$, and Jacobi iterates

$$
x_{k+1} = B x_k + z, \qquad B = -D^{-1}E, \quad z = D^{-1}b
$$

In the example $D = \operatorname{diag}(3, 6)$, so $B = \begin{pmatrix} 0 & -\frac{2}{3} \\ -\frac{1}{3} & 0 \end{pmatrix}$ and $z = (\frac{2}{3}, -\frac{4}{3})$.

<a id="cost"></a>
**Cost per step.** One product of $E$ with a vector and one division per row, $O(m + n)$ for $m$ nonzero entries, with the rows solved in parallel.

### When it converges

Now swap the rows (the "swapped" switch in the moving picture). The two lines and $x^*$ are the same, but now $2u + 6v = -8$ is solved for $u$ and $3u + 2v = 2$ for $v$, and the hops fly away:

![The same two lines with the rows swapped: 2u + 6v = −8 (rust) is solved for u and 3u + 2v = 2 (blue) for v. From x₀ = (2.3, −1.75), next to x*, the iterates x₁, x₂, x₃ land farther and farther away; the dashed moves of the third step are drawn. The distance to x* grows by about 2.12 per step.](assets/swapped.svg)

Watch how far each move misses. Across to the line solved for $u$, the new miss in $u$ is the old miss in $v$ times $-\frac{a_{12}}{a_{11}}$: small when that line is steep. Up or down to the line solved for $v$, the new miss in $v$ is the old miss in $u$ times $-\frac{a_{21}}{a_{22}}$: small when that line is flat. After two hops each miss comes back multiplied by

$$
\frac{a_{12}\, a_{21}}{a_{11}\, a_{22}} = \rho(B)^2
$$

since the eigenvalues of $B$ are $\pm \sqrt{a_{12} a_{21} / (a_{11} a_{22})}$. As given, that is $\frac{2 \cdot 2}{3 \cdot 6} = \frac{2}{9}$, so $\rho(B) = \frac{\sqrt{2}}{3} \approx 0.47$; swapped, $\frac{6 \cdot 3}{2 \cdot 2} = 4.5$ and $\rho(B) \approx 2.12$. In more dimensions the misses mix and there is no such simple product, but $\rho(B)$ still says how much they shrink per step.

<a id="error-recursion"></a>
**Error recursion:** each step multiplies the error $e_k = x_k - x^*$ by $B$. The solution is a fixed point of the step, $x^* = Bx^* + z$, and subtracting it from $x_{k+1} = Bx_k + z$ cancels $z$:

$$
e_{k+1} = B e_k, \qquad e_k = B^k e_0
$$

> <a id="convergence"></a>
> **Convergence:** let $A$ be invertible, with no zero on its diagonal, and $x^* = A^{-1}b$. The Jacobi iterates converge to $x^*$ from every starting point if and only if
>
> $$
> \rho(B) < 1
> $$

1. By the [error recursion](#error-recursion), $x_k \to x^*$ exactly when $B^k e_0 \to 0$, and $e_0$ runs over every vector as $x_0$ runs over every point.

   $$
   x_k \to x^* \text{ from every } x_0 \iff B^k e_0 \to 0 \text{ for every } e_0
   $$

2. That happens exactly when $\rho(B) < 1$, by the [convergence criterion](../spectral-radius/index.md#convergence-criterion).

   $$
   \iff \rho(B) < 1 \qquad \blacksquare
   $$

**So.** Whether Jacobi works depends only on $B$, not on $b$ or the start. The error then shrinks by [about $\rho(B)$ per step](../spectral-radius/index.md#rate-per-step) in the long run.

### A test on the entries

Finding $\rho(B)$ is harder than solving $Ax = b$. The picture suggests a test on the entries: steep lines for $u$ and flat ones for $v$ mean large diagonal entries. $A$ is **strictly diagonally dominant** if in every row the diagonal entry outweighs the rest:

$$
|a_{ii}| > \sum_{j \neq i} |a_{ij}| \quad \text{for every } i
$$

The example as given is ($3 > 2$, $6 > 2$); swapped it is not ($2 < 6$).

> <a id="diagonal-dominance"></a>
> **Diagonal dominance:** if $A$ is strictly diagonally dominant, then $A$ is invertible and, from every $x_0$, the Jacobi iterates converge to $x^* = A^{-1}b$, with
>
> $$
> \lVert e_k \rVert_\infty \leq q^k \lVert e_0 \rVert_\infty, \qquad q = \max_i \sum_{j \neq i} \frac{|a_{ij}|}{|a_{ii}|} < 1
> $$
>
> where $\lVert v \rVert_\infty = \max_i |v_i|$ is the largest coordinate of $v$.

**Idea.** Each new coordinate is a weighted sum of the old ones, with weights $-\frac{a_{ij}}{a_{ii}}$ whose sizes add up to less than $1$, so it is smaller than the largest old one.

1. Row $i$ of $Bv$ is $-\sum_{j \neq i} \frac{a_{ij}}{a_{ii}} v_j$. Bound each $|v_j|$ by the largest, and take the largest row.

   $$
   |(Bv)_i| \leq \sum_{j \neq i} \frac{|a_{ij}|}{|a_{ii}|}\, |v_j| \leq q\, \lVert v \rVert_\infty, \qquad \lVert Bv \rVert_\infty \leq q\, \lVert v \rVert_\infty
   $$

2. $A$ is invertible: if $Av = 0$, then $Dv = -Ev$, so $v = Bv$, and step 1 with $q < 1$ leaves only $v = 0$.

   $$
   \lVert v \rVert_\infty = \lVert Bv \rVert_\infty \leq q\, \lVert v \rVert_\infty \implies v = 0
   $$

3. Each step applies $B$ to the error ([error recursion](#error-recursion)), and step 1 shrinks it by $q$.

   $$
   \lVert e_k \rVert_\infty \leq q^k \lVert e_0 \rVert_\infty \to 0 \qquad \blacksquare
   $$

**So.** Step 1 on an eigenvector of $B$ gives $\rho(B) \leq q$. The bound can be loose ($q = \frac{2}{3}$ against $\rho(B) \approx 0.47$ in the example), and the test is sufficient, not necessary.

### Where it is used

- [Spectral Radius](../spectral-radius/index.md): its worked example is this note's $B$, with $\rho(B) = \frac{\sqrt{2}}{3} < 1$.
<!-- recovered:end -->

## Items to Recheck

- Rewritten a second time (23 November) in the intuitive register of rule 6; the author has not reviewed either version yet.
- Fixed in the first rewrite: the original called $E$ "a strict upper triangular matrix". For Jacobi, $E = A - D$ is everything off the diagonal (both triangles). In the example the original wrote $E = \begin{pmatrix} 0 & 2 \\ -2 & 0 \end{pmatrix}$; the lower entry is $+2$. The eigenvalues it gave for $B$, $\pm\frac{\sqrt{2}}{3}$, are those of the correct $E$.
- The original's closing line said the method reduces the spectral radius "from 7 to $\frac{\sqrt{2}}{3}$". $\rho(A) = 7$ is not the spectral radius of any iteration. The first rewrite compared it with the splitting $M = I$ ($\rho(I - A) = 6$); this version drops that remark and shows instead what the choice of diagonal does: the same two equations with the rows swapped, $\rho(B) = \sqrt{4.5} \approx 2.12$, diverge. Please check this is the point you meant.
- Notation: the original wrote $x_{(k)}$, $e_{(i)}$ and $x$ for the solution; the note writes $x_k$, $e_k$ and $x^*$. The original's error derivation is kept, in two lines, as "Error recursion" (no longer a boxed statement with a proof).
- New in this version: the picture of the iteration as hops between the two lines of the equations, and the two-hop factor $\frac{a_{12}a_{21}}{a_{11}a_{22}} = \rho(B)^2$ in two dimensions. The start is now $x_0 = (-2, -3.5)$ instead of the steepest descent note's $(-2, -2)$: from $(-2, -2)$ the first move across lands exactly on $x^*$'s height, which hides the construction.
- Cut in this version: the comparison with steepest descent and conjugate gradient on the example, the positive definite matrix on which Jacobi diverges (1 on the diagonal, 0.8 elsewhere, $B$ with eigenvalue $-1.6$), and the remark on other splittings $A = M + N$.
- The convergence statement cites the Spectral Radius note's convergence criterion; the long-run rate $\rho(B)$ per step (Gelfand's formula) is cited, not proved here.
- Pictures, drawn by `math-zen/tools/figures/jacobi-iteration.py`: `hop.svg` (with the moving version `hop.js`: Play, a switch to swapped rows, a draggable start) and `swapped.svg`. Removed: `iterates.svg` and `error.svg`, replaced by these.
- "Where it is used" names the Spectral Radius note, whose example is this note's $B$; no paper uses Jacobi iteration yet.

## Topic

[Mathematics, Probability & Statistics](../../topics/mathematics/index.md)
