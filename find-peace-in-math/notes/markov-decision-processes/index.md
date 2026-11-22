---
id: "note-markov-decision-processes"
type: "note"
title: "Markov Decision Processes, Values and Advantages"
primary_topic: "reinforcement-learning"
status: "draft"
origin: "new"
tags: []
---

# Markov Decision Processes, Values and Advantages

> A walker with a habit on a small cliff world: what a walk is worth, how good each cell and each move is, how much better a move is than the habit, and where the walker spends its time.

## Prerequisites

- [Softmax and Cross-Entropy](../softmax-and-cross-entropy/index.md)

## Recovered Writing

<!-- recovered:start -->
A walker crosses a small world one step at a time. Every step costs a little, one kind of step costs a lot, and the walker moves by habit: in each cell it picks a move at random, with odds of its own. Reinforcement learning asks two questions about such a habit: how good is it, and which moves would make it better? This note builds the objects that answer them, the ones [Trust Region Policy Optimization](../../papers/trust-region-policy-optimization/index.md) works with: the return $\eta$, the values $V$ and $Q$, the advantage $A$ and the footprints $\rho$.

### The cliff world

![The cliff world under the habit with temperature T = 1: four rows of twelve cells, the walker at the start S in the bottom-left corner, the goal G in the bottom-right corner, and the cliff between them. Each cell is shaded by its value: pale near the start, where about 16 steps are still ahead, dark green next to the goal. Short arrows from the centre of each cell show the habit: in the top rows the walker still tries every move, along the row above the cliff it mostly goes right, and it practically never steps into the cliff. The brink cell b, above the middle of the cliff, is outlined.](assets/walker.svg)

Move $T$ from random to nearly greedy and watch the arrows sharpen and the cells darken. Click a cell to see its four moves; press Play to send the walker on one walk.

