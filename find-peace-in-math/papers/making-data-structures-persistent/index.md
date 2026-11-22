---
id: "paper-making-data-structures-persistent"
type: "paper"
title: "Making Data Structures Persistent"
primary_topic: "persistence"
status: "draft"
origin: "new"
paper_url: "https://doi.org/10.1016/0022-0000(89)90034-2"
paper_authors: ["James R. Driscoll", "Neil Sarnak", "Daniel D. Sleator", "Robert E. Tarjan"]
paper_year: 1989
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

![A linked structure drawn as index cards joined by strings. Each card has two spare lines. Bea is full: her spare lines hold changes from versions 2 and 4. In version 5 Bea must point to a new card, Eve, so Bea is copied onto a fresh card, new Bea, that holds the change: next is Eve. Ann gets a note on her spare line: from version 5, next is new Bea. Old versions follow the dashed strings to the old Bea. Claude stands by with a pencil.](assets/cards.svg)

Think of the structure as index cards joined by strings, each card with a few spare lines.

- **A change goes on a spare line.** Instead of crossing out a pointer, write the new one on a spare line, with the version it starts in. A reader of an older version skips the lines that came after its time.
- **A full card is copied.** Bea has no spare line left when version 5 wants her to point to Eve, so a fresh card takes her newest values and the change. Ann pointed to Bea, so Ann writes a note on her own spare line: from version 5, go to the new Bea.
- **Copying cannot run away.** A fresh card starts with all its spare lines free, so it takes many changes before it is copied again. On average every change pays for only a constant amount of copying.

**What was new.** Persistent stacks, queues and search trees had been built before, each by its own trick, and the known general methods either copied the whole structure at each update or slowed every access by a factor that grows with the number of versions. This paper gives the first general methods with constant overhead, for any linked structure whose nodes have a bounded number of incoming pointers. It also named the problem: a structure is **partially persistent** when every version can be read but only the newest changed, and **fully persistent** when every version can also be changed.

### What I think

<!-- The author's own take, in the first person. Only the author writes this; it stays empty until they do. -->

### The method

**The model.** A linked structure is a set of nodes with a fixed number of fields, each holding a value or a pointer to a node, entered through a few access pointers such as a tree's root. An update creates nodes and changes fields, one field per step; version $i$ is the result of update $i$. Two numbers matter:

- $p$, the **in-degree** bound: in any one version, at most $p$ pointers lead into a node. A doubly linked list has $p = 2$, a search tree $p = 1$.
- $e$, the number of **extra fields** each persistent node gets, with $e \ge p$.

