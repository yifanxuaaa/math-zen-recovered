---
id: "note-polynomial-time-and-p"
type: "note"
title: "Polynomial Time and the Class P"
primary_topic: "complexity"
status: "draft"
origin: "new"
tags: []
---

# Polynomial Time and the Class P

> What does it mean for a problem to be easy?

## Writing

<!-- recovered:start -->
### What it is

**Decision problems.** Fix the alphabet $\{0,1\}$. A decision problem is a language $L \subseteq \{0,1\}^*$: the set of inputs whose answer is yes. An input $x$ is a yes-instance when $x \in L$, and its size is its length $|x| = n$. Graphs, formulas and numbers are written as strings by a fixed encoding $\langle \cdot \rangle$: a graph $G = (V, E)$ by its adjacency matrix, a number in binary. A string that encodes no instance is a no-instance. For example,

$$
\mathrm{PATH} = \{ \langle G, s, t \rangle : G \text{ is a directed graph with a path from } s \text{ to } t \}
$$

**Running time.** The model of computation is a deterministic Turing machine with a fixed number of tapes. A machine $M$ decides $L$ if on every input $x$ it halts, and it accepts exactly when $x \in L$. Write $t_M(x)$ for the number of steps $M$ takes on $x$. Its running time is the worst case over the inputs of each size:

$$
T_M(n) = \max_{x \in \{0,1\}^n} t_M(x)
$$

**Polynomials.** In this path a polynomial is $p(n) = a_k n^k + \dots + a_1 n + a_0$ with nonnegative integer coefficients $a_i$. This loses nothing: a bound by any polynomial is also a bound by one of these, after each coefficient is replaced by the next integer at least its absolute value. $M$ runs in polynomial time if $T_M(n) \le p(n)$ for every $n$ and some polynomial $p$.

<a id="definition-of-p"></a>
**Definition of P:** $\mathsf{P}$ is the class of languages that some machine decides in polynomial time.

$$
\mathsf{P} = \{ L \subseteq \{0,1\}^* : \text{some } M \text{ decides } L \text{ and } T_M(n) \le p(n) \text{ for all } n, \text{ for a polynomial } p \}
$$

"Easy" in this path means "in $\mathsf{P}$".

<a id="polynomial-time-function"></a>
**Function computed in polynomial time:** a function $f : \{0,1\}^* \to \{0,1\}^*$ is computable in time $p(n)$ if some machine, on every input $x$, halts within $p(|x|)$ steps with $f(x)$ written on a tape set aside for the output. It is computable in polynomial time if $p$ is a polynomial. The reductions of later chapters are such functions.

### Why polynomials

Polynomials are the smallest class of bounds that contains the linear ones and is closed under sums and products, and those are the ways algorithms combine: one step after another adds running times, and a loop multiplies them. Feeding one algorithm's output to another composes them. The class survives all three.

> <a id="polynomial-closure"></a>
> **Lemma 1: polynomial closure.** If $p$ and $q$ are polynomials, then so are $p + q$, $p \cdot q$ and $p \circ q$, and each of them is nondecreasing on $n \ge 0$. Consequently, if $f$ is computable in time $p(n)$ and a machine $M$ runs in time $q(n)$, then one machine computes $f(x)$ and runs $M$ on it within
>
> $$
> 2p(n) + q(p(n))
> $$
>
> steps, where $n = |x|$, and this bound is again a polynomial.

**Idea.** Expanding shows that the three operations keep the coefficients nonnegative integers. For the machines, an output cannot be longer than the number of steps spent writing it, so $M$ runs on an input of length at most $p(n)$.

Write $p(n) = \sum_{i=0}^{k} a_i n^i$ and $q(n) = \sum_{j=0}^{l} b_j n^j$, with $a_i = 0$ for $i > k$ and $b_j = 0$ for $j > l$.

**Steps 1 to 4: the three operations.**

1. Add coefficients of equal powers. Sums of nonnegative integers are nonnegative integers.

   $$
   p(n) + q(n) = \sum_{i=0}^{\max(k, l)} (a_i + b_i)\, n^i
   $$

2. Multiply out. The coefficient of $n^s$ is a sum of products $a_i b_j$, again a nonnegative integer.

   $$
   p(n)\, q(n) = \sum_{s=0}^{k+l} \Big( \sum_{i + j = s} a_i b_j \Big) n^s
   $$

3. Substitute $q(n)$ for $n$. Each power $q(n)^i$ is a product of $i$ copies of $q$, a polynomial by step 2 ($q^0 = 1$). Multiplying by $a_i$ and summing over $i$ keeps a polynomial, by steps 2 and 1.

   $$
   p(q(n)) = \sum_{i=0}^{k} a_i\, q(n)^i
   $$

4. Each term $a_i n^i$ is nondecreasing on $n \ge 0$ because $a_i \ge 0$, so their sum is. This holds for every polynomial, so for the three of steps 1 to 3.

   $$
   0 \le n \le n' \implies p(n) \le p(n')
   $$

