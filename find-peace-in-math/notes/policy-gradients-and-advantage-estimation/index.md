---
id: "note-policy-gradients-and-advantage-estimation"
type: "note"
title: "Policy Gradients and Advantage Estimation"
primary_topic: "reinforcement-learning"
status: "draft"
origin: "new"
tags: []
---

# Policy Gradients and Advantage Estimation

> Which way to move a habit's scores, and how to tell from a few walks how much better a move was: the policy gradient, baselines, the TD residual and generalized advantage estimation, on the cliff world.

## Prerequisites

- [Markov Decision Processes, Values and Advantages](../markov-decision-processes/index.md)
- [Softmax and Cross-Entropy](../softmax-and-cross-entropy/index.md)

## Writing

<!-- recovered:start -->
The [Markov Decision Processes](../markov-decision-processes/index.md) note measured a habit: its return $\eta$, its values $V_\pi$ and $Q_\pi$, its advantages $A_\pi$. This note improves it. The Walker's habit is a softmax of scores $\theta[s, a]$, and the question is which way to move the scores so that $\eta$ goes up, when all the Walker has are a few walks. The answer has two halves. The direction is simple: make each move more likely in proportion to how much better than usual it turned out. The hard half is "how much better", which a walk only hints at; the second part of the note is about estimating it with little noise and little bias. Everything runs on the same cliff world with the same habit, $\theta[s, a] = Q^*(s, a)$ at temperature $T = 1$, where $\eta = -15.68$.

### Push the moves that went well

![The cliff world under the habit with temperature T = 1. In every cell, green arrows point along the moves that the policy gradient makes more likely, as long as the square root of the push; grey strokes the moves it makes less likely. The strongest pushes run along the row above the cliff, towards G: right, one cell above S, 0.46; right in the next cells, 0.38 and 0.34; and up at S, 0.32. In the top rows, where the walker rarely goes, the pushes are tiny.](assets/push.svg)

The picture shows the exact gradient of $\eta$ with respect to the 148 scores (37 cells where a walk can be, four moves each). It says: go up from S, then right along the edge, and stop wandering left and up. The strongest push, $0.46$, is on moving right one cell above S, where the walker spends a lot of time and still turns right only 44% of the time. Moving right from S, into the cliff, has the worst advantage of all, $-84.32$, but the habit never takes it, so the gradient has almost nothing to say about it.

<a id="policy-gradient"></a>
**Policy gradient:** the gradient of the return is an average over walks of each move's log-probability gradient, weighed by what came after the move:

$$
\begin{aligned}
\nabla \eta &= \mathbb{E}\Big[ \sum_t \gamma^t\, \nabla \log \pi(a_t \mid s_t)\, Q_\pi(s_t, a_t) \Big] \\
&= \sum_s \rho_\pi(s) \sum_a \pi(a \mid s) \\
&\qquad \times \nabla \log \pi(a \mid s)\, Q_\pi(s, a)
\end{aligned}
$$

with $\nabla$ the gradient with respect to the scores $\theta$, $\rho_\pi$ the [discounted footprints](../markov-decision-processes/index.md#visitation) and $Q_\pi$ the [action value](../markov-decision-processes/index.md#values). Here is why, in three moves.

*A walk's chance.* A walk $\tau = (s_0, a_0, s_1, a_1, \dots)$ happens with probability $P(\tau) = \prod_t \pi(a_t \mid s_t) \times (\text{the world's part})$, and only the Walker's choices depend on $\theta$. The [return](../markov-decision-processes/index.md#return) is $\eta = \sum_\tau P(\tau)\, G(\tau)$. Since $\nabla P = P\, \nabla \log P$, and the log turns the product into a sum in which the world's part has no $\theta$,

$$
\begin{aligned}
\nabla \eta &= \sum_\tau P(\tau)\, G(\tau)\, \nabla \log P(\tau) \\
&= \mathbb{E}\Big[ G(\tau) \sum_t \nabla \log \pi(a_t \mid s_t) \Big]
\end{aligned}
$$

Every move of a good walk is made more likely, every move of a bad walk less likely. This needs no model of the world, only walks.

