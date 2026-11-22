# Find Peace in Math — Wiki and Topic Layout

Understand the mathematical ideas behind AI papers, one question at a time. Explain the motivation, reconstruct the derivation, state the assumptions, and record what remains unclear.

This document defines the wiki structure, its two types of knowledge notes, the topic taxonomy, and how reading series connect existing pages.

The recovered library contains **12 paper readings and 23 standalone notes**, organized through **6 topic indexes and 3 reading series**. Start at the [wiki home](README.md), or see the [recovery record](archive/README.md) for provenance and unfinished source headings. The recovered pages are drafts. Some link and template examples below describe pages still to be written, such as a standalone ELBO or reparameterization note.

## Wiki Structure

Each knowledge page has one canonical file and can be reached through several routes:

- **Topics** group pages by subject and provide starting points.
- **Paper reading notes** explain a specific paper and link to its mathematical prerequisites and related papers.
- **Standalone notes** explain a concept, proof, method, or experiment and can be reused by many paper pages.
- **Series** arrange existing paper pages and standalone notes into an explicit reading order.

Topics and series are navigation pages. The two knowledge-note types are `paper` and `note`. A page can appear in several topics or series without copying its content.

For example, a VAE paper page can link to a KL divergence note, an ELBO derivation note, and a related β-VAE paper page. Both paper pages can belong to a VAE reading series. The KL note can also be used by a TRPO paper page in a different series.

## Two Types of Knowledge Notes

| Type | What it is organized around | What it should contain |
| --- | --- | --- |
| `paper` — Paper reading note | One identifiable paper | Citation, the problem it addresses, its main idea, important derivations, assumptions, experiments, limitations, and relationships to other papers. |
| `note` — Standalone note | One question, concept, proof, method, or small experiment | Motivation, definitions, assumptions, an explanation or derivation, examples, and links to applications. |

A note can be advanced; `note` does not mean introductory material. A paper note can contain a detailed proof; extract that proof into a standalone note when it becomes useful beyond that paper.

For example:

- **Paper:** Auto-Encoding Variational Bayes — what the paper proposes and how its pieces fit together.
- **Note:** Why is the ELBO a lower bound? — a reusable derivation.
- **Note:** Why is KL divergence nonnegative? — a mathematical prerequisite.
- **Paper:** Understanding disentangling in β-VAE — how the objective and interpretation develop in this paper.

## Main Topics

| Topic | Core question | Scope |
| --- | --- | --- |
| Mathematics, Probability & Statistics | What mathematical tools do we need, and why do they work? | Linear algebra, calculus, probability, statistics, information theory, optimization, and numerical methods. |
| Machine Learning Foundations | How do we formulate and evaluate a learning problem? | Learning objectives, likelihood, estimation, loss functions, regularization, generalization, and evaluation. |
| Deep Learning Foundations | How do neural networks represent functions and learn? | Backpropagation, training methods, network components, and general neural architectures. |
| Generative Models | How do we learn a distribution and generate samples? | Autoregressive modeling, latent variables, variational inference, GANs, flows, and diffusion. |
| Language Models | How do we apply these ideas to language? | Embeddings, tokenization, language modeling, Transformers, pretraining, inference, and post-training. |
| Reinforcement Learning | How do we learn decisions from interaction and reward? | Sequential decisions, value functions, policy gradients, actor–critic methods, and policy optimization. |

## Directory Layout