**Steps 5 to 7: the machines.**

5. Build one machine $M'$ with the tapes of both machines. It first computes $f(x)$ on a tape of its own, in at most $p(n)$ steps. A head writes at most one symbol per step, so the output is no longer than the time.

   $$
   |f(x)| \le p(n)
   $$

6. $M'$ moves that tape's head back to the start, at most $p(n)$ steps since it went at most $p(n)$ cells out, and then runs $M$ with that tape as $M$'s input tape. $M$ halts within $q(|f(x)|)$ steps, which step 4 bounds through step 5.

   $$
   q(|f(x)|) \le q(p(n))
   $$

7. Add the three phases. The total is a polynomial by steps 1 and 3.

   $$
   t_{M'}(x) \le p(n) + p(n) + q(p(n)) = 2p(n) + q(p(n)) \qquad \blacksquare
   $$

**So.** Polynomial-time algorithms run one after another, each on the previous one's output, stay polynomial. So does a loop that runs a polynomial number of times with a polynomial-time body, by step 2. Smaller classes do not survive all of this. Linear time survives running algorithms in sequence, but not loops: $n$ runs of a linear-time body take time $n^2$. No fixed degree survives composition: two quadratic-time algorithms in a row can take time $n^4$.

<a id="model-robustness"></a>
**Model robustness:** the model does not matter, up to a polynomial. A multitape machine that runs in time $t(n)$ can be simulated by a one-tape machine in time $O(t(n)^2)$, and random-access machines with words of $O(\log n)$ bits and Turing machines simulate each other with polynomial overhead. So $\mathsf{P}$ is the same class for every reasonable deterministic model, although the exact running time of an algorithm, $n$ or $n^2$, is not. This is stated here, not proved (Sipser, ch. 7.1; Arora–Barak, ch. 1). It is a second reason to forget the degree and keep only "polynomial".

**Polynomials grow tamely.** A faster machine helps a polynomial algorithm by a factor and an exponential one by an addition. With a budget of $B$ steps, the largest input that fits is

$$
n^k \le B \iff n \le B^{1/k}, \qquad\qquad 2^n \le B \iff n \le \log_2 B
$$

so a machine $1000$ times faster multiplies the largest input of an $n^k$ algorithm by $1000^{1/k}$, and adds $\log_2 1000 \approx 10$ to that of a $2^n$ algorithm.

![Running times n squared, n cubed and 2 to the n on logarithmic axes. The two polynomials are straight lines, with slopes 2 and 3; 2 to the n bends upward into a wall. Dashed lines mark budgets of 10 to the 12 and 10 to the 15 steps. Within 10 to the 12 steps, n squared reaches inputs of size 10 to the 6, n cubed 10 to the 4, and 2 to the n only 39. A machine 1000 times faster moves these to about 3 times 10 to the 7, 10 to the 5, and 49.](assets/growth.svg)

### Example: PATH

> <a id="path-in-p"></a>
> **Theorem 1: PATH is in P.** Some machine decides $\mathrm{PATH}$ in polynomial time.

The machine $M$ marks the vertices it can reach from $s$, one layer of edges at a time. On input $\langle G, s, t \rangle$, where $G$ has $n$ vertices:

1. If the input does not encode a directed graph and two of its vertices, reject.
2. Mark $s$.
3. Scan all pairs $(a, b)$ of vertices, and mark $b$ whenever $(a, b) \in E$, $a$ is marked and $b$ is not. Repeat the scan until one scan marks nothing.
4. Accept if $t$ is marked, and reject otherwise.

**Idea.** The marked set grows until no edge leaves it, and a set that contains $s$ and that no edge leaves contains everything reachable from $s$. Each scan but the last adds a vertex, so there are at most $n$ scans.

Let $R$ be the set of vertices reachable from $s$, with $s \in R$ by the path of length 0. Take an input that encodes a graph; the others are rejected by line 1 and are not in $\mathrm{PATH}$.

**Steps 1 to 4: $M$ decides PATH.**

1. Only reachable vertices are marked. $s \in R$, and $b$ is marked only along an edge $(a, b)$ from a marked $a$, so a path from $s$ to $a$ followed by $(a, b)$ reaches $b$. By induction on the order of marking:

   $$
   \text{marked} \subseteq R
   $$

2. When the repetition stops, its last scan marked nothing. So no edge leads from a marked vertex to an unmarked one.

   $$
   (a, b) \in E \text{ and } a \text{ marked} \implies b \text{ marked}
   $$

3. Every reachable vertex is marked. Take $v \in R$ and a path $s = v_0, v_1, \dots, v_k = v$. The vertex $v_0 = s$ is marked, and step 2 carries the mark along each edge $(v_{i-1}, v_i)$.

   $$
   v_0 \text{ marked} \implies v_1 \text{ marked} \implies \cdots \implies v_k = v \text{ marked}
   $$

4. Steps 1 and 3 give $\text{marked} = R$, so $M$ accepts exactly the yes-instances.

   $$
   M \text{ accepts } \langle G, s, t \rangle \iff t \in R \iff \langle G, s, t \rangle \in \mathrm{PATH}
   $$

**Steps 5 to 7: $M$ runs in polynomial time.**

5. Every scan but the last marks at least one new vertex. There are $n$ vertices and $s$ is marked before the first scan.

   $$
   \#\text{scans} \le (n - 1) + 1 = n
   $$

6. Let $N = |\langle G, s, t \rangle|$; the adjacency matrix alone has $n^2$ bits, so $n \le n^2 \le N$. A scan looks at $n^2$ pairs. For each it reads one entry of the matrix and two marks, kept on a work tape of $n$ cells; moving the heads there and back takes at most $cN$ steps, for a constant $c$ that depends on $M$ only.

   $$
   \text{steps per scan} \le n^2 \cdot cN
   $$

7. Checking the encoding in line 1 and reading the mark of $t$ in line 4 take at most $cN^2$ more steps, with $c$ larger if needed. Add up, using $n \le N$ and $n^2 \le N$.

   $$
   T_M(N) \le n \cdot n^2 \cdot cN + cN^2 \le cN^3 + cN^2 \qquad \blacksquare
   $$

**So.** $\mathrm{PATH} \in \mathsf{P}$. On a random-access machine, breadth-first search does the same in $O(n + m)$ steps for $m = |E|$, given adjacency lists. The bound $cN^3$ on a Turing machine is cruder, but both are polynomials, and membership in $\mathsf{P}$ asks for nothing more.

### Remarks

- **Search versus decision.** $\mathsf{P}$ contains only yes-or-no questions. The search version of PATH asks for a path, not just whether one exists. $M$ finds one if each vertex records the vertex it was marked from: follow the records back from $t$. A search problem is never easier than its decision version, since an answer to the search settles the decision. For the problems of this path the converse holds too, up to a polynomial: a solution can be found with polynomially many yes-or-no questions, as [chapter 2](../verification-and-np/index.md#p-vs-np-question) shows. Those questions are about a language of prefixes of solutions, which is in $\mathsf{NP}$; for an NP-complete problem it therefore reduces to the problem itself, so the questions can all be asked of the decision problem. Optimization problems become decision problems with a threshold: "is there a path from $s$ to $t$ with at most $k$ edges?"
- **Numbers are written in binary.** A number $N$ takes about $\log_2 N$ bits, so an algorithm that takes $N$ steps on input $N$, such as trying every divisor, takes time exponential in the input size. Written in unary, the same algorithm would look polynomial. This is why [SUBSET-SUM](../classic-np-complete-problems/index.md#subset-sum) can be NP-complete although it has an algorithm whose time is polynomial in the values of its numbers.
- **The encoding does not matter either.** Reasonable encodings of the same objects, such as adjacency matrices and adjacency lists, convert into each other in polynomial time, so by Lemma 1 a language is in $\mathsf{P}$ under one exactly when it is under the other. Unary numbers are not a reasonable encoding in this sense: the conversion from binary is exponential.
- **Polynomial is not the same as fast.** An algorithm that takes $n^{100}$ steps is in $\mathsf{P}$ and useless, and an exponential algorithm can be fine for the inputs that occur. The choice of $\mathsf{P}$ (the Cobham–Edmonds thesis) rests on the closure and robustness above, and on experience: the polynomial algorithms found for natural problems usually have small exponents.
- **Randomized and quantum machines are not covered.** Robustness is claimed only for deterministic models. Whether randomness helps in polynomial time is open, and so is whether quantum computers can do in polynomial time what deterministic ones cannot.

### Where it is used

- [Verification and the Class NP, definition of NP](../verification-and-np/index.md#definition-of-np): a verifier is a polynomial-time machine, and [P is contained in NP](../verification-and-np/index.md#p-subset-np) is proved from the definition of $\mathsf{P}$.
- [Polynomial-Time Reductions, reduction lemma](../polynomial-time-reductions/index.md#reduction-lemma): running a decider on a reduction's output, and composing two reductions in [transitivity](../polynomial-time-reductions/index.md#transitivity), stay polynomial by Lemma 1.
- [NP-Completeness and the Cook–Levin Theorem](../np-completeness-and-cook-levin/index.md#cook-levin-theorem): the formula built from a verifier must have size polynomial in the input, and be written in polynomial time.
- [NP-Intermediate Problems, definition](../np-intermediate-problems/index.md#np-intermediate): an NP-intermediate language is one that is not in $\mathsf{P}$, among other things.
- [Coping with NP-Hardness, approximation ratio](../coping-with-np-hardness/index.md#approximation-ratio): an approximation algorithm is required to run in polynomial time.
<!-- recovered:end -->

## Items to Recheck

- Written by an agent; the author has not reviewed this version yet.
- The robustness of $\mathsf{P}$ across machine models is stated, not proved.
- The running time of the PATH machine is counted on a multitape Turing machine with a generous constant $c$; the constant is not worked out.
