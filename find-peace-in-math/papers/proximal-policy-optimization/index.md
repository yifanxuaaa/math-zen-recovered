---
id: "paper-proximal-policy-optimization"
type: "paper"
title: "Proximal Policy Optimization Algorithms"
primary_topic: "reinforcement-learning"
status: "draft"
review_status: "unreviewed"
origin: "new"
paper_url: "https://arxiv.org/abs/1707.06347"
paper_authors: ["John Schulman", "Filip Wolski", "Prafulla Dhariwal", "Alec Radford", "Oleg Klimov"]
---

# Proximal Policy Optimization Algorithms

> TRPO's careful update without its machinery. The objective stops rewarding a change once an action has become a little more or a little less likely than when the data was collected, so plain first-order steps are safe, and each batch of experience can be reused for several epochs of minibatch updates.

## Prerequisites

- [Trust Region Policy Optimization](../trust-region-policy-optimization/index.md)
- [Policy Gradients and Advantage Estimation](../../notes/policy-gradients-and-advantage-estimation/index.md)
- [Markov Decision Processes, Values and Advantages](../../notes/markov-decision-processes/index.md)
- [Kullback–Leibler Divergence](../../notes/kl-divergence/index.md)
- [Small Batches and Large Batches](../../notes/batch-size/index.md)

## Writing

<!-- recovered:start -->
### What it does

