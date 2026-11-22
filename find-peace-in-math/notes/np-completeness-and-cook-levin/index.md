---
id: "note-np-completeness-and-cook-levin"
type: "note"
title: "NP-Completeness and the Cook–Levin Theorem"
primary_topic: "complexity"
status: "draft"
origin: "new"
tags: []
---

# NP-Completeness and the Cook–Levin Theorem

> Is there a hardest problem in NP?

## Prerequisites

- [Polynomial Time and the Class P](../polynomial-time-and-p/index.md)
- [Verification and the Class NP](../verification-and-np/index.md)
- [Polynomial-Time Reductions](../polynomial-time-reductions/index.md)

## Writing

<!-- recovered:start -->
### What it is

A **literal** is a variable $x_i$ or its negation $\lnot x_i$. A **clause** is a disjunction of one or more literals, $C = \ell_1 \lor \dots \lor \ell_k$. A formula in **conjunctive normal form** (CNF) is a conjunction of clauses over variables $x_1, \dots, x_n$:

$$
\varphi = C_1 \land C_2 \land \dots \land C_m .
$$

An assignment $\alpha \in \{0,1\}^n$ gives each variable a value. It satisfies a clause when at least one literal of the clause is true, and it satisfies $\varphi$ when it satisfies every clause; $\varphi$ is satisfiable when some assignment satisfies it. An algorithm receives $\varphi$ as a binary string $\langle \varphi \rangle$ that lists the clauses, each literal as a sign bit and the index of its variable in binary. Write $\ell$ for the number of literals in $\varphi$, counted with repeats.

<a id="sat"></a>
**SAT:** the language of satisfiable CNF formulas,

$$
\mathrm{SAT} = \{\, \langle \varphi \rangle : \varphi \text{ a satisfiable CNF formula} \,\}.
$$

A **3-CNF formula** is a CNF formula in which every clause has exactly three literals, and 3-SAT is the language of the satisfiable ones:

$$
\mathrm{3\text{-}SAT} = \{\, \langle \varphi \rangle : \varphi \text{ a satisfiable 3-CNF formula} \,\}.
$$

For example, $(x_1 \lor \lnot x_2 \lor x_3) \land (\lnot x_1 \lor x_2 \lor x_4)$ is in 3-SAT: $x_1 = x_2 = 1$ satisfies it. The formula $(x_1 \lor x_2)$ is in SAT but not in 3-SAT, because its clause has two literals.

