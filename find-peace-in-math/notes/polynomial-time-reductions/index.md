---
id: "note-polynomial-time-reductions"
type: "note"
title: "Polynomial-Time Reductions"
primary_topic: "complexity"
status: "draft"
origin: "new"
tags: []
---

# Polynomial-Time Reductions

> How do we show one problem is at least as hard as another?

## Prerequisites

- [Polynomial Time and the Class P](../polynomial-time-and-p/index.md)
- [Verification and the Class NP](../verification-and-np/index.md)

## Writing

<!-- recovered:start -->
### What it is

A reduction translates every instance of a problem $A$ into an instance of a problem $B$ with the same answer. Then any algorithm for $B$ also solves $A$, and $A$ is at most as hard as $B$. This chapter makes "translates" precise in two ways and fixes the one the rest of the path uses.

<a id="karp-reduction"></a>
**Karp reduction:** a language $A$ reduces to a language $B$, written $A \le_p B$, if there is a function $f : \{0,1\}^* \to \{0,1\}^*$, [computable in polynomial time](../polynomial-time-and-p/index.md#polynomial-time-function), such that

$$
x \in A \iff f(x) \in B \qquad \text{for every } x \in \{0,1\}^*
$$

It is also called a many-one reduction: $f$ need not be one-to-one or onto. The condition has two halves, and a proof that $f$ is a reduction proves both: every yes-instance of $A$ goes to a yes-instance of $B$, and every no-instance of $A$, including every string that encodes nothing, goes to a no-instance of $B$.

![Two copies of the set of all strings. On the left, the region A; on the right, the region B. Arrows labelled f take two points inside A to one point inside B, and two points outside A to points outside B. No arrow leaves A for the outside of B, or comes from outside A into B.](assets/karp-map.svg)

<a id="cook-reduction"></a>
**Cook reduction:** $A$ reduces to $B$ in the sense of Cook, written $A \le_T B$ (T for Turing), if some machine decides $A$ in polynomial time when it may ask questions of the form "is $y \in B$?". Such an oracle machine $M$ has an extra tape for questions; it writes $y$ there, enters a special state, and in the next step finds itself in a yes-state or a no-state according to whether $y \in B$. Each question counts as one step.

$$
M^B \text{ decides } A, \qquad T_{M^B}(n) \le p(n) \text{ for a polynomial } p
$$

A Karp reduction is a Cook reduction that asks one question, $f(x)$, and returns the answer unchanged. A Cook reduction may ask many questions, choose each according to earlier answers, and do anything with the answers.

**This path uses Karp reductions.** $A \le_p B$ always means a Karp reduction, and NP-hardness below is defined with it. Cook reductions are too coarse to see the difference between a problem and its complement: $\overline{\mathrm{SAT}} \le_T \mathrm{SAT}$ by asking one question and flipping the answer, so under Cook reductions SAT and its complement would be equally hard. Under Karp reductions, $\overline{\mathrm{SAT}} \le_p \mathrm{SAT}$ would give $\mathsf{NP} = \mathsf{coNP}$, which is believed false; [Theorem 2](#karp-and-conp) below proves this. Karp reductions respect the difference between $\mathsf{NP}$ and $\mathsf{coNP}$, if there is one. The two names come from the papers where the reductions were first used for this purpose: Cook (1971) and Karp (1972).

### Why reductions transfer easiness

> <a id="reduction-lemma"></a>
> **Lemma 1: reduction lemma.** If $A \le_p B$ and $B \in \mathsf{P}$, then $A \in \mathsf{P}$.

**Idea.** To decide $A$, translate the input and ask the decider for $B$.

1. By the [definition of a Karp reduction](#karp-reduction), some $f$ computable in time $p(n)$, for a polynomial $p$, translates the instances.

   $$
   x \in A \iff f(x) \in B
   $$

2. By the [definition of P](../polynomial-time-and-p/index.md#definition-of-p), a machine $M_B$ decides $B$ within $q(n)$ steps, for a polynomial $q$.

   $$
   M_B(y) = 1 \iff y \in B
   $$

3. Let $M_A$ compute $f(x)$, run $M_B$ on it, and return its answer.

   $$
   M_A(x) = M_B(f(x))
   $$

4. $M_A$ decides $A$, by steps 2 and 1.

   $$
   M_A(x) = 1 \iff f(x) \in B \iff x \in A
   $$

5. $M_A$ runs in polynomial time, by [Lemma 1 of chapter 1](../polynomial-time-and-p/index.md#polynomial-closure).

   $$
   T_{M_A}(n) \le 2p(n) + q(p(n)) \qquad \blacksquare
   $$

**So.** Read backwards, the lemma is the tool for hardness: if $A \le_p B$ and $A \notin \mathsf{P}$, then $B \notin \mathsf{P}$. The same holds for Cook reductions. If $M^B$ decides $A$ within $p(n)$ steps, it asks at most $p(n)$ questions, each of length at most $p(n)$. Replace each question by a run of $M_B$: rewind the question tape, run $M_B$ on it, then erase its work and the question and rewind, at most $3p(n) + 3q(p(n))$ steps, since $M_B$ visits at most $q(p(n))$ cells. The total is a polynomial by [Lemma 1 of chapter 1](../polynomial-time-and-p/index.md#polynomial-closure):

$$
T(n) \le p(n) + p(n) \cdot \big(3p(n) + 3q(p(n))\big)
$$

> <a id="transitivity"></a>
> **Lemma 2: transitivity.** If $A \le_p B$ and $B \le_p C$, then $A \le_p C$.

**Idea.** Translate twice.

1. Let $f$ reduce $A$ to $B$ in time $p(n)$, and $g$ reduce $B$ to $C$ in time $q(n)$, for polynomials $p$ and $q$.

   $$
   x \in A \iff f(x) \in B, \qquad y \in B \iff g(y) \in C
   $$

2. Let $h = g \circ f$. Put $y = f(x)$ into the second equivalence.

   $$
   x \in A \iff f(x) \in B \iff g(f(x)) \in C \iff h(x) \in C
   $$

3. $h$ is computable in polynomial time: compute $f(x)$, then run the machine for $g$ on it. [Lemma 1 of chapter 1](../polynomial-time-and-p/index.md#polynomial-closure) bounds the time.

   $$
   t_h(x) \le 2p(n) + q(p(n)) \qquad \blacksquare
   $$

**So.** $\le_p$ behaves like an order on problems, except that two different problems can reduce to each other. Hardness passes along chains of reductions, which is how [chapter 5](../classic-np-complete-problems/index.md#clique) builds its tree.

> <a id="np-closed-under-reductions"></a>
> **Lemma 3: NP is closed under reductions.** If $A \le_p B$ and $B \in \mathsf{NP}$, then $A \in \mathsf{NP}$.

**Idea.** A certificate for $f(x) \in B$ is a certificate for $x \in A$.

1. Let $f$ reduce $A$ to $B$ in time $q(n)$, so $|f(x)| \le q(n)$, as in [step 5 of Lemma 1 of chapter 1](../polynomial-time-and-p/index.md#polynomial-closure). Let $V_B$ be a [verifier](../verification-and-np/index.md#definition-of-np) for $B$ with certificate bound $p$.

   $$
   y \in B \iff \text{some } c \text{ with } |c| \le p(|y|) \text{ has } V_B(y, c) = 1
   $$

2. Let $V_A(x, c)$ compute $f(x)$, reject if $|c| > p(|f(x)|)$, and otherwise return $V_B(f(x), c)$. Its certificate bound is $p(q(n))$, which allows every $c$ that $V_B$ might need, since $p$ is nondecreasing.

   $$
   V_A(x, c) = \begin{cases} V_B(f(x), c) & \text{if } |c| \le p(|f(x)|) \\ 0 & \text{otherwise} \end{cases}
   $$

3. $V_A$ runs in polynomial time: computing $f(x)$, comparing lengths and running $V_B$ on a pair of length at most $2q(n) + 2 + p(q(n))$ are each polynomial, by [Lemma 1 of chapter 1](../polynomial-time-and-p/index.md#polynomial-closure).

   $$
   |\langle f(x), c \rangle| \le 2q(n) + 2 + p(q(n))
   $$

4. If $x \in A$, then $f(x) \in B$, and a certificate $c$ for $f(x)$ passes the length test and is accepted.

   $$
   x \in A \implies f(x) \in B \implies V_A(x, c) = V_B(f(x), c) = 1 \text{ for some } c
   $$

5. If $x \notin A$, then $f(x) \notin B$, so $V_B$ rejects every $c$ with $|c| \le p(|f(x)|)$, and $V_A$ rejects every longer $c$ itself.

   $$
   x \notin A \implies f(x) \notin B \implies V_A(x, c) = 0 \text{ for every } c \qquad \blacksquare
   $$

**So.** Reductions never lead out of $\mathsf{NP}$ downwards. The length test in step 2 matters: without it, a long certificate that $V_B$ was never required to reject could be accepted.

### NP-hard and NP-complete

<a id="np-hard"></a>
**NP-hard:** a language $B$ is NP-hard if every language in $\mathsf{NP}$ reduces to it.

$$
A \le_p B \qquad \text{for every } A \in \mathsf{NP}
$$

<a id="np-complete"></a>
**NP-complete:** a language $B$ is NP-complete if $B \in \mathsf{NP}$ and $B$ is NP-hard.

An NP-complete problem is a hardest problem in $\mathsf{NP}$: by the reduction lemma, it is in $\mathsf{P}$ only if all of $\mathsf{NP}$ is.

> <a id="np-complete-in-p"></a>
> **Theorem 1: one NP-complete problem settles the question.** If $B$ is NP-complete, then
>
> $$
> B \in \mathsf{P} \iff \mathsf{P} = \mathsf{NP}
> $$

**Idea.** Every problem in $\mathsf{NP}$ reduces to $B$, so a fast algorithm for $B$ is a fast algorithm for all of them.

1. Suppose $\mathsf{P} = \mathsf{NP}$. $B$ is in $\mathsf{NP}$ by the [definition of NP-complete](#np-complete), so it is in $\mathsf{P}$.

   $$
   B \in \mathsf{NP} = \mathsf{P}
   $$

2. Conversely, suppose $B \in \mathsf{P}$, and take any $A \in \mathsf{NP}$. $B$ is [NP-hard](#np-hard).

   $$
   A \le_p B
   $$

3. By the [reduction lemma](#reduction-lemma), $A \in \mathsf{P}$. $A$ was any language in $\mathsf{NP}$.

   $$
   \mathsf{NP} \subseteq \mathsf{P}
   $$

4. [P is contained in NP](../verification-and-np/index.md#p-subset-np), so the two classes are equal.

   $$
   \mathsf{P} = \mathsf{NP} \qquad \blacksquare
   $$

**So.** If $\mathsf{P} \neq \mathsf{NP}$, no NP-complete problem has a polynomial-time algorithm. Showing that a problem is NP-complete is the standard evidence that one should stop looking for one.

> <a id="completeness-spreads"></a>
> **Lemma 4: completeness spreads.** If $B$ is NP-complete, $B \le_p C$ and $C \in \mathsf{NP}$, then $C$ is NP-complete.

**Idea.** Every problem in $\mathsf{NP}$ reaches $C$ through $B$.

1. Take any $A \in \mathsf{NP}$. $B$ is [NP-hard](#np-hard).

   $$
   A \le_p B
   $$

2. By [transitivity](#transitivity), with $B \le_p C$:

   $$
   A \le_p B \le_p C \implies A \le_p C
   $$

3. $A$ was any language in $\mathsf{NP}$, so $C$ is NP-hard; with $C \in \mathsf{NP}$, it is [NP-complete](#np-complete).

   $$
   C \in \mathsf{NP} \text{ and } A \le_p C \text{ for every } A \in \mathsf{NP} \qquad \blacksquare
   $$

**So.** After the first NP-complete problem, each new one costs a single reduction. The recipe of chapters 4 and 5:

- show $C \in \mathsf{NP}$ with a verifier;
- pick a known NP-complete $B$;
- build $f$ and prove both halves, $x \in B \implies f(x) \in C$ and $f(x) \in C \implies x \in B$;
- check that $f$ runs in polynomial time.

The direction is from the known hard problem to the new one. A reduction from $C$ to SAT shows only that $C$ is no harder than SAT. The first NP-complete problem has no earlier one to reduce from; it needs the direct proof of the [Cook–Levin theorem](../np-completeness-and-cook-levin/index.md#cook-levin-theorem).

Here $\overline{L} = \{0,1\}^* \setminus L$ is the complement of a language $L$, and $\mathsf{coNP} = \{ L : \overline{L} \in \mathsf{NP} \}$.

> <a id="karp-and-conp"></a>
> **Theorem 2: Karp reductions keep NP and coNP apart.** If $\overline{\mathrm{SAT}} \le_p \mathrm{SAT}$, then
>
> $$
> \mathsf{NP} = \mathsf{coNP}
> $$

**Idea.** A reduction keeps yes with yes and no with no, so it also reduces the complements. Through SAT, every complement of a language in $\mathsf{NP}$ would then reduce to SAT and land in $\mathsf{NP}$.

1. Take any $A \in \mathsf{NP}$. SAT is NP-complete by the [Cook–Levin theorem](../np-completeness-and-cook-levin/index.md#cook-levin-theorem), so some $f$ reduces $A$ to SAT.

   $$
   x \in A \iff f(x) \in \mathrm{SAT}
   $$

2. Negate both sides. The same $f$ reduces $\overline{A}$ to $\overline{\mathrm{SAT}}$.

   $$
   x \in \overline{A} \iff f(x) \in \overline{\mathrm{SAT}}
   $$

3. By [transitivity](#transitivity) with the assumed $\overline{\mathrm{SAT}} \le_p \mathrm{SAT}$:

   $$
   \overline{A} \le_p \overline{\mathrm{SAT}} \le_p \mathrm{SAT} \implies \overline{A} \le_p \mathrm{SAT}
   $$

4. SAT is in $\mathsf{NP}$, as part of being [NP-complete](#np-complete) in step 1, so [Lemma 3](#np-closed-under-reductions) puts $\overline{A}$ in $\mathsf{NP}$, which means $A \in \mathsf{coNP}$. $A$ was any language in $\mathsf{NP}$.

   $$
   \mathsf{NP} \subseteq \mathsf{coNP}
   $$

5. Take any $B \in \mathsf{coNP}$. Then $\overline{B} \in \mathsf{NP} \subseteq \mathsf{coNP}$ by step 4, so the complement of $\overline{B}$, which is $B$, is in $\mathsf{NP}$.

   $$
   \mathsf{coNP} \subseteq \mathsf{NP}
   $$

6. Steps 4 and 5 together:

   $$
   \mathsf{NP} = \mathsf{coNP} \qquad \blacksquare
   $$

**So.** Unless $\mathsf{NP} = \mathsf{coNP}$, SAT's complement does not Karp-reduce to SAT, although it Cook-reduces to it with one question. Defining NP-hardness with Cook reductions would make every coNP-complete problem NP-hard as well.

### Example: HAMILTONIAN-PATH to HAMILTONIAN-CYCLE

Graphs in this example are undirected: an adjacency matrix encodes a graph only if it is symmetric with zeros on the diagonal, and any other string, such as an asymmetric matrix or one with a $1$ on the diagonal, encodes no graph. A Hamiltonian path of a graph $G = (V, E)$ with $n \ge 1$ vertices is an order $v_1, \dots, v_n$ of all of its vertices, each once, with $\{v_i, v_{i+1}\} \in E$ for $i < n$. $\mathrm{HAMILTONIAN\text{-}PATH}$ is the set of $\langle G \rangle$ for which $G$ has one. A Hamiltonian cycle, as in chapter 2, also needs the closing edge $\{v_n, v_1\}$ and $n \ge 3$, and $\mathrm{HAMILTONIAN\text{-}CYCLE}$ is the set of $\langle G \rangle$ for which $G$ has one.

The reduction adds one vertex $u$ and joins it to every vertex. A path from $v_1$ to $v_n$ then closes into a cycle through $u$, and a cycle through $u$ opens into a path once $u$ is removed. On input $x$, $f$ outputs:

- $\langle G' \rangle$, if $x = \langle G \rangle$ for a graph with $n \ge 2$ vertices, where $G' = (V \cup \{u\},\ E \cup \{\{u, v\} : v \in V\})$ for a new vertex $u$;
- $\langle K_3 \rangle$, the triangle, if $x = \langle G \rangle$ for a graph with one vertex: both are yes-instances of their problems;
- $\langle K_1 \rangle$, a single vertex, if $x$ encodes no graph or encodes the graph with no vertices: both are no-instances of their problems.

![Left: a graph G on vertices a, b, c, d, e, with edges a–b, b–c, c–d, d–e and the chords a–c and b–d. The Hamiltonian path a, b, c, d, e is drawn thick. G has no Hamiltonian cycle, since e has only one neighbour. Right: the graph G′, with a new vertex u joined to all five vertices by new edges. The path a, b, c, d, e together with the edges e–u and u–a is a Hamiltonian cycle of G′.](assets/path-to-cycle.svg)

> <a id="hamiltonian-path-to-cycle"></a>
> **Theorem 3: HAMILTONIAN-PATH reduces to HAMILTONIAN-CYCLE.**
>
> $$
> \mathrm{HAMILTONIAN\text{-}PATH} \le_p \mathrm{HAMILTONIAN\text{-}CYCLE}
> $$

**Idea.** The new vertex $u$ is the missing link between the two ends of a path.

**Steps 1 to 2: a path in $G$ gives a cycle in $G'$.**

1. Let $v_1, \dots, v_n$ be a Hamiltonian path of $G$, with $n \ge 2$. Put $u$ in front.

   $$
   u, v_1, v_2, \dots, v_n
   $$

2. This lists each of the $n + 1 \ge 3$ vertices of $G'$ once. Its consecutive pairs are edges of $G'$: the two at $u$ are new edges, and the others are edges of the path. So it is a Hamiltonian cycle of $G'$.

   $$
   \{u, v_1\} \in E', \qquad \{v_i, v_{i+1}\} \in E \subseteq E', \qquad \{v_n, u\} \in E'
   $$

**Steps 3 to 5: a cycle in $G'$ gives a path in $G$.**

3. Let $G'$ have a Hamiltonian cycle. Rotate it so that it starts at $u$; a rotation of a cycle is a cycle, because the closing edge is checked like the others.

   $$
   u, w_1, w_2, \dots, w_n
   $$

4. The cycle lists each vertex of $V \cup \{u\}$ once and $u$ comes first, so $w_1, \dots, w_n$ lists each vertex of $V$ once.

   $$
   \{w_1, \dots, w_n\} = V
   $$

5. Each pair $\{w_i, w_{i+1}\}$ is an edge of $G'$ that does not contain $u$, and the edges of $G'$ without $u$ are exactly those of $G$. So $w_1, \dots, w_n$ is a Hamiltonian path of $G$.

   $$
   \{w_i, w_{i+1}\} \in E' \setminus \{\{u, v\} : v \in V\} = E
   $$

**Steps 6 to 7: the other inputs, and the time.**

6. A graph with one vertex has a Hamiltonian path and goes to the triangle, which has a Hamiltonian cycle; a string that encodes no graph, or the graph with no vertices, is not in $\mathrm{HAMILTONIAN\text{-}PATH}$ and goes to $K_1$, which has no Hamiltonian cycle because it has fewer than 3 vertices. With steps 1 to 5, the two halves hold for every input.

   $$
   x \in \mathrm{HAMILTONIAN\text{-}PATH} \iff f(x) \in \mathrm{HAMILTONIAN\text{-}CYCLE}
   $$

7. Let $N = |x|$. $f$ checks the encoding: the length is a square $n^2$, and each of the $n^2 \le N$ entries is compared with its mirror entry, after a scan of the input of at most $cN$ steps for a constant $c$. For $n \ge 2$ it then writes the adjacency matrix of $G'$: each row of $G$ with a $1$ appended for $u$, then a row of $n$ ones and a final $0$, each of the $(n+1)^2 \le 4n^2 \le 4N$ entries after another such scan. The outputs $K_3$ and $K_1$ are fixed strings.

   $$
   t_f(x) \le N \cdot cN + 4N \cdot cN = 5cN^2 \qquad \blacksquare
   $$

**So.** By the [reduction lemma](#reduction-lemma), a polynomial-time algorithm for HAMILTONIAN-CYCLE would give one for HAMILTONIAN-PATH. The theorem says nothing about the converse: to show that HAMILTONIAN-PATH is hard as well, the reduction must go the other way, from HAMILTONIAN-CYCLE, whose [NP-completeness](../classic-np-complete-problems/index.md#hamiltonian-cycle) is proved in chapter 5.

### Remarks

- **Reductions between easy problems say little.** If $A \in \mathsf{P}$ and $B$ has at least one yes-instance $y_1$ and one no-instance $y_0$, then $A \le_p B$: let $f$ decide $x$ itself and output $y_1$ or $y_0$. So $\le_p$ cannot tell problems in $\mathsf{P}$ apart; it says something only about problems that may lie outside $\mathsf{P}$.
- **NP-hard problems need not be in NP.** The halting problem is NP-hard: map $\langle \varphi \rangle$ to a machine that tries every assignment and halts if one satisfies $\varphi$, and loops forever otherwise, and map every string that is not a formula to a fixed machine that never halts. That reduces SAT to it, and by the Cook–Levin theorem and [transitivity](#transitivity) every language in $\mathsf{NP}$ follows. It is not in $\mathsf{NP}$, because it is undecidable and [everything in NP is decidable](../verification-and-np/index.md#np-subset-exp).
- **Search and optimization.** Outside this path, "NP-hard" is also said of search and optimization problems, such as finding a shortest tour. Those are not languages, and the reductions meant are then Cook reductions: a polynomial-time algorithm for the problem would decide an NP-complete language.
- **The other direction for Hamiltonian paths.** HAMILTONIAN-CYCLE also reduces to HAMILTONIAN-PATH, by a slightly longer construction (split one vertex into two copies and hang a new end vertex on each). With chapter 5 and [Lemma 4](#completeness-spreads), this makes HAMILTONIAN-PATH NP-complete. It is stated here, not proved.

### Where it is used

- [NP-Completeness and the Cook–Levin Theorem](../np-completeness-and-cook-levin/index.md#cook-levin-theorem): SAT is shown NP-hard straight from the [definition](#np-hard), and then [3-SAT](../np-completeness-and-cook-levin/index.md#sat-to-three-sat) is NP-complete by [Lemma 4](#completeness-spreads).
- [Classic NP-Complete Problems, CLIQUE](../classic-np-complete-problems/index.md#clique): each of the six problems is NP-complete by one reduction and [Lemma 4](#completeness-spreads).
- [NP-Intermediate Problems, Ladner's theorem](../np-intermediate-problems/index.md#ladner-theorem): NP-intermediate means not [NP-complete](#np-complete), and the proof uses the [reduction lemma](#reduction-lemma) to keep SAT out of $\mathsf{P}$.
- [Coping with NP-Hardness, inapproximability of TSP](../coping-with-np-hardness/index.md#tsp-inapproximability): an approximation algorithm would decide HAMILTONIAN-CYCLE, and the [reduction lemma](#reduction-lemma) turns that into $\mathsf{P} = \mathsf{NP}$.
<!-- recovered:end -->

## Items to Recheck

- Written by an agent; the author has not reviewed this version yet.
- The reduction from HAMILTONIAN-CYCLE to HAMILTONIAN-PATH is stated, not proved.
- `tools/figures/polynomial-time-reductions.py` checks Theorem 3 by brute force on every graph with 0 to 6 vertices.
