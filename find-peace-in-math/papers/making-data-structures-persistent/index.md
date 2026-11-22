---
id: "paper-making-data-structures-persistent"
type: "paper"
title: "Making Data Structures Persistent"
primary_topic: "persistence"
status: "draft"
origin: "new"
paper_url: "https://doi.org/10.1016/0022-0000(89)90034-2"
paper_authors: ["James R. Driscoll", "Neil Sarnak", "Daniel D. Sleator", "Robert E. Tarjan"]
tags: []
---

# Making Data Structures Persistent

> A general way to keep every version of a linked data structure: record a change inside the node it changes while there is room, copy the node when there is not. When no node has more than a constant number of pointers into it, each change costs constant time and space on average, and reading an old version is as fast as reading the newest.

## Prerequisites

- [Path Copying and Fat Nodes](../../notes/path-copying-and-fat-nodes/index.md)

## Writing

<!-- recovered:start -->
### What it does

Most data structures forget. Change a pointer, and the structure as it was a moment ago is gone. This paper shows how to make almost any linked structure remember all its versions, so that an old version can still be searched, at only a constant extra cost for each change.

![A linked structure drawn as index cards on a board, joined by strings. Each card has a few spare lines at the bottom. On the card Ann, a spare line says: from version 5, next is the new Bea. The old card Bea is full: both of its spare lines hold changes from versions 2 and 4, so it has been copied onto a fresh card, new Bea, while Claude stands by with a pencil. Old versions still follow the old strings and read only the notes from their own time.](assets/cards.svg)

Think of the structure as index cards joined by strings. Each card has a few spare lines at the bottom.

- **A change goes on a spare line.** Instead of crossing out a pointer, write the new one on a spare line, with the version it starts in. A reader of an older version skips the lines that came after its time.
- **A full card is copied.** When a card has no spare line left, start a fresh card with the newest values. The cards that point to the old one now need a note saying "from this version on, go to the fresh card", and they write it on their own spare lines.
- **Copying cannot run away.** A fresh card starts with all its spare lines free, so it takes many more changes before it is copied again. On average every change pays for only a constant amount of copying.

**What was new.** Persistent stacks, queues and search trees had been built before, each by its own trick. The general methods known, from Overmars, either copied the whole structure at each update or slowed every access by a factor that grows with the number of versions. This paper gives the first general methods with constant overhead, for any linked structure whose nodes have a bounded number of incoming pointers. It also named the problem: ephemeral, partially persistent and fully persistent structures are its terms.

### What I think

<!-- The author's own take, in the first person. Only the author writes this; it stays empty until they do. -->

### The method

**The model.** A linked structure is a set of nodes, each with the same fixed fields: information fields, and $d$ pointer fields that hold a node or null. It is entered through a few access pointers, such as a tree's root. An **update** is a sequence of steps that create a node or change one field; an **access** reads fields, one step per field. Update $i$ makes version $i$. The paper's key assumption is a bound on the **in-degree**: in any one version, at most $p$ pointers point to a node (access pointers not counted). Doubly linked lists ($p = 2$) and search trees ($p = 1$) qualify.