The question under the title has an exact form. A language $B$ is [NP-complete](../polynomial-time-reductions/index.md#np-complete) when $B \in \mathsf{NP}$ and $A \le_p B$ for every $A \in \mathsf{NP}$. By the [reduction lemma](../polynomial-time-reductions/index.md#reduction-lemma), a polynomial-time algorithm for such a $B$ would give one for every problem in NP, so $B$ is a hardest problem in NP. Nothing in the definition says that one exists. This chapter proves that one does, and then a second:

- [Cook–Levin theorem](#cook-levin-theorem): SAT is NP-complete.
- [Reduction from SAT to 3-SAT](#sat-to-three-sat): $\mathrm{SAT} \le_p \mathrm{3\text{-}SAT}$, so [3-SAT is NP-complete](#three-sat) too.

The first proof starts from the definition of NP and handles every problem in NP at once. Every later proof of NP-completeness needs only one reduction, from a problem already known to be NP-complete, because [completeness spreads](../polynomial-time-reductions/index.md#completeness-spreads).

### The machine and its tableau

The proof writes the run of a machine as a formula, so it needs one exact machine model. We use the deterministic one-tape Turing machine. Polynomial time does not depend on the machine model up to polynomial factors, as [chapter 1](../polynomial-time-and-p/index.md#model-robustness) remarks, so any polynomial-time verifier can be run on such a machine in polynomial time.

A **one-tape Turing machine** $M = (Q, \Gamma, \delta, q_0, q_{\mathrm{acc}}, q_{\mathrm{rej}})$ has a finite set of states $Q$ with a start state $q_0$ and two halting states $q_{\mathrm{acc}} \neq q_{\mathrm{rej}}$; the other states are working states. Its tape alphabet $\Gamma$ is finite and contains $0$, $1$, $\#$ and the blank $\sqcup$. Its transition function is

$$
\delta : (Q \setminus \{q_{\mathrm{acc}}, q_{\mathrm{rej}}\}) \times \Gamma \to Q \times \Gamma \times \{\mathrm{L}, \mathrm{R}\}.
$$

The tape has cells $1, 2, 3, \dots$. On input $u$, cells $1$ to $|u|$ hold $u$, all other cells hold $\sqcup$, the head is on cell 1 and the state is $q_0$. In one step, in a working state $q$ reading $a$ with $\delta(q, a) = (q', b, D)$, the machine writes $b$, enters $q'$ and moves the head one cell left ($D = \mathrm{L}$) or right ($D = \mathrm{R}$); a move left from cell 1 leaves the head on cell 1. The machine halts when it enters $q_{\mathrm{acc}}$, and then it accepts, or $q_{\mathrm{rej}}$, and then it rejects.

A configuration (the state, the head position and the tape) is written as a **row** of symbols from

$$
\Sigma = \Gamma \cup (Q \times \Gamma).
$$

The cell under the head holds the pair $(q, a)$ of the state and the symbol written there; every other cell holds its tape symbol. With state $q$, the head on cell $h$ and tape $a_1 a_2 \cdots a_W$, the row is

$$
a_1 \cdots a_{h-1}\; (q, a_h)\; a_{h+1} \cdots a_W .
$$

Exactly one cell of a row holds a pair. The **tableau** of $M$ on $u$ for $T$ steps is the grid of rows $0, 1, \dots, T$, where row $i$ is the configuration after $i$ steps. Once $M$ halts, its halting configuration is repeated, so every run fills all $T + 1$ rows, and if $M$ halts within $T$ steps, it accepts $u$ exactly when the state in row $T$ is $q_{\mathrm{acc}}$. In $T$ steps the head moves at most $T$ cells from cell 1, so it never passes cell $T + 1$. The tableau keeps the columns $1$ to $W = T + 1$ (for an input with $|u| \le W$); the cells beyond them hold $\sqcup$ throughout.

![The tableau as a grid. Row 0 starts with the pair of the start state and the first input symbol, then the rest of x, the separator #, then the certificate cells c1 to cq, shaded as the free part, then blanks. Each row has a border cell ▷ on both sides. In the middle, rows i and i+1: in row i the head is in state q on a 0, and the transition writes 1 and moves right. A window of three cells in row i is outlined, and below its middle cell row i+1 holds the head in state q′ on a 1. The last row, row T, has one cell shaded that holds the accepting state.](assets/tableau.svg)

Each row is determined by the row above it, one cell at a time, through a window of three cells. Put a border symbol $\triangleright \notin \Sigma$ in columns $0$ and $W + 1$ of every row. For $s_1, s_3 \in \Sigma \cup \{\triangleright\}$ and $s_2 \in \Sigma$, the **window rule** $g(s_1, s_2, s_3)$ is given by the first of these cases that applies. In each case $q$ is a working state and $\delta(q, a) = (q', b, D)$.

- **Head cell.** If $s_2 = (q, a)$: $g = (q', b)$ when $D = \mathrm{L}$ and $s_1 = \triangleright$, since the head is at the left end and stays; otherwise $g = b$, since the head leaves the cell.
- **Head arrives from the left.** If $s_2 \in \Gamma$, $s_1 = (q, a)$ and $D = \mathrm{R}$: $g = (q', s_2)$.
- **Head arrives from the right.** If $s_2 \in \Gamma$, $s_3 = (q, a)$ and $D = \mathrm{L}$: $g = (q', s_2)$.
- **Elsewhere.** Otherwise $g = s_2$. This covers cells away from the head and a head in a halting state.

The rule $g$ is a finite table that depends on $M$ only.

> <a id="step-rule"></a>
> **Step rule:** let $R$ be the row of a configuration of $M$, with $R_0 = R_{W+1} = \triangleright$, and let $R'$ be the row of the next configuration ($R' = R$ if the state is halting). If the state is halting, or the head is in a column $h \le W - 1$, then
>
> $$
> R'_j = g(R_{j-1}, R_j, R_{j+1}) \qquad \text{for } 1 \le j \le W.
> $$

**Idea.** One step changes only the symbol under the head and moves the head by at most one cell. So only three columns can change, and the window rule lists what happens in each.

1. If the state is halting, $R' = R$. No window holds a pair with a working state, so the case "Elsewhere" applies in every column.

   $$
   g(R_{j-1}, R_j, R_{j+1}) = R_j = R'_j
   $$

2. Otherwise $R_h = (q, a)$ with $q$ working and $\delta(q, a) = (q', b, D)$. The step changes only the symbol in column $h$ and moves the head to a column in $\{h-1, h, h+1\}$, so a column at distance at least 2 from $h$ does not change. Its window holds no pair, so "Elsewhere" applies.

   $$
   |j - h| \ge 2 \implies g(R_{j-1}, R_j, R_{j+1}) = R_j = R'_j
   $$

3. Column $h$. The machine writes $b$ there, and the head stays on it only when $D = \mathrm{L}$ and $h = 1$, which is when $R_{h-1} = \triangleright$. The case "Head cell" gives exactly this.

   $$
   R'_h = \begin{cases} (q', b) & D = \mathrm{L},\ h = 1 \\ b & \text{otherwise} \end{cases} \;=\; g(R_{h-1}, (q, a), R_{h+1})
   $$

4. Column $h + 1$, which exists because $h \le W - 1$. Its middle symbol $R_{h+1}$ is a tape symbol, its left neighbour is $(q, a)$ and its right neighbour is not a pair. The head arrives there exactly when $D = \mathrm{R}$; when $D = \mathrm{L}$ only "Elsewhere" applies.

   $$
   R'_{h+1} = \begin{cases} (q', R_{h+1}) & D = \mathrm{R} \\ R_{h+1} & D = \mathrm{L} \end{cases} \;=\; g((q, a), R_{h+1}, R_{h+2})
   $$

5. Column $h - 1$, if $h \ge 2$. Its middle symbol is a tape symbol, its right neighbour is $(q, a)$ and its left neighbour is not a pair. Because $h \ge 2$, a move left does move the head, so the head arrives there exactly when $D = \mathrm{L}$.

   $$
   R'_{h-1} = \begin{cases} (q', R_{h-1}) & D = \mathrm{L} \\ R_{h-1} & D = \mathrm{R} \end{cases} \;=\; g(R_{h-2}, R_{h-1}, (q, a)) \qquad \blacksquare
   $$

**So.** A grid is the correct run of $M$ as soon as its first row is right and every cell agrees with the window of three cells above it. Each such check involves four cells, which is what lets short clauses check a whole run.

### Why SAT is NP-complete

> <a id="cook-levin-theorem"></a>
> **Cook–Levin theorem:** SAT is NP-complete.

**Idea.** SAT is in NP, because a satisfying assignment is a certificate. For the hardness, take any $L \in \mathsf{NP}$ and its verifier. For an input $x$, build a formula $\varphi_x$ whose variables describe a tableau of the verifier on $x$ and an unknown certificate. Its clauses say that the tableau starts with $x$ and some certificate, that every window obeys the [step rule](#step-rule), and that the last row accepts. Then $\varphi_x$ is satisfiable exactly when some certificate makes the verifier accept, which is exactly when $x \in L$.

**Steps 1 to 2: SAT is in NP.**

1. The certificate $\alpha$ has one bit for each variable that occurs in $\varphi$, in the order of first occurrence. Each such variable occurs in at least one of the $\ell$ literals of $\varphi$, and each literal takes at least one bit of $\langle\varphi\rangle$, so the certificate is short. The verifier $V_{\mathrm{SAT}}$ checks that its first input encodes a CNF formula and that $\alpha$ has the right length and makes some literal of every clause true; a satisfying assignment is then a certificate.

   $$
   \langle\varphi\rangle \in \mathrm{SAT} \iff \exists\, \alpha,\ |\alpha| \le \ell \le |\langle\varphi\rangle| :\ V_{\mathrm{SAT}}(\langle\varphi\rangle, \alpha) = 1
   $$

2. $V_{\mathrm{SAT}}$ lists the variables in the order of first occurrence, then reads the clauses once and looks up the value of each literal's variable in $\alpha$, so it runs in polynomial time. By the [definition of NP](../verification-and-np/index.md#definition-of-np), SAT is in NP.

   $$
   \text{time}(V_{\mathrm{SAT}}) = \text{poly}(|\langle\varphi\rangle|) \implies \mathrm{SAT} \in \mathsf{NP}
   $$

**Steps 3 to 5: a one-tape machine for a language in NP.**

3. Let $L \in \mathsf{NP}$ and $n = |x|$. By the [definition of NP](../verification-and-np/index.md#definition-of-np) there are a polynomial-time verifier $V$ and a polynomial $p$ with

   $$
   x \in L \iff \exists\, c,\ |c| \le p(n) :\ V(x, c) = 1 .
   $$

4. Give all certificates one length, $q(n) = p(n) + 1$. A certificate $c$ becomes $c\,1\,0^{p(n) - |c|}$, and a new verifier $V'$ deletes the trailing zeros and the last 1 and runs $V$ on what is left (it rejects if there is no 1). If $V$ accepts $c$, then $V'$ accepts the padded string; if $V'$ accepts a string of length $q(n)$, then $V$ accepts the part it recovered, whose length is at most $p(n)$.

   $$
   x \in L \iff \exists\, c \in \{0,1\}^{q(n)} :\ V'(x, c) = 1
   $$

5. Run $V'$ as a one-tape machine $M$ on the input $x\#c$: it strips the padding from $c$, writes the pair of $x$ and what is left in the form $V$ reads, and runs $V$. Choose a polynomial $t$ with $t(n) \ge n + 1 + q(n)$ such that $M$ halts within $t(n)$ steps on every such input, and set $T = t(n)$ and $W = T + 1$. The input has length $n + 1 + q(n) \le W$, so the tableau of $M$ on $x\#c$ for $T$ steps fits in $W$ columns.

   $$
   \begin{aligned}
   x \in L \iff {} &\exists\, c \in \{0,1\}^{q(n)} : \\
   &\text{row } T \text{ of the tableau of } M \text{ on } x\#c \text{ holds } q_{\mathrm{acc}}
   \end{aligned}
   $$

**Steps 6 to 10: the formula, one group of clauses at a time.**

6. Take one variable for each cell of the tableau and each symbol that could be in it. Setting $z_{i,j,s} = 1$ is meant to say that row $i$, column $j$ holds $s$.

   $$
   z_{i,j,s}, \qquad 0 \le i \le T,\ \ 1 \le j \le W,\ \ s \in \Sigma; \qquad (T+1)\,W\,|\Sigma| \text{ variables}
   $$

7. Cells: every cell holds exactly one symbol. One clause says it holds at least one, and one clause for each pair of symbols says it does not hold both.

   $$
   \begin{aligned}
   \varphi_{\mathrm{cell}} &= \bigwedge_{i=0}^{T} \bigwedge_{j=1}^{W} \Big[ \Big(\bigvee_{s \in \Sigma} z_{i,j,s}\Big) \land \bigwedge_{\{s, s'\} \subseteq \Sigma,\ s \ne s'} (\lnot z_{i,j,s} \lor \lnot z_{i,j,s'}) \Big] \\
   &\quad (T+1)\,W\,\Big(1 + \tbinom{|\Sigma|}{2}\Big) \text{ clauses}
   \end{aligned}
   $$

8. Start: row 0 is the start row on $x\#c$ for some $c \in \{0,1\}^{q(n)}$. Write $u_1 \cdots u_{n+1}$ for the symbols of $x\#$ and $N = n + 1 + q(n)$. Columns $1$ to $n+1$ are fixed, columns $n+2$ to $N$ hold a free bit each, and the rest are blank.

   $$
   \begin{aligned}
   \varphi_{\mathrm{start}} &= z_{0,1,(q_0, u_1)} \land \bigwedge_{j=2}^{n+1} z_{0,j,u_j} \land \bigwedge_{j=n+2}^{N} (z_{0,j,0} \lor z_{0,j,1}) \land \bigwedge_{j=N+1}^{W} z_{0,j,\sqcup} \\
   &\quad W \text{ clauses}
   \end{aligned}
   $$

9. Moves: every window obeys the step rule. For each row $i < T$, each column $j$ and each triple of symbols there is one clause, the implication "if these three are above, then their $g$ is below" written as a disjunction. The border columns hold $\triangleright$ and are not variables: $\Sigma_0 = \Sigma_{W+1} = \{\triangleright\}$, $\Sigma_j = \Sigma$ for $1 \le j \le W$, and the literals $\lnot z_{i,0,\triangleright}$ and $\lnot z_{i,W+1,\triangleright}$, which are false, are left out.

   $$
   \begin{aligned}
   \varphi_{\mathrm{move}} &= \bigwedge_{i=0}^{T-1} \bigwedge_{j=1}^{W} \bigwedge_{(s_1, s_2, s_3) \in \Sigma_{j-1} \times \Sigma \times \Sigma_{j+1}} \big( \lnot z_{i,j-1,s_1} \lor \lnot z_{i,j,s_2} \lor \lnot z_{i,j+1,s_3} \lor z_{i+1,j,g(s_1,s_2,s_3)} \big) \\
   &\quad \text{at most } T\,W\,|\Sigma|^3 \text{ clauses}
   \end{aligned}
   $$

10. Accept: some cell of row $T$ holds the state $q_{\mathrm{acc}}$. This is one clause.

    $$
    \varphi_{\mathrm{accept}} = \bigvee_{j=1}^{W} \bigvee_{a \in \Gamma} z_{T,j,(q_{\mathrm{acc}}, a)}; \qquad 1 \text{ clause of } W\,|\Gamma| \text{ literals}
    $$

**Steps 11 to 12: the formula is written in polynomial time.**

11. Join the four groups. The machine $M$, and with it $\Sigma$ and $g$, depend on $L$ only, not on $x$, so $|\Sigma|$ is a constant. Adding up steps 7 to 10 with $W = T + 1$ (a cell's clauses in step 7 have $|\Sigma|^2$ literals in all) gives the number of literals.

    $$
    \begin{aligned}
    \varphi_x &= \varphi_{\mathrm{cell}} \land \varphi_{\mathrm{start}} \land \varphi_{\mathrm{move}} \land \varphi_{\mathrm{accept}} \\
    \#\text{literals} &\le (T+1)\,W\,|\Sigma|^2 + 2W + 4\,T\,W\,|\Sigma|^3 + W\,|\Gamma| = O(t(n)^2)
    \end{aligned}
    $$

12. Each literal is written with $O(\log t(n))$ bits, for its indices $i, j \le W$ and its symbol $s$ from a fixed list. A program computes $n$, $q(n)$ and $t(n)$, then loops over $i$, $j$ and the triples and looks up $g$ in its fixed table, so it writes $\langle\varphi_x\rangle$ in time polynomial in $n$.

    $$
    |\langle\varphi_x\rangle| = O\big(t(n)^2 \log t(n)\big)
    $$

**Steps 13 to 16: if $x \in L$, then $\varphi_x$ is satisfiable.**

13. By step 5 there is a $c \in \{0,1\}^{q(n)}$ such that row $T$ of the tableau of $M$ on $x\#c$ holds $q_{\mathrm{acc}}$. Let $R^0, \dots, R^T$ be the rows of that tableau, and give each variable the value the tableau says.

    $$
    z_{i,j,s} = 1 \iff R^i_j = s
    $$

14. Each cell of the tableau holds exactly one symbol, and row 0 is the start row on $x\#c$, with the bits of $c$ in columns $n + 2$ to $N$.

    $$
    \varphi_{\mathrm{cell}} = 1, \qquad \varphi_{\mathrm{start}} = 1
    $$

15. Take the move clause of $(i, j, s_1, s_2, s_3)$. If $(s_1, s_2, s_3)$ is not the window $(R^i_{j-1}, R^i_j, R^i_{j+1})$, one of its negated literals is true. If it is the window, its last literal is true by the [step rule](#step-rule), which applies because row $i < T$ is halting or has its head in a column $h \le i + 1 \le T = W - 1$.

    $$
    R^{i+1}_j = g(R^i_{j-1}, R^i_j, R^i_{j+1}) \implies \varphi_{\mathrm{move}} = 1
    $$

16. Row $T$ holds a pair $(q_{\mathrm{acc}}, a)$ in some column, so the accept clause is true, and all four groups are.

    $$
    \varphi_{\mathrm{accept}} = 1 \implies \langle\varphi_x\rangle \in \mathrm{SAT}
    $$

**Steps 17 to 20: if $\varphi_x$ is satisfiable, then $x \in L$.**

17. Take a satisfying assignment. By $\varphi_{\mathrm{cell}}$, for each cell $(i, j)$ exactly one variable $z_{i,j,s}$ is true. Call that symbol $R^i_j$; this gives a grid of rows $R^0, \dots, R^T$.

    $$
    R^i_j = \text{the one } s \in \Sigma \text{ with } z_{i,j,s} = 1
    $$

18. By $\varphi_{\mathrm{start}}$, row 0 is the start row of $M$ on $x\#c$, where $c_k$ is the symbol in column $n + 1 + k$. That symbol is 0 or 1 by $\varphi_{\mathrm{start}}$, so $c$ is a binary string of length $q(n)$.

    $$
    R^0 = (q_0, u_1)\; u_2 \cdots u_{n+1}\; c_1 \cdots c_{q(n)}\; \sqcup \cdots \sqcup, \qquad c \in \{0,1\}^{q(n)}
    $$

19. By induction on $i$, row $R^i$ is the row $C^i$ of the configuration of $M$ on $x\#c$ after $i$ steps. Row 0 is step 18. If $R^i = C^i$, the move clause for the window $(R^i_{j-1}, R^i_j, R^i_{j+1})$ has its three negated literals false, so its last literal is true; by $\varphi_{\mathrm{cell}}$ that fixes $R^{i+1}_j$, and by the step rule, as in step 15, it is $C^{i+1}_j$.

    $$
    R^{i+1}_j = g(R^i_{j-1}, R^i_j, R^i_{j+1}) = g(C^i_{j-1}, C^i_j, C^i_{j+1}) = C^{i+1}_j \qquad (1 \le j \le W)
    $$

20. By $\varphi_{\mathrm{accept}}$, row $R^T = C^T$ holds $q_{\mathrm{acc}}$. So $M$ accepts $x\#c$, which is $V'(x, c) = 1$, and by step 4, $x \in L$.

    $$
    C^T \text{ is in state } q_{\mathrm{acc}} \implies V'(x, c) = 1 \implies x \in L
    $$

**Step 21: put the parts together.**

21. Steps 13 to 20 show that $x \mapsto \langle\varphi_x\rangle$ keeps yes-instances and no-instances apart, and steps 11 and 12 that it is computed in polynomial time, so it is a [Karp reduction](../polynomial-time-reductions/index.md#karp-reduction). The language $L$ was any language in NP, and SAT is in NP by steps 1 and 2.

    $$
    \begin{aligned}
    &x \in L \iff \langle\varphi_x\rangle \in \mathrm{SAT} \implies L \le_p \mathrm{SAT} \text{ for every } L \in \mathsf{NP} \\
    &\implies \mathrm{SAT} \text{ is NP-complete} \qquad \blacksquare
    \end{aligned}
    $$

**So.** SAT is a hardest problem in NP: $\mathrm{SAT} \in \mathsf{P}$ if and only if $\mathsf{P} = \mathsf{NP}$. If SAT is in P, every $L \le_p \mathrm{SAT}$ is in P by the [reduction lemma](../polynomial-time-reductions/index.md#reduction-lemma), so $\mathsf{NP} \subseteq \mathsf{P}$, and [P ⊆ NP](../verification-and-np/index.md#p-subset-np) always. If $\mathsf{P} = \mathsf{NP}$, then SAT, which is in NP, is in P.

### From SAT to 3-SAT

The reduction $f$ rewrites a CNF formula clause by clause. A long clause becomes a chain of three-literal clauses linked by new variables, and a short clause is padded with new variables in every combination of signs. On an input string $w$, $f$ does the following.

- **Not a formula.** If $w$ does not encode a CNF formula, output the formula $U$ of all eight clauses on $x_1, x_2, x_3$, where $x^1 = x$ and $x^0 = \lnot x$:

  $$
  U = \bigwedge_{\epsilon \in \{0,1\}^3} \big(x_1^{\epsilon_1} \lor x_2^{\epsilon_2} \lor x_3^{\epsilon_3}\big).
  $$

- **Clean.** Otherwise $w = \langle\varphi\rangle$. In each clause delete repeated literals, and delete every clause that contains both a variable and its negation. Call the result $\varphi^\circ$. If no clause is left, output $(x_1 \lor x_2 \lor x_3)$.
- **Gadgets.** Otherwise replace each clause $C = \ell_1 \lor \dots \lor \ell_k$ of $\varphi^\circ$ by its gadget $G(C)$, built with new variables that are different for each clause, and output the conjunction of the gadgets.

The gadgets, by the number $k$ of literals:

- $k = 1$, with new variables $p, r$:

  $$
  \begin{aligned}
  G(C) = {} &(\ell_1 \lor p \lor r) \land (\ell_1 \lor p \lor \lnot r) \\
  \land {} &(\ell_1 \lor \lnot p \lor r) \land (\ell_1 \lor \lnot p \lor \lnot r)
  \end{aligned}
  $$

- $k = 2$, with a new variable $p$:

  $$
  G(C) = (\ell_1 \lor \ell_2 \lor p) \land (\ell_1 \lor \ell_2 \lor \lnot p)
  $$

- $k = 3$: $G(C) = C$.
- $k \ge 4$, with new variables $y_1, \dots, y_{k-3}$: a chain of $k - 2$ clauses $D_1, \dots, D_{k-2}$,

  $$
  \begin{aligned}
  D_1 &= \ell_1 \lor \ell_2 \lor y_1, \\
  D_t &= \lnot y_{t-1} \lor \ell_{t+1} \lor y_t \quad (2 \le t \le k - 3), \\
  D_{k-2} &= \lnot y_{k-3} \lor \ell_{k-1} \lor \ell_k .
  \end{aligned}
  $$

In the chain each $y_t$ says "a true literal comes further along"; the first clause starts the promise and the last clause must keep it.

> <a id="sat-to-three-sat"></a>
> **Reduction from SAT to 3-SAT:** the map $f$ is computable in polynomial time, and for every string $w$
>
> $$
> w \in \mathrm{SAT} \iff f(w) \in \mathrm{3\text{-}SAT},
> $$
>
> so $\mathrm{SAT} \le_p \mathrm{3\text{-}SAT}$. Moreover, in every clause of $f(w)$ the three literals belong to three different variables.

**Idea.** Prove, for each gadget, two things about an assignment $\alpha$ of the old variables. If $\alpha$ satisfies the clause $C$, the new variables of $G(C)$ can be set so that all of $G(C)$ is true. If $\alpha$ falsifies $C$, no setting of the new variables makes all of $G(C)$ true. Because each gadget has its own new variables, the gadgets do not interfere, and the whole formula is satisfiable exactly when $\varphi$ is.

**Steps 1 to 2: $f$ runs in polynomial time.**

1. Let $\ell$ be the number of literals in $\varphi$, counted with repeats. Checking the syntax and cleaning take one pass over $\langle\varphi\rangle$ with a comparison of the literals inside each clause. A clause of $k$ literals becomes $4$, $2$, $1$ or $k - 2$ clauses, which is at most $4k$, with $2$, $1$, $0$ or $k - 3$ new variables, which is at most $2k$.

   $$
   \#\text{clauses of } f(w) \le 4\ell, \qquad \#\text{new variables} \le 2\ell
   $$

2. Each literal of the output is a sign bit and a variable index of at most $\log_2(n + 2\ell) + 1$ bits. Here $\ell \le |w|$, and with $n$ the largest variable index in $\varphi$, $\log_2 n < |w|$, because that index is written in $w$ in binary; so each output literal takes $O(|w|)$ bits. Writing the gadgets is one more pass.

   $$
   |f(w)| = O(\ell \cdot |w|) = O(|w|^2)
   $$

**Steps 3 to 6: the cases without gadgets, cleaning, and different variables.**

3. If $w$ does not encode a CNF formula, then $w \notin \mathrm{SAT}$. Under any assignment, the clause of $U$ with $\epsilon_i = 1 - x_i$ for $i = 1, 2, 3$ has three false literals, so $U$ is unsatisfiable.

   $$
   w \notin \mathrm{SAT}, \qquad f(w) = U \notin \mathrm{3\text{-}SAT}
   $$

4. Cleaning does not change which assignments satisfy the formula. A repeated literal adds nothing to a disjunction, and a clause with both $x_i$ and $\lnot x_i$ is true under every assignment.

   $$
   \alpha \text{ satisfies } \varphi \iff \alpha \text{ satisfies } \varphi^\circ
   $$

5. If $\varphi^\circ$ has no clauses, every assignment satisfies it, so by step 4 every assignment satisfies $\varphi$.

   $$
   w \in \mathrm{SAT}, \qquad f(w) = (x_1 \lor x_2 \lor x_3) \in \mathrm{3\text{-}SAT}
   $$

6. In a clause of $\varphi^\circ$, two literals of one variable would be equal or opposite, and cleaning removed both kinds. The new variables of a gadget differ from each other and from the old ones. Reading the four gadgets clause by clause, and $U$ and $(x_1 \lor x_2 \lor x_3)$, every output clause has three literals on three different variables.

   $$
   f(w) \text{ is a 3-CNF formula, each clause on three different variables}
   $$

**Steps 7 to 8: a clause of one literal.**

7. If $\alpha$ makes $\ell_1$ true, all four clauses of $G(C)$ contain $\ell_1$, so they are true for any $p$ and $r$.

   $$
   \ell_1 = 1 \implies G(C) = 1 \ \text{ for all } p, r
   $$

8. If $\ell_1$ is false, $G(C)$ keeps the four clauses on $p, r$ with all signs, and the one whose two literals are false under the chosen $p, r$ is false.

   $$
   \ell_1 = 0 \implies G(C) = (p \lor r) \land (p \lor \lnot r) \land (\lnot p \lor r) \land (\lnot p \lor \lnot r) = 0
   $$

**Steps 9 to 10: a clause of two literals.**

9. If $\alpha$ makes $\ell_1$ or $\ell_2$ true, both clauses of $G(C)$ contain it, so they are true for either value of $p$.

   $$
   \ell_1 \lor \ell_2 = 1 \implies G(C) = 1 \ \text{ for all } p
   $$

10. If both are false, $G(C)$ asks for $p$ and for $\lnot p$.

    $$
    \ell_1 = \ell_2 = 0 \implies G(C) = p \land \lnot p = 0
    $$

**Steps 11 to 15: a clause of three or more literals.**

11. For $k = 3$ the gadget is the clause itself, so both claims hold as they stand.

    $$
    G(C) = C
    $$

12. Let $k \ge 4$ and let $\alpha$ satisfy $C$. Some literal $\ell_s$ is true; let $D_t$ be a chain clause that contains it. Make the $y$ before $D_t$ true and the rest false.

    $$
    y_r = \begin{cases} 1 & r < t \\ 0 & r \ge t \end{cases} \qquad (1 \le r \le k - 3)
    $$

13. Check every clause. $D_t$ contains the true $\ell_s$. A clause $D_r$ with $r < t$ has $r \le k - 3$ and contains $y_r$, which is true. A clause $D_r$ with $r > t$ has $r \ge 2$ and contains $\lnot y_{r-1}$, which is true because $r - 1 \ge t$.

    $$
    D_t \ni \ell_s = 1, \qquad r < t:\ D_r \ni y_r = 1, \qquad r > t:\ D_r \ni \lnot y_{r-1} = 1
    $$

14. Now let all of $\ell_1, \dots, \ell_k$ be false, and suppose $D_1, \dots, D_{k-3}$ are true. $D_1$ forces $y_1$. Each next $D_t$ has $\lnot y_{t-1}$ and $\ell_{t+1}$ false, so it forces $y_t$.

    $$
    y_1 = 1 \implies y_2 = 1 \implies \cdots \implies y_{k-3} = 1
    $$

15. Then the last clause has three false literals. So no setting of the $y$ satisfies $G(C)$ while $\alpha$ falsifies $C$.

    $$
    D_{k-2} = \lnot y_{k-3} \lor \ell_{k-1} \lor \ell_k = 0 \lor 0 \lor 0 = 0
    $$

**Steps 16 to 17: join the gadgets.**

16. Let $w = \langle\varphi\rangle$ with clauses $C_1, \dots, C_m$ left after cleaning, and let $\alpha$ satisfy $\varphi$. By step 4 it satisfies every $C_i$, and steps 7, 9, 11 and 12 to 13 give values to the new variables of each $G(C_i)$ that make it true. The gadgets have disjoint sets of new variables, so these values do not conflict.

    $$
    w \in \mathrm{SAT} \implies f(w) = G(C_1) \land \dots \land G(C_m) \in \mathrm{3\text{-}SAT}
    $$

17. Conversely, let $\beta$ satisfy $f(w)$ and let $\alpha$ be its values on the old variables, with any value on variables that occur only in deleted clauses. By steps 8, 10, 11 and 14 to 15, a gadget can only be true when $\alpha$ satisfies its clause, so $\alpha$ satisfies every $C_i$, and by step 4 it satisfies $\varphi$. Steps 3 and 5 settled the other inputs.

    $$
    f(w) \in \mathrm{3\text{-}SAT} \implies w \in \mathrm{SAT} \qquad \blacksquare
    $$

**So.** Three literals per clause are enough to express any CNF formula, at the price of a few new variables. That makes 3-SAT the convenient starting point for reductions: a gadget for a problem only has to handle clauses of one fixed shape.

> <a id="three-sat"></a>
> **NP-completeness of 3-SAT:** 3-SAT is NP-complete. It stays NP-complete when every clause must have its three literals on three different variables.

1. 3-SAT is in NP: the verifier of SAT, with an added check that every clause has exactly three literals, is a verifier for 3-SAT with the same certificates.

   $$
   \mathrm{3\text{-}SAT} \in \mathsf{NP}
   $$

2. SAT is NP-complete by the [Cook–Levin theorem](#cook-levin-theorem), and it reduces to 3-SAT by the [reduction above](#sat-to-three-sat).

   $$
   \mathrm{SAT} \text{ is NP-complete}, \qquad \mathrm{SAT} \le_p \mathrm{3\text{-}SAT}
   $$

3. Since [completeness spreads](../polynomial-time-reductions/index.md#completeness-spreads) along a reduction to a language in NP, 3-SAT is NP-complete.

   $$
   \mathrm{3\text{-}SAT} \text{ is NP-complete}
   $$

4. The same three steps hold for the satisfiable 3-CNF formulas whose clauses each have three different variables: the verifier also checks that, and $f$ only outputs such formulas, by [step 6 of the reduction](#sat-to-three-sat-step-6).

   $$
   \begin{aligned}
   &\{\, \langle\varphi\rangle \in \mathrm{3\text{-}SAT} : \text{each clause of } \varphi \text{ has three different variables} \,\} \\
   &\text{is NP-complete} \qquad \blacksquare
   \end{aligned}
   $$

**So.** From here on, hardness spreads by single reductions from 3-SAT, and the reductions may assume that each clause has exactly three literals on three different variables.

### Example

Take

$$
\begin{aligned}
\varphi = {} &(x_1 \lor \lnot x_2 \lor x_3 \lor x_4 \lor \lnot x_5) \land (\lnot x_1 \lor \lnot x_1) \\
\land {} &(x_2 \lor \lnot x_4) \land (x_3 \lor \lnot x_3 \lor x_5).
\end{aligned}
$$

Cleaning turns $(\lnot x_1 \lor \lnot x_1)$ into $(\lnot x_1)$ and deletes $(x_3 \lor \lnot x_3 \lor x_5)$, which every assignment satisfies. The three clauses that are left have 5, 1 and 2 literals, and their gadgets give $f(\varphi)$, nine clauses on ten variables:

- the chain for the clause of five literals,

  $$
  \begin{aligned}
  &(x_1 \lor \lnot x_2 \lor y_1) \land (\lnot y_1 \lor x_3 \lor y_2) \\
  \land {} &(\lnot y_2 \lor x_4 \lor \lnot x_5);
  \end{aligned}
  $$

- the padding of $(\lnot x_1)$,

  $$
  \begin{aligned}
  &(\lnot x_1 \lor p_1 \lor r_1) \land (\lnot x_1 \lor p_1 \lor \lnot r_1) \\
  \land {} &(\lnot x_1 \lor \lnot p_1 \lor r_1) \land (\lnot x_1 \lor \lnot p_1 \lor \lnot r_1);
  \end{aligned}
  $$

- the padding of $(x_2 \lor \lnot x_4)$,

  $$
  (x_2 \lor \lnot x_4 \lor p_2) \land (x_2 \lor \lnot x_4 \lor \lnot p_2).
  $$

- **A satisfying assignment extends.** $x_1 = 0$, $x_2 = 1$, $x_3 = 0$, $x_4 = 1$, $x_5 = 1$ satisfies $\varphi$. In the first clause the true literal is $\ell_4 = x_4$, which sits in the third chain clause, so $t = 3$ and $y_1 = y_2 = 1$. The chain reads $(0 \lor 0 \lor 1)$, $(0 \lor 0 \lor 1)$, $(0 \lor 1 \lor 0)$, all true. The other gadgets are true for any $p_1, r_1, p_2$, because $\lnot x_1 = 1$ and $x_2 = 1$.
- **A falsifying assignment cannot be rescued.** Change $x_4$ to 0. Now all five literals of the first clause are false. The first chain clause forces $y_1 = 1$, the second then forces $y_2 = 1$, and the third reads $\lnot y_2 \lor x_4 \lor \lnot x_5 = 0 \lor 0 \lor 0$. No choice of $y_1, y_2$ helps, as steps 14 and 15 say.

### Remarks

**A nondeterministic machine instead.** Many books build the tableau for a nondeterministic machine. Then row 0 is fixed, and the freedom moves into the windows: a window is legal when it matches one of the allowed moves, and the formula lists all legal windows. With a verifier, as here, every move is determined and the only freedom is the certificate in row 0. The two definitions of NP are equivalent, so either proof works.

**SAT for any formula.** Some books let SAT contain all satisfiable Boolean formulas, not only CNF ones. That language is NP-complete too: it is in NP by the same kind of verifier, and the CNF version reduces to it, since a CNF formula is a Boolean formula.

**Why three.** With at most two literals per clause the problem, 2-SAT, is in P: it can be decided from the graph of implications $\lnot \ell_1 \to \ell_2$ and $\lnot \ell_2 \to \ell_1$ of the clauses. The chain above needs a third literal in each clause to pass the promise $y_t$ along, so the gadgets do not shrink to two literals.

**How big the formula is.** The formula $\varphi_x$ has $O(t(n)^2)$ clauses: a grid of $(T + 1) \times W$ cells with a constant number of clauses for each. Only polynomial size matters for the theorem.

**History.** Stephen Cook proved the theorem in 1971 and Leonid Levin, independently, in 1973. A year after Cook, Richard Karp showed by reductions that 21 well-known combinatorial problems, SAT among them, are NP-complete.

### Where it is used

- [Classic NP-Complete Problems, INDEPENDENT-SET](../classic-np-complete-problems/index.md#independent-set): the reduction starts from 3-SAT, which is NP-complete by [the box above](#three-sat), and uses that every clause has exactly three literals.
- [Classic NP-Complete Problems, HAMILTONIAN-CYCLE](../classic-np-complete-problems/index.md#hamiltonian-cycle): the reduction starts from 3-SAT.
- [Classic NP-Complete Problems, SUBSET-SUM](../classic-np-complete-problems/index.md#subset-sum): the reduction starts from 3-SAT.
<!-- recovered:end -->

## Items to Recheck

- Written by an agent; the author has not reviewed this version yet.
- The page adds one named point beyond the fixed list of the reading path: `step-rule`, the lemma that one step of the machine is local.
- 3-SAT is defined with exactly three literals per clause; the reduction gives three different variables per clause, which the "NP-completeness of 3-SAT" box states as a second sentence for chapter 5.
- The model remark ("polynomial time does not depend on the machine model") is cited from chapter 1 through its `model-robustness` anchor.
- The history remark (Cook 1971, Levin 1973, Karp's 21 problems in 1972) is from memory.

## Used in / Applications

- [Classic NP-Complete Problems](../classic-np-complete-problems/index.md)
