---
id: "note-np-intermediate-problems"
type: "note"
title: "NP-Intermediate Problems"
primary_topic: "complexity"
status: "draft"
origin: "new"
tags: []
---

# NP-Intermediate Problems

> Are there problems that are neither easy nor hardest?

## Prerequisites

- [Polynomial Time and the Class P](../polynomial-time-and-p/index.md)
- [Verification and the Class NP](../verification-and-np/index.md)
- [Polynomial-Time Reductions](../polynomial-time-reductions/index.md)
- [NP-Completeness and the Cook–Levin Theorem](../np-completeness-and-cook-levin/index.md)

## Writing

<!-- recovered:start -->
### What it is

<a id="np-intermediate"></a>
**NP-intermediate:** a language $L \subseteq \{0,1\}^*$ is NP-intermediate if it is in $\mathsf{NP}$, it is not in $\mathsf{P}$, and it is not [NP-complete](../polynomial-time-reductions/index.md#np-complete).

$$
L \in \mathsf{NP}, \qquad L \notin \mathsf{P}, \qquad L \text{ is not NP-complete}
$$

Reductions here are [Karp reductions](../polynomial-time-reductions/index.md#karp-reduction), $A \le_p B$. The question under the title asks whether such a language exists. If $\mathsf{P} = \mathsf{NP}$, it does not, since no language is in $\mathsf{NP}$ but not in $\mathsf{P}$; more than that, almost everything in $\mathsf{NP}$ is then NP-complete.

> <a id="if-p-equals-np"></a>
> **If P = NP:** every language $L \in \mathsf{P}$ with $L \neq \emptyset$ and $L \neq \{0,1\}^*$ is NP-complete.

1. $L$ is in $\mathsf{P}$, and [P is contained in NP](../verification-and-np/index.md#p-subset-np).

   $$
   L \in \mathsf{P} \subseteq \mathsf{NP}
   $$

2. $L$ is neither empty nor everything, so fix one string in it and one outside it.

   $$
   a \in L, \qquad b \notin L
   $$

3. Take any $A \in \mathsf{NP}$. Since $\mathsf{P} = \mathsf{NP}$, a polynomial-time algorithm decides $A$; run it on $x$ and output $a$ or $b$. This takes polynomial time, because $a$ and $b$ are fixed strings.

   $$
   f(x) = \begin{cases} a & \text{if } x \in A \\ b & \text{if } x \notin A \end{cases}
   $$

4. $f$ is a reduction: a yes-instance goes to $a \in L$, a no-instance to $b \notin L$.

   $$
   x \in A \iff f(x) \in L
   $$

5. $A$ was any language in $\mathsf{NP}$, and $L \in \mathsf{NP}$ by step 1, so $L$ is NP-complete.

   $$
   A \le_p L \quad \text{for every } A \in \mathsf{NP} \qquad \blacksquare
   $$

**So.** If $\mathsf{P} = \mathsf{NP}$, NP has no middle: apart from $\emptyset$ and $\{0,1\}^*$, which are never NP-complete (no reduction can send a satisfiable formula into $\emptyset$, or an unsatisfiable one outside $\{0,1\}^*$), every language in it is both easy and hardest. A middle can only exist if $\mathsf{P} \neq \mathsf{NP}$.

![A large oval labelled NP. On its left is a green circle labelled P, with the example PATH. On its right is a rust circle labelled NP-complete, with SAT, CLIQUE and TSP. Between them is the region labelled NP-intermediate, with one point marked as Ladner's language and three candidates listed with question marks: factoring, graph isomorphism and MCSP.](assets/map.svg)

If $\mathsf{P} \neq \mathsf{NP}$, the two circles are disjoint: an NP-complete language in $\mathsf{P}$ would put all of $\mathsf{NP}$ in $\mathsf{P}$ by the [reduction lemma](../polynomial-time-reductions/index.md#reduction-lemma). Ladner's theorem says that the region between them is then not empty. The candidates in the picture are natural problems that may lie there; none of them is proved to, and the picture places them there only as a question.

### Ladner's theorem

> <a id="ladner-theorem"></a>
> **Ladner's theorem:** if $\mathsf{P} \neq \mathsf{NP}$, then there is a language $L \in \mathsf{NP}$ that is not in $\mathsf{P}$ and is not NP-complete.

The converse is immediate, since an NP-intermediate language is in $\mathsf{NP}$ but not in $\mathsf{P}$. So $\mathsf{P} \neq \mathsf{NP}$ holds exactly when NP-intermediate languages exist. The theorem is due to Richard Ladner (1975).

**Idea.** What follows is the idea of the proof, not a full proof. It shows how the language is built and why it has the three properties; the one technical part, how to make the construction run in polynomial time, is described but not carried out.

Start from [SAT](../np-completeness-and-cook-levin/index.md#sat), which is NP-complete by the [Cook–Levin theorem](../np-completeness-and-cook-levin/index.md#cook-levin-theorem), and remove all strings of certain lengths. Fix two lists, each covering everything of its kind:

- $M_1, M_2, \dots$ are the polynomial-time deciders. The list pairs every machine with every clock $n^c + c$, and $M_i$ runs its machine and stops it when its clock runs out. Every language in $\mathsf{P}$ is decided by some $M_i$: its algorithm appears in the list with a large enough clock.
- $f_1, f_2, \dots$ are the polynomial-time computable functions, listed the same way. Every Karp reduction is some $f_i$.

Then let

$$
L = \{\, x \in \mathrm{SAT} : s(|x|) \text{ is odd} \,\}
$$

where the stage $s(n)$ is a number that starts at $1$ and, as $n$ grows, never decreases and goes up one at a time. At the lengths of an odd stage $L$ agrees with SAT; at the lengths of an even stage $L$ is empty. Each stage has one job, and the stage moves on only once the job is done:

- Stage $2i - 1$ lasts until a string $z$ has been found on which $M_i$ gives the wrong answer about $L$.
- Stage $2i$ lasts until a string $z$ has been found on which $f_i$ fails as a reduction from SAT to $L$: $z \in \mathrm{SAT}$ but $f_i(z) \notin L$, or $z \notin \mathrm{SAT}$ but $f_i(z) \in L$.

![A strip of input lengths, divided into blocks that grow longer to the right. Stage 1 is a green block marked SAT that beats M1; stage 2 is a dashed rust block marked empty that beats f1; stage 3 is a green SAT block that beats M2; stage 4 is a dashed empty block that beats f2; and so on. Green blocks are lengths where L contains exactly the satisfiable formulas; dashed blocks are lengths where L contains no string.](assets/holes.svg)

Every stage ends, and this is where $\mathsf{P} \neq \mathsf{NP}$ is used. SAT is not in $\mathsf{P}$: if it were, every language in $\mathsf{NP}$ would reduce to it and so be in $\mathsf{P}$ by the [reduction lemma](../polynomial-time-reductions/index.md#reduction-lemma).

- If stage $2i - 1$ lasted forever, $L$ would agree with SAT at every length from some point on, so the two would differ on finitely many strings. Changing finitely many answers does not move a language into $\mathsf{P}$, so $L \notin \mathsf{P}$. Then $M_i$ is wrong about $L$ on some string, and the search finds it.
- If stage $2i$ lasted forever, $L$ would contain only strings shorter than some length. A finite language is in $\mathsf{P}$. No string would show $f_i$ failing, so $f_i$ would be a reduction $\mathrm{SAT} \le_p L$, and the reduction lemma would put SAT in $\mathsf{P}$, which it is not.

So $s(n)$ passes through every stage, and $L$ has the three properties:

- **$L \in \mathsf{NP}$.** To decide $x$, compute $s(|x|)$; if it is even, reject; if it is odd, check a satisfying assignment as for SAT. This needs $s(n)$ to be computable in time polynomial in $n$.
- **$L \notin \mathsf{P}$.** Otherwise some $M_i$ decides $L$; but stage $2i - 1$ ended at a string on which $M_i$ is wrong.
- **$L$ is not NP-complete.** Otherwise $\mathrm{SAT} \le_p L$, since SAT is in $\mathsf{NP}$, by some $f_i$; but stage $2i$ ended at a string on which $f_i$ fails.

What is left out is the search. To see whether $M_i$ is wrong on $z$, one has to know whether $z \in L$, and that means deciding whether $z$ is satisfiable, which takes time exponential in $|z|$. The way out is to be lazy. At length $n$ the search may spend only about $n$ steps in all, so it can settle only very short strings $z$, and the stage moves when that small search succeeds. Membership of those short strings in $L$ needs $s$ only at smaller lengths, which have already been computed. A string that ends a stage, once it exists, is one fixed string, and the growing budget reaches it, so every stage still ends, only late. Writing this out so that $s(n)$ is provably computable in polynomial time is the technical work of the proof; the method is called delayed, or lazy, diagonalization.

**So.** If $\mathsf{P} \neq \mathsf{NP}$, $\mathsf{NP}$ has a middle. But the language that fills it is built for the purpose: SAT with holes cut at lengths chosen by a clock that watches every algorithm. Nobody would meet it as a problem. Whether a natural problem lies in the middle is a different question.

### Candidates

No natural problem is known to be NP-intermediate, even assuming $\mathsf{P} \neq \mathsf{NP}$. None could be proved NP-intermediate outright either: such a problem is in $\mathsf{NP}$ but not in $\mathsf{P}$, so the proof would also prove $\mathsf{P} \neq \mathsf{NP}$. A candidate is a natural problem in $\mathsf{NP}$ for which, after long effort, neither a polynomial-time algorithm nor an NP-completeness proof is known, and for which there is evidence against one or both. The evidence is always conditional: "if this problem were NP-complete (or in $\mathsf{P}$), then something believed false would follow". The three standard candidates follow.

### Factoring

The decision version takes two positive integers, written in binary, and asks whether $N$ has a divisor $d$ with $1 < d \le k$; $[2, k]$ stands for the integers from $2$ to $k$.

$$
\mathrm{FACTORING} = \{ \langle N, k \rangle : \exists d \in [2, k],\ d \mid N \}
$$

The input size $n$ is the number of bits, about $\log_2 N$. Trial division up to $\sqrt{N}$ takes about $2^{n/2}$ steps, which is exponential in $n$. The decision version is as hard as factoring itself: binary search over $k$ finds the smallest divisor $p > 1$ of $N$ with about $n$ questions, $p$ is prime, and dividing by $p$ and repeating gives the whole factorization with polynomially many questions. So FACTORING is in $\mathsf{P}$ exactly when integers can be factored in polynomial time.

The evidence against NP-completeness uses the class of complements.

<a id="definition-of-conp"></a>
**coNP:** the complement of $L$ is $\overline{L} = \{0,1\}^* \setminus L$, and $\mathsf{coNP}$ is the class of languages whose complement is in $\mathsf{NP}$.

$$
\mathsf{coNP} = \{\, L : \overline{L} \in \mathsf{NP} \,\}
$$

A language in $\mathsf{coNP}$ has short certificates for its no-instances. For example, the complement of SAT (all strings that are not satisfiable formulas) is in $\mathsf{coNP}$, and nobody knows short certificates that a formula is unsatisfiable. It is believed that $\mathsf{NP} \neq \mathsf{coNP}$. (That would imply $\mathsf{P} \neq \mathsf{NP}$, since $\mathsf{P}$ is closed under complement: $\mathsf{P} = \mathsf{NP}$ would give $\mathsf{coNP} = \mathsf{P} = \mathsf{NP}$.)

> <a id="np-complete-in-conp"></a>
> **NP-complete in coNP:** if some NP-complete language $B$ is in $\mathsf{coNP}$, then $\mathsf{NP} = \mathsf{coNP}$.

**Idea.** A reduction to $B$ is also a reduction between the complements, and the complement of $B$ has a verifier. So every language in $\mathsf{NP}$ gets a verifier for its no-instances.

**Steps 1 to 6: NP is contained in coNP.**

1. Take any $A \in \mathsf{NP}$. $B$ is NP-complete, so there is a reduction $f$ computable in time $q(n)$ for a polynomial $q$.

   $$
   x \in A \iff f(x) \in B
   $$

2. Negate both sides.

   $$
   x \in \overline{A} \iff f(x) \in \overline{B}
   $$

3. $B \in \mathsf{coNP}$ means $\overline{B} \in \mathsf{NP}$: it has a polynomial-time [verifier](../verification-and-np/index.md#definition-of-np) $V$ with certificate bound $p$, a polynomial that we may take nondecreasing.

   $$
   y \in \overline{B} \iff \exists c,\ |c| \le p(|y|),\ V(y, c) = 1
   $$

4. Put $y = f(x)$ and use step 2.

   $$
   x \in \overline{A} \iff \exists c,\ |c| \le p(|\textcolor{#2d6a4f}{f(x)}|),\ V(\textcolor{#2d6a4f}{f(x)}, c) = 1
   $$

5. Define $V'(x, c)$: compute $f(x)$, reject if $|c| > p(|f(x)|)$, otherwise output $V(f(x), c)$. An algorithm writes at most one symbol per step, so $|f(x)| \le q(|x|)$; the certificates are bounded by $p(q(|x|))$ and $V'$ runs in polynomial time, by [closure of polynomials under composition](../polynomial-time-and-p/index.md#polynomial-closure).

   $$
   x \in \overline{A} \iff \exists c,\ |c| \le \textcolor{#2d6a4f}{p(q(|x|))},\ \textcolor{#2d6a4f}{V'}(x, c) = 1
   $$

6. So $\overline{A} \in \mathsf{NP}$, that is $A \in \mathsf{coNP}$. $A$ was any language in $\mathsf{NP}$.

   $$
   \mathsf{NP} \subseteq \mathsf{coNP}
   $$

**Steps 7 to 8: coNP is contained in NP.**

7. Take $L \in \mathsf{coNP}$. Its complement is in $\mathsf{NP}$, hence in $\mathsf{coNP}$ by step 6, so the complement of the complement, which is $L$, is in $\mathsf{NP}$.

   $$
   \overline{L} \in \mathsf{NP} \subseteq \mathsf{coNP} \implies \overline{\overline{L}} = L \in \mathsf{NP}
   $$

8. The two inclusions together.

   $$
   \mathsf{NP} = \mathsf{coNP} \qquad \blacksquare
   $$

**So.** A language in $\mathsf{NP} \cap \mathsf{coNP}$ is NP-complete only if $\mathsf{NP} = \mathsf{coNP}$. FACTORING is such a language.

> <a id="factoring-in-np-and-conp"></a>
> **Factoring in NP ∩ coNP:** $\mathrm{FACTORING} \in \mathsf{NP} \cap \mathsf{coNP}$.

**Idea.** A yes-instance is certified by the small divisor. A no-instance is certified by the whole prime factorization, which can be checked because primality can be tested in polynomial time.

**Steps 1 to 2: FACTORING is in NP.**

1. The certificate for $\langle N, k \rangle$ is a divisor $d$. The verifier checks $1 < d \le k$ and divides $N$ by $d$; long division takes $O(n^2)$ steps, and $d$ has at most as many bits as $k$.

   $$
   \langle N, k \rangle \in \mathrm{FACTORING} \iff \exists d:\ 1 < d \le k,\ d \mid N
   $$

2. That is a polynomial-time verifier with certificates of length at most $n$.

   $$
   \mathrm{FACTORING} \in \mathsf{NP}
   $$

**Steps 3 to 7: FACTORING is in coNP.**

3. The certificate for a no-instance is the prime factorization of $N$, primes listed with repetition (none if $N = 1$). The verifier checks the product, that every $p_j$ exceeds $k$, and that every $p_j$ is prime, using the polynomial-time primality test of Agrawal, Kayal and Saxena (2002). A string that does not encode a pair $\langle N, k \rangle$ is in the complement, and the verifier accepts it after a syntax check.

   $$
   c = (p_1, \dots, p_r), \qquad p_1 p_2 \cdots p_r = N, \quad p_j > k, \quad p_j \text{ prime}
   $$

4. The certificate is short and the checks are fast: each $p_j \ge 2$, so there are at most $\log_2 N \le n$ of them, each of at most $n$ bits.

   $$
   r \le \log_2 N \le n, \qquad |c| = O(n^2)
   $$

5. Every no-instance has an accepted certificate. If $\langle N, k \rangle \notin \mathrm{FACTORING}$, a prime factor $p \le k$ of $N$ would itself be a divisor $d$ with $1 < d \le k$; so every prime factor exceeds $k$, and the factorization passes all checks.

   $$
   \langle N, k \rangle \notin \mathrm{FACTORING} \implies p > k \text{ for every prime } p \mid N
   $$

6. Every accepted certificate is for a no-instance. By unique factorization, $p_1, \dots, p_r$ are all the prime factors of $N$. A divisor $d > 1$ of $N$ has a prime factor, which divides $N$ and so is some $p_j$.

   $$
   1 < d,\ d \mid N \implies d \ge p_j > k \text{ for some } j
   $$

7. So the complement of FACTORING has a polynomial-time verifier.

   $$
   \overline{\mathrm{FACTORING}} \in \mathsf{NP}, \qquad \mathrm{FACTORING} \in \mathsf{coNP} \qquad \blacksquare
   $$

**So.** By the [theorem above](#np-complete-in-conp), if FACTORING were NP-complete, then $\mathsf{NP} = \mathsf{coNP}$. That is why it is believed not to be NP-complete.

**Example.** Take $N = 221 = 13 \cdot 17$.

- $\langle 221, 13 \rangle \in \mathrm{FACTORING}$, certified by $d = 13$: $1 < 13 \le 13$ and $221 = 13 \cdot 17$.
- $\langle 221, 12 \rangle \notin \mathrm{FACTORING}$, certified by $(13, 17)$: $13 \cdot 17 = 221$, both exceed $12$, both are prime. Indeed the divisors of $221$ above $1$ are $13$, $17$ and $221$, all above $12$.
- Binary search over $k$ between $2$ and $221$ asks at most $8$ questions ($2^8 = 256 > 220$) and finds where the answer turns from no to yes, between $k = 12$ and $k = 13$. So the smallest prime factor is $13$, and $221 / 13 = 17$.

**What is known.** FACTORING is in $\mathsf{NP} \cap \mathsf{coNP}$. It can be solved in polynomial time on a quantum computer (Shor, 1994). It is not known to be in $\mathsf{P}$. The fastest known classical method, the general number field sieve, takes time about $\exp\big(O(n^{1/3} (\log n)^{2/3})\big)$ on $n$-bit numbers, and even that bound rests on heuristic assumptions rather than a proof.

**What is believed.** That FACTORING is not NP-complete, because that would give $\mathsf{NP} = \mathsf{coNP}$. That it is not in $\mathsf{P}$: this is a working assumption of cryptography, since RSA is broken by fast factoring. Neither is proved.

### Graph isomorphism

Two graphs $G = (V, E)$ and $H = (V', E')$ are isomorphic, $G \cong H$, if some bijection $\pi : V \to V'$ maps edges exactly to edges: for all $u, v \in V$,

$$
\{u, v\} \in E \iff \{\pi(u), \pi(v)\} \in E'
$$

The problem asks whether two given graphs are isomorphic.

$$
\mathrm{GI} = \{\, \langle G, H \rangle : G \cong H \,\}
$$

GI is in $\mathsf{NP}$: the certificate is $\pi$, given as a list of images. The verifier checks that $|V| = |V'|$, that $\pi$ is a bijection (no vertex of $V'$ is hit twice), and the condition above for each of the $n(n-1)/2$ pairs of vertices.

**Why it is believed not to be NP-complete.** Two pieces of evidence.

- *Non-isomorphism has a short randomized proof.* A verifier holding $G_1$ and $G_2$ picks $i \in \{1, 2\}$ at random, relabels the vertices of $G_i$ at random, and sends the result to a prover, who must say which $i$ was picked. If $G_1 \not\cong G_2$, the prover can always tell. If $G_1 \cong G_2$, the relabelled graph carries no information about $i$, and the prover is right with probability $\frac{1}{2}$. This protocol is due to Goldreich, Micali and Wigderson (1986). Together with Goldwasser and Sipser's conversion of such protocols to ones where the verifier's coins are public (1986), it places the complement of GI in a randomized analogue of $\mathsf{NP}$, the class $\mathsf{AM}$. Boppana, Håstad and Zachos (1987) showed that if $\mathsf{coNP} \subseteq \mathsf{AM}$, the polynomial hierarchy (a tower of classes built on $\mathsf{NP}$ and $\mathsf{coNP}$) collapses to its second level, which is believed false. If GI were NP-complete, the complement of every language in $\mathsf{NP}$ would reduce to the complement of GI, giving $\mathsf{coNP} \subseteq \mathsf{AM}$ and that collapse.
- *GI has a quasi-polynomial algorithm.* László Babai announced in 2015 an algorithm that decides GI in time $2^{(\log n)^{O(1)}}$ for graphs with $n$ vertices; the previous best general bound, from 1983 (Babai and Luks), was $2^{O(\sqrt{n \log n})}$. In January 2017 Harald Helfgott found an error in the analysis; Babai repaired it within days, and the quasi-polynomial bound stands. If GI were NP-complete, 3-SAT would reduce to it, and a formula with $n$ variables (at most $(2n)^3$ distinct clauses) would become graphs with a number of vertices polynomial in $n$, decided in time $2^{(\log n)^{O(1)}}$. That would refute the exponential time hypothesis of Impagliazzo and Paturi, that for some constant $\delta > 0$ no algorithm decides 3-SAT on $n$ variables in time $2^{\delta n}$.

**What is known.** GI is in $\mathsf{NP}$, its complement is in $\mathsf{AM}$, and it can be decided in quasi-polynomial time. It is not known to be in $\mathsf{P}$, nor in $\mathsf{coNP}$. Many special cases are in $\mathsf{P}$, among them planar graphs (Hopcroft and Wong, 1974) and graphs of bounded degree (Luks, 1982).

**What is believed.** That GI is not NP-complete: that would collapse the polynomial hierarchy and refute the exponential time hypothesis. Unlike factoring, there is no shared belief that GI is outside $\mathsf{P}$, and no cryptography rests on its hardness. It is a candidate because neither a polynomial-time algorithm nor NP-hardness has been found.

### The minimum circuit size problem

A Boolean circuit computes a function $\{0,1\}^m \to \{0,1\}$ from its inputs with AND and OR gates of fan-in two and NOT gates; its size is the number of gates. MCSP gives a function as its whole truth table $T \in \{0,1\}^{2^m}$ and asks whether a small circuit computes it. Write $\mathrm{size}(T)$ for the fewest gates of a circuit that computes the function with truth table $T$.

$$
\mathrm{MCSP} = \{\, \langle T, s \rangle : \mathrm{size}(T) \le s \,\}
$$

The input has length about $N = 2^m$, so polynomial time means polynomial in $2^m$, not in $m$. Papers differ slightly in the gates allowed and in whether NOT gates count; the facts below are stated for the usual choices.

MCSP is in $\mathsf{NP}$. Every function has a circuit with fewer than $(m+1)2^m \le N^2$ gates (write it as an OR of one AND term per true row), so for larger $s$ the answer is yes. Otherwise the certificate is a circuit with at most $s < N^2$ gates, and the verifier evaluates it on all $2^m = N$ inputs and compares with $T$, in time polynomial in $N$.

**Why it is believed not to be in P.** Kabanets and Cai (2000) observed, using Razborov and Rudich's natural proofs, that a fast algorithm for MCSP tells pseudorandom functions from random ones: the truth table of a pseudorandom function has a small circuit, while the truth table of a truly random function almost never does. They concluded, for example, that Blum integers could then be factored faster than any known algorithm does. The stronger statement, that $\mathrm{MCSP} \in \mathsf{P}$ (even $\mathrm{MCSP} \in \mathsf{BPP}$) would mean that one-way functions do not exist, and with them most of cryptography, was proved by Allender, Buhrman, Koucký, van Melkebeek and Ronneburger (2006): a randomized polynomial-time algorithm that may ask MCSP questions inverts any polynomial-time function on average.

**Why its NP-completeness is open.** Here the evidence is mixed.

- *No hardness proof is known, and restricted ones are ruled out.* Murray and Williams (2015) showed that if MCSP is NP-hard under polynomial-time Karp reductions, then $\mathsf{EXP} \neq \mathsf{ZPP}$, a separation of complexity classes that nobody knows how to prove. So an NP-hardness proof by an ordinary reduction would have to prove a new lower bound along the way. They also showed, unconditionally, that MCSP is not NP-hard under very local reductions, in which each output bit is computed in time $n^{1/2 - \varepsilon}$. Earlier, Kabanets and Cai (2000) showed that NP-hardness under a restricted kind of reduction they call natural would imply circuit lower bounds that are not known.
- *Close relatives are hard.* Minimizing a formula in disjunctive normal form given its truth table is NP-complete (Masek, unpublished manuscript, 1979). The version where the truth table may leave some rows unspecified is NP-hard under randomized reductions (Hirahara, 2022), and so is the version for functions with several outputs (Ilango, Loff and Oliveira, 2020).
- *Other candidates reduce to it.* Graph isomorphism reduces to MCSP by a randomized polynomial-time algorithm that may ask MCSP several questions (Allender and Das, 2014).

**What is known.** MCSP is in $\mathsf{NP}$. It is not known to be in $\mathsf{P}$ and not known to be NP-complete; showing NP-completeness by a polynomial-time Karp reduction would prove $\mathsf{EXP} \neq \mathsf{ZPP}$.

**What is believed.** That MCSP is not in $\mathsf{P}$, since otherwise one-way functions do not exist. On NP-completeness there is no consensus. The results above rule out only restricted reductions, or show that a hardness proof would need new lower bounds; unlike factoring and GI, there is no evidence against NP-hardness under general reductions, and the recent hardness results for its variants point the other way. It is a candidate mainly because neither has been proved.

### What is known and what is believed

| | FACTORING | GI | MCSP |
| --- | --- | --- | --- |
| In $\mathsf{NP}$ | yes | yes | yes |
| Also known | in $\mathsf{coNP}$; polynomial time on a quantum computer | quasi-polynomial time; complement in $\mathsf{AM}$ | GI reduces to it (randomized) |
| If it were NP-complete | $\mathsf{NP} = \mathsf{coNP}$ | the polynomial hierarchy collapses; the exponential time hypothesis fails | a proof by Karp reduction would also prove $\mathsf{EXP} \neq \mathsf{ZPP}$ |
| If it were in $\mathsf{P}$ | RSA is broken | nothing believed false is known to follow | no one-way functions |
| Believed | not in $\mathsf{P}$, not NP-complete | not NP-complete; in $\mathsf{P}$ is open | not in $\mathsf{P}$; NP-complete is open |

### Remarks

**Many levels.** Ladner's argument gives more than one middle language. For any decidable language $B \notin \mathsf{P}$ it builds $A \notin \mathsf{P}$ with $A \le_p B$ but not $B \le_p A$. Starting from SAT and repeating, $\mathsf{P} \neq \mathsf{NP}$ gives an infinite chain of languages in $\mathsf{NP} \setminus \mathsf{P}$, each strictly easier than the one before.

**Cook reductions.** The same construction, run against the list of polynomial-time [Cook reductions](../polynomial-time-reductions/index.md#cook-reduction) instead of the list $f_1, f_2, \dots$, gives a language in $\mathsf{NP} \setminus \mathsf{P}$ that is not NP-complete even under Cook reductions. An even stage still ends: while $L$ is finite, a Cook reduction from SAT to $L$ can answer its own questions about $L$ from a finite table.

**A second proof.** Arora and Barak's textbook proves Ladner's theorem by padding instead of cutting holes: a formula $\varphi$ of length $n$ is padded with $n^{H(n)}$ extra symbols, where $H$ is a slowly growing function defined, like the stage $s$, by watching the machines $M_i$ on short inputs.

### Where it is used

No later chapter of P vs NP relies on this one.
<!-- recovered:end -->

## Items to Recheck

- Written by an agent; the author has not reviewed this version yet.
- Citations in the candidates sections were checked by a reviewer, except Masek (1979), an unpublished manuscript.
- The padding proof in Arora–Barak is usually credited to Impagliazzo; left off the page until checked.
- Whether Babai's algorithm has appeared in a refereed journal; the page says only that it was announced in 2015 and repaired in 2017.
- "Where it is used" is a sentence, not bullets: no later chapter relies on this one.