The starting point is the [fat node](../../notes/path-copying-and-fat-nodes/index.md#fat-nodes), which keeps every value of every field with its version stamp: $O(1)$ space per change, but nodes grow without bound and every read is a search.

<a id="node-copying"></a>
**Node copying:** a node holds only $e$ extra values; when it is full, it is copied, and the nodes pointing to it are told.

Press Play. Three insertions into a doubly linked list ($p = e = 2$) fill extra fields. The fourth update changes a value and sets off a small cascade: one copy forces two more, and then two free extra fields stop it. Under the picture, "Read version" numbers the cards in reading order and marks the entry each one uses.

![Node copying on a doubly linked list after four updates. Each node is a card with its version stamp, its value, its original next and prev pointers, and two extra fields. Version 1 inserted X, version 2 inserted Y, version 3 inserted Z, and their pointer changes filled the extra fields of B, X and C. Version 4 changed the value in Y: Y was copied to Y′, and its full predecessors B and X were copied to B′ and X′, while A and Z received an extra entry stamped 4. Reading version 2 from A gives A, B, Y, X, C, D; reading version 4 gives A, B′, Y′, X′, Z, C, D.](assets/copying.svg)

The rules the picture follows, for update $i$:

- **Read** a field in version $j$: take the entry for it with the largest stamp $\le j$; the original fields count as stamped with the node's own version. A node has at most $e + 1$ candidates, so a read is $O(1)$.
- **Write** a field of node $x$: if $x$ was made in update $i$, overwrite it. Otherwise, if the field is a pointer and $x$ has a free extra field, store the new pointer there with stamp $i$. Otherwise **copy** $x$: a new node with $x$'s newest values and the change, and empty extra fields.
- **Redirect** after a copy: every node that pointed to $x$ in the newest version must now point to the copy. Each node keeps **inverse pointers** to its at most $p$ predecessors, so they are found at once, and each redirection is a write by the rule above, which may copy that node in turn.

The access pointers of each version are kept in an array, so any version is entered in $O(1)$ time.

**Full persistence.** When any version may be changed, the versions form a tree, and stamps can no longer be compared as numbers. The paper keeps them in a **version list**: each new version goes right after its parent, so the descendants of a version always follow it together. An order-maintenance structure (Dietz and Sleator, 1987) tells which of two versions comes first in $O(1)$ time. A read takes the value whose stamp is nearest at or before its version in the list. A change in a new version $i$ adds the new value stamped $i$ and, if needed, the old value stamped with the version right after $i$, so that only $i$ and its later descendants see the change.

![Full persistence. A version tree in which versions 1 and 2 come from version 0, version 3 from version 1, and the new version 4 from version 1. The version list before is 0 1 3 2; after inserting 4 right after its parent 1 it is 0 1 4 3 2, and the descendants of 1 stay together after it. A field that had the value a since version 0 gets the value b in version 4. Two entries are added: b stamped 4, and a again stamped 3, the version after 4 in the list, so that only version 4 sees b.](assets/version-list.svg)

**Node splitting** replaces node copying here: like a B-tree node, a full node is split in two, and about half of its extra fields move to the new node, leaving room in both.

### Why it works

A single update can be expensive, as update 4 shows: one copy can force copies of the nodes that point to it. The paper shows that this averages out.

> <a id="amortized-bound"></a>
> **Amortized bound (§2.3.4):** if no node has more than $p$ incoming pointers and each has $e \ge p$ extra fields, node copying makes the structure partially persistent with $O(1)$ amortized time and space per update step, and $O(1)$ worst-case time per read.

With $e = p = 2$, as in the picture, the paper's potential is simply the number of used extra fields in live (not yet copied) nodes. Only a full node is ever copied, and it dies with all $e$ of its fields used, so the potential drops by $e$; that pays for the copy and for the at most $p$ notes it sends, because $e \ge p$ and the note that caused the copy goes into the copy's own fields, not an extra one. Update 4 makes 3 nodes while the potential falls from 6 to 4, an amortized cost of $3 - 2 = 1$, less than the 3 of each quiet update before it.

> <a id="full-persistence"></a>
> **Full persistence (§3):** with a version list, fat nodes make any linked structure fully persistent at $O(1)$ worst-case space and $O(\log m)$ worst-case time per step, for $m$ versions. Node splitting makes a structure of bounded in-degree fully persistent at $O(1)$ amortized time and space per update step and $O(1)$ worst-case time per read (§3.3.6).

Because the descendants of a version follow it in the list, a value stamped $i$ and closed off right after $i$ is seen by $i$ and its later descendants and by no other version, as the figure shows. Node splitting is paid for by a potential of the same kind, counting the free extra fields.

**Cost** for a red-black tree of $n$ keys with $m$ versions kept, per insertion or deletion:

| Method | Persistence | Space per update | Time per update | Search in any version |
| --- | --- | --- | --- | --- |
| [Path copying](../../notes/path-copying-and-fat-nodes/index.md#path-copying) | full | $O(\log n)$ worst | $O(\log n)$ worst | $O(\log n)$ worst |
| Fat nodes (§2.2, §3.2) | partial; full needs the version list | $O(1)$ worst | $O(\log n \cdot \log m)$ worst | $O(\log n \cdot \log m)$ worst |
| Node copying (§2.3, §4.1) | partial | $O(1)$ amortized | $O(\log n)$ worst | $O(\log n)$ worst |
| Node splitting (§3.3, §4.2) | full | $O(1)$ amortized | $O(\log n)$ amortized | $O(\log n)$ worst |

Path copying pays $\log n$ space per update, fat nodes pay $\log m$ on every read; node copying and node splitting pay neither, on average, as long as the in-degree is bounded.

### Problems and limitations

**The ideal case: balanced search trees.** A red-black tree has one pointer into each node, so one extra field per node is enough, and old colours are never read, so they are overwritten. A partially persistent red-black tree with $m$ updates takes $O(m)$ space and searches any version in $O(\log n)$ time (§4.1). Sarnak and Tarjan (1986) used it for planar point location: sweep a vertical line across a map, keep the edges it crosses in such a tree, and each old version is one slab of the map, searchable in $O(\log n)$ time with $O(n)$ space in all.

**Amortized, not worst case.** One update can set off a cascade of copies, so a single update may take long. Making it $O(1)$ in the worst case was the paper's first open problem; Brodal (1996) solved it for partial persistence with bounded in-degree.

**Bounded in-degree.** Copying a node means redirecting every pointer to it. With no bound on $p$, one copy may need unboundedly many redirections, and node copying and splitting break down. Only fat nodes are left, with their logarithmic slowdown.

**No combining of versions.** An update reads one version. Combining two, as catenating two lists does, makes the versions a directed acyclic graph, which the paper leaves open. Driscoll, Sleator and Tarjan (1994) did it for catenable lists, and Fiat and Kaplan (2003) gave a general method for this **confluent** persistence.

**References.**

1. James R. Driscoll, Neil Sarnak, Daniel D. Sleator and Robert E. Tarjan. "Making Data Structures Persistent." *Journal of Computer and System Sciences* 38(1), 1989, pp. 86–124. [doi:10.1016/0022-0000(89)90034-2](https://doi.org/10.1016/0022-0000(89)90034-2). Preliminary version at STOC 1986, pp. 109–121, [doi:10.1145/12130.12142](https://doi.org/10.1145/12130.12142).
2. Neil Sarnak and Robert E. Tarjan. "Planar Point Location Using Persistent Search Trees." *Communications of the ACM* 29(7), 1986, pp. 669–679. [doi:10.1145/6138.6151](https://doi.org/10.1145/6138.6151)
3. Paul F. Dietz and Daniel D. Sleator. "Two Algorithms for Maintaining Order in a List." *STOC 1987*, pp. 365–372. [doi:10.1145/28395.28434](https://doi.org/10.1145/28395.28434)
4. Gerth Stølting Brodal. "Partially Persistent Data Structures of Bounded Degree with Constant Update Time." *Nordic Journal of Computing* 3(3), 1996, pp. 238–255. [cs.au.dk](https://cs.au.dk/~gerth/papers/njc96.pdf)
5. James R. Driscoll, Daniel D. Sleator and Robert E. Tarjan. "Fully Persistent Lists with Catenation." *Journal of the ACM* 41(5), 1994, pp. 943–959. [doi:10.1145/185675.185791](https://doi.org/10.1145/185675.185791)
6. Amos Fiat and Haim Kaplan. "Making Data Structures Confluently Persistent." *Journal of Algorithms* 48(1), 2003, pp. 16–58. [doi:10.1016/S0196-6774(03)00044-0](https://doi.org/10.1016/S0196-6774(03)00044-0)
<!-- recovered:end -->

## Items to Recheck

- Written by an agent; the author has not reviewed this version yet.
- "What I think" is empty and waits for the author.
- Under rule 12 the page has no proofs: the amortized bound and full persistence are stated with the paper's section numbers and a short reason.
- The method follows §2.3 of the paper (read from the scanned JCSS PDF); the paper redirects predecessors in a separate pass over a set S of copied nodes, simplified here to "redirect after a copy".
- The paper's potential is $e/(e-p+1)$ times the live nodes minus $1/(e-p+1)$ times their unused extra fields, which equals the used extra fields divided by $e - p + 1$; with $e = p$ it is the used extra fields, as the page says.
- Node splitting (§3.3) and its analysis (§3.3.6) are only summarized.
- The DOIs of Sarnak–Tarjan (10.1145/6138.6151) and Dietz–Sleator (10.1145/28395.28434) come from bibliographic aggregators, not the ACM pages themselves.
- The year under the title: the build reads it only from arXiv links, so this page shows no year.

## Used in / Applications

- [Path Copying and Fat Nodes](../../notes/path-copying-and-fat-nodes/index.md)
