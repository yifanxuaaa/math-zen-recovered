---
id: "note-coping-with-np-hardness"
type: "note"
title: "Coping with NP-Hardness"
primary_topic: "complexity"
status: "draft"
origin: "new"
tags: []
---

# Coping with NP-Hardness

> What do we do when a problem is NP-hard?

## Prerequisites

- [Polynomial Time and the Class P](../polynomial-time-and-p/index.md)
- [Verification and the Class NP](../verification-and-np/index.md)
- [Polynomial-Time Reductions](../polynomial-time-reductions/index.md)
- [Classic NP-Complete Problems](../classic-np-complete-problems/index.md)

## Writing

<!-- recovered:start -->
### What it is

[VERTEX-COVER](../classic-np-complete-problems/index.md#vertex-cover), [HAMILTONIAN-CYCLE](../classic-np-complete-problems/index.md#hamiltonian-cycle) and [TSP](../classic-np-complete-problems/index.md#tsp) are NP-complete. The optimization versions of VERTEX-COVER and TSP are then hard too: an algorithm that found a smallest cover or a cheapest tour in polynomial time would decide the decision version by comparing the optimum with the bound $k$, and by the [reduction lemma](../polynomial-time-reductions/index.md#reduction-lemma) that would give $\mathsf{P} = \mathsf{NP}$. Unless $\mathsf{P} = \mathsf{NP}$, something has to give: optimality, polynomial time in the worst case, or generality. This chapter gives up optimality, with a guarantee.

A **minimization problem** assigns to each instance $x$ a nonempty set $F(x)$ of feasible solutions and to each $y \in F(x)$ a cost $c(y) \ge 0$. The optimum is

$$
\mathrm{OPT}(x) = \min_{y \in F(x)} c(y)
$$

<a id="approximation-ratio"></a>
**Approximation ratio:** let $\alpha \ge 1$, a constant or a function $\alpha(n)$ of a size $n$ of the instance (in this chapter, its number of vertices or cities). An **$\alpha$-approximation algorithm** is a polynomial-time algorithm $A$ that, on every instance $x$, returns a feasible solution $A(x) \in F(x)$ with

$$
c(A(x)) \le \alpha \cdot \mathrm{OPT}(x)
$$

The approximation ratio of $A$ is the smallest such $\alpha$. For a maximization problem the condition reads $c(A(x)) \ge \mathrm{OPT}(x) / \alpha$. Ratio 1 means the algorithm is exact.

The guarantee is for every instance, including the worst; and $\mathrm{OPT}(x)$ is unknown, so a proof of a ratio always compares $A(x)$ with a **lower bound** on $\mathrm{OPT}(x)$ that the algorithm can see.

The three problems of this chapter, on a graph $G = (V, E)$ with $n = |V|$ and $m = |E|$:

- A **vertex cover** is a set $C \subseteq V$ that contains at least one endpoint of every edge. The problem: find a smallest one; $\mathrm{OPT}(G)$ is its size.
- A **TSP instance** has $n \ge 3$ cities and a weight $w(u, v) = w(v, u) \ge 0$, an integer, for every pair of distinct cities. A **tour** is a cycle through all $n$ cities, each once; its cost $w(H)$ is the sum of the weights of its $n$ edges. The problem: find a cheapest tour.
- The weights are **metric** if, with $w(v, v) = 0$, they satisfy the triangle inequality: $w(u, v) \le w(u, x) + w(x, v)$ for all cities $u, v, x$. A direct trip is never longer than a detour.

### Vertex cover: a factor of 2 from a matching

A **matching** is a set of edges no two of which share an endpoint.

**Algorithm (matching cover).**

1. Start with $M = \emptyset$ and every vertex unmarked.
2. Go through the edges in any order. For an edge $\{u, v\}$ whose endpoints are both unmarked, add it to $M$ and mark $u$ and $v$.
3. Return the set $C$ of marked vertices.

> <a id="vertex-cover-approximation"></a>
> **Theorem 1: VERTEX-COVER has a 2-approximation.** The matching cover algorithm runs in time $O(n + m)$ and, on every graph $G$, returns a vertex cover $C$ with
>
> $$
> |C| \le 2 \cdot \mathrm{OPT}(G)
> $$

**Idea.** Every vertex cover, the optimal one included, must contain an endpoint of each edge of $M$, and these endpoints are all different. So $|M|$ is a lower bound on $\mathrm{OPT}$, and the algorithm takes exactly $2|M|$ vertices.

**Steps 1 to 4: the algorithm returns a vertex cover, fast.**

1. Each edge is read once, with two look-ups of a mark.

   $$
   \text{time} = O(n + m)
   $$

2. An edge enters $M$ only when both its endpoints are unmarked, and then both are marked, so no later edge of $M$ can touch them.

   $$
   e, e' \in M,\ e \ne e' \implies e \cap e' = \emptyset
   $$

3. The marked vertices are exactly the endpoints of the edges of $M$, two per edge, all different by step 2.

   $$
   |C| = 2|M|
   $$

4. Take any edge $\{u, v\}$. When it was read, either it was added, which marked both endpoints, or one endpoint was already marked; marks are never removed.

   $$
   \{u, v\} \in E \implies u \in C \ \text{or}\ v \in C
   $$

**Steps 5 to 7: an optimal cover has at least $|M|$ vertices.**

5. Let $C^*$ be a smallest vertex cover. It covers every edge of $M$, so each $e \in M$ has an endpoint in $C^*$; choose one and call it $g(e)$.

   $$
   g : M \to C^*, \qquad g(e) \in e \cap C^*
   $$

6. Different edges of $M$ have no endpoint in common (step 2), so $g$ is one-to-one.

   $$
   |M| \le |C^*| = \mathrm{OPT}(G)
   $$

7. Put steps 3 and 6 together.

   $$
   |C| = 2|M| \le \textcolor{#2d6a4f}{2 \cdot \mathrm{OPT}(G)} \qquad \blacksquare
   $$

**So** a cover at most twice the smallest is found in linear time, although finding the smallest is NP-hard. The factor 2 is tight for this algorithm: on a graph made of $k$ separate edges, $M$ takes all of them, so $|C| = 2k$ while $\mathrm{OPT} = k$.

In the graph below the algorithm reads the edges in the order 1 to 6. It takes edge 1, $\{a, b\}$; skips edge 2 because $b$ is marked; takes edge 3, $\{c, d\}$; and skips the rest. It returns $C = \{a, b, c, d\}$. The smallest cover is $\{b, d\}$: two vertices, one in each edge of $M$, which is the map $g$ of step 5. Here the ratio is exactly 2.

![A graph with the seven vertices a to g. The path a, b, c, d, e runs left to right; f hangs below b and g below d. The edges are numbered 1 to 6 in the order a-b, b-c, c-d, d-e, b-f, d-g. Edges 1 and 3 are thick: they form the matching. Their endpoints a, b, c and d are shaded: the cover returned, 4 vertices. The vertices b and d are circled: an optimal cover of 2 vertices, one in each matching edge.](assets/vertex-cover.svg)

### Metric TSP: a factor of 2 from a tree

A tour with one edge removed is a spanning tree, so the cheapest spanning tree is a lower bound on the cheapest tour. The algorithm walks around that tree and takes shortcuts.

**Algorithm (tree tour).**

1. Pick any city $r$. Compute a minimum spanning tree $T$ of the complete graph on the cities, with the weights $w$, rooted at $r$.
2. Walk around $T$: the walk $W(v)$ from a city $v$ is $v$, then, for each child $c$ of $v$ in turn, the walk $W(c)$ followed by $v$ again. Let $W = W(r)$, a closed walk from $r$ back to $r$.
3. Return the tour $H$ that visits the cities in the order in which they first appear in $W$, and then returns to $r$.

> <a id="metric-tsp-approximation"></a>
> **Theorem 2: metric TSP has a 2-approximation.** If the weights $w$ are metric, the tree tour algorithm runs in polynomial time and returns a tour $H$ with
>
> $$
> w(H) \le 2 \cdot \mathrm{OPT}(w)
> $$

**Idea.** The tree costs at most $\mathrm{OPT}$. The walk around it uses every tree edge twice, so it costs $2\,w(T)$. Skipping cities already visited replaces pieces of the walk by direct edges, which by the triangle inequality are no longer.

![Three panels on the same eight cities in the plane. First, the minimum spanning tree T, rooted at r, of weight 9.81, while the cheapest tour has weight 11.81. Second, the walk W around the tree: every tree edge is travelled twice, once in each direction, for weight 19.62. Third, the tour H, with the cities numbered in the order of their first visit; the edges of H that are not tree edges are dashed shortcuts. Its weight is 14.22.](assets/mst-doubling.svg)

**Step 1: polynomial time.**

1. Prim's algorithm finds $T$ in time $O(n^2)$ on the complete graph, and the walk has $2(n-1)$ steps, one pass over $T$.

   $$
   \text{time} = O(n^2)
   $$

**Steps 2 to 3: the tree is no more than the best tour.**

2. Let $H^*$ be a cheapest tour and $e$ one of its edges. Removing $e$ leaves a path through all $n$ cities, which is a spanning tree $P$. Weights are nonnegative.

   $$
   \begin{aligned} w(P) &= w(H^*) - w(e) \\ &\le w(H^*) = \mathrm{OPT}(w) \end{aligned}
   $$

3. $T$ has the least weight of all spanning trees, $P$ among them.

   $$
   w(T) \le w(P) \le \mathrm{OPT}(w)
   $$

**Steps 4 to 5: the walk costs twice the tree.**

4. In $W(v)$ the edge from $v$ to a child $c$ is travelled once on the way into $W(c)$ and once on the way back to $v$, and $W(c)$ uses only edges below $c$. By induction from the leaves, $W$ travels every edge of $T$ exactly twice.

   $$
   w(W) = 2\,w(T)
   $$

5. Use step 3.

   $$
   w(W) \le 2 \cdot \mathrm{OPT}(w)
   $$

**Steps 6 to 9: shortcuts cost nothing extra.**

6. Write the walk as $W = (a_0, a_1, \dots, a_L)$ with $a_0 = a_L = r$ and $L = 2(n-1)$. Let $p_1 < p_2 < \dots < p_n$ be the positions where the cities first appear, so $p_1 = 0$ and $H$ visits $a_{p_1}, \dots, a_{p_n}$; put $p_{n+1} = L$, so that $a_{p_{n+1}} = r$ closes the tour.

   $$
   w(H) = \sum_{i=1}^{n} w(a_{p_i}, a_{p_{i+1}})
   $$

7. Between positions $p_i$ and $p_{i+1}$ the walk goes from $a_{p_i}$ to $a_{p_{i+1}}$; the triangle inequality, applied once for each city in between, says the direct edge is no longer than that piece of the walk.

   $$
   w(a_{p_i}, a_{p_{i+1}}) \le \sum_{j = p_i + 1}^{p_{i+1}} w(a_{j-1}, a_j)
   $$

8. Add over $i = 1, \dots, n$. The ranges $p_i + 1, \dots, p_{i+1}$ together cover $1, \dots, L$, each index once.

   $$
   w(H) \le \sum_{j=1}^{L} w(a_{j-1}, a_j) = w(W)
   $$

9. Put steps 5 and 8 together.

   $$
   w(H) \le w(W) \le \textcolor{#2d6a4f}{2 \cdot \mathrm{OPT}(w)} \qquad \blacksquare
   $$

**So** the triangle inequality is used once, in step 7, and the factor 2 is lost only by travelling each tree edge twice. Christofides' algorithm (1976) reaches $\frac{3}{2}$ by adding to $T$ a cheapest perfect matching on its odd-degree vertices instead of a second copy of $T$.

In the picture the cities are points in the plane and $w$ is the straight-line distance, which is metric. The tree weighs $9.81$, the walk $2 \times 9.81 = 19.62$, and the tour, $r, a, b, c, e, f, d, g, r$, weighs $14.22$. The cheapest tour, found by trying all of them, weighs $11.81$: the ratio on this instance is about $1.20$, well inside the guarantee. These weights are real numbers rather than integers; the algorithm and the proof use only that the weights are nonnegative and metric, so they hold for real weights too.

### General TSP: no factor at all

Without the triangle inequality, no ratio can be guaranteed, not even a huge one.

> <a id="tsp-inapproximability"></a>
> **Theorem 3: general TSP has no approximation unless P = NP.** Let $\alpha(n) \ge 1$ be any function such that the integer $\lceil \alpha(n) \rceil$ can be computed in time polynomial in $n$: any constant, $n^2$, $2^n$. If some polynomial-time algorithm is an $\alpha(n)$-approximation algorithm for TSP on $n$ cities, then
>
> $$
> \mathsf{P} = \mathsf{NP}
> $$

**Idea.** Turn a graph $G$ into a TSP instance in which the edges of $G$ cost 1 and the missing edges cost more than $\alpha(n)$ times $n$. A Hamiltonian cycle then gives a tour of cost $n$, and without one every tour costs more than $\alpha(n) \cdot n$. The gap is so wide that even an approximate tour shows which side we are on.

Let $A$ be the $\alpha(n)$-approximation algorithm.

**Steps 1 to 3: build a TSP instance from a graph.**

1. Let $G = (V, E)$ be an instance of HAMILTONIAN-CYCLE with $n \ge 3$ vertices (a graph with fewer than 3 vertices has no Hamiltonian cycle and is rejected). Put $a = \lceil \alpha(n) \rceil$ and give every pair of distinct vertices a weight.

   $$
   w(u, v) = \begin{cases} 1 & \{u, v\} \in E \\ an + 1 & \{u, v\} \notin E \end{cases}
   $$

2. Computing $a$ takes polynomial time by assumption, so $a$ has polynomially many bits; there are $\frac{n(n-1)}{2}$ weights, each at most $an + 1$.

   $$
   \text{time to build } w = \mathrm{poly}(n)
   $$

3. A tour has $n$ edges, each of weight at least 1.

   $$
   w(H) \ge n \quad \text{for every tour } H
   $$

**Steps 4 to 5: the gap.**

4. If $G$ has a Hamiltonian cycle, it is a tour that uses only edges of $G$, of cost $n$; by step 3, $\mathrm{OPT}(w) = n$. The tour $A(w)$ is within the ratio.

   $$
   \begin{aligned} w(A(w)) &\le \alpha(n) \cdot \mathrm{OPT}(w) \\ &= \alpha(n)\, n \le an \end{aligned}
   $$

5. If $G$ has no Hamiltonian cycle, every tour uses at least one pair outside $E$, since a tour using only edges of $G$ would be a Hamiltonian cycle of $G$. Its other $n - 1$ edges weigh at least 1 each.

   $$
   \begin{aligned} w(A(w)) &\ge \mathrm{OPT}(w) \\ &\ge (n - 1) + (an + 1) \\ &= an + n > an \end{aligned}
   $$

**Steps 6 to 7: decide HAMILTONIAN-CYCLE.**

6. So: build $w$, run $A$, and accept exactly when its tour costs at most $an$. Steps 4 and 5 make the answer right. It runs in polynomial time: $A$ runs in time polynomial in the size of $w$, which is polynomial in $n$, and [polynomials compose](../polynomial-time-and-p/index.md#polynomial-closure).

   $$
   \begin{gathered} G \text{ has a Hamiltonian cycle} \\ \iff w(A(w)) \le an \\ \text{so} \quad \mathrm{HAMILTONIAN\text{-}CYCLE} \in \mathsf{P} \end{gathered}
   $$

7. HAMILTONIAN-CYCLE [is NP-complete](../classic-np-complete-problems/index.md#hamiltonian-cycle), so every $L \in \mathsf{NP}$ has $L \le_p \mathrm{HAMILTONIAN\text{-}CYCLE}$ by the [definition](../polynomial-time-reductions/index.md#np-complete), and then $L \in \mathsf{P}$ by the [reduction lemma](../polynomial-time-reductions/index.md#reduction-lemma). With [$\mathsf{P} \subseteq \mathsf{NP}$](../verification-and-np/index.md#p-subset-np):

   $$
   \mathsf{NP} \subseteq \mathsf{P}, \quad \text{so} \quad \textcolor{#2d6a4f}{\mathsf{P} = \mathsf{NP}} \qquad \blacksquare
   $$

**So** the weights of the proof break the triangle inequality: two edges of weight 1 make a detour of 2 around a missing edge of weight $an + 1$. The hypothesis of [Theorem 2](#metric-tsp-approximation), the triangle inequality, rules such weights out, so the two theorems do not conflict. With weights 1 and 2 instead, the instance is metric and $\mathrm{OPT}(w) = n$ exactly when $G$ has a Hamiltonian cycle, so metric TSP is still NP-hard to solve exactly; it is only easy to approximate. The one limit on $\alpha$ is that the weight $an + 1$ must be written down in polynomial time.

### Remarks

Giving up optimality is one way out. The others, briefly:

- **Exact exponential algorithms.** Keep the exact answer and lower the base of the exponential. Trying all $(n-1)!/2$ tours is hopeless already for a few dozen cities, but the Held–Karp dynamic program, which stores for every set $S$ of cities and every last city $v \in S$ the cheapest path from $r$ through $S$ ending at $v$, solves TSP in time $O(n^2 2^n)$. For 3-SAT, Schöning's random walk finds a satisfying assignment, when there is one, with high probability in time $O((4/3)^n \cdot \mathrm{poly}(n))$ for $n$ variables.
- **Fixed-parameter tractability.** Measure the input by a second number $k$ as well, and allow time $f(k) \cdot \mathrm{poly}(n)$ for some function $f$. For VERTEX-COVER with $k$ the size of the cover: every cover contains $u$ or $v$ for any edge $\{u, v\}$, so try both and recurse with $k - 1$; the search tree has at most $2^k$ leaves, and the time is $O(2^k (n + m))$. Small covers in large graphs are then within reach: the exponential part depends on $k$ alone.
- **Special cases.** NP-hardness is a statement about all inputs, and the inputs at hand may be special. VERTEX-COVER is solvable in polynomial time on trees (dynamic programming) and on bipartite graphs, where by König's theorem the smallest cover has the size of a largest matching. 2-SAT is solvable in linear time. TSP on points in the plane with straight-line distances has, for every $\varepsilon > 0$, a polynomial-time $(1 + \varepsilon)$-approximation (Arora; Mitchell).
- **Heuristics and SAT solvers in practice.** Local search for TSP, such as 2-opt (remove two edges of the tour and reconnect it the shorter way) and Lin–Kernighan, usually ends within a few percent of the optimum, with no guarantee. Conflict-driven clause learning (CDCL) SAT solvers decide industrial formulas with millions of variables, which is why reductions *to* SAT are a practical tool in hardware and software verification. None of this contradicts $\mathsf{P} \ne \mathsf{NP}$: a CDCL run on an unsatisfiable formula amounts to a resolution proof, and Haken (1985) showed that the pigeonhole formulas need resolution proofs of exponential size, so the solvers take exponential time on them.

### Where it is used

This is the last chapter of P vs NP; no later chapter relies on it.
<!-- recovered:end -->

## Items to Recheck

- Written by an agent; the author has not reviewed this version yet.
- Theorem 3 is stated for any $\alpha(n)$ whose ceiling is computable in time polynomial in $n$; standard texts state it for a constant. The proof is the same, but check that this is the form wanted.
- The remarks cite results without proof: Christofides' 3/2, Held–Karp $O(n^2 2^n)$, Schöning's $(4/3)^n$, König's theorem, the Euclidean TSP approximation scheme (Arora; Mitchell), and Haken's resolution lower bound.
- "Within a few percent of the optimum" for 2-opt and Lin–Kernighan is an empirical statement, not a theorem.
