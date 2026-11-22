---
id: "note-verification-and-np"
type: "note"
title: "Verification and the Class NP"
primary_topic: "complexity"
status: "draft"
origin: "new"
tags: []
---

# Verification and the Class NP

> If an answer is easy to check, is it easy to find?

## Prerequisites

- [Polynomial Time and the Class P](../polynomial-time-and-p/index.md)

## Writing

<!-- recovered:start -->
### What it is

Some problems have yes-answers that are easy to check once someone shows the reason. If a graph has a cycle through every vertex, the cycle itself proves it, and anyone can check it edge by edge; no polynomial-time way to find such a cycle is known. $\mathsf{NP}$ is the class of problems whose yes-instances all have short reasons that can be checked in polynomial time.

**Pairs.** A machine with two inputs reads them as one string. Write $\langle x, c \rangle$ for $x$ with each bit doubled, then $01$, then $c$; this encodes the pair and has length $2|x| + 2 + |c|$.

<a id="verifier"></a>
**Verifier:** a verifier for a language $L$ is a machine $V$ that runs in polynomial time on its input $\langle x, c \rangle$, together with a polynomial $p$, such that for every $x \in \{0,1\}^*$

$$
x \in L \iff \text{there is a } c \in \{0,1\}^* \text{ with } |c| \le p(|x|) \text{ and } V(x, c) = 1
$$

