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

> Near a point, a smooth function is almost a polynomial: match one more derivative and it fits a little further out.

## Source

[Archived original writing](../../archive/ai-study-note/math.md) · [Source at the recovered commit](https://github.com/yifanxuaaa/ai-study-note/blob/cbec2c6634bbab56d94af7a3fae70121d02c1f50/math.md#L3-L42)

## Prerequisites

- [Gradient and Level Curves](../gradient/index.md)

## Writing

<!-- recovered:start -->
### The idea

Near a point $a$, a smooth function is almost a polynomial. A line can match its value and its slope at $a$. A parabola can also match how it bends. Each further degree matches one more derivative, and the polynomial stays on the curve a little further out.

![The function sin x for x from about −7 to 7, with its Taylor polynomials of degrees 1, 3, 5, 7 and 9 at 0, darker as the degree rises. All pass through the origin. The line of degree 1 leaves sin x soon; each higher degree follows sin x further out on both sides before it swings away.](assets/hug.svg)

Press Play to raise the degree one step at a time. The shaded band is where the polynomial is within $0.05$ of the function. For $\sin x$ it keeps widening; for $\ln x$ at $1$ it reaches $x = 2$ and stalls there.

### Matching derivatives

Which polynomial matches the first $n$ derivatives of $f$ at $a$? Write it around $a$ and differentiate $k$ times: every term below $(x - a)^k$ is gone, every term above it still carries a factor $x - a$, which is $0$ at $x = a$. Only $k!\, c_k$ is left:

$$
p(x) = \sum_{j} c_j (x - a)^j \quad \Longrightarrow \quad p^{(k)}(a) = k!\, c_k
$$

So matching $p^{(k)}(a) = f^{(k)}(a)$ fixes each coefficient, $c_k = f^{(k)}(a) / k!$. The result is the **Taylor polynomial** of degree $n$:

$$
\begin{aligned}
P_n(x) &= f(a) + f'(a)(x - a) + \frac{f''(a)}{2!}(x - a)^2 \\
&\quad + \cdots + \frac{f^{(n)}(a)}{n!}(x - a)^n
\end{aligned}
$$

For $\sin x$ at $0$ the derivatives cycle through $0, 1, 0, -1$, so $P_n$ is $x - \frac{x^3}{3!} + \frac{x^5}{5!} - \cdots$; the even degrees add nothing.

### How far it can be trusted

The error $f - P_n$ starts out very flat at $a$: it is $0$ there with its first $n$ derivatives. What bends it away is only the next derivative.

> <a id="taylor-theorem"></a>
> **Taylor's theorem:** let $f$ have a continuous $(n+1)$-th derivative between $a$ and $x$, with $|f^{(n+1)}| \leq K$ there. Then
>
> $$
> |f(x) - P_n(x)| \leq \frac{K}{(n+1)!}\, |x - a|^{n+1}
> $$

**Idea.** The error is flat at $a$ to order $n$, and its $(n+1)$-th derivative is that of $f$. Integrating $n + 1$ times from $a$ turns the bound $K$ into $K |x - a|^{n+1} / (n+1)!$.

1. Let $e = f - P_n$. $P_n$ matches $f$ and its first $n$ derivatives at $a$, and has degree $n$, so its $(n+1)$-th derivative is $0$.

   $$
   \begin{gathered}
   e(a) = e'(a) = \cdots = e^{(n)}(a) = 0 \\
   |e^{(n+1)}| = |f^{(n+1)}| \leq K
   \end{gathered}
   $$

2. Integrate from $a$. A function that starts at $0$ with slope at most $K$ in size has moved at most $K |t - a|$.

   $$
   |e^{(n)}(t)| = \left| \int_a^t e^{(n+1)} \right| \leq K\, |t - a|
   $$

3. Integrate again, $n$ more times; each step starts at $0$ and turns $|t - a|^{j}/j!$ into $|t - a|^{j+1}/(j+1)!$.

   $$
   \begin{aligned}
   |e^{(n-1)}(t)| &\leq \frac{K\, |t - a|^2}{2!} \\
   &\;\;\vdots \\
   |e(x)| &\leq \frac{K\, |x - a|^{n+1}}{(n+1)!} \qquad \blacksquare
   \end{aligned}
   $$

**So.** Near $a$ the error shrinks like $|x - a|^{n+1}$: one more degree, one more power. For $\sin x$, $K = 1$. Its $x^4$ term is $0$, so $P_3 = P_4$ and the bound with $n = 4$ applies: $P_3(0.5) = 0.5 - \frac{0.5^3}{6}$ is within $\frac{0.5^5}{5!} \approx 0.0003$ of $\sin 0.5$. Lagrange sharpened the bound to an equality: the error is the next term, $\frac{f^{(n+1)}(\xi)}{(n+1)!}(x - a)^{n+1}$, with the derivative taken at some $\xi$ between $a$ and $x$.

Letting $n \to \infty$ gives the **Taylor series**, which equals $f(x)$ exactly where the error tends to $0$. For $\sin x$ the bound $|x|^{n+1}/(n+1)!$ tends to $0$ for every $x$. For $\ln x$ at $1$ the terms $\frac{(x - 1)^k}{k}$ grow without bound once $x > 2$, so the series diverges there: the band in the picture stalls at $2$.

### In several variables

Walk from $x$ along a straight line in the direction $h$. On that line $f$ is a function of one variable, $g(t) = f(x + th)$, so everything above applies to it. <a id="first-order"></a>Degree 1 gives the tangent plane, $f(x + h) \approx f(x) + \nabla f(x)^\top h$, and, coordinate by coordinate, the linear approximation of a map, $G(x + h) \approx G(x) + J_G(x)\, h$, where the rows of the Jacobian $J_G$ are the gradients of the coordinates. Degree 2 adds the bending:

> <a id="second-order"></a>
> **Second-order expansion:** let $f$ be twice continuously differentiable near $x$. Then
>
> $$
> \begin{aligned}
> f(x + h) &= f(x) + \nabla f(x)^\top h \\
> &\quad + \tfrac{1}{2}\, h^\top \nabla^2 f(x)\, h + o(\lVert h \rVert^2)
> \end{aligned}
> $$
>
> where $o(\lVert h \rVert^2)$ is an error that, divided by $\lVert h \rVert^2$, tends to $0$ as $h \to 0$.

**Idea.** On the line through $x$ in the direction $h$, this is the one-variable Taylor polynomial of degree 2 of $g(t) = f(x + th)$, evaluated at $t = 1$.

1. Walk the line. The two ends are the two values we compare.

   $$
   \begin{gathered}
   g(t) = f(x + th) \\
   g(0) = f(x), \quad g(1) = f(x + h)
   \end{gathered}
   $$

2. The slope along the line is the [directional derivative](../gradient/index.md#directional-derivative), by the chain rule.

   $$
   g'(t) = \nabla f(x + th)^\top h
   $$

3. Differentiate each term of step 2 again by the chain rule: the bending along the line is the Hessian seen along $h$.

   $$
   \begin{aligned}
   g''(t) &= \sum_{i, j} \frac{\partial^2 f}{\partial x_i \partial x_j}(x + th)\, h_i h_j \\
   &= h^\top \nabla^2 f(x + th)\, h
   \end{aligned}
   $$

4. Compare $g(1)$ with its degree-2 polynomial at $0$, $g(0) + g'(0) + \frac{1}{2} g''(0)$, whose terms are steps 1 to 3. Only the change of $g''$ along the segment can make them differ, and that change is $h^\top \big(\nabla^2 f(x + th) - \nabla^2 f(x)\big) h$: the Hessian is continuous, so for short $h$ it is a vanishing fraction of $\lVert h \rVert^2$. [Taylor's theorem](#taylor-theorem) with $n = 1$, applied to $g(t) - \frac{1}{2} g''(0)\, t^2$, makes this precise.

   $$
   \begin{aligned}
   f(x + h) &= f(x) + \nabla f(x)^\top h \\
   &\quad + \tfrac{1}{2} h^\top \nabla^2 f(x)\, h \\
   &\quad + o(\lVert h \rVert^2) \qquad \blacksquare
   \end{aligned}
   $$

**So.** Close to $x$, $f$ is a quadratic in the step $h$: the gradient gives its slope in each direction and the Hessian its curvature.

### At a stationary point

Where $\nabla f(x^*) = 0$ the slope term is gone and the Hessian alone decides the shape. When it is positive definite, the level sets near $x^*$ are close to ellipses, the level sets of the quadratic $\frac{1}{2} h^\top \nabla^2 f(x^*)\, h$; further out the higher terms bend them.

![Level sets of f(x1, x2) = x1 squared over 2, plus x2 squared, plus x1 squared times x2, around the stationary point at the origin, drawn solid, and the level sets of its second-order expansion there, ellipses drawn dashed, at the same four levels. The two innermost pairs nearly coincide. The outer level sets of f are narrower at the top and wider at the bottom than the ellipses.](assets/quadratic-model.svg)

When the Hessian keeps its sign on a whole convex region, not just at $x^*$, the answer holds on all of it:

> <a id="second-derivative-test"></a>
> **Second-derivative test:** let $f$ be twice continuously differentiable on an open convex set $U$, with $\nabla f(x^*) = 0$ at $x^* \in U$. If $\nabla^2 f$ is negative definite at every point of $U$, then $x^*$ is the only maximum of $f$ on $U$; if positive definite, the only minimum. In one variable: $f'(a) = 0$ and $f'' < 0$ on an interval make $a$ the only maximum there.

1. Take any other $y \in U$ and walk the segment from $x^*$ to $y$, which stays in $U$ because $U$ is convex. With $h = y - x^*$, the walk starts flat:

   $$
   \begin{gathered}
   g(t) = f(x^* + th) \\
   g'(0) = \nabla f(x^*)^\top h = 0
   \end{gathered}
   $$

2. Along the whole segment it bends down: by [step 3 of the expansion](#second-order-step-3) its bending is the Hessian seen along $h$, which is negative. So the slope, which started at $0$, is negative for every $t > 0$.

   $$
   \begin{gathered}
   g''(t) = h^\top \nabla^2 f(x^* + th)\, h < 0 \\
   \Longrightarrow \quad g'(t) < 0 \ \text{ for } 0 < t \leq 1
   \end{gathered}
   $$

3. A walk that only goes down ends lower than it started. The positive definite case is the same with every sign reversed.

   $$
   f(y) = g(1) < g(0) = f(x^*) \qquad \blacksquare
   $$

If the Hessian is known only at $x^*$, the expansion gives the [local version](../local-minima-and-saddle-points/index.md#classification): positive definite makes $x^*$ a strict local minimum, negative definite a strict local maximum, and eigenvalues of both signs a saddle.

### Where it is used

- [Generative Adversarial Nets, Theorem 1, step 9](../../papers/generative-adversarial-networks/index.md#theorem-1-step-9): $h'(y^*) = 0$ and $h'' < 0$ on $(0, 1)$, so by the [second-derivative test](#second-derivative-test) in one variable $y^*$ is the only maximum of $h$.
- [Generative Adversarial Nets, Theorem 2, second proof, step 8](../../papers/generative-adversarial-networks/index.md#theorem-2-proof-2-step-8): the Hessian of $C$ in $b$ is diagonal with positive entries, so $C$ curves up along every line, as in the [second-order expansion](#second-order); with the Lagrange condition, $b^*$ is the minimum.
- [Bernoulli Likelihood and Binary Cross-Entropy, why the maximum is at $a/(a+b)$](../bernoulli-likelihood/index.md#why-the-maximum-is-at-a-a-b): $h' = 0$ at $\frac{a}{a+b}$ and $h'' < 0$ on $(0, 1)$, the [second-derivative test](#second-derivative-test) in one variable.
- [Change of Variables, the Jacobian formula](../change-of-variables/index.md#jacobian-formula): near $x$ the map $g$ is replaced by its [first-order expansion](#first-order) $g(x) + J_g(x)\, h$, a linear map, so a small box around $x$ is carried onto a region whose volume is about $|\det J_g(x)|$ times as large.
- [Local Minima and Saddle Points](../local-minima-and-saddle-points/index.md#classification): classifies a critical point by the signs of the eigenvalues of the Hessian, the local version of the [second-derivative test](#second-derivative-test).
- [Trust Region Policy Optimization](../../papers/trust-region-policy-optimization/index.md) (planned): the KL divergence between the old and the new policy is zero with zero gradient at the old parameters, so its [second-order expansion](#second-order) there is the Hessian term alone.
- Newton-type methods (planned): each step moves to the stationary point of the second-order expansion, $h = -\nabla^2 f(x)^{-1} \nabla f(x)$.
<!-- recovered:end -->

## Items to Recheck

- Rewritten again on 23 November 2026 in the intuitive register (AGENTS.md rule 6); the author has not reviewed this version yet.
- The opening is now a picture: sin x with Taylor polynomials of rising degree, and a movable version (`assets/hug.js`) with a degree slider, Play, and a switch to ln x at 1, where the band of good fit stops at x = 2. The earlier ln x picture (`approximations.svg`) is gone.
- The coefficient argument is the author's original "simple proof" (differentiate k times, set x = a), now read as "which polynomial matches the first n derivatives".
- Taylor's theorem is now stated as an error bound, proved by integrating n + 1 times (needs a continuous (n+1)-th derivative); the exact Lagrange form with ξ is mentioned without proof. The earlier Rolle's-theorem proof is dropped.
- The second-order expansion is now proved in four steps along a line, with step 4 a sketch that points to Taylor's theorem for the precise bound; the exact form with τ and the operator-norm steps are dropped.
- The second-derivative test is now proved by walking the segment (slope starts at 0 and only falls), not by the exact second-order form.
- Cut: the ln 1.2 worked example, e^{−1/x²} (smooth but not equal to its series), the remark on polynomials, and the remark that the expansion holds when f is only twice differentiable at x.

## Used in / Applications

- [Local Minima and Saddle Points](../local-minima-and-saddle-points/index.md)
- [Trust Region Policy Optimization](../../papers/trust-region-policy-optimization/index.md)

## Reading Series

- [Mathematics Behind Policy Optimization](../../series/understanding-policy-optimization/index.md)

## Topic

[Mathematics, Probability & Statistics](../../topics/mathematics/index.md)