The field is the one from [Trust Region Policy Optimization](../trust-region-policy-optimization/index.md#what-it-does): a start, a goal and a cliff between them. The Walker knows the long way round, and after each round of ten walks the Mapmaker draws a map of which steps looked better than usual, clear where the Walker often goes and foggy where it rarely goes.

Ten walks take time, and on the TRPO page the Walker reads its map once and throws it away. A learner would rather practise: go over the same ten walks again and again, reworking the habits a little on each pass. But the map never changes while the habits do. A step that looked good in the fog looks just as good on every pass, so every pass makes it a little more likely.

![The cliff field with the Walker and the Mapmaker above it, after ten passes over the same ten walks. Orange footprints, no leash: the next walks step down from the top row into the fog and 8 of 10 fall off the cliff. Blue footprints, the leash: all 10 next walks reach the goal along the top. Below, the score after each pass: both rise from −17.38 to −15.64 after the first; without the leash it then crashes to −37.85, with it it stays at −15.53.](assets/leash.svg)

Press Play: two acts on the same habits and the same ten walks, ten passes each, then ten new walks; at the end sixteen rounds of the leash are fast-forwarded.

- **No leash** follows the map on every pass. The first pass helps, from −17.38 to −15.64; by the tenth the score has crashed to −37.85. Stepping down from the top row into the fog, tried once in the ten walks, has become 56 times as likely, and 8 of the next 10 walks fall: the crash of the TRPO page's Bold, now from reading one map too often rather than from one big jump.
- **Leash** puts each habit on a short leash. Once a step has become 20% more likely than when the walks were taken (or 20% less, for a step the map dislikes), the map stops pushing it: its bar hits the line and turns grey. A bar can still drift past the line, up to 1.8 times on the way, as the other steps in its square change, but nothing runs away: the score stays near −15.5 and all 10 next walks reach the goal. Over sixteen rounds it rises to −13.11, never falling by more than 0.02.

These first walks are not the TRPO page's: from those, even the leash ends slightly worse, at −17.53. The opening uses a set where both stories happen, as they do in 11 sets of 100. Over 100 sets, ten passes without the leash end worse than the start in about half and crash, more than 8 worse, in about a quarter; with the leash they end better in about four in five, and more than 1 worse in only 2.

The leash is PPO. TRPO's Careful, from the same first walks, reaches about the same score in sixteen rounds, −12.74, but each of its updates needed conjugate gradient and a line search, and used the walks once.

**What was new.** TRPO used each batch once; several gradient steps on one batch were, in the paper's words, "not well-justified", and often ruined the policy. PPO's clipped ratio makes them safe: ordinary minibatch steps with Adam, a few lines of change to a policy gradient program, and room for one network to serve the policy and the value. It beat TRPO, A2C and the cross-entropy method on almost all of seven simulated robots, and on Atari had the best average reward over training in 30 of 49 games.

### What I think

*This section is the author's own take, and it is still to be written. Only the author writes it.*

### The method

<a id="setup"></a>
**Setup:** the [Markov decision process](../../notes/markov-decision-processes/index.md) and the objects of the [TRPO page](../trust-region-policy-optimization/index.md#setup), with the [advantage](../../notes/markov-decision-processes/index.md#advantage) $A = Q - V$. A batch is a list of time steps $t$ (the TRPO page numbered them $n$ and called their count $N$; here $N$ counts actors), each with $s_t$, $a_t$, a reward and an advantage estimate $\hat A_t$, and $\hat{\mathbb{E}}_t[\dots]$ is the average over them. The paper's $r_t$ is the probability ratio, so on this page **the reward at step $t$ is written $R_t$**. On the TRPO page $\epsilon$ was $\max_{s,a} \lvert A_\pi(s, a) \rvert$ and $\delta$ the trust-region radius; here $\epsilon$ is the clip and $\delta_t$, always with its subscript, a TD residual.

<a id="from-trpo"></a>
**From TRPO to PPO:** PPO keeps the [surrogate](../trust-region-policy-optimization/index.md#surrogate) in its [sampled form](../trust-region-policy-optimization/index.md#sample), with its importance ratios, and the aim of small changes. What enforced the smallness goes.

| TRPO, removed | PPO, added |
| --- | --- |
| a hard limit on the mean KL ([trust region](../trust-region-policy-optimization/index.md#trust-region-problem)) | a clip on the ratio, inside the objective |
| Fisher–vector products, conjugate gradient ([Solve](../trust-region-policy-optimization/index.md#solve)) | the plain [gradient](../../notes/gradient/index.md), by backpropagation |
| scaling onto the ellipse, line search ([Step](../trust-region-policy-optimization/index.md#step)) | [Adam](../adam/index.md#algorithm) with a fixed step size |
| one update per batch ([Algorithm](../trust-region-policy-optimization/index.md#algorithm)) | $K$ epochs in [minibatches](../../notes/batch-size/index.md) of $M$ steps |
| second-order cost per update | one minibatch gradient per step |
| separate policy and value networks | optionally one network, with one loss for policy, value and entropy |

<a id="clipped-objective"></a>
**Clipped objective:** the probability ratio

$$
r_t(\theta) = \frac{\pi_\theta(a_t \mid s_t)}{\pi_{\theta_{\text{old}}}(a_t \mid s_t)}, \qquad r_t(\theta_{\text{old}}) = 1
$$

says how many times more likely the trained policy makes the action that was taken. TRPO's sampled surrogate $\hat L$ is, in the paper's name, $L^{\text{CPI}}(\theta) = \hat{\mathbb{E}}_t[r_t(\theta)\, \hat A_t]$, after conservative policy iteration (Kakade and Langford, 2002); maximized with no limit it leads, in the paper's words, to "an excessively large policy update". PPO maximizes

$$
L^{\text{CLIP}}(\theta) = \hat{\mathbb{E}}_t\Big[\min\big(r_t(\theta)\, \hat A_t,\; \mathrm{clip}(r_t(\theta), 1 - \epsilon, 1 + \epsilon)\, \hat A_t\big)\Big]
$$

where $\mathrm{clip}(x, a, b)$ moves $x$ into $[a, b]$; the paper suggests $\epsilon = 0.2$. For a good action, $\hat A_t > 0$, a term is $\min(r_t, 1 + \epsilon)\, \hat A_t$: it grows as the action becomes more likely, up to $r_t = 1 + \epsilon$, and is flat after. For a bad action it is $\max(r_t, 1 - \epsilon)\, \hat A_t$: it grows as the action becomes less likely, down to $1 - \epsilon$, and is flat below. The flat part is the leash.

![The paper's Figure 1: one term of the objective against the ratio r from 0 to 2, epsilon = 0.2. Left, A-hat > 0: the clipped term follows the rising dashed line r times A-hat up to r = 1.2 and is flat, hatched, beyond. Right, A-hat < 0: it is flat below r = 0.8 and follows the falling line above. The lines meet at r = 1 with the same slope.](assets/clip.svg)

Press Play, or drag the dot: an arrow under each axis shows which way gradient ascent pushes $r$, or "no push".

<a id="kl-penalty"></a>
**KL penalty:** the paper's second variant keeps the shape of TRPO's theory, the surrogate minus a [KL divergence](../../notes/kl-divergence/index.md#what-it-measures) penalty, with the mean KL and an adaptive weight:

$$
L^{\text{KLPEN}}(\theta) = \hat{\mathbb{E}}_t\Big[r_t(\theta)\, \hat A_t - \beta\, D_{\mathrm{KL}}\big(\pi_{\theta_{\text{old}}}(\cdot \mid s_t) \,\Vert\, \pi_\theta(\cdot \mid s_t)\big)\Big]
$$

After each update, measure the mean KL $d$: if $d < d_{\text{targ}} / 1.5$, halve $\beta$; if $d > 1.5\, d_{\text{targ}}$, double it (the 1.5 and 2 are chosen by hand; the method is not very sensitive to them). Table 1 of the paper compares the variants on seven MuJoCo robots, a million steps and three seeds each, with the last 100 episodes scored so that a random policy gets 0 and the best result 1:

| Objective | Setting | Average normalized score |
| --- | --- | --- |
| No clipping or penalty, $L^{\text{CPI}}$ | | $-0.39$ |
| Clipping | $\epsilon = 0.1$, $0.2$, $0.3$ | $0.76$, $0.82$, $0.70$ |
| Adaptive KL | $d_{\text{targ}} = 0.003$, $0.01$, $0.03$ | $0.68$, $0.74$, $0.71$ |
| Fixed KL | $\beta = 0.3$, $1$, $3$, $10$ | $0.62$, $0.71$, $0.72$, $0.69$ |

The unclipped surrogate is negative because on one robot, the half cheetah, it ends far below a random policy. Clipping with $\epsilon = 0.2$ is best; the penalty stays as a baseline.

<a id="full-loss"></a>
**Full loss:** if the policy and the learned value $V$ share one network, one objective trains both:

$$
L^{\text{CLIP+VF+S}}(\theta) = \hat{\mathbb{E}}_t\Big[L^{\text{CLIP}}_t(\theta) - c_1 L^{\text{VF}}_t(\theta) + c_2\, S[\pi_\theta](s_t)\Big]
$$

with $L^{\text{CLIP}}_t$ the term of step $t$, $L^{\text{VF}}_t = (V_\theta(s_t) - V^{\text{targ}}_t)^2$ the value's squared error, and $S$ the policy's entropy, a bonus for exploring. The advantages are [generalized advantage estimates](../../notes/policy-gradients-and-advantage-estimation/index.md#gae), truncated to the $T$ steps an actor collected, built from [TD residuals](../../notes/policy-gradients-and-advantage-estimation/index.md#td-residual):

$$
\begin{gathered}
\hat A_t = \delta_t + (\gamma\lambda)\, \delta_{t+1} + \dots + (\gamma\lambda)^{T-t-1}\, \delta_{T-1}, \\
\delta_t = R_t + \gamma V(s_{t+1}) - V(s_t)
\end{gathered}
$$

The paper uses $\gamma = 0.99$, $\lambda = 0.95$; on MuJoCo two networks and no entropy bonus, on Atari one network with $c_1 = 1$, $c_2 = 0.01$.

<a id="algorithm"></a>
**Algorithm:** PPO, actor-critic style (the paper's Algorithm 1). Start from any $\theta$; for each iteration:

> 1. **Sample.** Set $\theta_{\text{old}} = \theta$. Each of $N$ actors runs $\pi_{\theta_{\text{old}}}$ for $T$ steps.
> 2. **Advantages.** Compute $\hat A_1, \dots, \hat A_T$ for each actor by truncated GAE.
> 3. **Objective.** Build $L^{\text{CLIP+VF+S}}$ on the $NT$ steps; every ratio compares with the fixed $\pi_{\theta_{\text{old}}}$.
> 4. **Epochs.** $K$ times: shuffle the $NT$ steps into minibatches of $M \leq NT$, and take one Adam step on each.
> 5. **Repeat** with the new $\theta$.

The paper's settings: on MuJoCo (Table 3) $T = 2048$, step size $3 \times 10^{-4}$, $K = 10$, $M = 64$, $\epsilon = 0.2$; on Atari (Table 5) $N = 8$, $T = 128$, $K = 3$, $M = 32 \times 8$, step size $2.5 \times 10^{-4}$ and $\epsilon = 0.1$, both shrunk linearly to 0 over training. An Atari batch of $NT = 1024$ steps then gets $K \cdot NT / M = 12$ Adam steps, where vanilla policy gradient takes one.

<a id="comparison"></a>
**Comparison:** $\alpha$ is a step size, as in [TRPO's comparison](../trust-region-policy-optimization/index.md#comparison).

| | Policy gradient | TRPO | PPO, KL penalty | PPO, clip |
| --- | --- | --- | --- | --- |
| Objective | $\hat{\mathbb{E}}_t[\log \pi_\theta(a_t \mid s_t)\, \hat A_t]$ | $L^{\text{CPI}}$ | $L^{\text{KLPEN}}$ | $L^{\text{CLIP}}$ |
| Closeness | step size $\alpha$ in parameters | mean KL $\leq \delta$, checked | $\beta$ adapted towards $d_{\text{targ}}$ | ratio clipped to $[1 - \epsilon, 1 + \epsilon]$ |
| Updates per batch, cost | one gradient step | one step: gradient, conjugate gradient's Fisher–vector products, line search | $K \cdot NT/M$ minibatch Adam steps | $K \cdot NT/M$ minibatch Adam steps |
| Shared network, dropout | yes | hard to fit | yes | yes |
| Guarantee | improves for a small enough $\alpha$ | the theory's [Algorithm 1](../trust-region-policy-optimization/index.md#monotonic-improvement) never lowers $\eta$; TRPO approximates it | none | none |
| Goes wrong | several steps on one batch ruin the policy | complex; one update per batch | the KL now and then far from $d_{\text{targ}}$ | bounds neither the KL nor the ratio |

### Why it works

PPO has no theorem. The paper gives two reasons for the clipped objective, both visible in the [clip picture](#clipped-objective): it never promises more than TRPO's surrogate, and it gives no reason to push an action past the clip.

> <a id="pessimistic"></a>
> **Pessimistic bound:** for every $\theta$, $L^{\text{CLIP}}(\theta) \leq L^{\text{CPI}}(\theta)$, and near $\theta_{\text{old}}$ the two are equal, with the same value and gradient.

**Idea.** Each term of $L^{\text{CLIP}}$ is the smaller of the unclipped term and one other number, so it is never above the unclipped term; near $r = 1$ the clip does nothing.

Averaging keeps the inequality. At $\theta_{\text{old}}$ every $r_t = 1$ lies strictly inside the band, and the ratios move continuously with $\theta$, so near $\theta_{\text{old}}$ no clip is active and the two objectives coincide. With $\nabla_\theta r_t = r_t \nabla_\theta \log \pi_\theta(a_t \mid s_t)$ and $r_t = 1$, their gradient there is

$$
\nabla_\theta L^{\text{CLIP}}(\theta_{\text{old}}) = \hat{\mathbb{E}}_t\big[\nabla_\theta \log \pi_\theta(a_t \mid s_t)\, \hat A_t\big]_{\theta_{\text{old}}}
$$

the ordinary [policy gradient](../../notes/policy-gradients-and-advantage-estimation/index.md#policy-gradient), TRPO's $g$ ([Approximate](../trust-region-policy-optimization/index.md#approximate)).

**So.** The first step on a batch is a policy gradient step, and $L^{\text{CLIP}}$ is exact to first order wherever [TRPO's surrogate](../trust-region-policy-optimization/index.md#surrogate) is. Farther away it is pessimistic: gains from pushing a ratio past the clip are not counted. In the paper's Figure 2, on the Hopper robot's first update, $L^{\text{CLIP}}$ peaks where the new policy is about $0.02$ in KL from the old, while $L^{\text{CPI}}$ keeps rising.

> <a id="no-incentive"></a>
> **No incentive beyond the clip:** a term whose ratio has passed the clip in the direction its advantage favours, $r_t > 1 + \epsilon$ with $\hat A_t > 0$ or $r_t < 1 - \epsilon$ with $\hat A_t < 0$, has gradient zero. A term whose ratio has moved the other way is not clipped.

**Idea.** Past the edge in the helpful direction the minimum picks the clipped term, $(1 \pm \epsilon)\, \hat A_t$, a constant. In the harmful direction the unclipped term is the smaller one, so its full slope stays and pulls the ratio back.

The six cases for one term, with $r = r_t(\theta)$:

| $\hat A_t$ | $r$ | The min picks | Gradient of the term |
| --- | --- | --- | --- |
| $> 0$ | below $1 - \epsilon$ | $r \hat A_t$ | $\hat A_t \nabla_\theta r$: back up |
| $> 0$ | in the band | either, equal | $\hat A_t \nabla_\theta r$: up |
| $> 0$ | above $1 + \epsilon$ | $(1 + \epsilon) \hat A_t$ | $0$ |
| $< 0$ | below $1 - \epsilon$ | $(1 - \epsilon) \hat A_t$ | $0$ |
| $< 0$ | in the band | either, equal | $\hat A_t \nabla_\theta r$: down |
| $< 0$ | above $1 + \epsilon$ | $r \hat A_t$ | $\hat A_t \nabla_\theta r$: back down |

"Up" means the action becomes more likely. The zero rows are the hatched flat parts of the [clip picture](#clipped-objective) and the grey bars of the [opening](#what-it-does).

**So.** A sampled action's own term stops pushing it once its probability is a fraction $\epsilon$ from the old one, and pulls it back if it went the wrong way: the map is followed only as far as the old walks can vouch for it. That is what makes many epochs on one batch safe in practice.

<a id="what-is-lost"></a>
**What is lost:** TRPO's theory ends in a lower bound on the true return, from the [policy improvement bound](../trust-region-policy-optimization/index.md#policy-improvement-bound), whose maximization [never lowers $\eta$](../trust-region-policy-optimization/index.md#monotonic-improvement). $L^{\text{CLIP}}$ is a lower bound on the surrogate, not on $\eta$, and has no divergence term, so the chain does not carry over. The clip removes a term's own push, but nothing bounds how far the policy moves: other terms that share parameters keep pushing, and states outside the batch are not watched at all.

### Problems and limitations

The ideal case is the opening's promise: many epochs on each batch, and a score that keeps rising. The picture runs 30 iterations on the cliff from the opening's start and walks, every return computed exactly: PPO with the clip, the same updates without it, and TRPO ($\delta = 0.01$). Here and in the opening the policy is a table of softmax weights, and each PPO iteration takes $K = 10$ epochs with $\epsilon = 0.2$, the paper's MuJoCo values, but each epoch is one plain gradient step of size $\alpha = 3$ on the whole batch of ten walks instead of Adam on minibatches, so that every number can be followed.

![Thirty iterations on the cliff for PPO with the clip, without it, and TRPO. Top: the exact return; with the clip it rises from −17.38 to −12.44, like TRPO's −12.10; without it, it crashes to −37.85 after the first update and recovers later. Second: the mean KL of each update, log scale: up to 0.013 with the clip, above TRPO's delta of 0.01, and 1.9 without. Third: the share of ratios outside 0.8 to 1.2, up to 8% with the clip and 52% without. Bottom: iteration 1's lowest and highest ratio after each epoch, ending at 0.016 and 1.60 with the clip and at 0.010 and 56 without.](assets/run.svg)

Press Play: the first iteration's epochs unfold, then the 30 iterations. With the clip the return dips only 3 times, by $0.02$ at most; TRPO's every KL is at most $0.0069$. Without the clip the first update (mean KL $0.32$, ratios up to $56$) crashes the return to $-37.85$, and later updates reach KL $1.9$ and ratios of $142$. On this set of walks it later recovers and even ends a little higher, at $-11.97$: the cost of no clip is the crash on the way, and that nothing bounds it.

What to try, with the two sliders:

- **$K = 1$.** One vanilla step per batch: with and without the clip are the same.
- **$K = 100$.** The clip lets things drift further: KL up to $0.044$, ratios up to $8.3$, one drop of $2.60$. Without it the return falls to $-45.64$ and stays stuck at $-20.00$.

**Clipping bounds neither the KL nor the ratio.** A clipped term has gradient zero, but its ratio still moves: a step $\Delta\theta$ along the other terms' gradients changes a clipped action's log-probability by about $\nabla_\theta \log \pi_\theta(a_t \mid s_t)^\top \Delta\theta$, zero only if the two are orthogonal. On the cliff two visits to the same square share its parameters; in a network every state shares them. A step from inside the band can also jump past its edge before the clip notices; in the run the very first step takes a ratio to $1.21$. At the defaults up to 8% of the ratios end outside the band, from $0.016$ to $1.73$, and the mean KL reaches $0.013$, above TRPO's $\delta$. Engstrom et al. (2020), "Implementation Matters in Deep Policy Gradients: A Case Study on PPO and TRPO", saw the same on a humanoid robot: PPO's ratios left the band, though its KL stayed moderate. The paper allows the KL penalty on top of the clip.

**Results depend on implementation details.** The same study found that choices in the reference code that are not part of the algorithm (clipping the value loss, scaling and clipping rewards, normalizing observations, orthogonal initialization, annealing Adam's step size) account for most of PPO's gain in reward over TRPO. Ilyas et al. (2020), "A Closer Look at Deep Policy Gradients", found that the surrogate does not match the true reward landscape.

**Still on-policy.** The ratio compares with the policy that collected the batch, so after $K$ epochs the batch is thrown away; the paper's 3D humanoids train for 50 to 100 million steps.

**A new knob.** $\epsilon$ is set by hand (Table 1 drops from $0.82$ to $0.70$ between $0.2$ and $0.3$), though like TRPO's $\delta$ it is measured in the policy's choices, not in parameters.

**What came next.** PPO is the reinforcement learning step of InstructGPT (Ouyang et al., 2022, "Training language models to follow instructions with human feedback"), which fine-tunes GPT-3 against a reward model learned from human rankings. A per-token KL penalty from the supervised model is added to the reward there: [the KL penalty](#kl-penalty) comes back, to keep a language model from over-optimizing an imperfect reward.
<!-- recovered:end -->

## Items to Recheck

- New page (23 November 2026); the author's archive has no PPO notes, and the author has not reviewed it. Status Draft, no tags. "What I think" is a placeholder for the author (rule 3).
- The numbers beside the pictures and in their alt texts come from the figures' report (`scratchpad/ppo/numbers.md`), computed by `assets/gridworld.js` and reproduced by `tools/figures/ppo.py` (`--check`, `--sweep`).
- The simplification: the opening and the run take $K = 10$ epochs of plain full-batch gradient ascent with step $\alpha = 3$ on each batch of ten walks, $\epsilon = 0.2$, a tabular softmax policy; the paper uses Adam on minibatches. $K$ and $\epsilon$ are the paper's MuJoCo values; $\alpha = 3$ is a tenth of the TRPO page's vanilla step. The page says this once, at the run.
- Seed choice: the opening and the run use seed 34, not the TRPO page's seed 92, because at these settings seed 92 makes even the clipped update slightly worse ($-17.38 \to -17.53$). Seed 34 is one of 11 in 100 where both stories happen at once; the page gives the sweep (no leash worse in 49 of 100, more than 8 worse in 23; leash better in 79, more than 1 worse in 2) so the opening is not read as typical. TRPO's Careful on seed 34 reaches $-12.74$, the leash $-13.11$ (over 100 seeds: means $-12.64$ and $-13.27$).
- The run's commentary used to say the first no-clip update had KL 1.9 and ratios up to 142; those are the run's maxima (the second update, from the crashed policy, has KL 1.90). The first update has mean KL 0.32 and ratios up to 55.6 (`ppo.run('noclip', 30)`, and "Mean KL of the round-1 update" in the figures' report); the page now says so.
- The leash's bars overshoot 1.2 (up to 1.8 times on the way, 1.6 at the end), because one plain step can jump past the line and the other moves in a square drag a ratio along; the opening says so.
- The run's no-clip curve recovers on seed 34 and ends at $-11.97$, a little above the clip's $-12.44$; the page says the cost is the crash, not the last value.
- Notation: the reward is $R_t$ because the paper's $r_t$ is the ratio (the TRPO page and the MDP note write $r$); $\epsilon$ is the clip here and $\max \lvert A \rvert$ on the TRPO page; $\delta_t$ is the TD residual here and $\delta$ the radius there. The KL is written $D_{\mathrm{KL}}(\pi_{\theta_{\text{old}}} \Vert \pi_\theta)$ as on the TRPO page; the paper writes $\mathrm{KL}[\pi_{\theta_{\text{old}}}, \pi_\theta]$.
- The paper's eqs. (10) and (11) print the last exponents as $T - t + 1$; the sums telescope only with $T - t - 1$ (the last residual is $\delta_{T-1}$), which the page uses. Please confirm.
- From the paper (arXiv 1707.06347v2): $L^{\text{CPI}}$ and CPI (eq. 6); $L^{\text{CLIP}}$ and "say, $\epsilon = 0.2$" (eq. 7); equal to first order at $r = 1$, a lower bound on the unclipped objective, Figure 1 (Section 3); Figure 2, KL about 0.02 on Hopper-v1's first update; $L^{\text{KLPEN}}$, 1.5 and 2, "not very sensitive", first $\beta$ unimportant (Section 4, eq. 8); $L^{\text{CLIP+VF+S}}$, $L^{\text{VF}}$, entropy, eqs. (10) to (12), Algorithm 1, Adam (Section 5); Table 1 with its protocol (7 environments, 1M steps, 3 seeds, 21 runs, last 100 episodes, normalized, half cheetah, $\beta$ initialized at 1) and no parameter sharing or entropy on MuJoCo (Section 6.1); "almost all" of the seven MuJoCo tasks against TRPO, CEM, A2C, A2C with trust region and adaptive vanilla PG (Section 6.2); humanoids to 50M and 100M steps (Figure 4); Atari, 30 of 49 games on reward over all of training (Table 2: A2C 1, ACER 18; on the last 100 episodes PPO 19, ACER 28, A2C 1, one tie); Tables 3 and 5. "Not well-justified" (Section 2.1) and "an excessively large policy update" (Section 3) are quoted.
- Derived, not stated in the paper: 12 Adam steps per Atari batch ($3 \cdot 8 \cdot 128 / 256$); Table 3 names no number of actors, so no MuJoCo count is given. "Near $\theta_{\text{old}}$ the two are equal" is stronger than the paper's "to first order" and holds because $\epsilon > 0$.
- The algorithm box sets $\theta_{\text{old}} = \theta$ at the start of an iteration; the paper's box does it at the end. The paper does not say what $V^{\text{targ}}_t$ is, and the page does not either.
- Later literature, checked against the papers (23 November 2026): Engstrom et al., ICLR 2020, arXiv 2005.12729, the code-level optimizations (Section 3) and the ratios leaving the band with moderate KL on Humanoid-v2 (Section 4, Figure 2); Ilyas et al., ICLR 2020, arXiv 1811.02553 (abstract); Ouyang et al. 2022, arXiv 2203.02155, PPO with a per-token KL penalty from the SFT model (Section 3.5).
- The comparison table's "Goes wrong" paraphrases the paper: Section 2.1 for policy gradient ("destructively large policy updates") and Section 4 for the KL penalty ("occasionally", "rare", "$\beta$ quickly adjusts"). "Bounds neither the KL nor the ratio" is from the later literature and the run.
- The TRPO page's PPO row and "What came next" write the clip as $\epsilon_{\text{clip}}$ and the index as $n$; this page writes $\epsilon$ and $t$. Not changed there.
- Fresh-reader review (23 November 2026), changes: shortened the opening (Play paragraph, bullets, the seeds paragraph and "What was new"), the three alt texts, the clip picture's instructions and the run's commentary, which repeated the numbers of the alt text and of "Clipping bounds neither..."; removed the Symbols table (each symbol is defined where it is used; the TRPO-to-PPO notation note stays in Setup); moved the $\Delta \log \pi$ formula inline; dropped the A3C remark under the GAE formula (it is in the note) and the robots' million steps under "Still on-policy". Kept every statement on seeds, on the plain-gradient simplification, on the no-clip run recovering, and on clipping bounding neither the KL nor the ratio. Fixed: the "Clipping bounds neither..." paragraph had been swallowed into the last "What to try" bullet (missing blank line); the comparison table's TRPO "Algorithm 1" (TRPO's idealized algorithm, not this page's) now links to TRPO's `#monotonic-improvement`, and its lowercase $k$ (CG iterations, next to PPO's $K$ epochs) is spelled out; Setup says that $N$ counted the batch on the TRPO page and counts actors here, and that $L^{\text{CPI}}$ is TRPO's $\hat L$. Length against the TRPO page: the Writing section went from 43% to 38% of its characters (23,047 to 20,296, against 53,423), the rendered article text from 42% to 38% (21,664 to 19,602 characters, against 51,585). A third would need a structural cut, left to the author: the comparison matrix overlaps the TRPO-to-PPO table (closeness, cost, shared networks), and the paper's MuJoCo and Atari settings under the algorithm and Table 1's protocol could go to a footnote.
- Figures, same review: in `leash.js` the "no leash" name no longer sits on its own line after the crash, and "the cliff" has a halo so the grid line does not cut it; in `run.js` and `run.svg` the KL panel's "δ = 0.01" moved to the title line (the dots covered it), and the closing caption says "dipping below the iteration before in 3 of 30 iterations" (was "3 times of 30", "1 time of 30"); in `clip.js` and `clip.svg` the "flat" name of the right panel (Â < 0) sits under the flat part instead of on the zero line. Static SVGs regenerated with `tools/figures/ppo.py`; its numbers are unchanged.

## Topic

[Reinforcement Learning](../../topics/reinforcement-learning/index.md)