```text
find-peace-in-math/
├── README.md                         # Wiki entry point
├── topic.md
├── topics/                           # Subject indexes; links and short introductions
│   ├── mathematics/index.md
│   ├── machine-learning/index.md
│   ├── deep-learning/index.md
│   ├── generative-models/index.md
│   ├── language-models/index.md
│   └── reinforcement-learning/index.md
├── papers/                           # Knowledge-note type: paper
│   ├── auto-encoding-variational-bayes/
│   │   ├── index.md
│   │   └── assets/
│   ├── understanding-disentangling-in-beta-vae/index.md
│   └── trust-region-policy-optimization/index.md
├── notes/                            # Knowledge-note type: note
│   ├── kl-divergence/
│   │   ├── index.md
│   │   └── assets/
│   ├── jensens-inequality/index.md
│   ├── change-of-variables/index.md
│   └── conjugate-gradient/index.md
├── series/                           # Ordered collections of links
│   ├── understanding-vae/index.md
│   ├── understanding-policy-optimization/index.md
│   └── from-word-vectors-to-attention/index.md
└── archive/
    ├── README.md                     # Recovery record
    ├── recovery-manifest.json        # Source files, page ranges, and hashes
    └── ai-study-note/                # Untouched original versioned files
```

The tree shows representative pages; the wiki home and topic indexes list the full recovered library. Use stable, descriptive slugs for folders. Store images next to the page that owns them. Topic subheadings follow the taxonomy below; they can remain sections of an index until there are enough pages to justify a separate index.

## 1. Mathematics, Probability & Statistics

Build reusable explanations of mathematical tools, independently of a particular model or paper.

- **Linear algebra:** vector spaces, inner products, projections, eigenvalues, eigendecomposition, SVD, quadratic forms, and positive definite matrices.
- **Calculus:** derivatives, gradients, Jacobians, Hessians, the chain rule, Taylor approximations, and change of variables.
- **Probability:** random variables, probability mass functions and densities, conditional probability, Bayes' rule, expectation, variance, covariance, and common distributions.
- **Statistics & Monte Carlo:** estimators, bias and variance, laws of large numbers, sampling, Monte Carlo estimation, and importance sampling.
- **Information theory:** entropy, cross-entropy, KL divergence, Jensen–Shannon divergence, and mutual information.
- **Optimization & numerical methods:** convexity, constrained optimization, Lagrange multipliers, iterative methods, conditioning, conjugate gradient, and Hessian–vector products.

Example questions: Why is the gradient the direction of steepest increase under a Euclidean norm? Why is KL divergence nonnegative? Why can conjugate gradient solve a symmetric positive definite linear system efficiently?

## 2. Machine Learning Foundations

Connect mathematical tools to the formulation of learning problems.

- **Learning problems & objectives:** supervised and unsupervised learning, prediction, empirical risk, and population risk.
- **Likelihood & Bayesian estimation:** maximum likelihood, maximum a posteriori estimation, priors, and posterior inference.
- **Loss functions:** squared error, cross-entropy, surrogate losses, and the connection between losses and probabilistic assumptions.
- **Regularization & generalization:** overfitting, underfitting, bias–variance tradeoffs, regularization, and data splits.
- **Evaluation:** metrics, calibration, baselines, distribution shift, and data leakage.

Example questions: Why does Gaussian observation noise lead to squared error? When does maximum likelihood lead to cross-entropy? What does a validation set tell us?

## 3. Deep Learning Foundations

Explain neural network components and training methods that can be reused across application domains.

- **Neural networks & backpropagation:** computational graphs, automatic differentiation, activations, and gradient flow.
- **Training:** initialization, SGD, momentum, AdaGrad, RMSProp, Adam, learning rate schedules, normalization, and dropout.
- **Convolutional & residual networks:** convolution, parameter sharing, receptive fields, residual connections, and spatial transformers.
- **Recurrent networks:** RNNs, LSTMs, sequence representations, and backpropagation through time.
- **Attention & Transformer components:** attention scores, scaling, masking, multi-head attention, positional representations, and Transformer blocks.

Example questions: What does Adam's bias correction correct? How does a residual connection change the gradient path? Why are attention scores scaled by the square root of the key dimension under the usual variance assumptions?

## 4. Generative Models

Study how models represent distributions, learn their parameters, and produce samples.