**The starting point** is the [fat node](../../notes/path-copying-and-fat-nodes/index.md#fat-nodes): each field keeps every value it ever had, stamped with its version. It needs only $O(1)$ space per change, but a node can grow without bound, and every read is a search among its values.

<a id="node-copying"></a>
**Node copying:** a node holds only a fixed number of extra values; when it is full, it is copied.

Each persistent node has its information fields, its $d$ original pointers, $p$ **inverse pointers** to the nodes that point to it in the newest version, $e \ge p$ **extra fields** that each hold a pointer with its field name and version stamp, a **copy pointer**, and the stamp of the version that made it. A node that has not been copied is **live**. During update $i$:

- **Read** field $f$ of a node in version $j$: take the pointer named $f$ with the largest stamp $\le j$; the original pointers carry the node's own stamp. There are at most $e + 1$ candidates, so a read is $O(1)$.
- **Write** field $f$ of node $x$: if $x$ was made in update $i$, overwrite the field; if it was already copied in update $i$, write in the copy. Otherwise, if $f$ is a pointer and $x$ has a free extra field, store the new pointer there with stamp $i$. Otherwise **copy** $x$: a new node stamped $i$ with the newest value of every field and the change applied, and empty extra fields.
- **Redirect** after copying $x$: every live node that pointed to $x$ must point to the copy from version $i$ on. Its inverse pointers say which nodes those are, at most $p$ of them, and each redirection is a write by the rule above, so it may copy that node in turn.
- **Access pointers** of version $i$ are stored in arrays indexed by version, so any version is entered in $O(1)$.

Press Play. Three insertions into a doubly linked list fill extra fields. The fourth update changes a value and sets off a small cascade: one copy forces two more, and then two free extra fields stop it. The readout keeps the potential of [the analysis below](#amortized-bound).

![Node copying on a doubly linked list after four updates. Each node is a card with its version stamp, its value, its original next and prev pointers, and two extra fields. Version 1 inserted X, version 2 inserted Y, version 3 inserted Z, and their pointer changes filled the extra fields of B, X and C. Version 4 changed the value in Y: Y was copied to Y′, and its full predecessors B and X were copied to B′ and X′, while A and Z received an extra entry stamped 4. Reading version 2 from A gives A, B, Y, X, C, D; reading version 4 gives A, B′, Y′, X′, Z, C, D.](assets/copying.svg)

**Full persistence.** When any version may be updated, the versions form a tree, and stamps can no longer be compared as numbers. The paper keeps them in a **version list**: each new version is inserted right after its parent, which puts the versions in preorder, so the descendants of a version always follow it together. An **order-maintenance** structure (Dietz and Sleator, 1987) answers "does $i$ come before $j$ in the list?" in $O(1)$ time. A read in version $j$ then takes the value whose stamp is nearest at or before $j$ in the list. A change in a new version $i$ adds the new value stamped $i$, and, where needed, a copy of the old value stamped with the version $i^{+}$ right after $i$, so that versions from $i^{+}$ on keep seeing the old value.

![Full persistence. Left: a version tree in which versions 1 and 2 come from version 0, version 3 from version 1, and the new version 4 from version 1. Right: the version list before, 0 1 3 2, and after inserting 4 right after its parent 1, 0 1 4 3 2: the descendants of 1 stay together after it. A field that had the value a since version 0 gets the value b in version 4. Two entries are added: b stamped 4, and a again stamped 3, the version after 4 in the list, so that only version 4 sees b.](assets/version-list.svg)

**Node splitting** is node copying for this setting. Inverse pointers are added to the structure itself, so each node has $k = d + p$ pointer fields, and a persistent node has $2e$ extra fields with $e \ge k$. When a node overflows, it is split in two, like a B-tree node, and about half of its extra pointers move to the new node, leaving room in both.

### Why it works

The cost of node copying is in its cascades: one copy can force copies of the nodes that point to it, as in update 4 above. The paper shows that this averages out, by a potential argument, and then carries the idea over to full persistence.

> <a id="amortized-bound"></a>
> **Amortized bound (§2.3.4):** if every node has at most $p$ incoming pointers and $e \ge p$ extra fields, node copying makes the structure partially persistent with $O(1)$ amortized time and space per update step and $O(1)$ worst-case time per access step. The potential is
>
> $$
> \Phi = \frac{\text{number of used extra fields in live nodes}}{e - p + 1}.
> $$

A copy is made only of a full node, and it turns that node dead, so $\Phi$ drops by $e/(e - p + 1)$; that drop pays for the copy and for the at most $p$ pointers it sends to other nodes, because $e \ge p$. In the picture, update 4 makes 3 nodes while $\Phi$ falls from 6 to 4, an amortized cost of $3 - 2 = 1$, less than the 3 of each quiet update before it.

> <a id="full-persistence"></a>
> **Full persistence (§3):** with a version list, fat nodes make any linked structure fully persistent at $O(1)$ worst-case space per update step and $O(\log m)$ worst-case time per step. Node splitting makes a structure of in-degree at most $p$ fully persistent at $O(1)$ amortized time and space per update step and $O(1)$ worst-case time per access step (§3.3.6), with the version list kept by Dietz and Sleator's structure.

Because the descendants of a version follow it in the list, a value stamped $i$ and closed off at $i^{+}$ is seen by $i$ and by the versions later made from $i$, and by no other; the figure above shows the two entries. Node splitting is paid for by a potential of the same kind, counting the free extra fields.

**Cost.** For $m$ versions, $u$ update steps in an update, $n$ keys in a search tree:

| Method | Persistence | Space per update | Time per update | Time per access step |
| --- | --- | --- | --- | --- |
| Fat nodes (§2.2, §3.2) | partial, full | $O(u)$, worst | $O(u \log m)$, worst | $O(\log m)$, worst |
| Node copying (§2.3) | partial | $O(u)$, amortized | $O(u)$, amortized | $O(1)$, worst |
| Node splitting (§3.3) | full | $O(u)$, amortized | $O(u)$, amortized | $O(1)$, worst |
| Red-black tree, node copying (§4.1) | partial | $O(1)$ per insert or delete, amortized | $O(\log n)$, worst | $O(\log n)$ per search, worst |
| Red-black tree, node splitting (§4.2) | full | $O(1)$ per insert or delete, amortized | $O(\log n)$, amortized | $O(\log n)$ per search, worst |

[Path copying](../../notes/path-copying-and-fat-nodes/index.md#path-copying) would take $O(\log n)$ space per update for the same red-black tree.

### Problems and limitations

**The ideal case: balanced search trees.** In a red-black tree every node has one incoming pointer, so one extra field per node is enough. Old colours are never read, so they are overwritten. A partially persistent red-black tree with $m$ updates takes $O(m)$ space and answers a search in any version in $O(\log n)$ time (§4.1). Sarnak and Tarjan (1986) used it for planar point location: sweep a line across the plane, keep the segments it crosses in such a tree, and every old version is a slab of the plane, searchable in $O(\log n)$ time with $O(n)$ space.

**Amortized, not worst case.** One update can set off a cascade of copies, as update 4 in the picture does, so a single update may take long. Making it $O(1)$ in the worst case was the paper's first open problem. Brodal (1996) solved it for partial persistence with bounded in-degree.

**Bounded in-degree.** Copying a node means redirecting every pointer to it. With $p$ unbounded, one copy may need unboundedly many redirections, and node copying and splitting break down. Only fat nodes are left, with their logarithmic slowdown; the paper leaves the general case open.

**No combining of versions.** An update reads one version. Combining two, as catenating two lists does, makes the version graph a DAG and is not covered. Driscoll, Sleator and Tarjan (1994) did it for catenable lists, and Fiat and Kaplan (2003) gave a general method for this confluent persistence.

**Versions as integers.** Versions are entered by their number through an array. When versions are named by real numbers, as times in a sweep, a search tree over them adds $O(\log m)$ to each access (§6).

**What came next.** Worst-case bounds (Brodal, 1996), confluent persistence (Fiat and Kaplan, 2003), and the purely functional data structures of Okasaki (1998), which are persistent because they are never changed in place.

**References.**

1. James R. Driscoll, Neil Sarnak, Daniel D. Sleator and Robert E. Tarjan. "Making Data Structures Persistent." *Journal of Computer and System Sciences* 38(1), 1989, pp. 86–124. [doi:10.1016/0022-0000(89)90034-2](https://doi.org/10.1016/0022-0000(89)90034-2). Preliminary version at STOC 1986, pp. 109–121, [doi:10.1145/12130.12142](https://doi.org/10.1145/12130.12142).
2. Neil Sarnak and Robert E. Tarjan. "Planar Point Location Using Persistent Search Trees." *Communications of the ACM* 29(7), 1986, pp. 669–679. [doi:10.1145/6138.6151](https://doi.org/10.1145/6138.6151)
3. Paul F. Dietz and Daniel D. Sleator. "Two Algorithms for Maintaining Order in a List." *STOC 1987*, pp. 365–372. [doi:10.1145/28395.28434](https://doi.org/10.1145/28395.28434)
4. Gerth Stølting Brodal. "Partially Persistent Data Structures of Bounded Degree with Constant Update Time." *Nordic Journal of Computing* 3(3), 1996, pp. 238–255. [cs.au.dk](https://cs.au.dk/~gerth/papers/njc96.pdf)
5. James R. Driscoll, Daniel D. Sleator and Robert E. Tarjan. "Fully Persistent Lists with Catenation." *Journal of the ACM* 41(5), 1994, pp. 943–959. [doi:10.1145/185675.185791](https://doi.org/10.1145/185675.185791)
6. Amos Fiat and Haim Kaplan. "Making Data Structures Confluently Persistent." *Journal of Algorithms* 48(1), 2003, pp. 16–58. [doi:10.1016/S0196-6774(03)00044-0](https://doi.org/10.1016/S0196-6774(03)00044-0)
7. Chris Okasaki. *Purely Functional Data Structures*. Cambridge University Press, 1998.
<!-- recovered:end -->

## Items to Recheck

- Written by an agent; the author has not reviewed this version yet.
- "What I think" is empty and waits for the author.
- Under rule 12 the page has no proofs: the amortized bound and full persistence are stated with the paper's section numbers and a short reason.
- The method follows §2.3 of the paper (read from the scanned JCSS PDF); the paper redirects predecessors in a separate postprocessing pass over a set S of copied nodes, simplified here to "redirect after copying".
- The node-splitting summary (k = d + p, 2e extra fields, e ≥ k) is from §3.3.3; its potential and analysis (§3.3.6) are only mentioned.
- The DOIs of Sarnak–Tarjan (10.1145/6138.6151) and Dietz–Sleator (10.1145/28395.28434) come from bibliographic aggregators, not from the ACM pages themselves.
- The "√m" remark on Overmars's hybrid method is from §2.1 of the paper.
- The year under the title: the build reads it only from arXiv links, so this page shows no year.

## Used in / Applications

- [Path Copying and Fat Nodes](../../notes/path-copying-and-fat-nodes/index.md)
