---
id: "note-classic-np-complete-problems"
type: "note"
title: "Classic NP-Complete Problems"
primary_topic: "complexity"
status: "draft"
origin: "new"
tags: []
---

# Classic NP-Complete Problems

> How does hardness spread from one problem to the next?

## Prerequisites

- [Verification and the Class NP](../verification-and-np/index.md)
- [Polynomial-Time Reductions](../polynomial-time-reductions/index.md)
- [NP-Completeness and the Cook–Levin Theorem](../np-completeness-and-cook-levin/index.md)

## Writing

<!-- recovered:start -->
### What it is

[3-SAT](../np-completeness-and-cook-levin/index.md#three-sat) is [NP-complete](../polynomial-time-reductions/index.md#np-complete). This chapter carries that hardness to six problems about graphs, tours and numbers, one reduction at a time.

**Graphs.** A graph $G = (V, E)$ is undirected, with no loops and no parallel edges. A directed graph $D = (V, A)$ has arcs $(u, v)$ with $u \ne v$. A set $S \subseteq V$ is

- an **independent set** if no edge has both ends in $S$;
- a **clique** if every two distinct vertices of $S$ are joined by an edge;
- a **vertex cover** if every edge has at least one end in $S$.

A **Hamiltonian cycle** of $G$ is an ordering $v_1, \dots, v_N$ of all $N = |V|$ vertices, with $N \ge 3$, such that $\{v_t, v_{t+1}\} \in E$ for $t < N$ and $\{v_N, v_1\} \in E$. In a directed graph it is the same with arcs $(v_t, v_{t+1})$ and $(v_N, v_1)$, and $N \ge 2$.

**The six problems.** Each is a language in $\{0,1\}^*$; $\langle \cdot \rangle$ is the encoding of an instance as a string, and $k$ is a non-negative integer.

| Problem | Instance | Yes-instance when |
| --- | --- | --- |
| INDEPENDENT-SET | $\langle G, k \rangle$ | $G$ has an independent set of at least $k$ vertices |
| CLIQUE | $\langle G, k \rangle$ | $G$ has a clique of at least $k$ vertices |
| VERTEX-COVER | $\langle G, k \rangle$ | $G$ has a vertex cover of at most $k$ vertices |
| HAMILTONIAN-CYCLE | $\langle G \rangle$ | $G$ has a Hamiltonian cycle |
| TSP | $\langle N, w, B \rangle$ | some tour of the $N$ cities has length at most $B$ |
| SUBSET-SUM | $\langle s_1, \dots, s_k, t \rangle$ | $\sum_{i \in I} s_i = t$ for some $I \subseteq \{1, \dots, k\}$ |

In TSP the cities are $1, \dots, N$, and $w$ gives every two distinct cities a distance $w(u, v) = w(v, u)$, a non-negative integer. A **tour** is an ordering $v_1, \dots, v_N$ of all the cities, with $N \ge 3$, and its length is

$$
w(v_1, v_2) + w(v_2, v_3) + \dots + w(v_{N-1}, v_N) + w(v_N, v_1).
$$

This is the decision version of the travelling salesperson problem: it asks whether a tour of length at most $B$ exists, not for the shortest tour. In SUBSET-SUM the $s_i$ and $t$ are positive integers written in binary, and the list may repeat a number.

<a id="recipe"></a>
**The recipe:** every theorem below is proved with the lemma that [completeness spreads](../polynomial-time-reductions/index.md#completeness-spreads). To show that a problem $C$ is NP-complete, take a problem $B$ already known to be NP-complete and prove four things.

$$
B \text{ NP-complete}, \quad B \le_p C, \quad C \in \mathsf{NP} \implies C \text{ NP-complete}
$$

1. **$C$ is in NP.** Give a certificate of polynomial length and a polynomial-time verifier, as in the [definition of NP](../verification-and-np/index.md#definition-of-np).
2. **The construction.** A map $f$ from instances of $B$ to instances of $C$.
3. **Both directions.** If $x \in B$ then $f(x) \in C$: a solution of $x$ is turned into a solution of $f(x)$. If $f(x) \in C$ then $x \in B$: a solution of $f(x)$ is read back as a solution of $x$. The second direction is where the care goes. $f(x)$ may have solutions that the construction did not intend, and the proof must show that each of them still gives a solution of $x$.
4. **The running time.** $f$ is computed in time polynomial in $|x|$, so it is a [Karp reduction](../polynomial-time-reductions/index.md#karp-reduction).

**Conventions.** A string that does not encode an instance of $B$ is mapped to a fixed no-instance of $C$; recognizing such strings takes polynomial time, and this case is not repeated below. In a reduction from 3-SAT the formula is

$$
\varphi = C_1 \wedge \dots \wedge C_m, \qquad C_j = (\ell_{j,1} \vee \ell_{j,2} \vee \ell_{j,3}),
$$

where each literal $\ell_{j,a}$ is a variable $x_i$ or its negation $\lnot x_i$. The variables $x_1, \dots, x_n$ are the ones that occur in $\varphi$ (renamed if needed), so $n \le 3m$, and $m \ge 1$: a formula with no clauses is satisfied by every assignment, and is mapped to a fixed yes-instance. Here $n$ and $m$ count variables and clauses, so the sizes of a graph built from $\varphi$ are written $|V|$ and $|E|$. An assignment $\alpha$ gives each variable a value 0 or 1, and $\alpha(\lnot x_i) = 1 - \alpha(x_i)$. The literals $x_i$ and $\lnot x_i$ are **complementary**: they are never both true. Nothing below assumes that the three literals of a clause are different. A clause may repeat a literal, or contain both $x_i$ and $\lnot x_i$.

### Independent sets, cliques and vertex covers

> <a id="independent-set"></a>
> **Theorem 1: INDEPENDENT-SET is NP-complete.** There is a polynomial-time map $\varphi \mapsto \langle G_\varphi, m \rangle$ with
>
> $$
> \varphi \in \mathrm{3\text{-}SAT} \iff \langle G_\varphi, m \rangle \in \mathrm{INDEPENDENT\text{-}SET},
> $$
>
> and INDEPENDENT-SET is in NP.

**Idea.** Make one vertex per literal of each clause, and choosing a vertex means making that literal true. A triangle on each clause lets an independent set take at most one literal per clause, so it needs one from every clause to reach $m$ vertices. An edge between every two complementary literals forbids taking both $x_i$ and $\lnot x_i$.

**Steps 1 to 3: INDEPENDENT-SET is in NP.**

1. The certificate is a list $S$ of distinct vertices. It has at most $|V|$ names, each shorter than the encoding of $G$, so its length is polynomial.

   $$
   |S| \le |V|, \qquad |\langle S \rangle| \le |\langle G, k \rangle|^2
   $$

2. The verifier checks the size of $S$ and looks up every pair of vertices of $S$ in $E$, which is $O(|V|^2)$ lookups.

   $$
   V(\langle G, k \rangle, S) = 1 \iff |S| \ge k \ \text{ and } \ \{u, v\} \notin E \ \text{ for all } u, v \in S
   $$

3. $V$ accepts some certificate exactly when $G$ has an independent set of at least $k$ vertices. This is the definition of a verifier.

   $$
   \mathrm{INDEPENDENT\text{-}SET} \in \mathsf{NP}
   $$

**Steps 4 to 6: the construction.**

4. Make one vertex for each literal of each clause, labelled by that literal.

   $$
   V_\varphi = \{v_{j,a} : 1 \le j \le m,\ 1 \le a \le 3\}, \qquad \mathrm{label}(v_{j,a}) = \ell_{j,a}
   $$

5. Join the three vertices of each clause into a triangle.

   $$
   \{v_{j,a}, v_{j,b}\} \in E_\varphi \quad \text{for } a \ne b
   $$

6. Join every two vertices with complementary labels, and add no other edges. The map asks for an independent set of $m$ vertices.

   $$
   \{v_{j,a}, v_{j',b}\} \in E_\varphi \ \text{ when } \ell_{j,a}, \ell_{j',b} \text{ are complementary}, \qquad f(\varphi) = \langle G_\varphi, m \rangle
   $$

**Steps 7 to 9: a satisfying assignment gives an independent set.**

7. Let $\alpha$ satisfy $\varphi$. Every clause has a true literal; pick one, $\ell_{j,a_j}$, in each clause and take its vertex.

   $$
   S = \{v_{1,a_1}, \dots, v_{m,a_m}\}, \qquad \alpha(\ell_{j,a_j}) = 1, \qquad |S| = m
   $$

8. Two vertices of $S$ lie in different clauses, so no triangle edge joins them.

   $$
   v_{j,a_j}, v_{j',a_{j'}} \in S,\ j \ne j' \implies \text{no edge of step 5 between them}
   $$

9. Two vertices of $S$ have true labels, and complementary literals are never both true, so no edge of step 6 joins them either.

   $$
   \alpha(\ell_{j,a_j}) = \alpha(\ell_{j',a_{j'}}) = 1 \implies \langle G_\varphi, m \rangle \in \mathrm{INDEPENDENT\text{-}SET}
   $$

**Steps 10 to 14: an independent set gives a satisfying assignment.**

10. Let $S$ be independent with $|S| \ge m$. Any two vertices of one triangle are joined, so $S$ has at most one vertex in each of the $m$ triangles, hence exactly one.

    $$
    m \le |S| \le m \implies S = \{v_{1,a_1}, \dots, v_{m,a_m}\}
    $$

11. Read an assignment off the labels: a variable is true when some vertex of $S$ carries it as a label.

    $$
    \alpha(x_i) = 1 \iff \mathrm{label}(v) = x_i \text{ for some } v \in S
    $$

12. If the literal chosen in $C_j$ is a variable $x_i$, it is true by step 11.

    $$
    \ell_{j,a_j} = x_i \implies \alpha(x_i) = 1
    $$

13. If it is $\lnot x_i$, no vertex of $S$ is labelled $x_i$: such a vertex would be joined to $v_{j,a_j}$ by an edge of step 6. So $\alpha(x_i) = 0$ and $\lnot x_i$ is true.

    $$
    \ell_{j,a_j} = \lnot x_i \implies \alpha(x_i) = 0 \implies \alpha(\lnot x_i) = 1
    $$

14. So every clause has a true literal.

    $$
    \alpha(C_j) = 1 \text{ for } j = 1, \dots, m \implies \varphi \in \mathrm{3\text{-}SAT}
    $$

**Steps 15 and 16: the running time.**

15. $G_\varphi$ has $3m$ vertices. Its edges are found by comparing the labels of all pairs of vertices, $O(m^2)$ comparisons, each of two literal names.

    $$
    |V_\varphi| = 3m, \qquad |E_\varphi| \le \binom{3m}{2}, \qquad O(m^2) \text{ comparisons}
    $$

16. So $f$ is a Karp reduction from the NP-complete 3-SAT. With steps 1 to 3, [the recipe](#recipe) applies.

    $$
    \mathrm{3\text{-}SAT} \le_p \mathrm{INDEPENDENT\text{-}SET} \in \mathsf{NP} \implies \mathrm{INDEPENDENT\text{-}SET} \text{ is NP-complete} \qquad \blacksquare
    $$

**So.** Picking a vertex is picking a literal to make true. The triangles force one pick per clause, and the edges between complementary literals keep the picks consistent. The [example](#example) runs this on a formula with two clauses.

![The graph built from the formula (x1 or not x2 or x3) and (not x1 or x2 or not x3). Clause C1 is a triangle on the vertices x1, not x2 and x3, and clause C2 a triangle on not x1, x2 and not x3. Three more edges join the complementary literals: x1 to not x1 along the top, not x2 to x2 in the middle, and x3 to not x3 along the bottom. The graph has 6 = 3m vertices and 9 edges, 6 in the triangles and 3 between complements, found by comparing 15 pairs of labels. In green, the independent set S = {x1, not x3} picked by the assignment (1, 1, 0); no edge joins its two vertices. Read back, S gives the assignment (1, 0, 0), which also satisfies the formula.](assets/three-sat-to-independent-set.svg)

The complement graph $\bar G = (V, \bar E)$ has an edge exactly where $G$ has none:

$$
\bar E = \{\{u, v\} : u, v \in V,\ u \ne v,\ \{u, v\} \notin E\}.
$$

> <a id="clique"></a>
> **Theorem 2: CLIQUE is NP-complete.** The map $\langle G, k \rangle \mapsto \langle \bar G, k \rangle$ reduces INDEPENDENT-SET to CLIQUE, and CLIQUE is in NP.

**Idea.** Turning every edge into a non-edge and every non-edge into an edge turns independent sets into cliques, and back.

**Steps 1 and 2: CLIQUE is in NP.**

1. The certificate is a list $S$ of distinct vertices, of polynomial length as in [step 1 of Theorem 1](#independent-set-step-1). The verifier looks up every pair of vertices of $S$ in $E$.

   $$
   V(\langle G, k \rangle, S) = 1 \iff |S| \ge k \ \text{ and } \ \{u, v\} \in E \ \text{ for all distinct } u, v \in S
   $$

2. $V$ accepts some certificate exactly when $G$ has a clique of at least $k$ vertices, and it makes $O(|V|^2)$ lookups.

   $$
   \mathrm{CLIQUE} \in \mathsf{NP}
   $$

**Steps 3 to 6: the construction and both directions.**

3. Map an instance to the complement graph with the same $k$.

   $$
   f(\langle G, k \rangle) = \langle \bar G, k \rangle
   $$

4. Two distinct vertices are joined in exactly one of $G$ and $\bar G$. So a set has no edge of $G$ inside it exactly when all its pairs are edges of $\bar G$.

   $$
   S \text{ is independent in } G \iff S \text{ is a clique in } \bar G
   $$

5. An independent set of $G$ with at least $k$ vertices is, by step 4, a clique of $\bar G$ with the same vertices.

   $$
   \langle G, k \rangle \in \mathrm{INDEPENDENT\text{-}SET} \implies \langle \bar G, k \rangle \in \mathrm{CLIQUE}
   $$

6. A clique of $\bar G$ with at least $k$ vertices is, by step 4, an independent set of $G$ with the same vertices.

   $$
   \langle \bar G, k \rangle \in \mathrm{CLIQUE} \implies \langle G, k \rangle \in \mathrm{INDEPENDENT\text{-}SET}
   $$

**Steps 7 and 8: the running time.**

7. $\bar G$ is written by looking up each pair of distinct vertices once.

   $$
   \binom{|V|}{2} = O(|V|^2) \text{ lookups}
   $$

8. INDEPENDENT-SET is NP-complete by [Theorem 1](#independent-set), and CLIQUE is in NP by steps 1 and 2.

   $$
   \mathrm{INDEPENDENT\text{-}SET} \le_p \mathrm{CLIQUE} \in \mathsf{NP} \implies \mathrm{CLIQUE} \text{ is NP-complete} \qquad \blacksquare
   $$

**So.** CLIQUE and INDEPENDENT-SET are one problem seen in two graphs.

> <a id="vertex-cover"></a>
> **Theorem 3: VERTEX-COVER is NP-complete.** The map $\langle G, k \rangle \mapsto \langle G, |V| - k \rangle$ (for $k \le |V|$) reduces INDEPENDENT-SET to VERTEX-COVER, and VERTEX-COVER is in NP.

**Idea.** A set leaves out an end of every edge exactly when the other vertices touch every edge. So the large independent sets are the complements of the small vertex covers.

**Steps 1 and 2: VERTEX-COVER is in NP.**

1. The certificate is a list $S$ of distinct vertices, of polynomial length as in [step 1 of Theorem 1](#independent-set-step-1). The verifier checks every edge.

   $$
   V(\langle G, k \rangle, S) = 1 \iff |S| \le k \ \text{ and } \ S \cap \{u, v\} \ne \emptyset \ \text{ for all } \{u, v\} \in E
   $$

2. $V$ accepts some certificate exactly when $G$ has a vertex cover of at most $k$ vertices, and it takes $O(|E| \cdot |V|)$ comparisons.

   $$
   \mathrm{VERTEX\text{-}COVER} \in \mathsf{NP}
   $$

**Steps 3 to 7: the construction and both directions.**

3. For one edge, "not both ends in $S$" says "at least one end in $V \setminus S$". Requiring it for every edge gives the key fact, for every $S \subseteq V$.

   $$
   S \text{ is independent} \iff V \setminus S \text{ is a vertex cover}
   $$

4. Map an instance to the same graph with the complementary size. $K_2$ is the graph of one edge.

   $$
   f(\langle G, k \rangle) = \begin{cases} \langle G, |V| - k \rangle & \text{if } k \le |V| \\ \langle K_2, 0 \rangle & \text{if } k > |V| \end{cases}
   $$

5. If $k > |V|$, both sides are no-instances: no set has more than $|V|$ vertices, and the empty set covers no edge of $K_2$.

   $$
   \langle G, k \rangle \notin \mathrm{INDEPENDENT\text{-}SET}, \qquad \langle K_2, 0 \rangle \notin \mathrm{VERTEX\text{-}COVER}
   $$

6. Let $k \le |V|$. An independent set $S$ with $|S| \ge k$ gives, by step 3, the vertex cover $V \setminus S$.

   $$
   |V \setminus S| = |V| - |S| \le |V| - k \implies \langle G, |V| - k \rangle \in \mathrm{VERTEX\text{-}COVER}
   $$

7. A vertex cover $C$ with $|C| \le |V| - k$ is $V \setminus S$ for $S = V \setminus C$, so $S$ is independent by step 3.

   $$
   |S| = |V| - |C| \ge k \implies \langle G, k \rangle \in \mathrm{INDEPENDENT\text{-}SET}
   $$

**Steps 8 and 9: the running time.**

8. $f$ copies $G$, counts its vertices and subtracts two binary numbers.

   $$
   O(|\langle G, k \rangle|) \text{ time}
   $$

9. INDEPENDENT-SET is NP-complete by [Theorem 1](#independent-set), and VERTEX-COVER is in NP by steps 1 and 2.

   $$
   \mathrm{INDEPENDENT\text{-}SET} \le_p \mathrm{VERTEX\text{-}COVER} \in \mathsf{NP} \implies \mathrm{VERTEX\text{-}COVER} \text{ is NP-complete} \qquad \blacksquare
   $$

**So.** Finding the fewest vertices that touch every edge is as hard as satisfying a 3-CNF formula. Chapter 7 approximates it instead.

### Hamiltonian cycles and tours

The reduction to HAMILTONIAN-CYCLE goes through directed graphs, where a row of vertices can be passed in two directions, the two values of a variable. Lemma 1 builds the directed graph and does the work; Lemma 2 removes the directions. DIRECTED-HAMILTONIAN-CYCLE is the language of directed graphs that have a Hamiltonian cycle.

**The graph $D_\varphi$.** It has three kinds of vertices.

- **Hubs** $a_1, \dots, a_n$, one for each variable. Write $a_{n+1}$ for $a_1$.
- **Rows.** Variable $x_i$ has a row of $3m + 1$ vertices $w_{i,0}, \dots, w_{i,3m}$, with an arc each way between neighbours $w_{i,k}$ and $w_{i,k+1}$. Clause $C_j$ owns the **pair** $p_{i,j} = w_{i,3j-2}$, $q_{i,j} = w_{i,3j-1}$ in every row. The vertices $w_{i,3j}$, for $0 \le j \le m$, lie between the pairs and at the two ends; they are the **separators**. The hub $a_i$ has arcs to both ends of row $i$, and both ends have arcs to the next hub:

  $$
  a_i \to w_{i,0}, \qquad a_i \to w_{i,3m}, \qquad w_{i,0} \to a_{i+1}, \qquad w_{i,3m} \to a_{i+1}.
  $$

- **Clause vertices** $c_1, \dots, c_m$. For each literal of $C_j$: if it is $x_i$, add the arcs $p_{i,j} \to c_j \to q_{i,j}$; if it is $\lnot x_i$, add $q_{i,j} \to c_j \to p_{i,j}$. A repeated literal adds the same arcs again, which changes nothing.

Passing row $i$ from left to right, from $w_{i,0}$ to $w_{i,3m}$, will mean $x_i = 1$, and from right to left $x_i = 0$. A left-to-right pass can step aside through $p_{i,j} \to c_j \to q_{i,j}$ exactly when $x_i$ is a literal of $C_j$, and a right-to-left pass through $q_{i,j} \to c_j \to p_{i,j}$ exactly when $\lnot x_i$ is.

![The directed graph for the formula (x1 or not x2 or x3) and (not x1 or x2 or not x3). Hubs a1, a2, a3 run down the middle, and a1 is drawn a second time at the bottom. Each hub has arcs to both ends of a row of seven vertices, and both ends of the row have arcs to the next hub. A plain line between neighbours in a row is a pair of arcs, one each way. Clause vertex c1 on the left is joined to pair 1 of each row and c2 on the right to pair 2. In green, the Hamiltonian cycle for x1 = 1, x2 = 1, x3 = 0: rows 1 and 2 are passed left to right and row 3 right to left; c1 is visited by a detour from pair 1 of row 1, and c2 by a detour from pair 2 of row 3, which is passed right to left. The dashed clause arcs are not used.](assets/hamiltonian-gadget.svg)

The proof that a cycle cannot cheat, for instance by entering $c_j$ from one row and leaving it to another, uses only the arcs at each vertex. Here they are; "$x_i \in C_j$" means that $x_i$ is one of the literals of $C_j$, and hub indices go round, so $w_{0,k}$ means $w_{n,k}$.

| Vertex | Arcs come in from | Arcs go out to |
| --- | --- | --- |
| hub $a_i$ | $w_{i-1,0}$, $w_{i-1,3m}$ | $w_{i,0}$, $w_{i,3m}$ |
| left end $w_{i,0}$ | $a_i$, $p_{i,1}$ | $a_{i+1}$, $p_{i,1}$ |
| right end $w_{i,3m}$ | $a_i$, $q_{i,m}$ | $a_{i+1}$, $q_{i,m}$ |
| separator $w_{i,3j}$, $0 < j < m$ | $q_{i,j}$, $p_{i,j+1}$ | $q_{i,j}$, $p_{i,j+1}$ |
| $p_{i,j}$ | $w_{i,3j-3}$, $q_{i,j}$, and $c_j$ if $\lnot x_i \in C_j$ | $w_{i,3j-3}$, $q_{i,j}$, and $c_j$ if $x_i \in C_j$ |
| $q_{i,j}$ | $p_{i,j}$, $w_{i,3j}$, and $c_j$ if $x_i \in C_j$ | $p_{i,j}$, $w_{i,3j}$, and $c_j$ if $\lnot x_i \in C_j$ |
| $c_j$ | pair vertices of clause $j$ | pair vertices of clause $j$ |

> <a id="rows-and-detours"></a>
> **Lemma 1: rows and detours.** $\varphi$ is satisfiable if and only if $D_\varphi$ has a Hamiltonian cycle, and $D_\varphi$ is built in time polynomial in $|\langle \varphi \rangle|$. So
>
> $$
> \mathrm{3\text{-}SAT} \le_p \mathrm{DIRECTED\text{-}HAMILTONIAN\text{-}CYCLE}.
> $$

**Idea.** A satisfying assignment sets the direction of every row, and each clause vertex is picked up by a detour from a row that passes in the direction of one of its true literals. Conversely, the hubs and the separators leave a cycle no room to cheat: whatever enters $c_j$ from a pair must go back to the other vertex of the same pair. Removing the detours then leaves a cycle that passes every row in one direction, and that direction is the assignment.

**Steps 1 to 3: a satisfying assignment gives a cycle.**

1. Let $\alpha$ satisfy $\varphi$. Go through the hubs in order and pass row $i$ from left to right if $\alpha(x_i) = 1$, from right to left if $\alpha(x_i) = 0$. This uses arcs of $D_\varphi$ and visits every hub and every row vertex once.

   $$
   H_0 : \ a_1 \to \text{row } 1 \to a_2 \to \text{row } 2 \to \dots \to \text{row } n \to a_{n+1} = a_1
   $$

2. In each clause $C_j$ pick a true literal. If it is $x_i$, row $i$ is passed left to right, so $H_0$ has the arc $p_{i,j} \to q_{i,j}$; if it is $\lnot x_i$, row $i$ is passed right to left and $H_0$ has $q_{i,j} \to p_{i,j}$. Replace that arc by the detour through $c_j$, whose arcs exist because the literal is in $C_j$.

   $$
   p_{i,j} \to q_{i,j} \ \text{ becomes } \ p_{i,j} \to c_j \to q_{i,j}, \qquad q_{i,j} \to p_{i,j} \ \text{ becomes } \ q_{i,j} \to c_j \to p_{i,j}
   $$

3. Different clauses replace arcs of different pairs, so the $m$ replacements do not interfere. The result visits every vertex once, the clause vertices included.

   $$
   H = H_0 \text{ with } m \text{ detours is a Hamiltonian cycle of } D_\varphi
   $$

**Steps 4 to 11: a cycle cannot cheat.** Let $H$ be a Hamiltonian cycle of $D_\varphi$, and write $v^-$ and $v^+$ for the vertices just before and just after $v$ on $H$. $D_\varphi$ has more than two vertices, so $v^- \ne v^+$ for every $v$; and $u^+ = v$ exactly when $v^- = u$. Each step reads the arcs from the table.

4. The successor of $a_i$ is an end of row $i$; call it $e$, and call the other end $e'$ (they differ, since $m \ge 1$). Arcs enter $e'$ only from $a_i$ and from its row neighbour $r'$, and $a_i^+ = e$.

   $$
   e'^- = r'
   $$

5. Arcs leave $e'$ only to $a_{i+1}$ and to $r'$, and $e'^+ \ne e'^- = r'$.

   $$
   e'^+ = a_{i+1}
   $$

6. Arcs leave $e$ only to $a_{i+1}$ and to its row neighbour $r$, and $a_{i+1}^- = e' \ne e$. So both ends of every row are next to their row neighbour on $H$.

   $$
   e^+ = r
   $$

7. A separator $w_{i,3j}$ with $0 < j < m$ has arcs in from and out to $q_{i,j}$ and $p_{i,j+1}$ only, and its predecessor and successor differ, so they are these two. With step 6 for the ends, every pair vertex is next to the separator on its side.

   $$
   w_{i,3j-3} \in \{p_{i,j}^-, p_{i,j}^+\}, \qquad w_{i,3j} \in \{q_{i,j}^-, q_{i,j}^+\}
   $$

8. Suppose $H$ enters $c_j$ from $p_{i,j}$. Then $p_{i,j}^+ = c_j$, so by step 7 the separator comes before $p_{i,j}$.

   $$
   c_j^- = p_{i,j} \implies p_{i,j}^- = w_{i,3j-3}
   $$

9. Arcs leave $q_{i,j}$ to $p_{i,j}$, $w_{i,3j}$ and possibly $c_j$. Not to $p_{i,j}$, whose predecessor is $w_{i,3j-3}$; not to $c_j$, whose predecessor is $p_{i,j}$.

   $$
   q_{i,j}^+ = w_{i,3j}
   $$

10. Arcs enter $q_{i,j}$ from $p_{i,j}$, $w_{i,3j}$ and $c_j$ (that arc exists, since $p_{i,j} \to c_j$ does, so $x_i \in C_j$). Not from $p_{i,j}$, whose successor is $c_j$; not from $w_{i,3j}$, which is $q_{i,j}^+$. So the detour comes back to its own pair.

    $$
    q_{i,j}^- = c_j \implies p_{i,j} \to c_j \to q_{i,j} \text{ on } H
    $$

11. Steps 8 to 10 use only the rows of $p_{i,j}$, $q_{i,j}$ and $c_j$ in the table and the conclusion of step 7. Swap $p$ and $q$, $w_{i,3j-3}$ and $w_{i,3j}$, and $x_i$ and $\lnot x_i$: the rows of $p_{i,j}$ and $q_{i,j}$ trade places, the row of $c_j$ is unchanged, and step 7's conclusion is symmetric, so steps 8 to 10 hold with these swapped. Every arc into $c_j$ comes from a pair vertex of clause $j$, so one of the two cases holds for each $c_j$.

    $$
    c_j^- = q_{i,j} \implies q_{i,j} \to c_j \to p_{i,j} \text{ on } H
    $$

**Steps 12 to 16: the cycle gives a satisfying assignment.**

12. By steps 10 and 11, every $c_j$ sits between the two vertices of one pair. Shortcut each detour: replace $p_{i,j} \to c_j \to q_{i,j}$ by the row arc $p_{i,j} \to q_{i,j}$, and $q_{i,j} \to c_j \to p_{i,j}$ by $q_{i,j} \to p_{i,j}$.

    $$
    H' = H \text{ without the } c_j \text{ is a Hamiltonian cycle of } D_0 = D_\varphi - \{c_1, \dots, c_m\}
    $$

13. In $D_0$ an inner row vertex $w_{i,k}$, $0 < k < 3m$, has arcs in from and out to $w_{i,k-1}$ and $w_{i,k+1}$ only, so $H'$ passes it forward or backward. If $w_{i,k}$ is passed forward, $w_{i,k+1}$ comes after it, so (if inner) $w_{i,k+1}$ is passed forward too; if backward, $w_{i,k+1}$ comes before it and is passed backward too. By induction from $k = 1$, all inner vertices of a row are passed the same way.

    $$
    w_{i,k-1} \to w_{i,k} \to w_{i,k+1} \text{ for all } 0 < k < 3m, \quad \text{or } w_{i,k+1} \to w_{i,k} \to w_{i,k-1} \text{ for all}
    $$

14. Read the assignment off the directions.

    $$
    \alpha(x_i) = 1 \iff H' \text{ passes row } i \text{ from left to right}
    $$

15. If $H$ has $p_{i,j} \to c_j \to q_{i,j}$, the arc $p_{i,j} \to c_j$ exists, so $x_i \in C_j$; and $H'$ has $p_{i,j} \to q_{i,j}$, which is $w_{i,3j-2} \to w_{i,3j-1}$, left to right.

    $$
    \alpha(x_i) = 1, \quad x_i \in C_j \implies \alpha(C_j) = 1
    $$

16. If $H$ has $q_{i,j} \to c_j \to p_{i,j}$, then $\lnot x_i \in C_j$, and $H'$ has $q_{i,j} \to p_{i,j}$, right to left. By steps 10 and 11 one of the two cases holds for every clause.

    $$
    \alpha(x_i) = 0, \quad \lnot x_i \in C_j \implies \alpha(C_j) = 1, \qquad \text{so } \varphi \in \mathrm{3\text{-}SAT}
    $$

**Steps 17 and 18: the running time.**

17. Count the vertices and arcs: $n$ hubs, $n$ rows of $3m + 1$ vertices and $m$ clause vertices; $4n$ hub arcs, $6mn$ row arcs and at most $6m$ clause arcs.

    $$
    |V| = n(3m + 2) + m, \qquad |A| \le 4n + 6mn + 6m
    $$

18. With $n \le 3m$, both are $O(m^2)$, and each vertex and arc is written in time polynomial in $|\langle \varphi \rangle|$.

    $$
    D_\varphi \text{ is built in time polynomial in } |\langle \varphi \rangle| \qquad \blacksquare
    $$

**So.** The direction of a row is the value of a variable, and the only way to visit a clause vertex is a detour that returns to the same pair, which a row can make only when it passes in the direction of a literal of that clause.

Lemma 2 turns a directed graph $D = (V, A)$ into an undirected graph $G_D$ by splitting every vertex $v$ into three, $v_{\mathrm{in}}, v_{\mathrm{mid}}, v_{\mathrm{out}}$, with edges

$$
\{v_{\mathrm{in}}, v_{\mathrm{mid}}\}, \ \{v_{\mathrm{mid}}, v_{\mathrm{out}}\} \ \text{ for every } v \in V, \qquad \{u_{\mathrm{out}}, v_{\mathrm{in}}\} \ \text{ for every arc } (u, v) \in A.
$$

> <a id="split-vertices"></a>
> **Lemma 2: splitting vertices.** $D$ has a Hamiltonian cycle if and only if $G_D$ has one, and $G_D$ is built in linear time. So
>
> $$
> \mathrm{DIRECTED\text{-}HAMILTONIAN\text{-}CYCLE} \le_p \mathrm{HAMILTONIAN\text{-}CYCLE}.
> $$

**Idea.** The middle vertex has only two neighbours, so a cycle crosses each triple from end to end. Every edge between triples joins an out-vertex to an in-vertex, so once the cycle crosses one triple from in to out it crosses all of them that way, along the arcs.

**Steps 1 and 2: a directed cycle gives an undirected one.**

1. Let $v_1, \dots, v_N$ be a Hamiltonian cycle of $D$. Cross each triple from in to out, in that order.

   $$
   v_{1,\mathrm{in}}, v_{1,\mathrm{mid}}, v_{1,\mathrm{out}}, \ v_{2,\mathrm{in}}, v_{2,\mathrm{mid}}, v_{2,\mathrm{out}}, \ \dots, \ v_{N,\mathrm{in}}, v_{N,\mathrm{mid}}, v_{N,\mathrm{out}}
   $$

2. Consecutive vertices inside a triple are joined by construction, and $v_{t,\mathrm{out}}$, $v_{t+1,\mathrm{in}}$ (and $v_{N,\mathrm{out}}$, $v_{1,\mathrm{in}}$) are joined because $(v_t, v_{t+1})$ (and $(v_N, v_1)$) is an arc. All $3N \ge 6$ vertices appear once.

   $$
   \text{the sequence of step 1 is a Hamiltonian cycle of } G_D
   $$

**Steps 3 to 6: an undirected cycle gives a directed one.**

3. Let $H$ be a Hamiltonian cycle of $G_D$. A middle vertex has exactly two neighbours, and $H$ uses two edges at every vertex, so it uses both.

   $$
   v_{\mathrm{in}} - v_{\mathrm{mid}} - v_{\mathrm{out}} \ \text{ on } H \text{ for every } v \in V
   $$

4. The neighbours of $v_{\mathrm{in}}$ other than $v_{\mathrm{mid}}$ are the $u_{\mathrm{out}}$ with $(u, v) \in A$, and those of $v_{\mathrm{out}}$ other than $v_{\mathrm{mid}}$ are the $w_{\mathrm{in}}$ with $(v, w) \in A$. So the other edge of $H$ at an in-vertex goes to an out-vertex, and the other edge at an out-vertex goes to an in-vertex.

   $$
   v_{\mathrm{out}} - w_{\mathrm{in}} \text{ on } H \implies (v, w) \in A
   $$

5. Walk along $H$ from some $v_{\mathrm{in}}$ towards its $v_{\mathrm{mid}}$. By step 3 the walk goes on to $v_{\mathrm{out}}$, by step 4 to some $w_{\mathrm{in}}$, and by step 3 again on through $w_{\mathrm{mid}}$ to $w_{\mathrm{out}}$. Repeating, the walk crosses every triple from in to out.

   $$
   v_{1,\mathrm{in}}, v_{1,\mathrm{mid}}, v_{1,\mathrm{out}}, \ v_{2,\mathrm{in}}, \dots, \ v_{N,\mathrm{out}}, \ \text{back to } v_{1,\mathrm{in}}
   $$

6. Each triple is crossed once, so $v_1, \dots, v_N$ lists every vertex of $D$ once, and by step 4 each step from $v_{t,\mathrm{out}}$ to $v_{t+1,\mathrm{in}}$, and the last one back to $v_{1,\mathrm{in}}$, is an arc.

   $$
   (v_1, v_2), \dots, (v_{N-1}, v_N), (v_N, v_1) \in A
   $$

**Step 7: the running time.**

7. $G_D$ has three vertices per vertex of $D$ and one edge per arc, plus two per vertex.

   $$
   3|V| \text{ vertices}, \quad 2|V| + |A| \text{ edges}, \quad O(|V| + |A|) \text{ time} \qquad \blacksquare
   $$

**So.** Directions can be simulated without directions, at the price of tripling the vertices.

> <a id="hamiltonian-cycle"></a>
> **Theorem 4: HAMILTONIAN-CYCLE is NP-complete.** $\mathrm{3\text{-}SAT} \le_p \mathrm{HAMILTONIAN\text{-}CYCLE}$, and HAMILTONIAN-CYCLE is in NP.

**Idea.** Compose [Lemma 1](#rows-and-detours) and [Lemma 2](#split-vertices).

1. The certificate is an ordering $v_1, \dots, v_N$ of the vertices. The verifier checks that it lists every vertex exactly once, that $N \ge 3$, and that consecutive vertices, and $v_N, v_1$, are joined: $O(|V|)$ edge lookups.

   $$
   V(\langle G \rangle, (v_1, \dots, v_N)) = 1 \iff \{v_t, v_{t+1}\} \in E \text{ for } t < N, \ \{v_N, v_1\} \in E, \ N \ge 3, \ \text{all } v \text{ listed once}
   $$

2. $V$ accepts some certificate exactly when $G$ has a Hamiltonian cycle, and the ordering has polynomial length.

   $$
   \mathrm{HAMILTONIAN\text{-}CYCLE} \in \mathsf{NP}
   $$

3. Karp reductions compose, by [transitivity](../polynomial-time-reductions/index.md#transitivity).

   $$
   \mathrm{3\text{-}SAT} \le_p \mathrm{DIRECTED\text{-}HAMILTONIAN\text{-}CYCLE} \le_p \mathrm{HAMILTONIAN\text{-}CYCLE}
   $$

4. 3-SAT is NP-complete, so [the recipe](#recipe) applies.

   $$
   \mathrm{3\text{-}SAT} \le_p \mathrm{HAMILTONIAN\text{-}CYCLE} \in \mathsf{NP} \implies \mathrm{HAMILTONIAN\text{-}CYCLE} \text{ is NP-complete} \qquad \blacksquare
   $$

**So.** Deciding whether a graph can be toured once around, through every vertex, is as hard as 3-SAT. The detour through DIRECTED-HAMILTONIAN-CYCLE does not need that problem to be in NP: the recipe only asks it of the last problem in the chain.

> <a id="tsp"></a>
> **Theorem 5: TSP is NP-complete.** The map that gives the edges of $G$ distance 1 and the other pairs distance 2, with budget $B = |V|$, reduces HAMILTONIAN-CYCLE to TSP, and TSP is in NP.

**Idea.** A tour has $N$ legs, each of length at least 1. It has length $N$ exactly when every leg is an edge of $G$, that is, when it is a Hamiltonian cycle.

**Steps 1 and 2: TSP is in NP.**

1. The certificate is an ordering of the cities. The verifier checks that it lists every city once and that $N \ge 3$, adds the $N$ distances and compares the sum with $B$. The numbers are in binary, so each addition takes time polynomial in the input.

   $$
   V(\langle N, w, B \rangle, (v_1, \dots, v_N)) = 1 \iff w(v_1, v_2) + \dots + w(v_N, v_1) \le B
   $$

2. $V$ accepts some certificate exactly when some tour has length at most $B$.

   $$
   \mathrm{TSP} \in \mathsf{NP}
   $$

**Steps 3 to 7: the construction and both directions.**

3. Given $G = (V, E)$ with $N = |V|$, make the vertices the cities, with these distances and budget.

   $$
   w(u, v) = \begin{cases} 1 & \{u, v\} \in E \\ 2 & \{u, v\} \notin E \end{cases}, \qquad B = N, \qquad f(\langle G \rangle) = \langle N, w, B \rangle
   $$

4. A tour has $N$ legs and every distance is at least 1.

   $$
   \text{length of every tour} \ge N
   $$

5. So a tour has length $N$ exactly when each leg has length 1, that is, when consecutive cities, and the last and the first, are joined in $G$. Tours and Hamiltonian cycles are both orderings of $V$ with $N \ge 3$.

   $$
   \text{length} = N \iff \text{the ordering is a Hamiltonian cycle of } G
   $$

6. A Hamiltonian cycle of $G$ is, by step 5, a tour of length $N = B$.

   $$
   \langle G \rangle \in \mathrm{HAMILTONIAN\text{-}CYCLE} \implies \langle N, w, B \rangle \in \mathrm{TSP}
   $$

7. A tour of length at most $N$ has length exactly $N$ by step 4, so it is a Hamiltonian cycle of $G$ by step 5.

   $$
   \langle N, w, B \rangle \in \mathrm{TSP} \implies \langle G \rangle \in \mathrm{HAMILTONIAN\text{-}CYCLE}
   $$

**Steps 8 and 9: the running time.**

8. $f$ writes one distance, 1 or 2, for each pair of vertices.

   $$
   \binom{N}{2} = O(|V|^2) \text{ distances}
   $$

9. HAMILTONIAN-CYCLE is NP-complete by [Theorem 4](#hamiltonian-cycle), and TSP is in NP by steps 1 and 2.

   $$
   \mathrm{HAMILTONIAN\text{-}CYCLE} \le_p \mathrm{TSP} \in \mathsf{NP} \implies \mathrm{TSP} \text{ is NP-complete} \qquad \blacksquare
   $$

**So.** TSP is hard already when every distance is 1 or 2. Those distances even satisfy the triangle inequality, since $w(u, v) \le 2 \le w(u, z) + w(z, v)$, so the metric case of chapter 7 is NP-complete too.

### Sums of numbers

**The numbers.** Every number of the instance has $n + m$ decimal digits: a **variable digit** for each $x_i$, then a **clause digit** for each $C_j$. A number with variable digits $d_1, \dots, d_n$ and clause digits $e_1, \dots, e_m$ is

$$
\sum_{i=1}^{n} d_i \, 10^{\,m+n-i} + \sum_{j=1}^{m} e_j \, 10^{\,m-j}.
$$

| Number | Digit of $x_{i'}$ | Digit of $C_j$ |
| --- | --- | --- |
| $y_i$, "$x_i$ is true" | 1 if $i' = i$, else 0 | 1 if $x_i \in C_j$, else 0 |
| $z_i$, "$x_i$ is false" | 1 if $i' = i$, else 0 | 1 if $\lnot x_i \in C_j$, else 0 |
| $g_j$ and $h_j$, slack for $C_j$ | 0 | 1 in the digit of $C_j$, 0 in the others |
| target $t$ | 1 | 3 |

The instance is the list of $2n + 2m$ numbers and the target, written in binary:

$$
f(\varphi) = \langle y_1, z_1, \dots, y_n, z_n, \ g_1, h_1, \dots, g_m, h_m, \ t \rangle.
$$

> <a id="subset-sum"></a>
> **Theorem 6: SUBSET-SUM is NP-complete.** $\varphi \in \mathrm{3\text{-}SAT} \iff f(\varphi) \in \mathrm{SUBSET\text{-}SUM}$, $f$ runs in polynomial time, and SUBSET-SUM is in NP.

**Idea.** A variable digit of the target is 1, so exactly one of $y_i$ and $z_i$ is chosen: a value for $x_i$. A clause digit counts the true literals of the clause, and the two slack numbers can top it up to 3 only from 1, 2 or 3, never from 0. No digit ever carries, so the digits do not interfere.

**Steps 1 and 2: SUBSET-SUM is in NP.**

1. The certificate is a set $I$ of indices, at most $k$ numbers of $O(\log k)$ bits. The verifier adds the chosen numbers and compares the sum with $t$; $k$ additions of numbers no longer than the input take polynomial time.

   $$
   V(\langle s_1, \dots, s_k, t \rangle, I) = 1 \iff \sum_{i \in I} s_i = t
   $$

2. $V$ accepts some certificate exactly when some sub-list adds up to $t$.

   $$
   \mathrm{SUBSET\text{-}SUM} \in \mathsf{NP}
   $$

**Steps 3 and 4: no digit carries.**

3. In each digit, the digits of all $2n + 2m$ numbers add up to at most 5. A variable digit of $x_i$ is 1 in $y_i$ and $z_i$ only. A clause digit of $C_j$ is 1 in $g_j$, $h_j$, and in one $y_i$ or $z_i$ for each different literal of $C_j$, of which there are at most 3.

   $$
   \text{variable digit: } 2, \qquad \text{clause digit: } \le 2 + 3 = 5 < 10
   $$

4. So adding any sub-list $I$ gives no carry: each digit of the sum is the sum of that digit over $I$. A number has only one decimal representation, so the sum is $t$ exactly when it has the digits of $t$.

   $$
   \sum_{s \in I} s = t \iff \text{for every digit,} \ \sum_{s \in I} \mathrm{digit}(s) = \mathrm{digit}(t)
   $$

**Steps 5 to 7: a satisfying assignment gives a sub-list.**

5. Let $\alpha$ satisfy $\varphi$. Choose $y_i$ if $\alpha(x_i) = 1$ and $z_i$ if $\alpha(x_i) = 0$. Each variable digit of the chosen numbers adds up to 1.

   $$
   I_0 = \{y_i : \alpha(x_i) = 1\} \cup \{z_i : \alpha(x_i) = 0\}
   $$

6. The chosen $y_i$ adds 1 to the digit of $C_j$ exactly when $x_i \in C_j$ and $\alpha(x_i) = 1$, and the chosen $z_i$ exactly when $\lnot x_i \in C_j$ and $\alpha(\lnot x_i) = 1$. So the digit of $C_j$ counts the different literals of $C_j$ that $\alpha$ makes true; call the count $r_j$.

   $$
   1 \le r_j \le 3 \quad \text{since } \alpha(C_j) = 1
   $$

7. Add $3 - r_j$ of the slack numbers $g_j, h_j$, which is 0, 1 or 2 of them. Every clause digit is now 3, so by step 4 the sum is $t$.

   $$
   I = I_0 \cup \{3 - r_j \text{ of } g_j, h_j : j = 1, \dots, m\}, \qquad \sum_{s \in I} s = t
   $$

**Steps 8 to 10: a sub-list gives a satisfying assignment.**

8. Let $I$ add up to $t$. By step 4 the variable digit of $x_i$ adds up to 1 over $I$, and only $y_i$ and $z_i$ have a 1 there, so exactly one of them is in $I$. Set $\alpha$ by which one.

   $$
   \alpha(x_i) = 1 \iff y_i \in I
   $$

9. As in step 6, the chosen $y_i$ and $z_i$ add $r_j$, the number of different literals of $C_j$ that $\alpha$ makes true, to the digit of $C_j$. The slack numbers add at most 2, and by step 4 the digit is 3.

   $$
   r_j + (\text{at most } 2) = 3 \implies r_j \ge 1
   $$

10. So every clause has a true literal under $\alpha$.

    $$
    \alpha(C_j) = 1 \text{ for } j = 1, \dots, m \implies \varphi \in \mathrm{3\text{-}SAT}
    $$

**Steps 11 and 12: the running time.**

11. There are $2n + 2m + 1$ numbers of $n + m$ decimal digits. A number below $10^{n+m}$ has at most $4(n + m)$ bits, and turning the decimal digits into binary takes time polynomial in $n + m$.

    $$
    O(n + m) \text{ numbers of } O(n + m) \text{ bits}
    $$

12. With $n \le 3m$ the instance has $O(m^2)$ bits, and 3-SAT is NP-complete, so [the recipe](#recipe) applies.

    $$
    \mathrm{3\text{-}SAT} \le_p \mathrm{SUBSET\text{-}SUM} \in \mathsf{NP} \implies \mathrm{SUBSET\text{-}SUM} \text{ is NP-complete} \qquad \blacksquare
    $$

**So.** Addition can check a formula, provided the numbers have a digit for every variable and every clause. The [first remark](#remarks) says why those long numbers are essential.

### Example

Take $\varphi = (x_1 \vee \lnot x_2 \vee x_3) \wedge (\lnot x_1 \vee x_2 \vee \lnot x_3)$, with $n = 3$, $m = 2$, and the satisfying assignment $\alpha = (1, 1, 0)$. It makes $x_1$ true in $C_1$, and $x_2$ and $\lnot x_3$ true in $C_2$.

- **INDEPENDENT-SET.** $G_\varphi$ has two triangles, $\{x_1, \lnot x_2, x_3\}$ and $\{\lnot x_1, x_2, \lnot x_3\}$, and three edges between them: $x_1$–$\lnot x_1$, $\lnot x_2$–$x_2$ and $x_3$–$\lnot x_3$. Picking $x_1$ in $C_1$ and $\lnot x_3$ in $C_2$ gives an independent set of $m = 2$ vertices. Reading it back as in [steps 10 to 14 of Theorem 1](#independent-set-step-10), no chosen vertex is labelled $x_2$, so $x_2$ gets the value 0. The assignment read back is $(1, 0, 0)$: a different one, which also satisfies $\varphi$. A reduction promises some solution back, not the one it started from.
- **HAMILTONIAN-CYCLE.** The [picture of $D_\varphi$](#hamiltonian-cycles-and-tours) shows the same choice: $c_1$ is visited from row 1, passed left to right, and $c_2$ from row 3, passed right to left.
- **SUBSET-SUM.** The numbers have five digits, $x_1 x_2 x_3 \, C_1 C_2$.

| Number | $x_1$ | $x_2$ | $x_3$ | $C_1$ | $C_2$ | Value |
| --- | --- | --- | --- | --- | --- | --- |
| $y_1$ | 1 | 0 | 0 | 1 | 0 | 10010 |
| $z_1$ | 1 | 0 | 0 | 0 | 1 | 10001 |
| $y_2$ | 0 | 1 | 0 | 0 | 1 | 1001 |
| $z_2$ | 0 | 1 | 0 | 1 | 0 | 1010 |
| $y_3$ | 0 | 0 | 1 | 1 | 0 | 110 |
| $z_3$ | 0 | 0 | 1 | 0 | 1 | 101 |
| $g_1$, $h_1$ | 0 | 0 | 0 | 1 | 0 | 10 |
| $g_2$, $h_2$ | 0 | 0 | 0 | 0 | 1 | 1 |
| $t$ | 1 | 1 | 1 | 3 | 3 | 11133 |

The assignment $(1, 1, 0)$ chooses $y_1, y_2, z_3$, with $r_1 = 1$ and $r_2 = 2$, so it needs both slacks of $C_1$ and one of $C_2$:

$$
\underbrace{10010 + 1001 + 101}_{y_1 + y_2 + z_3 \,=\, 11112} + \underbrace{10 + 10}_{g_1 + h_1} + \underbrace{1}_{g_2} = 11133 = t.
$$

### Remarks

**Large numbers.** SUBSET-SUM is solved by dynamic programming: list the sums up to $t$ that the first $i$ numbers can reach, for $i = 1, \dots, k$. That takes $O(k\,t)$ additions, polynomial in the value $t$ but not in its length, about $\log_2 t$ bits, so it does not put SUBSET-SUM in P. The reduction needs numbers close to $10^{n+m}$. With the numbers written in unary, SUBSET-SUM is in P. The other five problems stay NP-complete with small numbers (TSP needs only the distances 1 and 2); they are called strongly NP-complete. SUBSET-SUM has a pseudo-polynomial algorithm, so it is not strongly NP-complete unless P = NP.

**Directed cycles.** DIRECTED-HAMILTONIAN-CYCLE is NP-complete too: it is in NP by the verifier of [Theorem 4](#hamiltonian-cycle) with arcs in place of edges and $N \ge 2$ in place of $N \ge 3$, and [Lemma 1](#rows-and-detours) reduces 3-SAT to it.

**One shape for three reductions.** The three reductions from 3-SAT are built alike. Each variable gets a part with two states: which literal vertices are picked, the direction of a row, $y_i$ or $z_i$. Each clause gets a part that can be completed only if one of its literals is true: a triangle, a clause vertex, two slack numbers. And something keeps each variable's choice the same in every clause: the edges between complementary literals, a row passed in one direction throughout, the single variable digit.

### The reduction tree

![The tree of reductions. At the top, from chapter 4 and drawn dashed: every problem in NP reduces to SAT by Cook–Levin, and SAT reduces to 3-SAT. From 3-SAT, three arrows: to INDEPENDENT-SET by a triangle per clause, to DIRECTED-HAMILTONIAN-CYCLE by rows and detours, and to SUBSET-SUM by a digit per variable and per clause. From INDEPENDENT-SET, arrows to CLIQUE by the complement graph and to VERTEX-COVER by the complement set. From DIRECTED-HAMILTONIAN-CYCLE, an arrow to HAMILTONIAN-CYCLE by splitting each vertex in three, and from there to TSP by distances 1 and 2. The six problems of this chapter are shaded green; DIRECTED-HAMILTONIAN-CYCLE, a step on the way, is not.](assets/reduction-tree.svg)

An arrow from $A$ to $B$ is a reduction $A \le_p B$, so hardness flows down the tree. The top two arrows are the [Cook–Levin theorem](../np-completeness-and-cook-levin/index.md#cook-levin-theorem) and [SAT ≤ₚ 3-SAT](../np-completeness-and-cook-levin/index.md#sat-to-three-sat); following a path down and composing by [transitivity](../polynomial-time-reductions/index.md#transitivity), every problem in NP reduces to each of the six.

The tree shows the reductions that are easiest to prove, not the only ones. All the problems in it are NP-complete, so each reduces to every other: a reduction from TSP back to 3-SAT exists too, by Cook–Levin, because TSP is in NP.

### Where it is used

- [Coping with NP-Hardness, VERTEX-COVER 2-approximation](../coping-with-np-hardness/index.md#vertex-cover-approximation): [Theorem 3](#vertex-cover) is the reason to settle for a cover at most twice the smallest.
- [Coping with NP-Hardness, metric TSP 2-approximation](../coping-with-np-hardness/index.md#metric-tsp-approximation): by [Theorem 5](#tsp), TSP is NP-complete even with distances 1 and 2, which satisfy the triangle inequality, so the metric case needs an approximation too.
- [Coping with NP-Hardness, no constant-factor approximation for TSP](../coping-with-np-hardness/index.md#tsp-inapproximability): the proof starts from [Theorem 4](#hamiltonian-cycle), HAMILTONIAN-CYCLE is NP-complete, and reuses the construction of [Theorem 5](#tsp) with a large distance in place of 2.
<!-- recovered:end -->

## Items to Recheck

- Written by an agent; the author has not reviewed this version yet.
- Lemma 1, steps 4 to 11: the no-cheating argument is my own careful version of the Sipser / Kleinberg–Tardos gadget (both textbooks state it in a sentence). Worth a second reader.
- Lemma 1, step 11 proves the second case by symmetry (swap p and q, the two separators, x_i and ¬x_i) rather than repeating steps 8 to 10; reworded after review to name only the table rows the argument uses.
- The conventions m ≥ 1 and "variables are those that occur" (so n ≤ 3m) must agree with how chapter 4 defines 3-SAT.
- "Where it is used" describes chapter 7's proofs before they exist (in particular, that TSP inapproximability reuses Theorem 5 with a large distance).

## Used in / Applications

- [Coping with NP-Hardness](../coping-with-np-hardness/index.md)