- **Autoregressive modeling:** probability factorization, ordering, conditional distributions, and masking, including MADE.
- **Latent variables & variational inference:** marginal likelihood, approximate posteriors, variational objectives, and the ELBO.
- **VAE:** reparameterization, reconstruction likelihood, prior matching, β-VAE, and representation learning.
- **GAN:** adversarial objectives, optimal discriminators, distribution matching, and training difficulties.
- **Normalizing flows:** invertible transformations, density change of variables, and Jacobian determinants.
- **Diffusion & score-based models:** forward and reverse processes, denoising objectives, score estimation, and sampling.

Example questions: Where does the ELBO come from? What gradient path does reparameterization enable? Why does a flow's likelihood contain a Jacobian determinant?

## 5. Language Models

Apply learning and generative modeling ideas to language, with attention to objectives, architecture, and inference.

- **Embeddings & tokenization:** Word2Vec, distributional representations, negative sampling, and tokenization choices.
- **Language modeling objectives:** causal language modeling, masked language modeling, and sequence-to-sequence learning.
- **Transformer language models:** encoder, decoder, and encoder–decoder architectures, including causal masking.
- **Pretraining:** training data, objectives, scaling, and connections between training loss and downstream behavior.
- **Decoding & inference:** greedy decoding, sampling, temperature, top-k, top-p, and KV caching.
- **Fine-tuning & preference optimization:** supervised fine-tuning, parameter-efficient adaptation, preference learning, DPO, and reinforcement learning applied to language models.

Example questions: What does next-token prediction optimize? How does temperature change a token distribution? What assumptions distinguish different preference optimization objectives?

## 6. Reinforcement Learning

Explain learning under sequential interaction, including the assumptions behind policy improvement claims.

- **MDPs, returns & value functions:** states, actions, transitions, rewards, discounting, trajectories, value functions, and advantages.
- **Bellman equations & value-based methods:** policy evaluation, policy iteration, value iteration, Q-learning, and DQN.
- **Policy gradients:** the score-function estimator, REINFORCE, baselines, and variance reduction.
- **Actor–critic:** value estimation, bootstrapping, advantage estimation, and generalized advantage estimation.
- **Constrained policy optimization:** trust regions, natural gradients, TRPO, PPO, theoretical bounds, and practical approximations.

Example questions: Why can a baseline reduce variance without changing the expected policy gradient? Why can changing a policy invalidate an estimate based on old trajectories? What does TRPO's improvement bound actually guarantee?

## Classification and Cross-Reference Rules

1. **One canonical location per page.** Paper reading notes live in `papers/`; standalone notes live in `notes/`. Topics and series link to them.
2. **One primary topic, with additional topic links where useful.** The primary topic describes the page's main question; it does not determine its storage path.
3. **Explain reusable mathematics once.** Paper notes link to the standalone explanation and explain how the paper uses it.
4. **Keep type, topic, difficulty, and features separate.** The types are `paper` and `note`; derivations and experiments are features either type may contain.
5. **Explain the relationship behind each link.** Say whether a page is a prerequisite, a background explanation, a comparison, an extension, or an application.
6. **State assumptions and approximations.** Distinguish exact identities, bounds, approximations, and empirical observations.
7. **Grow the layout with the writing.** Add an index or a main topic when there is enough material and a clear reading purpose.

| Boundary | Classification rule |
| --- | --- |
| Mathematics / Machine learning | A mathematical property belongs in mathematics; its use to formulate a learning objective belongs in machine learning. |
| Mathematics / Deep learning | A general numerical method belongs in mathematics; a neural network training algorithm belongs in deep learning. |
| Deep learning / Language models | A reusable network component belongs in deep learning; its role in a language model belongs in language models. |
| Generative models / Language models | General distribution modeling belongs in generative models; language-specific objectives and generation belong in language models. |
| Reinforcement learning / Language models | General policy optimization belongs in reinforcement learning; its application to language model post-training belongs in language models and links to the RL explanation. |

For example, conjugate gradient belongs in mathematics, the policy improvement bound belongs in reinforcement learning, and a TRPO explanation connects the two. Likewise, an ELBO derivation belongs in generative models and links to the required probability and KL notes.

## Wiki Links

Use standard Markdown links with paths relative to the page. This keeps notes usable in GitHub and Markdown readers without requiring a particular wiki application.

