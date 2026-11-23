---
id: "paper-trust-region-policy-optimization"
type: "paper"
title: "Trust Region Policy Optimization"
primary_topic: "reinforcement-learning"
status: "draft"
review_status: "unreviewed"
origin: "rewritten"
source_repository: "https://github.com/yifanxuaaa/ai-study-note"
source_commit: "cbec2c6634bbab56d94af7a3fae70121d02c1f50"
source_path: "papers/reinforcement learning/rl-paper.md"
source_lines: [3, 330]
paper_url: "https://arxiv.org/abs/1502.05477"
paper_authors: ["John Schulman", "Sergey Levine", "Philipp Moritz", "Michael Jordan", "Pieter Abbeel"]
---

# Trust Region Policy Optimization

> A policy is improved by maximizing a local estimate of its return while the new policy stays close to the old one in KL divergence. The paper proves that a penalized version of this step never makes the policy worse, and turns it into a practical algorithm: a trust region, conjugate gradient and a line search.

## Source

[Archived original writing](../../archive/ai-study-note/papers/reinforcement%20learning/rl-paper.md) · [Source at the recovered commit](https://github.com/yifanxuaaa/ai-study-note/blob/cbec2c6634bbab56d94af7a3fae70121d02c1f50/papers/reinforcement%20learning/rl-paper.md#L3-L330)

[Original paper](https://arxiv.org/abs/1502.05477) · [Archived paper PDF](../../archive/ai-study-note/papers/reinforcement%20learning/TRPO.pdf)

## Prerequisites

- [Markov Decision Processes, Values and Advantages](../../notes/markov-decision-processes/index.md)
- [Kullback–Leibler Divergence](../../notes/kl-divergence/index.md)
- [Total Variation and Pinsker's Inequality](../../notes/total-variation-and-pinsker/index.md)
- [Taylor Series](../../notes/taylor-series/index.md)
- [Fisher Information](../../notes/fisher-information/index.md)
- [Lagrange Multipliers](../../notes/lagrange-multipliers/index.md)
- [Natural Gradient](../../notes/natural-gradient/index.md)
- [Quadratic Forms and Positive Definiteness](../../notes/quadratic-forms/index.md)
- [Conjugate Gradient](../../notes/conjugate-gradient/index.md)

## Writing

<!-- recovered:start -->
### What it does

A walker has to cross a field from a start square to a goal. Along the bottom edge runs a cliff. Every step costs a little, and a fall costs a lot and ends the walk. The shortest way runs right along the edge. The Walker knows a safe one, the long way round: up, along the top and down. It reaches the goal on 91 walks out of 100.

The Walker's habits say, in each square, how likely it is to step up, right, down or left. To find a shorter way it can only walk and see. After each round of ten walks the Mapmaker draws a map: in each square, which steps looked better than the Walker's usual one and which looked worse. The map is drawn only from those ten walks. Where the Walker rarely goes the map is fog: a step tried once is a guess, not a measurement.

![The cliff field, four rows by twelve squares, with the start at the bottom left, the goal at the bottom right and the cliff between them; the Walker and the Mapmaker stand above it. The Mapmaker's map from ten walks is clear along the long way round and foggy near the cliff. Orange dotted footprints: Bold trusted the map in the fog, and 8 of its 10 walks run towards the edge and fall. Dark dotted footprints: Careful changed its habits a little, and all 10 of its walks reach the goal the long way round.](assets/cliff.svg)

Press Play. The Walker walks, the Mapmaker draws, and the Walker changes its habits to follow the map. That last move is where it can go wrong. Careful's first and last rounds play in full and the fourteen between them are fast-forwarded, so the whole story takes about half a minute. The buttons Bold and Careful pick the Walker, "Show the map" turns the map on and off, and at the end Play again starts the story over.

- **Bold** trusts the map everywhere. In every square where two or more steps were tried, it makes the best-looking one its habit. After the first ten walks it changes seven squares, five of them seen only once, in the fog near the edge. Its new habits differ from the old ones 65 times more than the careful limit allows. On its next ten walks eight fall, and its score, what a walk is worth on average, drops from −17.4 to −57.3.
- **Careful** changes its habits only a little each round, so its new walks stay where the old ones went and the map still tells the truth there. Its score improves in every one of its 16 rounds, to −12.45, and all ten of its walks reach the goal. It does not find the shorter way along the edge, worth −9.7, in those rounds.

This run is one of Bold's worst. Over many runs, Bold ends worse than it started after its first jump in 62 runs out of 100, and crashes as hard as this in about 5. Bold is not always this unlucky, but nothing in its rule stops a jump like this one.

Careful is TRPO. Its rule for "a little" is a fixed limit on how much the habits may change, averaged over the squares the Walker actually visits. The paper proves that a stricter form of this rule never makes the Walker worse, and then makes the rule cheap enough to train neural networks.

**What was new.** Policy gradient methods already followed the map, but chose the size of each change by hand, as a step length for the parameters; the same length could be harmless for one network and ruinous for another. Kakade and Langford (2002) had proved that a careful change cannot hurt, but only for one kind of change, mixing a little of a new policy into the old one. This paper proves it for any change of a stochastic policy, measures "a little" by how different the two policies' choices are rather than by how far the parameters move, and makes it practical: the limit becomes a trust region, solved with conjugate gradient and products with the Fisher information matrix, so that one update costs little more than a gradient. With the same settings it learned swimming, hopping and walking in a simulator, and several Atari games from the pixels of the screen.

### What I think

- Optimize the policy's parameters under a constraint on the KL divergence between the old and the new policy. By smartly translating the optimization problem into a quadratic programming problem, the optimization becomes maximizing the expected return of the policy while keeping the KL divergence between the old and the new policy as low as possible.
- The [conjugate gradient method](../../notes/conjugate-gradient/index.md) is used to solve the quadratic programming problem, because the derived quadratic function of the KL divergence is a matrix–vector product with the Hessian of the KL divergence, which is a symmetric matrix. Thus, the conjugate gradient method is a good choice in comparison to the [steepest descent method](../../notes/steepest-descent/index.md).
- The Fisher-vector product (the Hessian of the KL divergence is a Fisher information matrix) is used to compute $Hv$ efficiently without explicitly computing the Hessian matrix $H$, which is an $n \times n$ matrix. Finding the first-order derivative of the KL divergence is enough to compute the Fisher-vector product.

### The method

<a id="setup"></a>
**Setup:** a [Markov decision process](../../notes/markov-decision-processes/index.md): finite sets of states $s$ and actions $a$, moves that land in $s'$ with probability $P(s' \mid s, a)$, a reward $r(s)$, a start state drawn from $\rho_0$, and a discount $\gamma \in (0, 1)$. A policy $\pi(a \mid s)$ is the Walker's habits, the probability of action $a$ in state $s$. A walk that ends (at the goal, or over the cliff) stays in a final state with reward 0. The policy's [return](../../notes/markov-decision-processes/index.md#return) is

$$
\eta(\pi) = \mathbb{E}_{s_0, a_0, s_1, \dots}\Big[\sum_{t=0}^{\infty} \gamma^t r(s_t)\Big]
$$

the rewards of a walk with actions $a_t \sim \pi(\cdot \mid s_t)$, the one at step $t$ counted with weight $\gamma^t$. Three numbers rate a state or a move under $\pi$ ([values](../../notes/markov-decision-processes/index.md#values) and [advantage](../../notes/markov-decision-processes/index.md#advantage)): $V_\pi(s)$, the return expected from $s$; $Q_\pi(s, a)$, the same after taking $a$ first; and the advantage $A_\pi(s, a) = Q_\pi(s, a) - V_\pi(s)$, how much better $a$ is than the policy's usual move. Since $V_\pi$ is the average of $Q_\pi$ over the policy's own moves, the policy's own moves have [advantage zero on average](../../notes/markov-decision-processes/index.md#zero-mean):

$$
\mathbb{E}_{a \sim \pi(\cdot \mid s)}\big[A_\pi(s, a)\big] = 0 \quad \text{at every } s
$$

Where a walk goes is counted by the [discounted visit frequencies](../../notes/markov-decision-processes/index.md#visitation) $\rho_\pi(s) = \sum_t \gamma^t P(s_t = s \mid \pi)$. They sum to $\frac{1}{1-\gamma}$, so "$s \sim \rho_\pi$" below means a state drawn with probability $(1-\gamma)\rho_\pi(s)$. The cliff of the opening is such a process: 48 squares, four moves, a reward of $-1$ for each move and $-100$ for a fall, and $\gamma = 0.95$. Its reward depends on the move as well as the square; every step below holds the same way with $r(s, a, s')$ in place of $r(s)$.

<a id="symbols"></a>
**Symbols:** the policy before an update is $\pi$, after it $\tilde\pi$, as in the paper; a policy with parameters $\theta$ is $\pi_\theta$.

| Symbol | Meaning | Where |
| --- | --- | --- |
| $\pi$, $\tilde\pi$ | old and new policy | [Setup](#setup) |
| $\theta$, $\theta_{\text{old}}$ | parameters of $\pi_\theta$; their current value | [Trust region](#trust-region-problem) |
| $\eta(\pi)$ | expected discounted return | [Setup](#setup) |
| $V_\pi$, $Q_\pi$, $A_\pi$ | value, action value, advantage $Q_\pi - V_\pi$ | [Setup](#setup) |
| $\rho_\pi(s)$ | discounted visits of $s$; they sum to $1/(1-\gamma)$ | [Setup](#setup) |
| $\bar A(s)$ | advantage of $\tilde\pi$'s move at $s$, on average | [Surrogate](#surrogate) |
| $L_\pi(\tilde\pi)$ | surrogate return | [Surrogate](#surrogate) |
| $D_{\mathrm{TV}}$, $D_{\mathrm{KL}}$ | total variation, KL divergence | [Trust region](#trust-region-problem) |
| $D^{\max}$, $\overline{D}_{\mathrm{KL}}$ | largest over states; mean over visited states | [Trust region](#trust-region-problem) |
| $\alpha$ | $D_{\mathrm{TV}}^{\max}(\pi, \tilde\pi)$ | [Theorem 1](#policy-improvement-bound) |
| $\epsilon$ | $\max_{s,a} \lvert A_\pi(s, a) \rvert$ | [Theorem 1](#policy-improvement-bound) |
| $C$ | penalty weight $4\epsilon\gamma/(1-\gamma)^2$ | [Trust region](#trust-region-problem) |
| $\delta$ | trust-region radius, $0.01$ in the paper | [Trust region](#trust-region-problem) |
| $\hat L$, $\hat A_n$ | surrogate and advantages estimated from samples | [Sample](#sample) |
| $g$ | gradient of $\hat L$ at $\theta_{\text{old}}$ | [Approximate](#approximate) |
| $F$ | Fisher information matrix (the paper and the notebook: $A$) | [Approximate](#approximate) |
| $s$, $\beta$ | search direction $\approx F^{-1} g$; its scale | [Solve](#solve), [Step](#step) |

The search direction $s$ lives among the parameters and a state $s$ in the field; the paper uses one letter for both, and the context always tells them apart.

<a id="surrogate"></a>
**Surrogate:** the return of the new policy can be written exactly through the old policy's advantages ([Lemma 1](#performance-difference)):

$$
\eta(\tilde\pi) = \eta(\pi) + \sum_s \rho_{\tilde\pi}(s) \sum_a \tilde\pi(a \mid s) A_\pi(s, a)
$$

The new return is the old one plus the advantage of each new move, counted where the new policy walks. The inner sum is the new policy's advantage at $s$ on average, written $\bar A(s) = \sum_a \tilde\pi(a \mid s) A_\pi(s, a)$. Only $\rho_{\tilde\pi}$ is out of reach: it needs walks of a policy that has not walked yet. The surrogate puts the old walks' frequencies in its place,

$$
L_\pi(\tilde\pi) = \eta(\pi) + \sum_s \rho_{\pi}(s) \sum_a \tilde\pi(a \mid s) A_\pi(s, a)
$$

In the story, the Walker reads the Mapmaker's map only where it walked before. $L_\pi$ is exact at $\tilde\pi = \pi$, and its gradient there is the true one ([Lemma 1, So](#performance-difference)); how far from $\pi$ it can be trusted is [Theorem 1](#policy-improvement-bound).

<a id="trust-region-problem"></a>
**Trust region problem:** compare action distributions state by state, with the [total variation](../../notes/total-variation-and-pinsker/index.md#total-variation) $D_{\mathrm{TV}}(p, q) = \frac{1}{2} \sum_a \lvert p(a) - q(a) \rvert$ or the [KL divergence](../../notes/kl-divergence/index.md#what-it-measures), and write $D^{\max}(\pi, \tilde\pi) = \max_s D(\pi(\cdot \mid s), \tilde\pi(\cdot \mid s))$ for the largest change over all states. The theory ([Theorem 1](#policy-improvement-bound) and [the KL bound](#kl-bound)) gives a lower bound on the true return,

$$
\begin{gathered}
\eta(\tilde\pi) \geq L_\pi(\tilde\pi) - C\, D_{\mathrm{KL}}^{\max}(\pi, \tilde\pi), \\
C = \frac{4 \epsilon \gamma}{(1-\gamma)^2}, \qquad \epsilon = \max_{s,a} \lvert A_\pi(s, a) \rvert
\end{gathered}
$$

and maximizing the right side [never lowers $\eta$](#monotonic-improvement). But $C$ is huge: $1520\,\epsilon$ at the cliff's $\gamma = 0.95$, where the Walker's starting habit has $\epsilon \approx 82.6$ (a step off the cliff from the start: $-100 - V_\pi(\text{start}) = -100 + 17.4$), so $C \approx 1.3 \times 10^5$; and $39600\,\epsilon$ at the paper's $\gamma = 0.99$. The steps it allows are tiny. The paper keeps the shape and replaces the penalty by a limit. With parameters $\theta$, it solves

$$
\begin{aligned}
\max_\theta \;\; & L_{\theta_{\text{old}}}(\theta) \\
\text{subject to} \;\; & \overline{D}_{\mathrm{KL}}(\theta_{\text{old}}, \theta) \leq \delta
\end{aligned}
$$

Here $L_{\theta_{\text{old}}}(\theta)$ is $L_{\pi_{\theta_{\text{old}}}}(\pi_\theta)$, and the constraint is the KL divergence averaged over the states the old policy visits,

$$
\begin{aligned}
&\overline{D}_{\mathrm{KL}}(\theta_{\text{old}}, \theta) \\
&\quad = \mathbb{E}_{s \sim \rho_{\theta_{\text{old}}}}\big[D_{\mathrm{KL}}\big(\pi_{\theta_{\text{old}}}(\cdot \mid s) \,\Vert\, \pi_\theta(\cdot \mid s)\big)\big]
\end{aligned}
$$
 The limit $\delta$ is measured in how much the policy's choices change, so it means the same for any network and any scale of reward; the paper uses $\delta = 0.01$. The mean over visited states replaces the maximum over all states, which samples cannot estimate and which would be one constraint per state. The four moves below solve this problem approximately, once per update.

<a id="sample"></a>
**Sample:** run $\pi_{\theta_{\text{old}}}$ and keep the $N$ pairs $(s_n, a_n)$ it visits, each with an advantage estimate $\hat A_n$, the Mapmaker's map. The surrogate becomes an average over them,

$$
\hat L(\theta) = \frac{1}{N} \sum_{n=1}^{N} \frac{\pi_\theta(a_n \mid s_n)}{\pi_{\theta_{\text{old}}}(a_n \mid s_n)}\, \hat A_n
$$

Three replacements lead here from $L$. The sum over states weighted by $\rho_{\theta_{\text{old}}}$ becomes the states the walks visited, each visit counted once: like the paper, this drops the weight $\gamma^t$ that $\rho_{\theta_{\text{old}}}$ gives a visit at step $t$, a shortcut the theory does not cover. The sum over actions under the new policy becomes the actions the old policy took, each weighted by how much more likely the new policy makes it (importance sampling: $\sum_a \pi_\theta(a \mid s) A(s, a) = \mathbb{E}_{a \sim \pi_{\text{old}}}[\frac{\pi_\theta(a \mid s)}{\pi_{\text{old}}(a \mid s)} A(s, a)]$). And the advantage becomes an estimate: the paper uses the discounted sum of rewards after step $n$, an estimate of $Q$; subtracting any function $b(s_n)$ of the state alone changes the surrogate being estimated only by a constant, since in expectation the weights average to 1 over the old policy's moves. Constant shifts and factors (such as $\frac{1}{1-\gamma}$) do not change where the maximum is. The constraint is estimated the same way, by the mean of $D_{\mathrm{KL}}(\pi_{\theta_{\text{old}}}(\cdot \mid s_n) \,\Vert\, \pi_\theta(\cdot \mid s_n))$ over the visited states, computed exactly over the actions.

<a id="approximate"></a>
**Approximate:** near $\theta_{\text{old}}$, take the objective to [first order](../../notes/taylor-series/index.md#first-order) and the constraint to [second order](../../notes/taylor-series/index.md#second-order). With the step $d = \theta - \theta_{\text{old}}$,

$$
\begin{aligned}
\max_d \;\; & g^\top d \\
\text{subject to} \;\; & \tfrac{1}{2}\, d^\top F d \leq \delta
\end{aligned}
$$

The objective's slope $g = \nabla_\theta \hat L(\theta)$ at $\theta_{\text{old}}$ is the ordinary policy gradient, $\frac{1}{N}\sum_n \nabla_\theta \log \pi_\theta(a_n \mid s_n)\, \hat A_n$ at $\theta_{\text{old}}$. The mean KL has value 0 and gradient 0 at $d = 0$, where it is smallest, so its expansion starts with the quadratic term, and its Hessian there is the [Fisher information matrix](../../notes/fisher-information/index.md#fisher-information) ([KL as curvature](../../notes/fisher-information/index.md#kl-curvature)):

$$
\begin{aligned}
F &= \mathbb{E}_{s \sim \rho_{\theta_{\text{old}}}}\, \mathbb{E}_{a \sim \pi_{\theta_{\text{old}}}}\big[\, u\, u^\top \big], \\
u &= \nabla_\theta \log \pi_\theta(a \mid s) \;\text{ at } \theta_{\text{old}}
\end{aligned}
$$

The paper and the notebook call this matrix $A$. $F$ is symmetric and positive semidefinite; where it is positive definite, the constraint is an ellipse around $\theta_{\text{old}}$ (a [quadratic form](../../notes/quadratic-forms/index.md#definiteness)), and the problem asks for the point of that ellipse highest along $g$.

The picture below shows one update in a world small enough to see whole: two squares, the path and the edge, with $\gamma = 0.9$. On the path a careful step stays put (reward 0) and a bold step goes to the edge (+1); at the edge a careful step goes back to the path (+1) and a bold step falls (−2), and the walk starts again. The policy has two parameters, $\theta = (\theta_1, \theta_2)$, with $\pi(\text{bold} \mid s) = \sigma(\theta_s)$ on each square, so every policy is a point of the plane.

![The plane of the two parameters, theta-1 (bold on the path) across and theta-2 (bold at the edge) up, with grey contours of the true return eta, framed so that the whole trust region and both steps fit. Around theta-old, a shaded region where the exact mean KL is at most delta and, dashed, its quadratic model one half d-transpose F d equal to delta: a tall, narrow ellipse. The plain gradient g, drawn as a step of the same length, leaves the region. The natural step beta s, 42 degrees away from g, runs down the ellipse to its edge, where the orange level line of g-transpose d touches it. A cross marks the full step, rejected by the line search, and a dot the shorter step it keeps.](assets/trust.svg)

Press Play: the gradient appears, then the natural direction, its scale onto the ellipse, and the line search. At the default $\delta = 0.02$ a plain step of the same length would have KL $0.078$, 3.9 times $\delta$. The natural step has $\beta = 0.051$; at full length its true KL is $0.027 > \delta$ and it is rejected, and $0.8\,\beta s$, with KL $0.017$, is kept: the surrogate promised a gain of $+0.91$, and the true return rises by $+0.82$. Near $\theta_{\text{old}}$ the shaded region and the dashed ellipse almost agree, which is the second-order expansion at work. The slider sets $\delta$; $\theta_{\text{old}}$ can be dragged or set to one of three starts. The view zooms to keep the whole region in the frame, so judge its size by the contours and their values, not by the frame.

<a id="solve"></a>
**Solve:** by [Lagrange multipliers](../../notes/lagrange-multipliers/index.md#lagrange-condition), the best step points along the [natural gradient](../../notes/natural-gradient/index.md#natural-gradient) $F^{-1} g$, the steepest direction when a step's length is measured by $\sqrt{d^\top F d}$ rather than by $\lVert d \rVert$ ([steepest for which length](../../notes/gradient/index.md#remarks)). So the direction $s$ solves

$$
F s = g
$$

A network has $n$ parameters, tens of thousands in the paper, and $F$ has $n^2$ entries: it is never formed. [Conjugate gradient](../../notes/conjugate-gradient/index.md#definition) solves $F s = g$ using only products $F v$, by minimizing $\frac{1}{2} s^\top F s - g^\top s$, whose [minimizer](../../notes/quadratic-forms/index.md#minimizer) solves the equation. Each product is a [Fisher–vector product](../../notes/fisher-information/index.md#fisher-vector-product), the gradient of a gradient taken along $v$, $F v = \nabla_\theta \big( \nabla_\theta \overline{D}_{\mathrm{KL}}(\theta_{\text{old}}, \theta)^\top v \big)\big|_{\theta_{\text{old}}}$, two passes of backpropagation; equivalently, the average over the sampled states of $(u^\top v)\, u$, taken in expectation over the old policy's actions. The paper computes it this way, analytically over the actions; averaging $(u^\top v)\, u$ over the sampled actions $a_n$ instead estimates the same $F$ (the empirical Fisher), which the paper compared and did not adopt. The paper stops after $k = 10$ iterations and computes the products on a tenth of the samples, so that the direction costs about as much as one more gradient.

<a id="step"></a>
**Step:** scale the direction so that the quadratic model of the KL is exactly $\delta$ ([step size](../../notes/natural-gradient/index.md#step-size)):

$$
\tfrac{1}{2} (\beta s)^\top F (\beta s) = \delta
\quad\Longrightarrow\quad
\beta = \sqrt{\frac{2\delta}{s^\top F s}}
$$

$s^\top F s$ costs one more Fisher–vector product. The step $\beta s$ lands on the edge of the ellipse, but the ellipse is only a model of the real constraint, and $g^\top d$ only a model of the real objective. So a backtracking line search follows: try $\theta_{\text{old}} + \beta s$, then half of the step, then a quarter, and accept the first $\theta$ at which the sampled surrogate improves, $\hat L(\theta) > \hat L(\theta_{\text{old}})$, and the measured mean KL is at most $\delta$. If no try passes within a fixed number of tries, the update is skipped and $\theta_{\text{old}}$ is kept; the paper says only that the step is shrunk exponentially until the objective improves. The cliff pictures halve the step and give up after ten tries; the picture above shrinks it by $0.8$ at each try. Without the line search, the paper reports, the algorithm occasionally takes large steps that ruin the policy.

<a id="algorithm"></a>
**Algorithm:** TRPO with single-path sampling. Start from any $\theta_0$, and for $i = 0, 1, 2, \dots$

> 1. **Sample.** Run $\pi_{\theta_i}$ for $N$ steps; keep each $(s_n, a_n)$ with its advantage estimate $\hat A_n$.
> 2. **Gradient.** $g = \frac{1}{N} \sum_n \nabla_\theta \log \pi_\theta(a_n \mid s_n)\, \hat A_n$ at $\theta = \theta_i$.
> 3. **Direction.** Solve $F s = g$ approximately by $k$ iterations of conjugate gradient, one Fisher–vector product each.
> 4. **Scale.** $\beta = \sqrt{2\delta / s^\top F s}$.
> 5. **Line search.** For $j = 0, 1, \dots, J - 1$ try $\theta = \theta_i + 2^{-j} \beta s$; stop at the first with $\hat L(\theta) > \hat L(\theta_i)$ and $\overline{D}_{\mathrm{KL}}(\theta_i, \theta) \leq \delta$. If none passes, $\theta = \theta_i$.
> 6. **Update.** $\theta_{i+1} = \theta$.

The paper's settings: $\delta = 0.01$, $k = 10$, Fisher–vector products on 10% of the samples; it gives no cap $J$ on the tries (the cliff pictures use $J = 10$). Its second sampling scheme, the vine, restarts short walks from chosen states to estimate $Q$ with less noise; it needs a simulator that can be reset to any state.

<a id="theory-vs-practice"></a>
**Theory vs practice:** what the guarantee assumes ([Algorithm 1](#monotonic-improvement)) and what TRPO does instead.

| | Theory | TRPO | Why |
| --- | --- | --- | --- |
| Closeness | penalty $C\, D_{\mathrm{KL}}^{\max}$ | limit $\overline{D}_{\mathrm{KL}} \leq \delta$ | $C$ allows only tiny steps; $\delta$ is easy to choose |
| States | largest change over all states | mean change over visited states | the maximum cannot be estimated from samples |
| Advantages | exact $A_\pi$ | estimates $\hat A_n$ from sampled walks | the dynamics are unknown |
| Sums | over all states and actions | sample averages, importance weights | only the old policy's walks exist |
| Maximizing | exact, over all policies | linear $L$, quadratic KL, CG, line search | a network has many parameters |
| Guarantee | $\eta$ never decreases | none; the line search checks $\hat L$ and $\overline{D}_{\mathrm{KL}}$ | every row above is an approximation |

<a id="comparison"></a>
**Comparison:** TRPO between the methods before and after it. $g$ is the policy gradient estimated from a batch of walks, and $\alpha$ in this table and in [the run](#problems-and-limitations) is a step size, not the $\alpha$ of Theorem 1.

| Method | Update | Closeness | Cost per update | Guarantee | Goes wrong |
| --- | --- | --- | --- | --- | --- |
| Policy gradient | ${\theta \leftarrow \theta + \alpha\, g}$ | step length $\alpha$ in parameters | one gradient | improves for a small enough $\alpha$ | a good $\alpha$ for one network ruins another |
| Natural policy gradient (Kakade, 2002) | ${\theta \leftarrow \theta + \alpha\, F^{-1} g}$ | fixed $\alpha$, a fixed penalty | gradient and a solve with $F$ | the same, and [independent of the parametrization](../../notes/natural-gradient/index.md#invariance) | the KL of a step drifts as $F$ changes; in the paper its hopper and walker never learned to move forward |
| TRPO (2015) | ${\theta \leftarrow \theta + 2^{-j} \beta\, s}$, ${s \approx F^{-1} g}$ | mean KL $\leq \delta$, checked | gradient, $k$ Fisher–vector products, a few evaluations of $\hat L$ | Algorithm 1 never lowers $\eta$; TRPO approximates it | complex; one update per batch of walks |
| [PPO](../proximal-policy-optimization/index.md) (2017) | several epochs of minibatch steps on a clipped $\hat L$ | ratio $\pi_\theta / \pi_{\theta_{\text{old}}}$ clipped | several first-order passes over each batch | none | clipping does not bound the KL |

### Why it works

The paper's claim is that Algorithm 1, maximizing the surrogate minus a KL penalty, never lowers the true return. Six results build it, each from the one before.

![The argument of Why it works as seven linked cards. 1, exact: the performance difference, the new return is the old one plus the old advantages added up along the new walk. 2, approximation: the surrogate, the same sum on the old policy's states. 3, lemma: coupling, with shared dice the two walks stay together until they first disagree. 4, Theorem 1: the improvement bound, the surrogate is off by at most a constant times alpha squared. 5, Pinsker: the KL bound, total variation squared is at most KL. 6, guarantee: monotonic improvement, maximizing the surrogate minus the penalty never lowers the return. A dashed branch from card 6 leads to the trust region used in practice, where the guarantee does not carry over.](assets/map.svg)

Press "Play the argument" to follow the chain, or point at a card to see what it rests on. Card 3 is Lemmas 2 and 3 below, card 4 is Theorem 1 and card 5 the Corollary.

> <a id="performance-difference"></a>
> **Lemma 1 (performance difference):** for any two policies $\pi$ and $\tilde\pi$,
>
> $$
> \begin{aligned}
> &\eta(\tilde\pi) - \eta(\pi) \\
> &\quad = \mathbb{E}_{\tau \sim \tilde\pi}\Big[\sum_{t=0}^{\infty} \gamma^t A_\pi(s_t, a_t)\Big] \\
> &\quad = \sum_s \rho_{\tilde\pi}(s) \sum_a \tilde\pi(a \mid s) A_\pi(s, a)
> \end{aligned}
> $$
>
> where $\tau = (s_0, a_0, s_1, a_1, \dots)$ is a walk with actions drawn from $\tilde\pi$.

**Idea.** An advantage is one step of bookkeeping: the reward collected, plus the old value of where the step lands, minus the old value of where it started. Along a walk the old values cancel in pairs, and what is left is the walk's rewards minus the old value of its start.

![A waterfall over one walk of the new policy on the cliff field. The old policy pi takes the safe route along the top 90% of the time and otherwise a random move; the new policy pi-tilde takes the bold route along the cliff edge, the same every time, so one walk is the whole expectation. Starting at eta of pi = −14.96, each step t adds a bar gamma to the t times A_pi(s_t, a_t), up or down; the bars sum to +5.23 and end at eta of pi-tilde = −9.73. A dashed line through the bars is the telescoping chain: walk t steps with pi-tilde, then follow pi.](assets/advantages.svg)

In the picture the new walk's advantages, measured with the old policy's values, add up to $+5.23$, exactly the gap from $\eta(\pi) = -14.96$ to $\eta(\tilde\pi) = -9.73$. The dashed line is the telescoping of step 3: after $t$ bars it stands at the return of walking $t$ steps with $\tilde\pi$ and then following $\pi$.

**Steps 1 to 5: the advantages along a walk add up to the gain.**

1. The action value is one reward and then the old policy's value of where the move lands ([values](../../notes/markov-decision-processes/index.md#values)), so an advantage is a one-step difference of values.

   $$
   \begin{aligned}
   A_\pi(s, a) &= Q_\pi(s, a) - V_\pi(s) \\
   &= \mathbb{E}_{s' \sim P(\cdot \mid s, a)}\big[r(s) + \gamma V_\pi(s') - V_\pi(s)\big]
   \end{aligned}
   $$

2. Put this into the sum along a walk of $\tilde\pi$. In the walk, $s_{t+1}$ is drawn from $P(\cdot \mid s_t, a_t)$, so the walk's own next state takes the place of $s'$. This is done term by term, which is allowed because every term is bounded by a constant times $\gamma^t$, so the expectation of the sum is the sum of the expectations.

   $$
   \begin{aligned}
   &\mathbb{E}_{\tau \sim \tilde\pi}\Big[\sum_{t=0}^{\infty} \gamma^t A_\pi(s_t, a_t)\Big] \\
   &\quad = \mathbb{E}_{\tau \sim \tilde\pi}\Big[\sum_{t=0}^{\infty} \gamma^t \big(r(s_t) + \textcolor{#2d6a4f}{\gamma V_\pi(s_{t+1}) - V_\pi(s_t)}\big)\Big]
   \end{aligned}
   $$

3. Split off the rewards. The value terms form a telescoping sum: $+\gamma^{t+1} V_\pi(s_{t+1})$ at step $t$ cancels $-\gamma^{t+1} V_\pi(s_{t+1})$ at step $t + 1$. Only $-V_\pi(s_0)$ is left, since $\gamma^{t} V_\pi(s_t) \to 0$ (values are bounded).

   $$
   \begin{aligned}
   &= \mathbb{E}_{\tau \sim \tilde\pi}\Big[\sum_{t=0}^{\infty} \gamma^t r(s_t)\Big] \\
   &\quad + \mathbb{E}_{\tau \sim \tilde\pi}\Big[\textcolor{#b2573f}{\sum_{t=0}^{\infty} \big(\gamma^{t+1} V_\pi(s_{t+1}) - \gamma^t V_\pi(s_t)\big)}\Big] \\
   &= \mathbb{E}_{\tau \sim \tilde\pi}\Big[\sum_{t=0}^{\infty} \gamma^t r(s_t)\Big] - \mathbb{E}_{s_0 \sim \rho_0}\big[V_\pi(s_0)\big]
   \end{aligned}
   $$

4. The first term is the [return](../../notes/markov-decision-processes/index.md#return) of $\tilde\pi$. The second is the return of $\pi$: both policies start from $\rho_0$, and $V_\pi(s_0)$ is what $\pi$ expects from $s_0$.

   $$
   = \textcolor{#2d6a4f}{\eta(\tilde\pi)} - \textcolor{#2d6a4f}{\eta(\pi)}
   $$

5. Move $\eta(\pi)$ to the other side. This is the first line of the lemma.

   $$
   \eta(\tilde\pi) = \eta(\pi) + \mathbb{E}_{\tau \sim \tilde\pi}\Big[\sum_{t=0}^{\infty} \gamma^t A_\pi(s_t, a_t)\Big]
   $$

**Steps 6 to 8: from steps in time to states.**

6. Write the expectation step by step. The terms are bounded by $\gamma^t \epsilon$, so the expectation can move inside the sum over $t$; at time $t$ the walk is in $s$ with probability $P(s_t = s \mid \tilde\pi)$ and then picks $a$ with probability $\tilde\pi(a \mid s)$.

   $$
   \begin{aligned}
   &\mathbb{E}_{\tau \sim \tilde\pi}\Big[\sum_{t=0}^{\infty} \gamma^t A_\pi(s_t, a_t)\Big] \\
   &\quad = \sum_{t=0}^{\infty} \sum_s P(s_t = s \mid \tilde\pi) \sum_a \tilde\pi(a \mid s)\, \gamma^t A_\pi(s, a)
   \end{aligned}
   $$

7. Exchange the sums over $t$ and $s$. This is allowed because the terms are bounded by $\gamma^t \epsilon$, whose sum is finite.

   $$
   \begin{aligned}
   &= \sum_s \Big(\textcolor{#2d6a4f}{\sum_{t=0}^{\infty} \gamma^t P(s_t = s \mid \tilde\pi)}\Big) \\
   &\qquad \times \sum_a \tilde\pi(a \mid s) A_\pi(s, a)
   \end{aligned}
   $$

8. The bracket is the [discounted visit frequency](../../notes/markov-decision-processes/index.md#visitation) of $s$ under $\tilde\pi$. Put this into step 5.

   $$
   \begin{aligned}
   \eta(\tilde\pi) &= \eta(\pi) \\
   &\quad + \sum_s \textcolor{#2d6a4f}{\rho_{\tilde\pi}(s)} \sum_a \tilde\pi(a \mid s) A_\pi(s, a) \qquad \blacksquare
   \end{aligned}
   $$

**So.** A new policy whose average advantage $\bar A(s)$ is nonnegative at every state cannot be worse; that is policy iteration. The lemma also shows what the [surrogate](#surrogate) gets wrong, and that its error vanishes to first order. Subtracting $L_\pi$ from the lemma leaves $\eta(\tilde\pi) - L_\pi(\tilde\pi) = \sum_s [\rho_{\tilde\pi}(s) - \rho_\pi(s)]\, \bar A(s)$. Both factors are zero at $\tilde\pi = \pi$, the first trivially and the second because the policy's own moves have advantage zero on average ([Setup](#setup)). So for $\tilde\pi = \pi_\theta$ near $\pi = \pi_{\theta_0}$ the difference is zero at $\theta_0$, and by the product rule so is its gradient: $L_{\pi_{\theta_0}}(\pi_{\theta_0}) = \eta(\pi_{\theta_0})$ and $\nabla_\theta L_{\pi_{\theta_0}}(\pi_\theta) = \nabla_\theta \eta(\pi_\theta)$ at $\theta_0$. The next three results measure how fast the error grows away from $\pi$.

The bound needs a way to make the two policies' choices comparable. An **$\alpha$-coupled pair** $(\pi, \tilde\pi)$ draws, at every state, a pair of actions $(a, \tilde a)$ with one roll of shared dice, so that $a$ alone has the probabilities $\pi(\cdot \mid s)$, $\tilde a$ alone has $\tilde\pi(\cdot \mid s)$, and they differ with probability $P(a \neq \tilde a \mid s) \leq \alpha$. Such a pair exists whenever $D_{\mathrm{TV}}(\pi(\cdot \mid s), \tilde\pi(\cdot \mid s)) \leq \alpha$ at every state: that is the [maximal coupling](../../notes/total-variation-and-pinsker/index.md#coupling).

> <a id="coupling"></a>
> **Lemma 2 (coupling):** if $(\pi, \tilde\pi)$ is an $\alpha$-coupled pair, the new policy's average advantage $\bar A(s) = \mathbb{E}_{\tilde a \sim \tilde\pi(\cdot \mid s)}[A_\pi(s, \tilde a)]$ is small at every state:
>
> $$
> \lvert \bar A(s) \rvert \leq 2 \alpha \epsilon, \qquad \epsilon = \max_{s, a} \lvert A_\pi(s, a) \rvert
> $$

**Idea.** $\bar A(s)$ is what the new policy's move gains over the old policy's move. With shared dice the two choose the same move, except with probability at most $\alpha$, and then the gain is at most $2\epsilon$, the widest gap between two advantages.

![Two walkers on nine abstract states over 24 steps, sharing one stream of random numbers, with alpha = 0.1: the Walker, pi, in maroon and pi-tilde in orange. A row of coins above marks the steps whose coin came up, steps 6 and 8, where their actions differ. Until step 6 they take the same steps side by side; after it they part. Below, the curve P(n_t > 0) = 1 − (1 − alpha) to the t rises from 0 towards 1, with dots for the share of 400 coupled pairs that have parted, and the right axis gives the gap bound P(n_t > 0) times 4 alpha epsilon, 0.368 epsilon at t = 24.](assets/coupling.svg)

Press Play or Step. A coin comes up at a step where the shared roll gives the two walkers different actions, which happens with probability $\alpha$; until then they move together. New coins draws another pair, and the slider sets $\alpha$ from 0.02 to 0.30. One state is Lemma 2; the parting of the walks, and the curve below, is [Lemma 3](#state-gap).

1. Start from the definition of $\bar A(s)$, the average over the new policy's move $\tilde a$.

   $$
   \bar A(s) = \mathbb{E}_{\tilde a \sim \tilde\pi}\big[A_\pi(s, \tilde a)\big]
   $$

2. Subtract the old policy's average advantage, which is [zero](../../notes/markov-decision-processes/index.md#zero-mean). Under the coupling $a$ has the probabilities of $\pi$, so both averages are over the same pair $(a, \tilde a)$.

   $$
   \begin{aligned}
   &= \mathbb{E}_{\tilde a \sim \tilde\pi}\big[A_\pi(s, \tilde a)\big] - \textcolor{#2d6a4f}{\mathbb{E}_{a \sim \pi}\big[A_\pi(s, a)\big]} \\
   &= \mathbb{E}_{(a, \tilde a)}\big[A_\pi(s, \tilde a) - A_\pi(s, a)\big]
   \end{aligned}
   $$

3. Split on whether the moves agree. Where $a = \tilde a$ the difference is zero, so only the event $a \neq \tilde a$ is left, weighted by its probability (if that probability is 0, the whole expression is 0 and the bound below holds trivially).

   $$
   \begin{aligned}
   &= \textcolor{#b2573f}{P(a = \tilde a \mid s) \cdot 0} \\
   &\quad + P(a \neq \tilde a \mid s) \\
   &\qquad \times \mathbb{E}\big[A_\pi(s, \tilde a) - A_\pi(s, a) \,\big|\, a \neq \tilde a\big]
   \end{aligned}
   $$

4. Take absolute values. The probability is at most $\alpha$, and each advantage lies between $-\epsilon$ and $\epsilon$, so their difference is at most $2\epsilon$ in size.

   $$
   \lvert \bar A(s) \rvert \leq \alpha \cdot 2\epsilon = 2\alpha\epsilon \qquad \blacksquare
   $$

**So.** A change of size $\alpha$ moves the surrogate by at most $2\alpha\epsilon$ at each state: the surrogate's gain is first order in $\alpha$. Its error will be second order, because it needs this small gain and a parting of the walks as well.

> <a id="state-gap"></a>
> **Lemma 3 (state gap):** if $(\pi, \tilde\pi)$ is an $\alpha$-coupled pair, then at every time $t$
>
> $$
> \begin{aligned}
> &\Big\lvert \mathbb{E}_{s_t \sim \tilde\pi}\big[\bar A(s_t)\big] - \mathbb{E}_{s_t \sim \pi}\big[\bar A(s_t)\big] \Big\rvert \\
> &\qquad \leq 4 \alpha \epsilon \big(1 - (1-\alpha)^t\big)
> \end{aligned}
> $$
>
> where $s_t \sim \pi$ is the state at time $t$ of a walk of $\pi$.

**Idea.** In the [picture above](#coupling), the two walkers start in the same state and share the dice for every move. Until their first disagreement they stand in the same state, so up to then $\bar A$ is the same for both. The difference at time $t$ comes only from walks that have already parted, at most $1 - (1-\alpha)^t$ of them, and on those $\bar A$ is at most $2\alpha\epsilon$ in size for each walker.

**Steps 1 to 3: only walks that have parted count.**

1. Couple the walks. Both start at the same $s_0 \sim \rho_0$. While they stand in the same state, draw their moves $(a_i, \tilde a_i)$ from the coupling and use the same dice for the move's outcome, so equal moves lead to equal states; once they have parted, each walks on by its own policy. Each walk alone still has the right probabilities. Let $n_t$ count the disagreements $a_i \neq \tilde a_i$ before time $t$. Then

   $$
   n_t = 0 \implies \tilde s_t = s_t
   $$

2. Write the difference as one expectation over the coupled pair of walks, $s_t$ from the walk of $\pi$ and $\tilde s_t$ from the walk of $\tilde\pi$. This is allowed because each walk alone has the right probabilities.

   $$
   \begin{aligned}
   &\mathbb{E}_{s_t \sim \tilde\pi}\big[\bar A(s_t)\big] - \mathbb{E}_{s_t \sim \pi}\big[\bar A(s_t)\big] \\
   &\quad = \mathbb{E}\big[\bar A(\tilde s_t) - \bar A(s_t)\big]
   \end{aligned}
   $$

3. Split on $n_t$, keeping the probability of each case. When $n_t = 0$ the two states are the same by step 1, and that term is zero. (If $P(n_t > 0) = 0$, the difference is zero and the bound below holds trivially.)

   $$
   \begin{aligned}
   &= \textcolor{#b2573f}{P(n_t = 0)\; \mathbb{E}\big[\bar A(\tilde s_t) - \bar A(s_t) \,\big|\, n_t = 0\big]} \\
   &\quad + P(n_t > 0)\; \mathbb{E}\big[\bar A(\tilde s_t) - \bar A(s_t) \,\big|\, n_t > 0\big]
   \end{aligned}
   $$

**Steps 4 to 6: bound the two factors.**

4. The walks agree at step $i$ with probability at least $1 - \alpha$ when they stand in the same state, since there the moves come from the coupling. Multiplying over the $t$ steps before time $t$:

   $$
   \begin{aligned}
   P(n_t = 0) &= \prod_{i=0}^{t-1} P\big(a_i = \tilde a_i \,\big|\, n_i = 0\big) \geq (1-\alpha)^t \\
   \textcolor{#2d6a4f}{P(n_t > 0)} &\textcolor{#2d6a4f}{{} \leq 1 - (1-\alpha)^t}
   \end{aligned}
   $$

5. Bound the remaining expectation by the triangle inequality, $\lvert x - y \rvert \leq \lvert x \rvert + \lvert y \rvert$, and each term by [Lemma 2](#coupling).

   $$
   \begin{aligned}
   &\Big\lvert \mathbb{E}\big[\bar A(\tilde s_t) - \bar A(s_t) \,\big|\, n_t > 0\big] \Big\rvert \\
   &\quad \leq 2 \max_s \lvert \bar A(s) \rvert \leq \textcolor{#2d6a4f}{4\alpha\epsilon}
   \end{aligned}
   $$

6. Take absolute values in step 3 and multiply the bounds of steps 4 and 5.

   $$
   \begin{aligned}
   &\Big\lvert \mathbb{E}_{s_t \sim \tilde\pi}\big[\bar A(s_t)\big] - \mathbb{E}_{s_t \sim \pi}\big[\bar A(s_t)\big] \Big\rvert \\
   &\qquad \leq \big(1 - (1-\alpha)^t\big) \cdot 4\alpha\epsilon \qquad \blacksquare
   \end{aligned}
   $$

**So.** At $t = 0$ the gap is zero, and for small $\alpha$ its bound grows like $4\alpha\epsilon \cdot \alpha t$: one factor $\alpha$ for the gain at a state, one for the parting of the walks. The surrogate errs only where the walks have parted.

> <a id="policy-improvement-bound"></a>
> **Theorem 1 (policy improvement bound):** let $\alpha = D_{\mathrm{TV}}^{\max}(\pi, \tilde\pi) = \max_s D_{\mathrm{TV}}(\pi(\cdot \mid s), \tilde\pi(\cdot \mid s))$ and $\epsilon = \max_{s,a} \lvert A_\pi(s, a) \rvert$. Then
>
> $$
> \eta(\tilde\pi) \geq L_\pi(\tilde\pi) - \frac{4\epsilon\gamma}{(1-\gamma)^2}\, \alpha^2
> $$

**Idea.** $\eta(\tilde\pi)$ and $L_\pi(\tilde\pi)$ add up the same $\bar A$ over time and differ only in whose walk supplies the states. [Lemma 3](#state-gap) bounds the difference at each time $t$; discounting and adding over all $t$ gives the bound.

![Theorem 1's sum for gamma = 0.95 and alpha = 0.1, over t from 0 to 99. The discount gamma to the t falls (dashed); the chance 1 − (1 − alpha) to the t that the walkers have disagreed rises towards 1 (orange); their products are green bars that rise and then fall, and sum to 13.10. The dotted curve alpha t gamma to the t, the paper's looser last step, sums to 38.0. Times 4 alpha epsilon, the gap is at most 5.24 epsilon, loosened to 15.2 epsilon.](assets/series.svg)

**Steps 1 to 3: the error as a sum over time.**

1. Write [Lemma 1](#performance-difference) one time step at a time, as in its [step 6](#performance-difference-step-6). At time $t$ the walk of $\tilde\pi$ is in $s_t$ and draws $a_t$ from $\tilde\pi(\cdot \mid s_t)$, so the average over $a_t$ is $\bar A(s_t)$.

   $$
   \eta(\tilde\pi) = \eta(\pi) + \sum_{t=0}^{\infty} \gamma^t\, \mathbb{E}_{s_t \sim \tilde\pi}\big[\bar A(s_t)\big]
   $$

2. Write the [surrogate](#surrogate) the same way, unfolding $\rho_\pi(s) = \sum_t \gamma^t P(s_t = s \mid \pi)$ as in [steps 6 and 7 of Lemma 1](#performance-difference-step-6), read backwards. Now the states come from the walk of $\pi$.

   $$
   \begin{aligned}
   L_\pi(\tilde\pi) &= \eta(\pi) + \sum_s \rho_\pi(s)\, \bar A(s) \\
   &= \eta(\pi) + \sum_{t=0}^{\infty} \gamma^t\, \mathbb{E}_{s_t \sim \textcolor{#2d6a4f}{\pi}}\big[\bar A(s_t)\big]
   \end{aligned}
   $$

3. Subtract step 2 from step 1; $\eta(\pi)$ cancels. Bound the absolute value of the sum by the sum of absolute values (triangle inequality).

   $$
   \begin{aligned}
   &\lvert \eta(\tilde\pi) - L_\pi(\tilde\pi) \rvert \\
   &\quad \leq \sum_{t=0}^{\infty} \gamma^t\, \Big\lvert \mathbb{E}_{s_t \sim \tilde\pi}\big[\bar A(s_t)\big] - \mathbb{E}_{s_t \sim \pi}\big[\bar A(s_t)\big] \Big\rvert
   \end{aligned}
   $$

**Steps 4 to 8: add up the series.**

4. At every state $D_{\mathrm{TV}}(\pi(\cdot \mid s), \tilde\pi(\cdot \mid s)) \leq \alpha$, so the [maximal coupling](../../notes/total-variation-and-pinsker/index.md#coupling) makes $(\pi, \tilde\pi)$ an $\alpha$-coupled pair. Apply [Lemma 3](#state-gap) to every term.

   $$
   \leq \sum_{t=0}^{\infty} \gamma^t \cdot 4\alpha\epsilon \big(1 - (1-\alpha)^t\big)
   $$

5. Split into two geometric series, with ratios $\gamma$ and $\gamma(1 - \alpha)$, both below 1.

   $$
   \begin{aligned}
   &= 4\alpha\epsilon \Big(\sum_{t=0}^{\infty} \gamma^t - \sum_{t=0}^{\infty} \big(\gamma(1-\alpha)\big)^t\Big) \\
   &= 4\alpha\epsilon \Big(\frac{1}{1-\gamma} - \frac{1}{1-\gamma(1-\alpha)}\Big)
   \end{aligned}
   $$

6. Put the two fractions over one denominator. The numerator is $(1 - \gamma + \gamma\alpha) - (1 - \gamma) = \gamma\alpha$, the second factor $\alpha$.

   $$
   = \frac{4\alpha\epsilon \cdot \textcolor{#2d6a4f}{\gamma\alpha}}{(1-\gamma)\big(1-\gamma(1-\alpha)\big)}
   $$

7. Since $\gamma\alpha \geq 0$, the second factor of the denominator is at least $1 - \gamma$; replacing it by $1 - \gamma$ can only make the fraction larger.

   $$
   \leq \frac{4\epsilon\gamma\, \alpha^2}{\textcolor{#2d6a4f}{(1-\gamma)^2}}
   $$

8. A number whose distance from $L_\pi(\tilde\pi)$ is at most this is at least $L_\pi(\tilde\pi)$ minus it.

   $$
   \eta(\tilde\pi) \geq L_\pi(\tilde\pi) - \frac{4\epsilon\gamma}{(1-\gamma)^2}\, \alpha^2 \qquad \blacksquare
   $$

**So.** The surrogate is accurate to second order in how much the policy changes, for any stochastic policies, not only Kakade and Langford's mixtures. In the picture, with $\gamma = 0.95$ and $\alpha = 0.1$, step 6 gives $5.24\,\epsilon$ and step 7 loosens it to $15.2\,\epsilon$. The penalty $\frac{4\epsilon\gamma}{(1-\gamma)^2}\alpha^2$ is the price of reading the map only where the old walks went.

> <a id="kl-bound"></a>
> **Corollary (KL bound, by Pinsker):** with $C = \frac{4\epsilon\gamma}{(1-\gamma)^2}$ and $D_{\mathrm{KL}}^{\max}(\pi, \tilde\pi) = \max_s D_{\mathrm{KL}}(\pi(\cdot \mid s) \,\Vert\, \tilde\pi(\cdot \mid s))$,
>
> $$
> \eta(\tilde\pi) \geq L_\pi(\tilde\pi) - C\, D_{\mathrm{KL}}^{\max}(\pi, \tilde\pi)
> $$

**Idea.** Total variation has absolute values in it and no smooth expansion; the KL divergence is smooth, and its second-order expansion is the Fisher matrix of the [method](#approximate). Pinsker's inequality says the KL is at least the square of the total variation, so it can take the place of $\alpha^2$.

1. At each state, [Pinsker's inequality](../../notes/total-variation-and-pinsker/index.md#pinsker) in [the form the paper uses](../../notes/total-variation-and-pinsker/index.md#trpo-form), which drops the $\frac{1}{2}$ of $D_{\mathrm{TV}}^2 \leq \frac{1}{2} D_{\mathrm{KL}}$:

   $$
   \begin{aligned}
   &D_{\mathrm{TV}}\big(\pi(\cdot \mid s), \tilde\pi(\cdot \mid s)\big)^2 \\
   &\quad \leq D_{\mathrm{KL}}\big(\pi(\cdot \mid s) \,\Vert\, \tilde\pi(\cdot \mid s)\big)
   \end{aligned}
   $$

2. Take the largest value over $s$ on both sides. Squaring is increasing for nonnegative numbers, so the largest square is the square of the largest value.

   $$
   \alpha^2 = \big(D_{\mathrm{TV}}^{\max}(\pi, \tilde\pi)\big)^2 \leq D_{\mathrm{KL}}^{\max}(\pi, \tilde\pi)
   $$

3. Put this into [Theorem 1](#policy-improvement-bound). Since $C \geq 0$, subtracting the larger $C\, D_{\mathrm{KL}}^{\max}$ can only lower the bound.

   $$
   \begin{aligned}
   \eta(\tilde\pi) &\geq L_\pi(\tilde\pi) - C\alpha^2 \\
   &\geq L_\pi(\tilde\pi) - C\, D_{\mathrm{KL}}^{\max}(\pi, \tilde\pi) \qquad \blacksquare
   \end{aligned}
   $$

**So.** The right side is a lower bound on the true return that needs no walks of the new policy: $L_\pi$ uses the old policy's visits and advantages, and the penalty only the two policies' action probabilities. Its maximization is the next result.

> <a id="monotonic-improvement"></a>
> **Monotonic improvement (Algorithm 1):** let $M_i(\pi) = L_{\pi_i}(\pi) - C\, D_{\mathrm{KL}}^{\max}(\pi_i, \pi)$, with $\epsilon$ in $C$ taken for $\pi_i$, $\epsilon = \max_{s,a} \lvert A_{\pi_i}(s, a) \rvert$, and let each new policy maximize it, $\pi_{i+1} = \arg\max_\pi M_i(\pi)$. Then
>
> $$
> \eta(\pi_{i+1}) - \eta(\pi_i) \geq M_i(\pi_{i+1}) - M_i(\pi_i) \geq 0
> $$
>
> so $\eta(\pi_0) \leq \eta(\pi_1) \leq \eta(\pi_2) \leq \dots$

**Idea.** $M_i$ lies below the true return everywhere and touches it at $\pi_i$. Pushing the lower bound up from the point where they touch pushes the true return up at least as much. This is a minorize–maximize algorithm, the family of expectation maximization.

![The two-square world with one parameter: q, the probability of a bold step, the same on both squares, across; the true return eta, a dark hump with its top near q = 0.3, up. At q0 = 0.05 the surrogate L is the orange tangent line to eta, and the bound M0 = L − C times KL, in blue, lies below eta and touches it at q0. The top of M0 is at q1, where eta is higher still; the guaranteed gain and the gain beyond the bound are marked there. Paler bounds drawn at the following policies climb the hump step by step.](assets/mm.svg)

The picture uses the two-square world of the [trust region picture](#approximate) with one parameter, $q$, the probability of a bold step, the same on both squares: the walker cannot tell them apart. The surrogate is then the tangent line of $\eta$ at $q_i$. Press Play to build a bound and climb it; the slider sets $C$.

- **$C$ from the theory**, $1026$ at $q_0 = 0.05$: the bound holds, but six steps move $q$ only from $0.050$ to $0.054$.
- **$C$ divided by 30**, $34.2$, the default: the bound still holds, $\eta(q_1) = 1.30 \geq M_0(q_1) = 1.05 \geq \eta(q_0) = 0.84$, and the climb reaches $\eta = 2.52$. Here any $C$ down to about $11.4$ keeps $M$ below $\eta$.
- **Divided by 100:** $M$ rises above $\eta$ and the guarantee is gone, yet $\eta$ still rises. **By 300:** $\eta$ falls from $0.84$ to $-1.01$. **$C = 0$**, the surrogate alone, jumps to $q = 1$, where $\eta = -4.21$.

1. The [KL bound](#kl-bound) with $\pi = \pi_i$ and $\tilde\pi = \pi_{i+1}$ says that $M_i$ lies below $\eta$ at $\pi_{i+1}$.

   $$
   \eta(\pi_{i+1}) \geq M_i(\pi_{i+1})
   $$

2. At $\pi_i$ itself the KL divergence is zero and the surrogate is exact ([Lemma 1, So](#performance-difference)), so $M_i$ touches $\eta$ there.

   $$
   M_i(\pi_i) = L_{\pi_i}(\pi_i) - \textcolor{#b2573f}{C\, D_{\mathrm{KL}}^{\max}(\pi_i, \pi_i)} = \eta(\pi_i)
   $$

3. Subtract the equality of step 2 from the inequality of step 1.

   $$
   \eta(\pi_{i+1}) - \eta(\pi_i) \geq M_i(\pi_{i+1}) - M_i(\pi_i)
   $$

4. $\pi_{i+1}$ maximizes $M_i$, and $\pi_i$ is one of the candidates, so $M_i(\pi_{i+1}) \geq M_i(\pi_i)$.

   $$
   \begin{aligned}
   \eta(\pi_{i+1}) - \eta(\pi_i) &\geq M_i(\pi_{i+1}) - M_i(\pi_i) \\
   &\geq 0 \qquad \blacksquare
   \end{aligned}
   $$

**So.** With exact advantages, maximizing the surrogate minus the KL penalty never lowers the return. The penalty is what makes it work: improving $L$ alone gives no such guarantee, because $\eta \geq L$ does not hold. TRPO keeps the shape of this step and approximates each part ([theory vs practice](#theory-vs-practice)).

### Problems and limitations

The theory promises that every update raises the true return. The picture tests TRPO against vanilla policy gradient on the cliff of the opening, from the Walker's long way round ($\eta = -17.4$), each with ten new walks per iteration; every return is computed exactly, by solving for the values of all 48 squares.

![The exact return eta over 30 iterations for TRPO (delta = 0.01) and vanilla policy gradient (alpha = 30) from the same start and the same walks, and below, the mean KL of each update on a log scale: TRPO's KL stays just under delta while vanilla's ranges from 0 to 3.8, and its return drops to −26.3 after its first update.](assets/run.svg)

At the defaults, $\delta = 0.01$ and a step size $\alpha = 30$ for policy gradient, TRPO's KL stays just under $\delta$, at most $0.0082$, and it ends at $-12.12$. It is not quite monotonic: in 30 iterations its return dips three times, by $1.82$ at worst, because its map comes from ten walks. Vanilla policy gradient ends at $-12.01$, but its first update has KL $3.8$ and drops the return to $-26.3$. Neither finds the edge path ($-9.7$) in 30 iterations.

What to try, with the two sliders:

- **Policy gradient, $\alpha = 100$.** The first update crashes to $-60.8$; after it the Walker hides from the cliff at about $-20$.
- **TRPO, $\delta = 1$.** The limit is too loose: the return drops in 13 of the 30 iterations, once by $27.3$, and ends at $-20.0$, worse than it started. At $\delta = 0.5$ it still ends at $-11.7$, with drops of up to $7.9$.
- **TRPO, $\delta = 0.001$.** Slow and smooth: it never drops, and ends at $-12.4$.

TRPO in practice is not Algorithm 1, and the theory does not cover everything it does.

**The mean KL drops the guarantee.** The theory limits the largest change over all states; TRPO limits the mean over visited states. A state $s$ that takes a share $w$ of the visits enters the mean with weight $w$, so the limit only says

$$
D_{\mathrm{KL}}\big(\pi_{\text{old}}(\cdot \mid s) \,\Vert\, \pi_\theta(\cdot \mid s)\big) \leq \frac{\delta}{w}
$$

which is no limit at all for a state that is rarely visited, and rarely visited states are exactly the fog. The paper tried the maximum on cart-pole, the only problem where it was tractable: it learned somewhat more slowly than the mean, because its constraint is more restrictive, but the paper reads the result as the two having a similar effect.

**The constant is far too conservative.** By [Lemma 2](#coupling) and $\sum_s \rho_\pi(s) = \frac{1}{1-\gamma}$, the surrogate can gain at most $\frac{2\alpha\epsilon}{1-\gamma}$, while the penalty of [Theorem 1](#policy-improvement-bound) grows like $\alpha^2$:

$$
\begin{aligned}
&L_\pi(\tilde\pi) - \eta(\pi) - \frac{4\epsilon\gamma}{(1-\gamma)^2}\alpha^2 \\
&\quad \leq \frac{2\alpha\epsilon}{1-\gamma} - \frac{4\epsilon\gamma}{(1-\gamma)^2}\alpha^2 \\
&\quad = \frac{2\alpha\epsilon}{1-\gamma}\Big(1 - \frac{2\gamma\alpha}{1-\gamma}\Big)
\end{aligned}
$$

The bound can certify an improvement only when $\alpha < \frac{1-\gamma}{2\gamma}$: about $0.026$ at the cliff's $\gamma = 0.95$, and $0.005$ at the paper's $\gamma = 0.99$, half a percent of probability moved at the most-changed state. Hence the hand-chosen limit $\delta$ instead of the penalty $C$.

**Second-order machinery.** Each update needs a gradient, $k$ Fisher–vector products and several evaluations in the line search, and the conjugate gradient solve is approximate. The procedure is complicated to implement, and it does not fit easily with networks that share parameters between the policy and a value function, or that use noise such as dropout.

**Samples are used once.** The surrogate is built from the current policy's walks, and after one update they are thrown away. The paper's hopper and walker ran 200 updates of 1 million simulator steps each (its Appendix E). The advantage estimates from single walks are noisy as well.

**What came next.** [Proximal Policy Optimization](../proximal-policy-optimization/index.md) (Schulman et al., 2017) drops the second-order step. With the ratio $r_n = \pi_\theta(a_n \mid s_n)/\pi_{\theta_{\text{old}}}(a_n \mid s_n)$ of the [sampled surrogate](#sample), it maximizes

$$
\begin{gathered}
\frac{1}{N}\sum_{n=1}^{N} \min\big(r_n \hat A_n,\; c_n \hat A_n\big), \\
c_n = \mathrm{clip}(r_n, 1 - \epsilon_{\text{clip}}, 1 + \epsilon_{\text{clip}})
\end{gathered}
$$

by several epochs of first-order steps on each batch: a ratio pushed beyond the clip earns nothing more, so the policy has no reason to move far. ACKTR (Wu et al., 2017) keeps the trust region and replaces conjugate gradient by K-FAC (Martens and Grosse, 2015), which approximates $F^{-1}$ layer by layer with Kronecker factors.
<!-- recovered:end -->

## Items to Recheck

- Rewritten (23 November 2026) in the paper layout; the author has not reviewed this version yet.
- "What I think" is the notebook's "Novelty" (three bullets), edited for grammar only: "with the constraint on the parameters of the KL divergence" became "Optimize the policy's parameters under a constraint on the KL divergence"; "a $n^2$ matrix" became "an $n \times n$ matrix"; "Conjugate Gradient Method" and "Fisher Vector Product" lowercased, and "Because ..." joined to the sentence before. Links to the Conjugate Gradient and Steepest Descent notes were added.
- "What I think" says the Hessian of the KL is "a symmetric matrix" as the reason for conjugate gradient. Conjugate gradient needs it symmetric and positive definite; the Fisher matrix is positive semidefinite (implementations add a small damping, as the notebook's pseudocode does). Please say whether to add this.
- The coupling proof (Lemma 3) is corrected. The notebook split $\mathbb{E}[\bar A(s_t)]$ on $n_t = 0$ and $n_t > 0$ without the weights $P(n_t = 0)$ and $P(n_t > 0)$, and wrote the absolute value of a sum as a sum of absolute values with "$=$", where the triangle inequality gives only "$\leq$". The page follows the paper's Appendix A, eqs. (33) to (40): one expectation over the coupled walks, split on $n_t$ with both weights kept, the $n_t = 0$ term zero, then the triangle inequality. The notebook also wrote $P(n_t = 0) = (1-\alpha)^t$; it is "$\geq$" (step 4), with the reason.
- Lemma 2: the notebook's first inequality dropped the absolute value and went from the conditional expectation to $P \cdot \max$ in one step; the page keeps the split on $a \neq \tilde a$ (step 3) as the paper's eq. (31) does.
- Monotonic improvement: the notebook argued from $\eta(\pi_{i+1}) \geq L_{\pi_i}(\pi_{i+1})$, which drops the penalty; the page uses $M_i = L - C D_{\mathrm{KL}}^{\max}$ as the paper does (the old item "Restore the penalty term").
- The notebook wrote the Fisher matrix as $\mathbb{E}[\nabla^2_\theta \log \pi_\theta]$; the Hessian of the KL is minus that, $-\mathbb{E}[\nabla^2_\theta \log \pi_\theta] = \mathbb{E}[\nabla \log \pi\, \nabla \log \pi^\top]$ (the old item "Recheck the Hessian sign"). The page states $F$ in the outer-product form and leaves the derivation to the Fisher Information note. The notebook's Taylor expansion of the KL and its chain-rule computation of the Hessian (the paper's eq. 57) are not on the page; the Fisher Information note covers them.
- The notebook's pseudocode (Fisher–vector product, conjugate gradient, step size) is replaced by the algorithm box and the four moves; conjugate gradient is in its note.
- New, not in the notebook: the opening story; the setup and symbol table; the importance-sampling form of the surrogate (paper eqs. 13–14) and the baseline remark; the line search; the algorithm box; the two tables; the proof that $L$ matches $\eta$ to first order (Lemma 1, So); the Corollary as a separate result; Problems and limitations, including the computed threshold $\alpha < (1-\gamma)/(2\gamma)$ (0.026 at $\gamma = 0.95$, 0.005 at $\gamma = 0.99$) and $C = 1520\,\epsilon$ and $39600\,\epsilon$.
- The line search's shrink factor is not in the paper ("shrink exponentially"); the algorithm box halves the step, as the cliff pictures do (`gridworld.js`), and the parameter-space picture shrinks by 0.8 (`trust.js`). The paper's reward is $r(s)$; the page says the proofs hold for $r(s, a, s')$ as on the cliff.
- The comparison table's PPO row and "What came next" (PPO, ACKTR, K-FAC) come from the later literature, not from this paper; "clipping does not bound the KL" and "does not fit easily with shared parameters or dropout" are claims from that literature.
- The alt texts, the "Press Play" lines and the numbers beside the pictures were rewritten (23 November 2026) from the delivered figures and the numbers their agents reported: the opening (seed 92 is one of Bold's worst runs, and the page says so), the two-square world of `trust` and `mm` (introduced in Approximate), `coupling` on nine abstract states, the `advantages` waterfall, the `series` sums, and `run` (TRPO against vanilla policy gradient, not Bold against Careful). The cliff's $\epsilon \approx 82.6$ for the starting habit (logit 4 on the long way round, $\eta = -17.38$), and so $C \approx 1.3 \times 10^5$, is computed with `evaluate` of `trpo-gridworld.py` (proof check, 23 November 2026; the earlier $91.7$ was the $\epsilon$ of the waterfall's old policy in `trpo-argument.py`, $\eta = -14.96$); the Markov decision processes note quotes $\epsilon = 96.21$ for its own habit.
- Proof check (23 November 2026), against the paper: the Fisher–vector product is no longer called "equivalently" the sampled-action average of $(u^\top v)\,u$ (that is the empirical Fisher, which the paper's Section 6 compares and does not use); the baseline remark holds for the surrogate in expectation, not for the sampled $\hat L$; "ellipse" needs $F$ positive definite; Lemma 1 steps 2 and 6 now say why the sum over $t$ and the expectation can be exchanged; the zero-probability cases of the splits in Lemmas 2 and 3 are covered; Algorithm 1's $C$ uses the $\epsilon$ of $\pi_i$; the Corollary's "So" no longer says the bound is computed from walks and differentiated ($D_{\mathrm{KL}}^{\max}$ is a maximum over all states); the series alt text names the looser curve $\alpha t \gamma^t$ (whose sum is $38.0$), not $\alpha\gamma^t$.
- Review (23 November 2026, reader and designer pass): the cart-pole sentence now follows the paper's Section 8 ("learned somewhat more slowly ... a similar effect"); the line search says what happens when no try passes (the paper does not say; the cliff pictures keep $\theta$ after ten tries) and the algorithm box names the cap $J$; the sampled surrogate says that single-path sampling counts every visit once, dropping the $\gamma^t$ of $\rho$, as the paper's Section 5.1 does; the run's "What to try" for large $\delta$ was wrong ($0.3$ is not on the slider, and $\delta = 0.5$ falls only to $-21.2$) and now gives the computed $\delta = 1$ and $0.5$ numbers.
- The comparison table writes a policy gradient step size as $\alpha$, as the run picture does; the page says once that it is not Theorem 1's $\alpha$. The Corollary is now "Corollary (KL bound, by Pinsker)", to agree with card 5 of the argument map.
- The opening animation is shortened (23 November 2026, approved by the author) from about 57 s to about 29 s: Careful's rounds 1 and 16 play in full and rounds 2 to 15 are fast-forwarded (all 16 still computed, the captions' numbers unchanged); the duplicate Replay button is gone, Play again restarts.
- The parameter-space picture is re-framed (23 November 2026, approved by the author): the trust region was clipped at the top at the default start, at the bottom at "careful", and heavily at $\delta \geq 0.05$. The view now follows the start and $\delta$, fitted with equal scales to the region, its ellipse and both steps in a slightly taller frame, clear of the axis names; it glides when they change and holds still while $\theta_{\text{old}}$ is dragged. The contours are 1 apart, or 0.5 or 0.25 when zoomed in close, and two of them carry their value. The math and the quoted numbers are unchanged; `trpo-geometry.py` fits `trust.svg` the same way.

## Reading Series

- [Mathematics Behind Policy Optimization](../../series/understanding-policy-optimization/index.md)

## Topic

[Reinforcement Learning](../../topics/reinforcement-learning/index.md)