The string $c$ is a certificate for $x$. The condition has two halves. Every yes-instance has at least one short certificate that $V$ accepts, and on a no-instance $V$ rejects every short certificate, so no certificate can fool it. Since $|c| \le p(n)$, the pair has length at most $2n + 2 + p(n)$, and by [Lemma 1 of chapter 1](../polynomial-time-and-p/index.md#polynomial-closure) the time of $V$ on the pairs that matter is bounded by a polynomial in $n = |x|$ alone.

<a id="definition-of-np"></a>
**Definition of NP:** $\mathsf{NP}$ is the class of languages that have a verifier.

$$
\mathsf{NP} = \{ L \subseteq \{0,1\}^* : L \text{ has a verifier } V \text{ with a certificate bound } p \}
$$

The definition is lopsided. It asks for short checkable reasons why $x \in L$ and says nothing about reasons why $x \notin L$.

### P is contained in NP

> <a id="p-subset-np"></a>
> **Theorem 1: P is contained in NP.**
>
> $$
> \mathsf{P} \subseteq \mathsf{NP}
> $$

**Idea.** A machine that decides $L$ is a verifier that ignores its certificate.

1. Take $L \in \mathsf{P}$. By the [definition of P](../polynomial-time-and-p/index.md#definition-of-p), a machine $M$ decides $L$ within $q(n)$ steps, for a polynomial $q$.

   $$
   x \in L \iff M(x) = 1
   $$

2. Let $V$ read $x$ out of $\langle x, c \rangle$ and run $M$ on it, ignoring $c$. Take the certificate bound $p(n) = 0$, so that the only certificate allowed is the empty string $\varepsilon$.

   $$
   V(x, c) = M(x), \qquad p(n) = 0
   $$

3. $V$ runs in polynomial time. Reading $x$ out of the pair is a function computed in polynomial time (undo the doubling up to the $01$), and $M$ runs in polynomial time, so [Lemma 1 of chapter 1](../polynomial-time-and-p/index.md#polynomial-closure) applies.

   $$
   t_V(\langle x, c \rangle) \le 2r(\ell) + q(r(\ell)), \qquad \ell = |\langle x, c \rangle|, \ r \text{ the time to read out } x
   $$

4. If $x \in L$, the empty certificate is allowed and accepted.

   $$
   x \in L \implies |\varepsilon| \le 0 \text{ and } V(x, \varepsilon) = M(x) = 1
   $$

5. If $x \notin L$, the empty certificate is the only one allowed, and it is rejected.

   $$
   x \notin L \implies V(x, \varepsilon) = M(x) = 0
   $$

6. Steps 4 and 5 are the two halves of the verifier's condition, so $L$ has a verifier. $L$ was any language in $\mathsf{P}$.

   $$
   L \in \mathsf{NP} \text{ for every } L \in \mathsf{P}, \quad \text{so } \mathsf{P} \subseteq \mathsf{NP} \qquad \blacksquare
   $$

**So.** What is easy to decide is easy to check. The open question is the converse.

### Examples of verifiers

Three languages, each with a certificate that is the very object whose existence defines it. In each, $V$ checks exactly the defining property, so both halves of the verifier's condition hold by the definitions, and the certificate is no longer than the input.

- **SAT.** A formula $\varphi$ in conjunctive normal form, over variables $x_1, \dots, x_n$, is an AND of clauses $C_1, \dots, C_m$, each an OR of one or more literals $x_i$ or $\neg x_i$. $\mathrm{SAT}$ is the set of $\langle \varphi \rangle$ for which some assignment of true or false to the variables makes $\varphi$ true; [chapter 4](../np-completeness-and-cook-levin/index.md#sat) uses this definition. *Certificate:* an assignment, one bit for each variable that occurs in $\varphi$, in the order of first occurrence. *Check:* every clause has a literal that the assignment makes true, in one pass over the clauses.
- **HAMILTONIAN-CYCLE.** A Hamiltonian cycle of an undirected graph $G = (V, E)$ with $n \ge 3$ vertices is an order $v_1, \dots, v_n$ of all of its vertices, each once, with $\{v_i, v_{i+1}\} \in E$ for $i < n$ and $\{v_n, v_1\} \in E$. $\mathrm{HAMILTONIAN\text{-}CYCLE}$ is the set of $\langle G \rangle$ for which $G$ has one; a graph with fewer than 3 vertices has none. *Certificate:* the order $v_1, \dots, v_n$, each vertex as a binary number. *Check:* each vertex appears exactly once, and consecutive vertices, $v_n$ and $v_1$ included, are adjacent, with $n$ lookups in the adjacency matrix.
- **COMPOSITES.** $\mathrm{COMPOSITES} = \{ \langle N \rangle : N = ab \text{ for integers } a, b \ge 2 \}$, with $N$ in binary. *Certificate:* a number $a$ in binary. *Check:* $2 \le a < N$ and $a$ divides $N$, by long division in time quadratic in the number of bits of $N$.

The first of the three, in full:

> <a id="sat-in-np"></a>
> **Theorem 2: SAT is in NP.**
>
> $$
> \mathrm{SAT} \in \mathsf{NP}
> $$

**Idea.** The certificate is a satisfying assignment, and checking it is one evaluation of $\varphi$.

Let $\ell = |\langle \varphi \rangle|$. The names $x_1, \dots, x_n$ may skip numbers, so $n$ can be far larger than $\ell$: the formula $(x_{1000000})$ takes a few dozen bits. Only the variables that occur in $\varphi$ matter. Call them $y_1, \dots, y_k$, in the order of their first occurrence. Each occurrence takes at least one bit, so $k \le \ell$.

1. Let a certificate be a string $a = a_1 \cdots a_k$, where $a_j = 1$ means $y_j$ is true. Take the certificate bound $p(\ell) = \ell$.

   $$
   |a| = k \le \ell = p(\ell)
   $$

2. $V(\varphi, a)$ rejects if the input is not a formula followed by a string of length $k$. Otherwise it goes through the clauses and accepts if each contains a literal that $a$ makes true.

   $$
   V(\varphi, a) = 1 \iff \text{for every } i \le m, \ C_i \text{ contains } y_j \text{ with } a_j = 1 \text{ or } \neg y_j \text{ with } a_j = 0
   $$

3. $V$ first lists the variables in the order of first occurrence: for each of the at most $\ell$ literals, it compares the variable's index with the at most $\ell$ indices listed so far, each of at most $\ell$ bits, and appends it if it is new. Then, for each literal, it finds the variable's position $j$ in the list in the same way and reads $a_j$. With a constant $c$ for head movements:

   $$
   t_V \le \ell \cdot c\ell^2 + \ell \cdot c\ell^2 + c\ell^2 \le 3c\,\ell^3
   $$

4. If $\langle \varphi \rangle \in \mathrm{SAT}$, take a satisfying assignment and write its values of $y_1, \dots, y_k$ as $a$. Each clause has a literal that is true under it, and that literal's variable occurs in $\varphi$, so $V$ accepts.

   $$
   \langle \varphi \rangle \in \mathrm{SAT} \implies V(\varphi, a) = 1 \text{ for some } a \text{ with } |a| = k
   $$

5. If $\langle \varphi \rangle \notin \mathrm{SAT}$, every $a$ of length $k$, extended by any values of the variables that do not occur, is an assignment that leaves some clause with no true literal. The variables that do not occur do not affect any clause, so $V$ rejects every certificate.

   $$
   \langle \varphi \rangle \notin \mathrm{SAT} \implies V(\varphi, a) = 0 \text{ for every } a \qquad \blacksquare
   $$

**So.** SAT has short certificates checked in time about $\ell^3$. Nobody knows how to find them in polynomial time; [chapter 4](../np-completeness-and-cook-levin/index.md#cook-levin-theorem) shows why that is no accident.

![Finding against checking, on the formula (x₁ ∨ x₂ ∨ ¬x₃) ∧ (x₂ ∨ x₃) ∧ (¬x₂ ∨ x₄) ∧ (¬x₂ ∨ ¬x₄) ∧ (¬x₁ ∨ x₂ ∨ x₄). Left, Search tries the 16 assignments of x₁x₂x₃x₄ in binary order; each of the first 11 fails a clause, and the 12th, 1011, satisfies the formula, after 62 literals read. Right, Check is given 1011 and reads the formula once: every clause has a true literal, found after reading 8 of the 12 literals.](assets/find-vs-check.svg)

### The P versus NP question

<a id="p-vs-np-question"></a>
**The P versus NP question:** does every language that has a verifier also have a polynomial-time decider?

$$
\mathsf{P} \overset{?}{=} \mathsf{NP}
$$

By [Theorem 1](#p-subset-np) the question is only whether $\mathsf{NP} \subseteq \mathsf{P}$: whether, for every language in $\mathsf{NP}$, finding a certificate, or at least deciding that one exists, is as easy as checking one. It is open. Most researchers believe $\mathsf{P} \neq \mathsf{NP}$, and it is one of the Clay Mathematics Institute's Millennium Prize Problems.

**What $\mathsf{P} = \mathsf{NP}$ would mean.**

- **Search.** Certificates could be found, not only shown to exist. Take a verifier $V$ with bound $p$, and the language of pairs $\langle x, u \rangle$ for which some certificate $c$ with $|c| \le p(|x|)$ starts with $u$ and $V(x, c) = 1$. It is in $\mathsf{NP}$, with the rest of $c$ as certificate, so it would be in $\mathsf{P}$. If $\langle x, \varepsilon \rangle$ is in it, start from the empty $u$ and grow $u$ one bit at a time: keep $u0$ if the pair $\langle x, u0 \rangle$ is still in the language, and $u1$ otherwise, until $V(x, u) = 1$. That takes at most $p(n)$ rounds.
- **Proofs.** In a formal system whose proofs can be checked in polynomial time, the pairs $\langle S, 1^k \rangle$ for which the statement $S$ has a proof of length at most $k$ form a language in $\mathsf{NP}$. Finding proofs of length $k$ would take time polynomial in $|S| + k$.
- **Cryptography.** Recovering a key or a message that fits what an attacker sees is a search for a certificate, so the encryption and signature schemes in use, whose security rests on computation being hard, would break in polynomial time; in particular, one-way functions would not exist. Only schemes secure against unlimited computation, such as the one-time pad, would survive. The converse is not known: $\mathsf{P} \neq \mathsf{NP}$ alone is about the worst case and would not make any scheme secure.
- **Perhaps not much in practice.** A proof of $\mathsf{P} = \mathsf{NP}$ might give an algorithm of time $n^{100}$, or none at all.

### NP is contained in EXP

$\mathsf{EXP}$ is the class of languages decided in time exponential in a polynomial:

$$
\mathsf{EXP} = \{ L \subseteq \{0,1\}^* : \text{some } M \text{ decides } L \text{ and } T_M(n) \le 2^{q(n)} \text{ for all } n, \text{ for a polynomial } q \}
$$

> <a id="np-subset-exp"></a>
> **Theorem 3: NP is contained in EXP.**
>
> $$
> \mathsf{NP} \subseteq \mathsf{EXP}
> $$

**Idea.** Try every certificate. There are exponentially many, and each try takes polynomial time.

Take $L \in \mathsf{NP}$, with a verifier $V$ and certificate bound $p$. As noted under the [definition of a verifier](#verifier), $V$ halts within $t(n)$ steps on every pair with $|c| \le p(n)$, for a polynomial $t$.

**Steps 1 to 2: the machine.**

1. Let $E$, on input $x$ of length $n$, go through every string $c$ of length at most $p(n)$, shortest first and in binary order within a length. On each it runs $V(x, c)$; it accepts as soon as one run accepts, and rejects when all have rejected.

   $$
   E(x) = 1 \iff \text{some } c \text{ with } |c| \le p(n) \text{ has } V(x, c) = 1
   $$

2. The right side is the verifier's condition, so $E$ decides $L$.

   $$
   E(x) = 1 \iff x \in L
   $$

**Steps 3 to 6: its running time.**

3. Count the candidates. There are $2^j$ strings of length $j$.

   $$
   \sum_{j=0}^{p(n)} 2^j = 2^{p(n)+1} - 1 < 2^{p(n)+1}
   $$

4. Before the first candidate, $E$ computes $p(n)$, which takes time polynomial in $n$ because $p$ is fixed. For each candidate it writes the next string in the order and forms the pair $\langle x, c \rangle$, and then runs $V$. Let $s$ be a polynomial that bounds both the computation of $p(n)$ and the work on one candidate before $V$ runs; charge the first to every candidate, an overcount.

   $$
   \text{steps per candidate} \le 2s(n) + t(n)
   $$

5. A polynomial with nonnegative integer coefficients takes values $y$ that are integers $\ge 0$, and $y < 2^y$ for every such $y$.

   $$
   2s(n) + t(n) < 2^{2s(n) + t(n)}
   $$

6. Multiply the number of candidates by the cost of each. The exponent is a polynomial by [Lemma 1 of chapter 1](../polynomial-time-and-p/index.md#polynomial-closure), so $L \in \mathsf{EXP}$.

   $$
   T_E(n) < 2^{p(n)+1} \cdot 2^{2s(n) + t(n)} = 2^{p(n) + 2s(n) + t(n) + 1} \qquad \blacksquare
   $$

**So.** Every problem in $\mathsf{NP}$ can be solved, slowly. The P versus NP question asks whether the exhaustive search over certificates can always be avoided.

![Three nested regions. EXP, the largest, contains NP by Theorem 3. NP contains P by Theorem 1. The boundary of P is dashed: it is not known whether P is all of NP. PATH and COMPOSITES are in P. SAT and HAMILTONIAN-CYCLE have verifiers and are not known to be in P. A note says that P is not EXP, so at least one of the two inclusions is strict.](assets/classes.svg)

It is known that $\mathsf{P} \neq \mathsf{EXP}$, by the time hierarchy theorem (Hartmanis and Stearns, 1965). So at least one of $\mathsf{P} \subseteq \mathsf{NP}$ and $\mathsf{NP} \subseteq \mathsf{EXP}$ is strict, and it is not known which.

### Remarks

- **Nondeterministic machines.** The name comes from an equivalent definition. A nondeterministic machine may have several possible moves at a step, and it accepts $x$ if some sequence of choices leads to acceptance. $\mathsf{NP}$ is the class of languages accepted by such machines when every sequence of choices halts within polynomially many steps. The sequence of choices is a certificate, and conversely a nondeterministic machine can choose a certificate bit by bit and then run the verifier. The equivalence is stated here, not proved (Sipser, ch. 7.3).
- **The complement.** The complement of $L$ is $\overline{L} = \{0,1\}^* \setminus L$, and $\mathsf{coNP} = \{ L : \overline{L} \in \mathsf{NP} \}$: the languages whose no-instances have short checkable reasons. A decider for $L$ decides $\overline{L}$ once its answer is flipped, so $\mathsf{P} \subseteq \mathsf{NP} \cap \mathsf{coNP}$. Whether $\mathsf{NP} = \mathsf{coNP}$ is open; for unsatisfiable formulas, no short certificate is known.
- **Both bounds are needed.** If certificates could be of any length, with $V$ polynomial in the length of the pair, every language accepted by some Turing machine would qualify, with a whole accepting computation as certificate, the halting problem included. The bound $|c| \le p(|x|)$ is what keeps the certificate short and the check fast in terms of $x$.
- **Composite numbers.** The verifier for COMPOSITES is easy. Deciding COMPOSITES in polynomial time without a certificate was open until the primality test of Agrawal, Kayal and Saxena (2002); trying every divisor up to $\sqrt{N}$ takes about $2^{k/2}$ steps for a $k$-bit $N$. Finding the factors, not only deciding that they exist, is still not known to be in polynomial time; [chapter 6](../np-intermediate-problems/index.md#np-intermediate) returns to it.

### Where it is used

- [Polynomial-Time Reductions, NP-hard](../polynomial-time-reductions/index.md#np-hard): NP-hardness asks for a reduction from every language in $\mathsf{NP}$, and [NP-completeness](../polynomial-time-reductions/index.md#np-complete) asks for membership in $\mathsf{NP}$ by a verifier.
- [NP-Completeness and the Cook–Levin Theorem](../np-completeness-and-cook-levin/index.md#cook-levin-theorem): the proof starts from a verifier of an arbitrary language in $\mathsf{NP}$, and SAT is in $\mathsf{NP}$ by [Theorem 2](#sat-in-np).
- [Classic NP-Complete Problems](../classic-np-complete-problems/index.md#hamiltonian-cycle): each problem is shown to be in $\mathsf{NP}$ by a certificate, as HAMILTONIAN-CYCLE is in the examples of verifiers.
- [NP-Intermediate Problems, definition](../np-intermediate-problems/index.md#np-intermediate): an NP-intermediate language is in $\mathsf{NP}$, and its candidates are placed against $\mathsf{P}$, $\mathsf{NP}$ and $\mathsf{coNP}$.
- [Coping with NP-Hardness, inapproximability of TSP](../coping-with-np-hardness/index.md#tsp-inapproximability): "unless $\mathsf{P} = \mathsf{NP}$" refers to the [P versus NP question](#p-vs-np-question), and the proof ends with [Theorem 1](#p-subset-np).
<!-- recovered:end -->

## Items to Recheck

- Written by an agent; the author has not reviewed this version yet.
- The equivalence with nondeterministic machines is stated, not proved.
- The running time of the SAT verifier is counted on a Turing machine with a generous constant $c$.
- The implications of $\mathsf{P} = \mathsf{NP}$ for proofs and cryptography are sketched, not proved.