From `papers/auto-encoding-variational-bayes/index.md`, links would look like this:

```markdown
## Prerequisites

- [KL divergence](../../notes/kl-divergence/index.md): understand the
  divergence term and its nonnegativity.
- [The ELBO](../../notes/evidence-lower-bound/index.md): follow the
  general lower-bound derivation.

## Reparameterization

The paper uses a reparameterized estimator. See the
[reparameterization note](../../notes/reparameterization/index.md)
for the gradient argument.

## Related Papers

- [Understanding disentangling in β-VAE](../understanding-disentangling-in-beta-vae/index.md):
  compare its objective and interpretation with this paper.

## Reading Series

- [Understanding VAE](../../series/understanding-vae/index.md)
```

A paper can also link directly to a section of another paper note:

```markdown
[AEVB's reparameterization discussion](../auto-encoding-variational-bayes/index.md#reparameterization)
```

These snippets illustrate the linking conventions. The standalone ELBO and reparameterization pages are future extractions; their existing explanations remain in the recovered VAE reading. Create the destination page before adding a working link, and link only to a heading that exists. Keep headings used by incoming links stable, or update those links when renaming a heading. A missing prerequisite can remain a plain-text item in an open-questions list until its page is written.

### Backlinks

A standalone note should help readers find the papers that use it. Initially, maintain a short **Used in / Applications** section with links to those paper pages. Paper pages can similarly list papers that extend or compare with them.

Standard Markdown does not generate backlinks automatically. The recovery populated backlink sections from the initial prerequisites and related-paper links. Maintain those sections when editing the collection. A future wiki renderer can derive incoming links and series membership from the actual page links; automatic backlinks are a publishing feature to implement later.

## Reading Series and Paper Families

A series is an ordered navigation page with a purpose, prerequisites, and links to existing pages. Its ordered list is the source of truth for reading order. Paper and note pages may link back to the series, but do not repeat its numbered sequence in their metadata.

Support two kinds of series:

| Series kind | Purpose | Ordering rule |
| --- | --- | --- |
| `reading-path` | Teach an idea through selected papers and prerequisite notes | Use the order that best supports understanding; it can differ from publication order. |
| `paper-family` | Organize papers that form a documented research sequence or share an evolving method | Show publication order or explicit dependencies, explain each relationship, and cite the evidence for claims about influence. |

The same paper can appear in several series. A series can cross topic boundaries and include standalone notes between papers. A published sequel relationship can be recorded explicitly in the related-paper section even when the papers are also part of a broader reading path.

Example content for `series/understanding-vae/index.md`:

```markdown
---
id: series-understanding-vae
page_role: series
series_kind: reading-path
title: Understanding VAE
---

# Understanding VAE

Goal: understand the variational objective, its gradient estimator,
and how later objectives change the representation-learning problem.

This is a teaching order, rather than publication order.

## Reading Order

1. [KL divergence](../../notes/kl-divergence/index.md) — mathematical background.
2. [The ELBO](../../notes/evidence-lower-bound/index.md) — the general derivation.
3. [Auto-Encoding Variational Bayes](../../papers/auto-encoding-variational-bayes/index.md)
   — read the paper with that background.
4. [Reparameterization](../../notes/reparameterization/index.md)
   — examine the gradient argument in more detail.
5. [Understanding disentangling in β-VAE](../../papers/understanding-disentangling-in-beta-vae/index.md)
   — compare the objectives and what they encourage.

## What to Compare

- Which objective changes between papers?
- Which assumptions stay the same?
- Which limitations motivate the next paper?
```

### Several Installments About One Paper

When a paper reading becomes too long, keep its canonical `papers/<slug>/index.md` as the overview and add linked installments in the same folder, such as `01-objective.md` and `02-gradient-estimator.md`. These remain parts of the same paper reading, with a shared source citation and a link to the overview. A series may link to a specific installment.

Move a reusable concept into `notes/` when it becomes useful independently. An installment's position within one paper and a paper's position within a multi-paper series are separate orders.

