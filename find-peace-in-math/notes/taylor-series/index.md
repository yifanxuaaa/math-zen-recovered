---
id: "note-taylor-series"
type: "note"
title: "Taylor Series"
primary_topic: "mathematics"
status: "complete"
review_status: "unreviewed"
origin: "rewritten"
source_repository: "https://github.com/yifanxuaaa/ai-study-note"
source_commit: "cbec2c6634bbab56d94af7a3fae70121d02c1f50"
source_path: "math.md"
source_lines: [3, 42]
---

# Taylor Series

> Taylor's theorem with the Lagrange remainder, its short proof, and the second-order expansion in several variables.

## Source

[Archived original writing](../../archive/ai-study-note/math.md) · [Source at the recovered commit](https://github.com/yifanxuaaa/ai-study-note/blob/cbec2c6634bbab56d94af7a3fae70121d02c1f50/math.md#L3-L42)

## Prerequisites

- [Gradient and Level Curves](../gradient/index.md)

## Writing

<!-- recovered:start -->
### What it is

Let $f$ be $n$ times differentiable at a point $a$. Its Taylor polynomial of order $n$ at $a$ is

$$
\begin{aligned}
P_n(x) &= \sum_{k=0}^{n} \frac{f^{(k)}(a)}{k!}(x - a)^k \\
&= f(a) + f'(a)(x - a) + \frac{f''(a)}{2}(x - a)^2 \\
&\quad + \cdots + \frac{f^{(n)}(a)}{n!}(x - a)^n
\end{aligned}
$$

It is the one polynomial of degree at most $n$ whose value and first $n$ derivatives at $a$ are those of $f$. For a polynomial $p(x) = \sum_{j} c_j (x - a)^j$, differentiating $k$ times and setting $x = a$ leaves only the term $j = k$:

$$
p^{(k)}(a) = k!\, c_k \qquad \text{so} \qquad c_k = \frac{p^{(k)}(a)}{k!}
$$

Asking $p^{(k)}(a) = f^{(k)}(a)$ for $k = 0, \dots, n$ fixes every coefficient, and the polynomial is $P_n$.

![The function ln x for x between 0 and 3, with its Taylor polynomials of orders 1, 2 and 3 at a = 1. All four curves pass through the point (1, 0). Near 1 the order 3 polynomial is the closest to ln x and the tangent line the furthest. Beyond x = 2, in a shaded band, the order 3 polynomial turns up and is further from ln x than the tangent line.](assets/approximations.svg)

The picture takes $f(x) = \ln x$ at $a = 1$. There $f^{(k)}(1) = (-1)^{k+1}(k-1)!$ for $k \geq 1$, so

$$
\begin{aligned}
P_n(x) &= \sum_{k=1}^{n} \frac{(-1)^{k+1}}{k}(x - 1)^k \\
&= (x - 1) - \frac{(x - 1)^2}{2} + \frac{(x - 1)^3}{3} - \cdots
\end{aligned}
$$

Order 1 is the tangent line; each further order also matches the next derivative, and its curve stays close to $\ln x$ for longer on either side of 1. Far from $a$ nothing is promised: at $x = 2.8$ the order 3 polynomial is off by $1.09$ and the tangent line by $0.77$. Taylor's theorem says how large the error is.

> <a id="taylor-theorem"></a>
> **Taylor's theorem:** let $f$ be $n + 1$ times differentiable on an open interval $I$ that contains $a$. Then for every $x \in I$ there is a $\xi$ between $a$ and $x$ (strictly between when $x \neq a$) such that
>
> $$
> \begin{aligned}
> f(x) &= P_n(x) + R_n(x) \\
> R_n(x) &= \frac{f^{(n+1)}(\xi)}{(n+1)!}(x - a)^{n+1}
> \end{aligned}
> $$
>
> The error $R_n(x) = f(x) - P_n(x)$ in this form is the Lagrange remainder.

**Idea.** Pick the constant $M$ that makes the formula exact at $x$, with $M$ in place of $\frac{f^{(n+1)}(\xi)}{(n+1)!}$. The error of that formula vanishes at $x$, and with its first $n$ derivatives at $a$. Rolle's theorem, used $n + 1$ times, finds a point where its $(n+1)$-th derivative vanishes, and that derivative is $f^{(n+1)} - (n+1)!\, M$.

1. If $x = a$, both sides are $f(a)$ and $\xi = a$. Otherwise $(x - a)^{n+1} \neq 0$, so exactly one number $M$ satisfies

   $$
   f(x) = P_n(x) + M (x - a)^{n+1}
   $$

2. Define $g$ on $I$ as the error of that formula at every point $t$. By step 1, $g(x) = 0$.

   $$
   g(t) = f(t) - P_n(t) - M (t - a)^{n+1}
   $$

3. $P_n$ matches the first $n$ derivatives of $f$ at $a$, and $(t - a)^{n+1}$ and its first $n$ derivatives are zero at $a$. So $g$ and its first $n$ derivatives vanish at $a$.

   $$
   g(a) = g'(a) = \cdots = g^{(n)}(a) = 0
   $$

4. Rolle's theorem for $g$, which is zero at $a$ and at $x$: its derivative is zero at some $\xi_1$ strictly between them.

   $$
   g'(\xi_1) = 0
   $$

5. Repeat with $g'$, which is zero at $a$ and $\xi_1$, then with $g''$, up to $g^{(n)}$. Each is differentiable on $I$, so Rolle's theorem applies every time, and each new point lies strictly between $a$ and the one before. After $n + 1$ uses there is a $\xi = \xi_{n+1}$ strictly between $a$ and $x$ with

   $$
   g^{(n+1)}(\xi) = 0
   $$

6. Differentiate $g$ $n + 1$ times. $P_n$ has degree $n$, so its $(n+1)$-th derivative is zero; that of $(t - a)^{n+1}$ is $(n+1)!$.

   $$
   g^{(n+1)}(t) = f^{(n+1)}(t) - (n+1)!\, M
   $$

7. Set $t = \xi$ in step 6 and use step 5 to find $M$. Put it into step 1.

   $$
   f(x) = P_n(x) + \textcolor{#2d6a4f}{\frac{f^{(n+1)}(\xi)}{(n+1)!}}(x - a)^{n+1} \qquad \blacksquare
   $$

**So.** The error of $P_n$ is the next term of the polynomial, with the derivative taken at an unknown point $\xi$ instead of at $a$. If $|f^{(n+1)}| \leq K$ between $a$ and $x$, then $|f(x) - P_n(x)| \leq \frac{K}{(n+1)!}|x - a|^{n+1}$: each extra order makes the error vanish one power of $|x - a|$ faster as $x \to a$.

### In several variables

For $f: U \to \mathbb{R}$ on an open set $U \subseteq \mathbb{R}^d$, the gradient $\nabla f(x)$ is the vector of first partial derivatives and the Hessian $\nabla^2 f(x)$ the matrix of second ones, $\left(\nabla^2 f(x)\right)_{ij} = \frac{\partial^2 f}{\partial x_i \partial x_j}(x)$. A term $r(h)$ is $o(\lVert h \rVert^2)$ when $r(h) / \lVert h \rVert^2 \to 0$ as $h \to 0$.

> <a id="second-order"></a>
> **Second-order expansion:** let $f$ be twice continuously differentiable on $U$, and $x \in U$. Then
>
> $$
> \begin{aligned}
> f(x + h) &= f(x) + \nabla f(x)^\top h \\
> &\quad + \tfrac{1}{2} h^\top \nabla^2 f(x)\, h + o(\lVert h \rVert^2)
> \end{aligned}
> $$
>
> Exactly: whenever the segment from $x$ to $x + h$ lies in $U$, there is a $\tau \in (0, 1)$ with
>
> $$
> \begin{aligned}
> f(x + h) &= f(x) + \nabla f(x)^\top h \\
> &\quad + \tfrac{1}{2} h^\top \nabla^2 f(x + \tau h)\, h
> \end{aligned}
> $$

**Idea.** On the line through $x$ in the direction $h$, $f$ is a function of one variable. Taylor's theorem with $n = 1$ applies to it, and its first and second derivatives are [the gradient term](../gradient/index.md#directional-derivative) and the Hessian term.

**Steps 1 to 5: Taylor's theorem on a line.**

1. Let $g(t) = f(x + th)$. The segment lies in $U$, which is open, so $g$ is defined on an open interval that contains $[0, 1]$.

   $$
   g(0) = f(x), \qquad g(1) = f(x + h)
   $$

2. Chain rule.

   $$
   g'(t) = \sum_{i} \frac{\partial f}{\partial x_i}(x + th)\, h_i = \nabla f(x + th)^\top h
   $$

3. Chain rule again, on each term of step 2.

   $$
   g''(t) = \sum_{i} \sum_{j} \frac{\partial^2 f}{\partial x_j \partial x_i}(x + th)\, h_i h_j = h^\top \nabla^2 f(x + th)\, h
   $$

4. [Taylor's theorem](#taylor-theorem) for $g$ with $n = 1$, at $a = 0$ and the point $1$: there is a $\tau \in (0, 1)$ with

   $$
   g(1) = g(0) + g'(0) + \frac{1}{2} g''(\tau)
   $$

5. Put in steps 1 to 3. This is the exact form.

   $$
   f(x + h) = f(x) + \nabla f(x)^\top h + \frac{1}{2} h^\top \nabla^2 f(x + \tau h)\, h
   $$

**Steps 6 to 8: the error is $o(\lVert h \rVert^2)$.** $U$ is open, so for $h$ small enough the segment lies in $U$ and step 5 holds.

6. Write the Hessian at $x + \tau h$ as the one at $x$ plus a difference. The difference gives the error $r(h)$.

   $$
   r(h) = \frac{1}{2} h^\top \textcolor{#2d6a4f}{\big(\nabla^2 f(x + \tau h) - \nabla^2 f(x)\big)}\, h
   $$

7. Bound it with the operator norm of the matrix.

   $$
   |r(h)| \leq \frac{1}{2} \big\lVert \nabla^2 f(x + \tau h) - \nabla^2 f(x) \big\rVert\, \lVert h \rVert^2
   $$

8. As $h \to 0$, $x + \tau h \to x$ whatever $\tau \in (0, 1)$ is, and $\nabla^2 f$ is continuous at $x$, so the norm tends to zero.

   $$
   \frac{|r(h)|}{\lVert h \rVert^2} \leq \frac{1}{2} \big\lVert \nabla^2 f(x + \tau h) - \nabla^2 f(x) \big\rVert \to 0 \qquad \blacksquare
   $$

**So.** Near $x$, $f$ is a quadratic function of the step $h$ up to an error small compared with $\lVert h \rVert^2$. The gradient gives the slope in each direction, and the Hessian the curvature.

![Level sets of f(x1, x2) = x1 squared over 2, plus x2 squared, plus x1 squared times x2, around the origin, drawn solid, and the level sets of its second-order expansion at the origin, ellipses drawn dashed, at the same four levels. The two innermost pairs nearly coincide. The outer level sets of f are narrower at the top and wider at the bottom than the ellipses.](assets/quadratic-model.svg)

The picture takes $f(x_1, x_2) = \frac{1}{2}x_1^2 + x_2^2 + x_1^2 x_2$ at $x = 0$. There $\nabla f(0) = 0$ and $\nabla^2 f(0) = \mathrm{diag}(1, 2)$, so the expansion is $f(h) = \frac{1}{2}h_1^2 + h_2^2 + o(\lVert h \rVert^2)$, and the level sets of the quadratic are ellipses. Near $x$ the level sets of $f$ are close to these ellipses. Further out the cubic term $h_1^2 h_2$, which is the $o(\lVert h \rVert^2)$, bends them.

### At a stationary point

Where $\nabla f(x^*) = 0$ the linear term is gone, and the exact form leaves only the Hessian term:

$$
f(x^* + h) = f(x^*) + \frac{1}{2} h^\top \nabla^2 f(x^* + \tau h)\, h
$$

<a id="second-derivative-test"></a>
**Second-derivative test:** let $f$ be twice continuously differentiable on an open convex set $U$, with $\nabla f(x^*) = 0$ at a point $x^* \in U$. If $\nabla^2 f$ is negative definite at every point of $U$, then $x^*$ is the only maximum of $f$ on $U$; if it is positive definite at every point, the only minimum. In one variable: $f'(a) = 0$ and $f'' < 0$ on an interval make $a$ the only maximum on that interval.

For any other $y \in U$, take $h = y - x^*$. The segment from $x^*$ to $y$ lies in $U$ because $U$ is convex, so the formula above holds, and for a negative definite Hessian its last term is negative: $f(y) < f(x^*)$. The positive definite case is the same with the sign reversed.

If the Hessian is known only at $x^*$, the $o(\lVert h \rVert^2)$ form gives the [local version](../local-minima-and-saddle-points/index.md#classification): positive definite makes $x^*$ a strict local minimum, negative definite a strict local maximum, and eigenvalues of both signs a saddle point.

### Example

Estimate $\ln 1.2$ with the order 2 polynomial at $a = 1$ from the picture:

$$
P_2(1.2) = 0.2 - \frac{0.2^2}{2} = 0.18
$$

The theorem with $n = 2$ and $f'''(\xi) = \frac{2}{\xi^3}$ gives the error

$$
R_2(1.2) = \frac{2/\xi^3}{3!}\, 0.2^3 = \frac{0.008}{3\xi^3}, \qquad 1 < \xi < 1.2
$$

so $0.00154 < R_2(1.2) < 0.00267$. The true error is $\ln 1.2 - 0.18 = 0.00232$, which the formula gives for $\xi \approx 1.047$.

### Remarks

**The series.** Letting $n \to \infty$ gives the Taylor series of $f$ at $a$,

$$
f(x) = \sum_{n=0}^{\infty} \frac{f^{(n)}(a)}{n!}(x - a)^n
$$

and the equality holds exactly when $R_n(x) \to 0$. For $\ln x$ at 1 the series converges to $\ln x$ for $0 < x \leq 2$ and diverges for $x > 2$, the shaded band in the first picture. Being infinitely differentiable is not enough: $f(x) = e^{-1/x^2}$, with $f(0) = 0$, has every derivative zero at 0, so its series at 0 is zero, but $f(x) > 0$ for every $x \neq 0$.

<a id="first-order"></a>
**First order:** if $f$ is only continuously differentiable on $U$, the same steps with $n = 0$ in step 4 give $f(x + h) = f(x) + \nabla f(x + \tau h)^\top h$, and steps 6 to 8 with the gradient in place of the Hessian give $f(x + h) = f(x) + \nabla f(x)^\top h + o(\lVert h \rVert)$. For a map $g: U \to \mathbb{R}^m$, applied to each coordinate, this reads $g(x + h) = g(x) + J_g(x)\, h + o(\lVert h \rVert)$, where the rows of the Jacobian matrix $J_g(x)$ are the gradients of the coordinates.

**Polynomials.** If $f$ is a polynomial of degree at most $n$, then $f^{(n+1)} = 0$, so $R_n = 0$ and $f = P_n$ everywhere.

### Where it is used

- [Generative Adversarial Nets, Theorem 1, step 9](../../papers/generative-adversarial-networks/index.md#theorem-1-step-9): $h'(y^*) = 0$ and $h'' < 0$ on $(0, 1)$, so by the [second-derivative test](#second-derivative-test) in one variable $y^*$ is the only maximum of $h$.
- [Generative Adversarial Nets, Theorem 2, second proof, step 8](../../papers/generative-adversarial-networks/index.md#theorem-2-proof-2-step-8): the Lagrange condition gives $\frac{\partial C}{\partial b_i} = \mu$ for every $i$, so in the [exact second-order form](#second-order) at $b^*$ the linear term $\mu \sum_i h_i$ is zero for every step $h$ that keeps $\sum_i b_i = 1$. The Hessian of $C$ is diagonal with positive entries, so the Hessian term is positive and $C(b) > C(b^*)$ for every other feasible $b$.
- [Bernoulli Likelihood and Binary Cross-Entropy, why the maximum is at $a/(a+b)$](../bernoulli-likelihood/index.md#why-the-maximum-is-at-a-a-b): $h' = 0$ at $\frac{a}{a+b}$ and $h'' < 0$ on $(0, 1)$, the [second-derivative test](#second-derivative-test) in one variable.
- [Change of Variables, the Jacobian formula](../change-of-variables/index.md#jacobian-formula): near $x$ the map $g$ is replaced by its [first-order expansion](#first-order) $g(x) + J_g(x)\, h$, a linear map, so a small box around $x$ is carried onto a region whose volume is about $|\det J_g(x)|$ times as large.
- [Local Minima and Saddle Points](../local-minima-and-saddle-points/index.md#classification): classifies a critical point by the signs of the eigenvalues of the Hessian, the local version of the [second-derivative test](#second-derivative-test).
- [Trust Region Policy Optimization](../../papers/trust-region-policy-optimization/index.md) (planned): the KL divergence between the old and the new policy is zero with zero gradient at the old parameters, so its [second-order expansion](#second-order) there is the Hessian term alone.
- Newton-type methods (planned): each step moves to the stationary point of the second-order expansion, $h = -\nabla^2 f(x)^{-1} \nabla f(x)$.
<!-- recovered:end -->

## Items to Recheck

- Rewritten; the author has not reviewed this version yet.
- The original stated the infinite series and derived its coefficients by assuming $f$ is a polynomial. That coefficient argument is kept as the definition of $P_n$ and as step 3 of the proof; the note now states Taylor's theorem with the Lagrange remainder (for $f$ that is $n + 1$ times differentiable) and proves it by Rolle's theorem.
- Added: the conditions for the series to equal $f$ (the remainder must tend to zero), with $\ln x$ and $e^{-1/x^2}$ as examples. This answers the earlier recheck item about when an expansion represents the function.
- Added: the first-order form in several variables, for a map with its Jacobian, because the Change of Variables note uses it.
- Added: the second-order expansion in several variables, in the $o(\lVert h \rVert^2)$ form and the exact form, with its proof; the second-derivative test; the $\ln 1.2$ example; and the two figures.
- The original wrote $f^{n}(a)$ for the $n$-th derivative; the note writes $f^{(n)}(a)$.
- The second-order expansion is stated for twice continuously differentiable $f$. It holds when $f$ is only twice differentiable at $x$, but that proof is longer.

## Used in / Applications

- [Local Minima and Saddle Points](../local-minima-and-saddle-points/index.md)
- [Trust Region Policy Optimization](../../papers/trust-region-policy-optimization/index.md)

## Reading Series

- [Mathematics Behind Policy Optimization](../../series/understanding-policy-optimization/index.md)

## Topic

[Mathematics, Probability & Statistics](../../topics/mathematics/index.md)