*A move cannot change the past.* The score gradient averages to zero over the habit's own moves: $\sum_a \pi(a \mid s)\, \nabla \log \pi(a \mid s) = \sum_a \nabla \pi(a \mid s) = \nabla 1 = 0$. The rewards earned before step $t$ are already fixed when $a_t$ is drawn, so they contribute nothing on average to the term of $a_t$. Keep only the rewards from step $t$ on, discounted from the start of the walk: $\gamma^t G_t$, where $G_t = \sum_{l \geq 0} \gamma^l r_{t+l}$ is the return from step $t$.

*Average the rest.* Given $s_t$ and $a_t$, the average of $G_t$ is $Q_\pi(s_t, a_t)$. Sorting the terms by the cell they are in, as for the [return from footprints](../markov-decision-processes/index.md#return-from-footprints), gives the second line.

For the softmax habit, $\frac{\partial}{\partial \theta[s, b]} \log \pi(a \mid s) = \mathbb{1}[a = b] - \pi(b \mid s)$: the [softmax gradient](../softmax-and-cross-entropy/index.md#gradient) $p - y$ with its sign turned. Put in, the sum over $a$ gives $\pi(b \mid s)\big(Q_\pi(s, b) - V_\pi(s)\big)$, so

$$
\frac{\partial \eta}{\partial \theta[s, b]} = \rho_\pi(s)\; \pi(b \mid s)\; A_\pi(s, b)
$$

How often the walker is at $s$, times how often it takes $b$ there, times how much better $b$ is than the habit: the [advantage](../markov-decision-processes/index.md#advantage). One cell above S that is $2.03 \times 0.44 \times 0.52 = 0.46$; up at S it is $2.68 \times 0.46 \times 0.26 = 0.32$. Because [advantages average to zero](../markov-decision-processes/index.md#zero-mean), the pushes in each cell add up to zero, and the length of the whole gradient is $\lVert \nabla \eta \rVert = 1.31$.

**From walks.** Replace the average by walks and $Q_\pi$ by the return that followed: one walk gives the estimate $\hat g = \sum_t \gamma^t\, \nabla \log \pi(a_t \mid s_t)\, G_t$, and averaging over walks gives the policy gradient on average. This is REINFORCE (Williams, 1992). The pictures below average ten walks per estimate, the number of walks per round on the [TRPO](../../papers/trust-region-policy-optimization/index.md) page. Practical methods, the GAE and PPO papers among them, drop the $\gamma^t$ and count every step alike, as TRPO's [sampled surrogate](../../papers/trust-region-policy-optimization/index.md#sample) does; this note keeps it, so that on the cliff the estimates average to exactly $\nabla \eta$.

### Subtract what you expected

![Two clouds of 400 gradient estimates, each from ten walks, drawn on the same scale. Across: the push on up at S; up: the push on up, one cell above S. Left, with the return alone: the dots spread far in every direction, and only 68% of the estimates point uphill. Right, with the value V as a baseline: the cloud shrinks to a small blob around the true gradient, and 100% point uphill. Both clouds are centred on the true gradient.](assets/baseline.svg)

On the cliff every return is negative, about $-15$. With $G_t$ as the weight, every move the walker takes is pushed down, and the moves it did not take are pushed up. The useful signal, that some walks were a little less bad than others, is a small difference between large pushes. Of 400 estimates, each from ten walks, only 68% even point uphill (a positive dot product with $\nabla \eta$), and their spread, the root mean square distance from their own mean over all 148 scores, is $11.12$, against a gradient of length $1.31$.

<a id="baseline"></a>
**Baseline:** any $b(s)$ that does not depend on the move can be subtracted from the return without changing the gradient on average, because the score gradient averages to zero:

$$
\begin{aligned}
&\mathbb{E}_{a \sim \pi(\cdot \mid s)}\big[ \nabla \log \pi(a \mid s)\, b(s) \big] \\
&\quad = b(s)\, \nabla \sum_a \pi(a \mid s) = b(s)\, \nabla 1 = 0, \\
&\nabla \eta = \mathbb{E}\Big[ \sum_t \gamma^t\, \nabla \log \pi(a_t \mid s_t)\, \big(G_t - b(s_t)\big) \Big]
\end{aligned}
$$

The natural baseline is the value $V_\pi(s_t)$, what the walker expected from $s_t$. Then the weight $G_t - V_\pi(s_t)$ averages to $Q_\pi - V_\pi = A_\pi$: it says better or worse than usual, and its sign is the sign of the push. With it the cloud on the right shrinks 6.3 times, to a spread of $1.76$, and every one of the 400 estimates points uphill. The GAE paper notes that the advantage as weight gives "almost the lowest possible variance" (Schulman et al., 2015, Section 2).

But $V_\pi$ is what the Walker does not know. It has to be learned from walks as well, by a second estimator, the critic, beside the policy, the actor. On the TRPO page each cell's mean return in the current walks is the baseline. A baseline from the critic keeps the gradient unbiased however wrong the critic is, as long as it does not look at the move.

### One step and a guess

The return $G_t$ carries the luck of the whole rest of the walk. The critic can stand in for most of it.

<a id="td-residual"></a>
**TD residual:** one real step, then the critic's guess for the rest, minus its guess for here:

$$
\delta_t = r_t + \gamma\, V(s_{t+1}) - V(s_t)
$$

with $V(s_{t+1}) = 0$ when the walk has ended. If the critic is exact, $V = V_\pi$, then by the first [Bellman equation](../markov-decision-processes/index.md#bellman) the average of $\delta_t$ given $s_t$ and $a_t$ is $r + \gamma V_\pi(s') - V_\pi(s) = Q_\pi - V_\pi = A_\pi$: an unbiased advantage that depends on one step only. On the cliff, whose moves are certain, it is exactly $A_\pi$, and the spread falls to $0.58$, a third of that of $G_t - V_\pi$.

A learned critic is wrong, though, and $\delta_t$ believes it. Learn $V$ from ten walks (seed 1) as each cell's mean discounted return over its visits: its error is $1.24$ in root mean square over the 37 cells, at most $2.74$. It puts S at $-15.32$ (truly $-15.68$) and the cell above at $-15.46$ (truly $-15.18$), so the wrong way round. For the move up from S, $\delta = -1 + 0.95 \times (-15.46) + 15.32 = -0.37$, while $A_\pi = +0.26$: every walk that goes up from S says the move was bad. More walks do not help; the error is in the critic. Over all scores the TD gradient is off by a bias of $1.05$, close to the length of the gradient itself, with a spread of $0.88$.

### Between the two: generalized advantage estimation

Trust the walk for $k$ steps, then the critic. Adding $k$ residuals, the critic's guesses in between cancel:

$$
\begin{aligned}
\hat A^{(k)}_t &= \sum_{l=0}^{k-1} \gamma^l \delta_{t+l} \\
&= -V(s_t) + r_t + \gamma r_{t+1} + \cdots \\
&\qquad + \gamma^{k-1} r_{t+k-1} + \gamma^k V(s_{t+k})
\end{aligned}
$$

$k = 1$ is the TD residual; as $k \to \infty$ it becomes $G_t - V(s_t)$, the return with the critic as a baseline. The larger $k$, the less the critic matters, since its guess is discounted by $\gamma^k$, and the more of the walk's luck comes in.

<a id="gae"></a>
**Generalized advantage estimation:** average all the $k$-step estimates with weights $(1 - \lambda)\lambda^{k-1}$, for a $\lambda$ between 0 and 1. The residual $\delta_{t+l}$ appears in every estimate with $k > l$, so its weight is $\gamma^l (1 - \lambda)(\lambda^l + \lambda^{l+1} + \cdots) = (\gamma\lambda)^l$:

$$
\begin{aligned}
\hat A^{\text{GAE}(\gamma, \lambda)}_t &= (1 - \lambda)\big(\hat A^{(1)}_t + \lambda \hat A^{(2)}_t \\
&\qquad + \lambda^2 \hat A^{(3)}_t + \cdots\big) \\
&= \sum_{l \geq 0} (\gamma\lambda)^l\, \delta_{t+l}
\end{aligned}
$$

$\lambda = 0$ gives $\delta_t$, the TD residual: low spread, biased if the critic is wrong. $\lambda = 1$ gives $G_t - V(s_t)$: unbiased for any critic, with the spread of the whole walk. In between, $\lambda$ slides from one to the other. The estimates of a whole walk come in one backward pass, $\hat A_t = \delta_t + \gamma\lambda\, \hat A_{t+1}$.

![GAE along one walk at lambda 0.95. On the cliff board, one walk of the Walker, 18 steps from S to G, drawn with each step fading by its weight (gamma lambda) to the power l. Below it, the TD residual of each step with the critic learned from ten walks, as outlined bars, mostly smaller than 1.5 in size; the filled part of each bar is the weighted residual. They add up to this walk's estimate for its first move, left into the wall at S, 1.59, against the true advantage −0.22. At the bottom, the cloud of 400 gradient estimates, each from ten walks: bias 0.11, spread 1.35, and the ring marking their mean close to the cross of the true gradient.](assets/lambda.svg)

Slide $\lambda$ and watch the walk fade faster or slower, and the cloud move. At $\lambda = 0$ the cloud is tight, spread $0.88$, but its ring sits away from the cross: the bias of $1.05$ above. At $\lambda = 1$ it is centred on the cross but twice as wide, spread $1.83$. Press Play to send the Walker along the walk: each step adds its $\delta$ with weight $(\gamma\lambda)^l$ to the estimate for the first move. The first walk bumps into the wall at S, then goes up and along the edge to G in 18 steps, a lucky walk with return $-12.06$ against $V_\pi(\text{S}) = -15.68$. Its estimate for that first, useless move is $-0.23$ at $\lambda = 0$, close to the truth $-0.22$, but $1.59$ at $\lambda = 0.95$ and $3.26$ at $\lambda = 1$: the luck of the later steps is credited to it. Play again takes the next walk; the filled dot is the estimate its ten walks make. Switch the critic to the exact $V_\pi$ and the bias is zero at every $\lambda$; then $\lambda$ only adds spread, and $\lambda = 0$ is best.

![Bias, spread and error of the gradient estimate from ten walks, against lambda, with the critic learned from ten walks. The bias falls from 1.05 at lambda 0 to 0 at lambda 1; the spread rises from 0.88 to 1.83, after a shallow dip to 0.82 near lambda 0.4. The error, which combines them, is smallest, 1.01, at lambda 0.75.](assets/tradeoff.svg)

The error of an estimate, its root mean square distance from the true gradient, combines the two: $\text{error}^2 = \text{bias}^2 + \text{spread}^2$. With the critic from ten walks it is $1.37$ at $\lambda = 0$, smallest, $1.01$, at $\lambda = 0.75$, and $1.83$ at $\lambda = 1$. This is typical: with twenty critics, each learned from ten other walks (seeds 1 to 20), the bias always falls as $\lambda$ grows, and the best $\lambda$ lies between 0.60 and 0.85. The spread shrinks with more walks per estimate and the bias does not, so more walks favour a larger $\lambda$: with one walk per estimate the best is $\lambda = 0.45$.

**$\lambda$ is not $\gamma$.** Both shorten how far ahead an estimate looks, but they do different things. In the GAE paper the true goal is the undiscounted total reward, and a $\gamma < 1$ biases the gradient however good the critic is; a $\lambda < 1$ biases it only where the critic is wrong. On the cliff $\gamma = 0.95$ is part of the problem itself, so only $\lambda$ trades bias for spread. The paper found the best $\lambda$ well below the best $\gamma$: on cart-pole with $\gamma = 0.99$ the fastest learning came with $\lambda$ between 0.92 and 0.98, and its 3D biped did best with $\gamma$ between 0.99 and 0.995 and $\lambda$ between 0.96 and 0.99. [PPO](../../papers/proximal-policy-optimization/index.md) uses $\gamma = 0.99$ and $\lambda = 0.95$ in all its experiments: $\gamma\lambda = 0.94$, so a residual 11 steps ahead counts half, and the weights add up to about $\frac{1}{1 - \gamma\lambda} = 16.8$ steps.

**Truncated, as PPO uses it.** PPO's actors run $T$ steps at a time (PPO's $T$, not a temperature) and cannot look past the end of their piece of walk, so the sum stops there, and the critic's $V(s_T)$ inside the last residual stands in for the rest:

$$
\hat A_t = \delta_t + (\gamma\lambda)\, \delta_{t+1} + \cdots + (\gamma\lambda)^{T-t-1}\, \delta_{T-1}
$$

With $\lambda = 1$ this is $-V(s_t) + r_t + \gamma r_{t+1} + \cdots + \gamma^{T-t-1} r_{T-1} + \gamma^{T-t} V(s_T)$, the estimate of A3C (Mnih et al., 2016). The PPO page writes these rewards $R_t$, because its $r_t$ is a probability ratio.

<a id="estimators"></a>
### Which estimate

The weight $\Psi_t$ in $\hat g = \sum_t \gamma^t\, \nabla \log \pi(a_t \mid s_t)\, \Psi_t$, side by side. The last column is the cliff, ten walks per estimate, critic from ten walks unless it says $V_\pi$.

| $\Psi_t$ | Formula | Bias | Spread | Needs a critic | Used by | Cliff: bias, spread |
| --- | --- | --- | --- | --- | --- | --- |
| Return | $G_t = \sum_l \gamma^l r_{t+l}$ | none | highest | no | REINFORCE; TRPO's single path, as its estimate of $Q$ | 0, 11.12 |
| Return minus value | $G_t - V(s_t)$ | none, for any critic | high | as a baseline | REINFORCE with a baseline; GAE with $\lambda = 1$ | 0, 1.83 ($V_\pi$: 0, 1.76) |
| TD residual | $\delta_t$ | yes, unless $V = V_\pi$ | lowest | yes | one-step actor-critic; GAE with $\lambda = 0$ | 1.05, 0.88 ($V_\pi$: 0, 0.58) |
| $n$-step | $\sum_{l < n} \gamma^l \delta_{t+l}$ | falls as $n$ grows | grows with $n$ | yes | A3C and A2C, up to the end of a piece of walk | $n = 3$: 0.37, 1.09; $n = 10$: 0.08, 1.56 |
| GAE | $\sum_l (\gamma\lambda)^l \delta_{t+l}$ | falls as $\lambda \to 1$ | grows with $\lambda$ | yes | the GAE paper, with TRPO; PPO, truncated, $\lambda = 0.95$ | $\lambda = 0.75$: 0.44, 0.91; $\lambda = 0.95$: 0.11, 1.35 |

### Where it is used

- [Proximal Policy Optimization, the full loss](../../papers/proximal-policy-optimization/index.md#full-loss): the advantages $\hat A_t$ in the clipped objective are truncated GAE with $\gamma = 0.99$ and $\lambda = 0.95$, and the value loss trains the critic whose $V$ the TD residuals use.
- [Proximal Policy Optimization, the algorithm](../../papers/proximal-policy-optimization/index.md#algorithm): after its $T$ steps each actor computes $\hat A_1, \dots, \hat A_T$ by the backward pass.
- [Trust Region Policy Optimization, Sample](../../papers/trust-region-policy-optimization/index.md#sample): the single-path estimate is the return, an estimate of $Q$, and subtracting a function of the state alone does not change the surrogate's expectation, the baseline argument of this note. The GAE paper later used GAE inside TRPO.
- [Trust Region Policy Optimization, Approximate](../../papers/trust-region-policy-optimization/index.md#approximate): the slope $g$ of the sampled surrogate at $\theta_{\text{old}}$ is the policy gradient of this note, with $\hat A$ as the weight.
<!-- recovered:end -->

## Items to Recheck

- New note (23 November 2026), written for the TRPO and PPO readings; the author has not reviewed it. Status Draft, no tags.
- Notation follows the Markov Decision Processes note: $\pi$, $\eta$, $\gamma$, $V_\pi$, $Q_\pi$, $A_\pi$, $\rho_\pi$ unnormalized, the reward $r_t$ (the PPO page writes it $R_t$, because its $r_t$ is the probability ratio). $V$ without subscript is the critic, $\hat A$ an estimate, $\hat g$ a sampled gradient, $G_t$ the discounted return from step $t$.
- The habit is the Markov Decision Processes note's $T = 1$ habit, softmax of $Q^*(s, a)$, not the TRPO opening's "long way round". It was chosen because it practically never falls (below $10^{-30}$), so the spread of the estimates comes from ordinary wandering. On the long-way habit, which falls in about 9% of walks, the signal comes from rare falls and the clouds are dominated by them; that version was tried and dropped.
- The estimates keep the weight $\gamma^t$ of a visit at step $t$, so that they are unbiased for the discounted $\eta$ of the cliff; the GAE paper (undiscounted objective, $\gamma$ as a variance knob) and PPO drop it. Walks stop after 100 steps, as on the TRPO page; one of the 4000 cloud walks was stopped there, which biases nothing visible ($0.95^{100} < 0.006$).
- Every number comes from `math-zen/tools/figures/policy-gradients-and-advantage-estimation.py` (run with `--typical` for the twenty-critic check), and `assets/lambda.js` computes the same numbers in the browser (checked equal to four decimals in node). Settings: walks from S under the $T = 1$ habit with the TRPO page's `mulberry32`; the critic from 10 walks, seed 1, each cell's every-visit mean of the discounted return (every one of the 37 cells was reached; an unreached cell would get the mean of the others); the clouds from 4000 walks, seed 2, in 400 batches of 10; the bias exact by a linear solve, the spread measured. Key values: $\eta = -15.679$, $\lVert \nabla \eta \rVert = 1.3055$, push right above S $0.4648$ ($\rho = 2.0317$, $\pi = 0.4386$, $A = 0.5216$), up at S $0.3160$ ($\rho = 2.6848$, $\pi = 0.4552$, $A = 0.2586$). Spreads (ten walks): return $11.12$ (uphill 68%), $G - V_\pi$ $1.76$, TD with $V_\pi$ $0.58$, TD learned $0.88$ with bias $1.053$, GAE $0.95$ $1.35$ with bias $0.107$, $G - V$ learned $1.83$. Error minimum $1.008$ at $\lambda = 0.75$ (grid of 0.05). One walk per estimate: return uphill 48.5%, spread $35.6$; best $\lambda$ $0.45$.
- Checked against the GAE paper (arXiv 1506.02438v6): the definition (eq. 16) and special cases (eqs. 17, 18); "γ-just regardless of the accuracy of V" for $\lambda = 1$; "$\gamma < 1$ introduces bias ... regardless of the value function's accuracy", "$\lambda < 1$ introduces bias only when the value function is inaccurate" (Section 3); "almost the lowest possible variance" (Section 2); cart-pole $\lambda \in [0.92, 0.98]$ at $\gamma = 0.99$ (Figure 2 caption; the text of 6.3.1 says $\gamma \in [0.96, 0.99]$, $\lambda \in [0.92, 0.99]$); 3D biped $\gamma \in [0.99, 0.995]$, $\lambda \in [0.96, 0.99]$ (6.3.2). The note quotes the Figure 2 range.
- Checked against the PPO paper (arXiv 1707.06347): $\gamma = 0.99$, $\lambda = 0.95$ in Tables 3 (MuJoCo), 4 (Roboschool) and 5 (Atari); eqs. 10–12. The paper prints the last exponents as $\gamma^{T-t+1} r_{T-1}$ in eq. 10 and $(\gamma\lambda)^{T-t+1} \delta_{T-1}$ in eq. 11; with $t$ running to $T - 1$ they must be $T - t - 1$, which the note writes. Please confirm.
- "Used by" in the table: REINFORCE is Williams (1992); A3C is Mnih et al. (2016), whose estimator PPO's eq. 10 attributes to it; A2C is its synchronous version, which PPO compares against (its Appendix B); "one-step actor-critic" is the textbook name (Sutton and Barto). TRPO's single path uses the discounted return as its estimate of $Q$ (TRPO paper, Section 5.1). These attributions are from memory except PPO's eq. 10 and the TRPO page.
- The claim "more walks per estimate favour a larger $\lambda$" is shown only on the cliff (one walk: best 0.45; ten walks: 0.75), from $\text{error}^2 = \text{bias}^2 + \text{spread}^2$ with the spread shrinking as walks are added. It is not a claim of either paper.
- Fresh-reader review (23 November 2026): `baseline.svg` titled its panels "Ψ = G" and "Ψ = G − V(s)" before $\Psi$ is defined (in "Which estimate"); they now read "weight G" and "weight G − V(s)" (regenerated with the script). `lambda.js`'s opening caption said "step l counts with weight (γλ)ˡ" while its step captions number the first move 1; it now says "a δ l steps after the first move". In the text: the sentence defining $\gamma^t G_t$ was reordered, the table's TD bias reads "yes, unless $V = V_\pi$", and the truncated paragraph says that $T$ there is PPO's horizon, not the temperature of the habit, and that the PPO page writes the reward $R_t$.
- Pictures: `push.svg`, `baseline.svg`, `tradeoff.svg` (static), `lambda.svg` with the movable `lambda.js` (λ slider in steps of 0.05, critic "from ten walks" or "exact V", Play walks the Walker along a walk and adds the weighted residuals; Play again takes the next of the first 40 walks; Next steps with reduced motion). The cloud's two axes are the pushes on up at S and up above S, chosen because the learned critic's bias shows most there; the bias and spread numbers are over all 148 scores. Dots beyond ±2 (none in the shown settings) would be held at the frame.