## Mapping the Existing Notes

Source repository: [ai-study-note](https://github.com/yifanxuaaa/ai-study-note).

| Existing material | Primary topic | Migration approach |
| --- | --- | --- |
| `math.md`: calculus, eigenvalues, quadratic forms, steepest descent, conjugate gradient | Mathematics | Split into notes around individual questions; recheck assumptions and derivations. |
| `note.md`: probability, information theory, losses, training methods, architectures | Several topics | Split by subject: mathematical properties, learning objectives, and neural network methods. |
| `paper.md` and `papers/optimizer/optimizer.md`: Adam | Deep learning | Maintain one canonical explanation and recheck indexing, bias correction, and moment terminology. |
| `papers/convolutional-neural-network/cnn-paper.md`: STN and ResNet | Deep learning | Separate explanations for spatial transformations and residual connections. |
| `papers/generative/generative-paper.md`: GAN, VAE, β-VAE, flows, MADE | Generative models | Split into model-specific questions and link shared mathematical prerequisites. |
| `papers/nlp/nlp-paper.md`: Word2Vec, NCE, negative sampling | Language models | Separate objectives and derivations, and clarify their relationships. |
| `papers/Attention/attention-paper.md`: attention and Transformers | Deep learning / Language models | Separate general components from language-specific applications. |
| `papers/reinforcement learning/rl-paper.md`: TRPO | Reinforcement learning | Separate the improvement bound, practical update, and numerical tools; recheck the guarantee's conditions. |

## Page Metadata and Writing Templates

Use a small set of labels consistently:

- **ID:** a unique identifier that remains stable if a title or folder changes.
- **Type:** `paper` or `note` for knowledge pages. Topic and series indexes use a `page_role` instead.
- **Primary topic:** one of the six main topics; add related topics if useful.
- **Concept tags:** a few searchable terms, such as KL divergence, reparameterization, or conjugate gradient. Tags supplement actual page links.
- **Difficulty:** foundation, intermediate, or advanced; list specific prerequisites separately.
- **Features:** optional labels such as derivation, proof, comparison, or experiment, independently of the note type.
- **Status:** draft, derivation checked, or published. Record the scope of a review and any unresolved questions separately.

These IDs and fields are conventions for authoring; they do not create links or backlinks by themselves. Put clickable prerequisites and related-page links in the page body. Paper pages also record the original paper's title, authors, and source link.

### Standalone Note Template

```markdown
---
id: note-evidence-lower-bound
type: note
title: Why is the ELBO a lower bound?
primary_topic: generative-models
related_topics: [mathematics]
concept_tags: [elbo, kl-divergence, variational-inference]
difficulty: intermediate
features: [derivation]
status: draft
---

# Why is the ELBO a lower bound?

## Question and Intuition
## Prerequisites
## Definitions and Assumptions
## Derivation
## Example or Check
## Used in / Applications
## Open Questions
## References and Revisions
```

### Paper Reading Template

```markdown
---
id: paper-auto-encoding-variational-bayes
type: paper
title: Reading Auto-Encoding Variational Bayes
primary_topic: generative-models
related_topics: [machine-learning]
concept_tags: [vae, elbo, reparameterization]
difficulty: intermediate
features: [derivation, comparison]
status: draft
paper_title: Auto-Encoding Variational Bayes
paper_authors: [Diederik P. Kingma, Max Welling]
paper_url: https://arxiv.org/abs/1312.6114
---

# Reading Auto-Encoding Variational Bayes

## Citation and Scope of This Reading
## What Problem Does the Paper Address?
## Main Idea and Contributions
## Prerequisites
## Objective and Important Derivations
## What Makes the Design Work?
## Experiments and Evidence
## Assumptions and Limitations
## Related Papers and Comparisons
## Reading Series
## Open Questions
## References and Revisions
```

The six main topics provide subject navigation, the two note types describe what a page explains, and series provide reading order. Start from a question, follow its prerequisites, and add reusable explanations as they become useful.