- **States** $s$: the 48 cells. The walk starts at S; it ends in the cliff or at G.
- **Actions** $a$: up, right, down, left. A move always goes where it says; walking into a wall keeps the walker in its cell.
- **Rewards** $r(s, a)$: $-1$ for every step, and $-100$ for a step into the cliff.
- **The Markov property**: where a move leads and what it pays depend only on the cell and the move, not on how the walker got there. That is what makes the world a *Markov* decision process. In general the next cell is drawn from probabilities $P(s' \mid s, a)$; here they are 0 or 1.

<a id="policy"></a>
**Policy:** the walker's habit is a probability $\pi(a \mid s)$ for each move in each cell. TRPO's policies are a [softmax](../softmax-and-cross-entropy/index.md#softmax) of scores $\theta[s, a]$, and so is this one:

$$
\pi(a \mid s) = \frac{e^{\theta[s, a]}}{\sum_b e^{\theta[s, b]}}, \qquad \theta[s, a] = \frac{Q^*(s, a)}{T}
$$

The score $Q^*(s, a)$ is what move $a$ is worth if every later move is the best one, and $T$ is a [temperature](../softmax-and-cross-entropy/index.md#temperature). At $T = \infty$ every move has probability $\frac14$: the random walk. As $T \to 0$ the walker always takes the best move. In between it prefers good moves but still tries the others.

### What a walk is worth

![Three walks from S. Along the cliff edge: up, eleven steps right and down into G, 13 steps, return −9.73. Along the top row: 17 steps, return −11.64. A fall: up, right, then down into the cliff, return −1 − 0.95 − 0.95² × 100 = −92.20.](assets/routes.svg)

A reward $t$ steps ahead counts $\gamma^t$ times, with $\gamma = 0.95$: a step now costs 1, a step 14 moves ahead costs $0.95^{14} = 0.49$, and one 45 moves ahead $0.10$. Sooner matters more, and the total stays finite even for a walk that never ends: at most $\frac{1}{1 - \gamma} = 20$ steps' worth.

<a id="return"></a>
**Return:** a walk $s_0, a_0, s_1, a_1, \dots$ earns the discounted sum of its rewards, and the expected return $\eta(\pi)$ of a habit is its average over all the walks the habit can take from the start:

$$
\begin{aligned}
G &= \sum_{t \geq 0} \gamma^t\, r(s_t, a_t) \\
\eta(\pi) &= \mathbb{E}_{a_t \sim \pi(\cdot \mid s_t)} \Big[ \sum_{t \geq 0} \gamma^t\, r(s_t, a_t) \Big]
\end{aligned}
$$

The walk along the edge is the best there is, $G = -9.73$, so no habit has $\eta$ above that. The random walk has $\eta = -78.81$, because it usually falls; the habit with $T = 1$ has $\eta = -15.68$. Each Play in the picture is one walk, and its return scatters around $\eta$.

### Values: this step plus the discounted rest

$\eta$ is one number for the whole habit. Values split it up: by the cell the walker stands in, and by the move it makes first.

<a id="values"></a>
**Values:** the state value $V_\pi(s)$ is the expected return of a walk that starts at $s$ and follows the habit; the action value $Q_\pi(s, a)$ is the same when the first move is $a$, and the habit takes over after it.

$$
\begin{aligned}
V_\pi(s) &= \mathbb{E}_\pi \Big[ \sum_{t \geq 0} \gamma^t\, r(s_t, a_t) \Bigm| s_0 = s \Big] \\
Q_\pi(s, a) &= \mathbb{E}_\pi \Big[ \sum_{t \geq 0} \gamma^t\, r(s_t, a_t) \Bigm| s_0 = s,\ a_0 = a \Big]
\end{aligned}
$$

So $\eta(\pi) = V_\pi(\text{S})$. In the first picture $V_\pi$ is the shade of each cell: at $T = 1$ it runs from $-15.68$ at the start to $-2.16$ next to the goal.

![The brink cell b, with V = −10.50, and its four neighbours, under the habit T = 1. Each arrow is one move, as thick as its probability. Up: π 0.17, the cell above has V = −11.03, Q = −11.48. Right: π 0.66, V = −9.33, Q = −9.86. Down: π about 0, the cliff, Q = −100. Left: π 0.17, V = −11.59, Q = −12.01.](assets/bellman.svg)

The return of a walk is its first reward plus $\gamma$ times the return of the rest of the walk, and the rest is a walk that starts one cell further on. Averaged over walks:

<a id="bellman"></a>
**Bellman equations:** with $s'$ the cell that move $a$ leads to, and $V_\pi = 0$ once the walk has ended,

$$
\begin{aligned}
Q_\pi(s, a) &= r(s, a) + \gamma\, V_\pi(s') \\
V_\pi(s) &= \sum_a \pi(a \mid s)\, Q_\pi(s, a)
\end{aligned}
$$

When the next cell is random, $\gamma V_\pi(s')$ becomes $\gamma \sum_{s'} P(s' \mid s, a) V_\pi(s')$. At the brink cell b, moving right is worth $-1 + 0.95 \times (-9.33) = -9.86$, and the value of b is the habit's average of its four moves:

$$
\begin{aligned}
V_\pi(b) &= 0.17 \times (-11.48) + 0.66 \times (-9.86) \\
&\quad + 0.00 \times (-100) + 0.17 \times (-12.01) \\
&= -10.50
\end{aligned}
$$

Put together, the second equation is one linear equation per cell, $V_\pi = r_\pi + \gamma P_\pi V_\pi$, with $r_\pi(s) = \sum_a \pi(a \mid s)\, r(s, a)$ and $P_\pi$ the habit's chances of going from cell to cell. Since $\gamma < 1$, it has exactly one solution, $V_\pi = (I - \gamma P_\pi)^{-1} r_\pi$: the pictures solve these 48 equations for each $T$.

### Advantage: better or worse than the habit

![The four moves at the brink cell b, placed by their Q values on a line and drawn as weights as heavy as their probabilities: left −12.01 with weight 0.17, up −11.48 with 0.17, right −9.86 with 0.66, and down −100, far to the left behind a break, with no weight. V(b) = −10.50 is the balance point under them. The arms A = Q − V are down −89.5, left −1.51, up −0.98, right +0.64.](assets/advantage.svg)

<a id="advantage"></a>
**Advantage:** how much better than my habit is this move, here, if I go back to my habit afterwards:

$$
A_\pi(s, a) = Q_\pi(s, a) - V_\pi(s)
$$

> <a id="zero-mean"></a>
> **Advantages average to zero:** in every cell, under the habit's own odds, $\sum_a \pi(a \mid s)\, A_\pi(s, a) = 0$; that is,
>
> $$
> \mathbb{E}_{a \sim \pi(\cdot \mid s)} \big[ A_\pi(s, a) \big] = 0
> $$

By the second Bellman equation, $V_\pi(s)$ is the $\pi$-weighted average of the $Q_\pi(s, a)$, so the differences from that average cancel. In the picture, $V_\pi(b)$ is the balance point of weights $\pi$ placed at the $Q$ values, and the advantages are the arms. Right is a little better than the habit, $+0.64$, because the habit still spends a third of its odds on up and left. Down is a disaster, $-89.50$, but the habit gives it no weight, so it does not move the balance point.

So a habit gets better by moving odds towards moves with $A_\pi > 0$, and the largest advantage in size, $\varepsilon = \max_{s, a} |A_\pi(s, a)|$, is $96.21$ at $T = 1$: stepping into the cliff from the cell above its last square, where the habit's value is $-3.79$.

|  | What it answers | Formula | At b, $T = 1$ |
| --- | --- | --- | --- |
| $V_\pi(s)$ | How good is it to be at $s$, keeping my habit? | $\sum_a \pi(a \mid s)\, Q_\pi(s, a)$ | $-10.50$ |
| $Q_\pi(s, a)$ | How good is move $a$ at $s$, then my habit? | $r(s, a) + \gamma\, V_\pi(s')$ | right $-9.86$, down $-100$ |
| $A_\pi(s, a)$ | How much better is move $a$ than my habit, at $s$? | $Q_\pi(s, a) - V_\pi(s)$ | right $+0.64$, down $-89.50$ |

### Where the walker spends its time

![Discounted footprints of the random walk. The walker spends ρ(S) = 2.36 at the start and a little in the cells around it, and almost none further on: it usually falls into the cliff within a few steps. In total Σ ρ = 6.03, and η = −78.81.](assets/rho-random.svg)
![Discounted footprints of the habit with T = 1. The walker spends ρ(S) = 2.68 at the start, then most of its time along the row above the cliff, less and less towards the goal, and little in the top two rows. In total Σ ρ = 15.68, and η = −15.68.](assets/rho-habit.svg)

<a id="visitation"></a>
**Discounted visitation frequencies:** $\rho_\pi(s)$ counts the walker's expected visits to $s$, a visit at step $t$ weighted by $\gamma^t$, the same weight its reward gets in the return:

$$
\begin{aligned}
\rho_\pi(s) &= \sum_{t \geq 0} \gamma^t\, P(s_t = s) \\
&= P(s_0 = s) + \gamma\, P(s_1 = s) + \cdots
\end{aligned}
$$

They are not normalized, as in the TRPO paper: their sum is the walk's discounted length, $\sum_s \rho_\pi(s) = \mathbb{E}\big[\sum_t \gamma^t\big]$ over the steps the walk lasts, at most $\frac{1}{1 - \gamma} = 20$. The random walk dies young, $\sum_s \rho = 6.03$. At $T = 1$ the walker lives longer, $15.68$, and spends most of it in the row above the cliff. At $T = 3$ it wanders for 96 steps on average before it reaches G, and its footprints add up to $19.30$, close to the limit. In the first picture, shade by footprints and press Play: one walk leaves footprints weighted by $\gamma^t$, and averaged over all walks they are $\rho_\pi$.

Footprints obey a Bellman equation of their own, run forwards: the time at $s'$ is the start's share plus the discounted time flowing in from the cells that lead there, $\rho_\pi(s') = P(s_0 = s') + \gamma \sum_{s, a} \rho_\pi(s)\, \pi(a \mid s)\, P(s' \mid s, a)$. It is linear too, and the pictures solve it exactly.

<a id="return-from-footprints"></a>
**Return from footprints:** the expected return is the reward expected in each cell, counted as often as the walker is there,

$$
\eta(\pi) = \sum_s \rho_\pi(s) \sum_a \pi(a \mid s)\, r(s, a)
$$

Sort the terms $\gamma^t r(s_t, a_t)$ of the return by the cell $s_t$ they are earned in: cell $s$ is reached at step $t$ with probability $P(s_t = s)$ and then pays $\sum_a \pi(a \mid s)\, r(s, a)$ on average, and summing $\gamma^t P(s_t = s)$ over $t$ gives $\rho_\pi(s)$. Check it on the pictures. At $T = 1$ the walker practically never falls (its chance is below $10^{-30}$), every step costs 1, and $\eta = -\sum_s \rho_\pi(s) = -15.68$. The random walk pays $1$ per step and $99$ more for a fall: $\eta = -6.03 - 99 \times 0.735 = -78.81$, where $0.735 = \sum_s \rho(s)\, \pi(\text{the move into the cliff} \mid s)$ is its discounted chance of falling. The falls cost $72.78$ of the $78.81$.

### Where it is used

- [Trust Region Policy Optimization](../../papers/trust-region-policy-optimization/index.md): the setup is this note's objects on this cliff world. Its first identity, the performance difference $\eta(\tilde\pi) = \eta(\pi) + \sum_s \rho_{\tilde\pi}(s) \sum_a \tilde\pi(a \mid s)\, A_\pi(s, a)$, is the return from footprints with the reward replaced by the old habit's advantage. Its surrogate $L_\pi(\tilde\pi)$ uses the old footprints $\rho_\pi$ instead, and equals $\eta(\pi)$ at $\tilde\pi = \pi$ because advantages average to zero. Its bound uses $\varepsilon = \max_{s, a} |A_\pi(s, a)|$.
<!-- recovered:end -->

## Items to Recheck

- New note (23 November 2026), written for the TRPO reading; the author has not reviewed it. Status Draft, no tags.
- Notation follows the TRPO page: $\pi$, $\eta$, $\gamma$, $V_\pi$, $Q_\pi$, $A_\pi$, $\rho_\pi$ unnormalized, $\varepsilon = \max |A_\pi|$. The rewards are written $r(s, a)$ because the cliff charges the move into it; the paper writes $r(s)$. The paper's start distribution $\rho_0$ is "always S" here and is written $P(s_0 = s)$ to keep it apart from $\rho_\pi$.
- The cliff world is the shared one: 4 × 12, $\gamma = 0.95$, $-1$ a step, $-100$ and the end for the cliff. The habit here is my choice: softmax of $Q^*(s, a) / T$, $T \in \{\infty, 30, 10, 3, 1, 0.3, 0.1\}$, default $T = 1$. The TRPO page's own policies may differ.
- The sample cell b is row 2, column 5 in the spec's 0-indexed rows and columns (top-left is row 0, column 0; the cliff is row 3), the row just above the cliff, over its middle. Counting from 1, as the movable picture does when it names a clicked cell, that is row 3, column 6.
- Every number comes from `math-zen/tools/figures/markov-decision-processes.py`, which prints them (exact linear solves; value iteration for $Q^*$). The routes: edge 13 steps $-9.7332 = \eta^*$, top 17 steps $-11.6376$, fall $-92.20$. $T = 1$: $\eta = -15.679$, $\varepsilon = 96.209$ at row 2, column 10 (0-indexed: the cell above the cliff's last square), moving down. Random: $\eta = -78.814$, $\sum\rho = 6.029$, discounted fall $0.7352$.
- Pictures: `walker.svg` with the movable `walker.js` (temperature slider, shade by $V$ or $\rho$, a click lists $\pi$, $Q$, $A$ of a cell's four moves, Play sends the walker on one seeded walk with footprints weighted by $\gamma^t$); static `routes.svg`, `bellman.svg`, `advantage.svg`, `rho-random.svg`, `rho-habit.svg`.
- Added beyond the author's preliminaries (archive `rl-paper.md`, lines 9 to 40, which define $\rho_\pi$ and use $A_\pi$): the Bellman equations, the zero-mean advantage with its balance picture, the return-from-footprints identity, and the V/Q/A table.
- The walker's footprints in the movable picture share the Walker colour with the TRPO opening; the cliff is plot-red, so footprints and cliff are both reddish. The review of 23 November 2026 added a light plot-red diagonal hatch to the cliff cells (in every board picture and in `walker.js`) so that they read apart.
