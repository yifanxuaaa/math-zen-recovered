---
id: series-understanding-policy-optimization
page_role: series
series_kind: reading-path
primary_topic: reinforcement-learning
---

# Mathematics Behind Policy Optimization

Build the background used by the TRPO and PPO readings: the optimization tools, then the reinforcement-learning ideas, then the two papers.

The sequence is a teaching order. Every linked page is still a draft.

## Reading Order

1. [Gradient and Level Curves](../../notes/gradient/index.md) — Understand gradients and level curves.
2. [Taylor Series](../../notes/taylor-series/index.md) — Review the approximation idea and its assumptions.
3. [Quadratic Forms and Positive Definiteness](../../notes/quadratic-forms/index.md) — Understand the quadratic model.
4. [Steepest Descent](../../notes/steepest-descent/index.md) — Study the search direction and step-size derivation.
5. [Conjugate Directions](../../notes/conjugate-directions/index.md) — Understand conjugacy.
6. [Conjugate Gradient](../../notes/conjugate-gradient/index.md) — Follow the iterative method.
7. [Kullback–Leibler Divergence](../../notes/kl-divergence/index.md) — Review the divergence definition.
8. [Lagrange Multipliers](../../notes/lagrange-multipliers/index.md) — Review constrained optimization.
9. [Markov Decision Processes, Values and Advantages](../../notes/markov-decision-processes/index.md) — Returns, values, advantages and where a walker spends its time.
10. [Policy Gradients and Advantage Estimation](../../notes/policy-gradients-and-advantage-estimation/index.md) — Push the moves that went well; baselines, TD residuals and GAE.
11. [Total Variation and Pinsker's Inequality](../../notes/total-variation-and-pinsker/index.md) — How different two policies' choices are, and the bound by KL.
12. [Fisher Information](../../notes/fisher-information/index.md) — The curvature of the KL divergence.
13. [Natural Gradient](../../notes/natural-gradient/index.md) — Steepest ascent inside a KL ball.
14. [Trust Region Policy Optimization](../../papers/trust-region-policy-optimization/index.md) — Connect the tools to the policy update and improvement bound.
15. [Proximal Policy Optimization Algorithms](../../papers/proximal-policy-optimization/index.md) — The same idea with a clipped ratio and first-order steps.

## Questions to Follow

- What changes between the models or methods?
- Which assumptions does each derivation need?
- Which steps are approximations or empirical observations?

## Topic

[Reinforcement Learning](../../topics/reinforcement-learning/index.md)
