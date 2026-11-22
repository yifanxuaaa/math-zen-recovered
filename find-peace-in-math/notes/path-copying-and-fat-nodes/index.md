---
id: "note-path-copying-and-fat-nodes"
type: "note"
title: "Path Copying and Fat Nodes"
primary_topic: "persistence"
status: "draft"
origin: "new"
tags: []
---

# Path Copying and Fat Nodes

> Two simple ways to keep every version of a linked data structure: copy the nodes an update touches together with the path above them, or let each field remember its old values.

## Prerequisites

## Writing

<!-- recovered:start -->
### The idea

An ordinary data structure forgets: an insertion changes some pointers, and the tree as it was before is gone. A **persistent** structure keeps every version. Copying the whole structure at each update would do it, at a cost of $O(n)$ per update for $n$ nodes. Most of that copy is wasted, because an update touches only a few nodes.

Both methods here store the untouched part once. **Path copying** never writes to an old node: it copies the few nodes that change, and the nodes above them, and lets the copies point to the old subtrees. **Fat nodes** do write to old nodes, but only by adding: each field keeps a list of its values, each stamped with the version it starts in.

Press Play. Three keys go into a search tree; each insertion copies only its search path, and the four versions end up sharing most of their nodes. Choose a version under the picture to see which nodes it uses.

![Path copying on a binary search tree. Version 0 holds 10, 20, 30, 40, 50, 60, 70. Update 1 inserts 35 into version 0 and copies the path 40, 20, 30. Update 2 inserts 55 into version 1 and copies 40, 60, 50. Update 3 inserts 65 into version 1 again and copies 40, 60, 70. Each copy points to the old subtrees it did not change, so the four versions of 7, 8, 9 and 9 keys are held in 19 nodes.](assets/sharing.svg)

### Versions

A **linked data structure** is a set of nodes with a fixed number of fields, each holding a value or a pointer to a node, entered through a few access pointers such as a tree's root. An **update** creates nodes and changes fields; an **access** reads fields. Number the versions $0, 1, \dots, m$ by the update that made them, and draw an arrow from each version to the versions made from it. That **version graph** says which kind of persistence a structure has (Driscoll et al., 1989; Driscoll, Sleator and Tarjan, 1994):

- **Ephemeral:** an update destroys the version it changes. Only the newest version exists.
- **Partially persistent:** every version can be read, but only the newest can be updated. The version graph is a path.
- **Fully persistent:** every version can be read and updated. Updating version $i$ makes a new version and leaves $i$ as it was. The version graph is a tree.
- **Confluently persistent:** fully persistent, and an update may also combine two or more versions into one, as a merge does. The version graph is a directed acyclic graph.

![Four version graphs. Ephemeral: only the newest version exists. Partially persistent: the versions form a path; all can be read, only the newest updated. Fully persistent: the versions form a tree, and every version can be read and updated. Confluently persistent: the versions form a directed acyclic graph, because an update may combine two versions.](assets/versions.svg)

### Copying the path

Let a version be a tree: every node is reached from the root along exactly one path, and nodes have no parent pointers. Keep the roots in an array, one per version. Suppose an update changes the fields of a set $C$ of nodes. Write $\operatorname{anc}(C)$ for those nodes together with all their ancestors. Path copying makes a copy of each node of $\operatorname{anc}(C)$, gives the copy its new fields, and redirects the copies' pointers from old nodes of $\operatorname{anc}(C)$ to their copies. Every other pointer is kept as it is. The copy of the root is the new version's root.

> <a id="path-copying"></a>
> **Path copying:** an update that changes the nodes $C$ of a tree makes exactly $|\operatorname{anc}(C)|$ copies, plus the nodes it creates, and leaves every old version unchanged. In a search tree of height $h$ an insertion copies the at most $h + 1$ nodes of its search path and adds one leaf, so it takes $O(h)$ time and space. In a red-black tree, $h \le 2\log_2(n + 1)$ and the rebalancing changes only nodes on the search path or a few levels below it, so an insertion or a deletion costs $O(\log n)$ time and space (Cormen et al., Problem 13-1; Driscoll et al., 1989, §4).

No old node is ever written, so no old version can change. A node has to be copied as soon as one of its pointers must change, and that is the case for every ancestor of a changed node: its parent must point to the copy, the grandparent to the parent's copy, and so on up to the root. In the picture, update 1 changes only the right pointer of 30, and the copies of 30, 20 and 40 follow.

> <a id="sharing"></a>
> **Sharing:** after path copying, every node outside $\operatorname{anc}(C)$ that the new version reaches belongs to the old version too, together with its whole subtree. After $m$ updates the stored nodes number
>
> $$
> n_0 + \sum_{j=1}^{m} \big( |\operatorname{anc}(C_j)| + |N_j| \big),
> $$
>
> where $n_0$ is the size of version 0 and $N_j$ the nodes that update $j$ creates, not the sum of the sizes of all versions.

A node with no changed node below it keeps all its fields, and so does every node in its subtree. In the picture the four versions hold $7 + 8 + 9 + 9 = 33$ keys in $7 + 4 + 4 + 4 = 19$ nodes; looking at one version fades exactly the nodes it does not share.

Update 3 in the picture starts from version 1, not from the newest version, and nothing changes in the method: path copying gives full persistence for free.

### Fat nodes: keep every value

A **fat node** has, for each field, a list of pairs (stamp, value) in increasing order of stamp. The first pair carries the stamp of the update that created the node. For partial persistence, update $j$ is applied to the newest version $j - 1$:

- **Write** field $f$ of node $u$ in update $j$: if the last pair of $f$ has stamp $j$, overwrite its value; otherwise append $(j, x)$.
- **Read** field $f$ of node $u$ in version $i$: take the pair with the largest stamp $\le i$, found by binary search.

> <a id="fat-nodes"></a>
> **Fat nodes:** with fat nodes, every linked structure becomes partially persistent at a worst-case cost of $O(1)$ space per field change and a slowdown of $O(\log m)$ time per field read or write, for $m$ versions. With a version list in place of the numbers, the same holds for full persistence (Driscoll et al., 1989, §2.2 and §3.2).

A write only appends a pair stamped with the newest version, so a read in an older version, which takes the largest stamp up to its own, never sees it. The search over a list of at most $m + 1$ pairs is the $O(\log m)$.

![Fat nodes. The tree of version 0 with three extra pointers: 30 points right to 35 from version 1, 50 points right to 55 from version 2, 70 points left to 65 from version 3. Each stamped pointer is one pair added to a field list. A box shows the left field of node 70 as two pairs, (0, empty) and (3, 65): read in version 2, the largest stamp at most 2 is 0, so the field is empty; read in version 3, it holds 65.](assets/fat-nodes.svg)

The same three insertions as in the movable picture cost three new leaves and three pairs, against twelve new nodes with path copying. The price is paid on every read: each step down the tree is now a binary search.

Full persistence needs one more idea. The versions form a tree, so stamps can no longer be compared as numbers. They are kept in a **version list**, an order of the version tree in which a new version goes right after its parent, and compared by an order-maintenance structure in $O(1)$ time. A write in version $i$ then also adds a copy of the old value stamped with the version after $i$ in the list, so that no other version sees the change. [Making Data Structures Persistent](../../papers/making-data-structures-persistent/index.md#full-persistence) shows the list and the bracketing pair.

### Cost

Sizes: $n$ nodes in a version, $h$ the height of a tree, $m$ versions, $C$ the nodes an update changes, $p$ a bound on the number of pointers into a node. A "step" is one field read or written by the ephemeral operation.

| Method | Persistence | Space per update | Time per update | Time per read step | Needs |
| --- | --- | --- | --- | --- | --- |
| Copy everything | full | $O(n)$ | $O(n)$ | $O(1)$ | nothing |
| Path copying | full | $O(\lvert\operatorname{anc}(C)\rvert)$, worst | $O(\lvert\operatorname{anc}(C)\rvert)$ plus the update, worst | $O(1)$ | a tree without parent pointers |
| Fat nodes | partial; full with a version list | $O(1)$ per field change, worst | $O(\log m)$ per step, worst | $O(\log m)$, worst | nothing |
| Node copying | partial | $O(1)$ per field change, amortized | $O(1)$ per step, amortized | $O(1)$, worst | in-degree $\le p$ |
| Node splitting | full | $O(1)$ per field change, amortized | $O(1)$ per step, amortized | $O(1)$, worst | in-degree $\le p$, a version list |

For one insertion or deletion in a red-black tree of $n$ keys, with $m$ versions kept:

| Method | Space | Time | Search in any version |
| --- | --- | --- | --- |
| Copy everything | $O(n)$ | $O(n)$ | $O(\log n)$ |
| Path copying | $O(\log n)$, worst | $O(\log n)$, worst | $O(\log n)$ |
| Fat nodes | $O(1)$, worst | $O(\log n \cdot \log m)$, worst | $O(\log n \cdot \log m)$ |
| Node copying (partial) | $O(1)$, amortized | $O(\log n)$, worst | $O(\log n)$ |

Node copying and node splitting are the paper's improvements on fat nodes: [Making Data Structures Persistent](../../papers/making-data-structures-persistent/index.md#node-copying). The red-black rows are from its §4 and §6.

### Copy-on-write file systems and Git

Path copying is how file systems and version control keep snapshots.

- **Git.** A commit points to a tree object for the root directory, a tree lists its files (blobs) and subdirectories (trees) by their hashes. Changing one file makes a new blob, a new tree for every directory on the path from the root to it, and a new commit; every other tree and blob is shared, under the same hash (Chacon and Straub, §10.2). That is path copying with hashes for pointers, the picture of [Merkle trees](../content-addressing/index.md#merkle-trees). A commit can start from any older commit, which is full persistence, and a merge commit has two parents, so the commit graph is confluent.
- **WAFL, ZFS and Btrfs.** The file system is a tree of disk blocks. A changed block is written to a new place, so its parent must change, and so on up to the root; a snapshot is an old root that is kept (Hitz, Lau and Malcolm, 1994). Btrfs does this on B-trees ("shadowing") and shares subtrees between clones with reference counts (Rodeh, 2008; Rodeh, Bacik and Mason, 2013). A B-tree is shallow, and many updates are collected into one transaction, so the upper nodes of the path are copied once per transaction, not once per change.

### Remarks

**Parent pointers.** With parent pointers, every child of a copied node would have to point to the copy, so it would be copied too, and in the end the whole tree. Path copying needs trees without them; red-black trees keep the search path on a stack instead. Node copying handles nodes with several incoming pointers, as long as their number is bounded.

**Functional languages.** In a language without assignment every update is path copying, so its trees are persistent for free (Okasaki, 1998; Okasaki, 1999).

**Freeing versions.** Path copying lets an old version go by dropping its root: reference counts or a garbage collector then free the nodes no other version uses. With fat nodes, the pairs of a dropped version stay in the lists.

### References

1. James R. Driscoll, Neil Sarnak, Daniel D. Sleator and Robert E. Tarjan. "Making Data Structures Persistent." *Journal of Computer and System Sciences* 38(1), 1989, pp. 86–124. [doi:10.1016/0022-0000(89)90034-2](https://doi.org/10.1016/0022-0000(89)90034-2)
2. James R. Driscoll, Daniel D. Sleator and Robert E. Tarjan. "Fully Persistent Lists with Catenation." *Journal of the ACM* 41(5), 1994, pp. 943–959. [doi:10.1145/185675.185791](https://doi.org/10.1145/185675.185791)
3. Thomas H. Cormen, Charles E. Leiserson, Ronald L. Rivest and Clifford Stein. *Introduction to Algorithms*, 3rd edition. MIT Press, 2009. Chapter 13, Problem 13-1 "Persistent dynamic sets".
4. Chris Okasaki. *Purely Functional Data Structures*. Cambridge University Press, 1998.
5. Chris Okasaki. "Red-Black Trees in a Functional Setting." *Journal of Functional Programming* 9(4), 1999, pp. 471–477. [doi:10.1017/S0956796899003494](https://doi.org/10.1017/S0956796899003494)
6. Scott Chacon and Ben Straub. *Pro Git*, 2nd edition. Apress, 2014. Section 10.2, "Git Objects". [git-scm.com](https://git-scm.com/book/en/v2/Git-Internals-Git-Objects)
7. Dave Hitz, James Lau and Michael Malcolm. "File System Design for an NFS File Server Appliance." *USENIX Winter 1994 Technical Conference*. [usenix.org](https://www.usenix.org/conference/usenix-winter-1994-technical-conference/file-system-design-nfs-file-server-appliance)
8. Ohad Rodeh. "B-trees, Shadowing, and Clones." *ACM Transactions on Storage* 3(4), 2008. [doi:10.1145/1326542.1326544](https://doi.org/10.1145/1326542.1326544)
9. Ohad Rodeh, Josef Bacik and Chris Mason. "BTRFS: The Linux B-Tree Filesystem." *ACM Transactions on Storage* 9(3), 2013. [doi:10.1145/2501620.2501623](https://doi.org/10.1145/2501620.2501623)

### Where it is used

- [Making Data Structures Persistent, the method](../../papers/making-data-structures-persistent/index.md#node-copying): node copying starts from fat nodes and caps their size.
- [Making Data Structures Persistent, full persistence](../../papers/making-data-structures-persistent/index.md#full-persistence): the version list that fat nodes and node splitting need for full persistence.
<!-- recovered:end -->

## Items to Recheck

- Written by an agent; the author has not reviewed this version yet.
- Under rule 12 the note states its results with citations and short reasons, without proofs.
- The bound "rebalancing changes only nodes on the search path or a few levels below it" for red-black trees is from the paper's §4 (recolouring along the path and its children, at most two or three rotations) and CLRS Problem 13-1; the exact distance below the path was not checked.
- The cost table's fat-node update time follows the paper (field lists in search trees, $O(\log m)$ per step); with growable arrays a write is $O(1)$ amortized.
- The term "confluently persistent" is credited to Driscoll, Sleator and Tarjan (1994) from memory; the 1989 paper's open problem (ii) asks for it without the name.
- CLRS problem number 13-1 is from the 3rd edition, checked against solution sites, not the book itself.
- The Okasaki DOI was not opened; it was taken from the Cambridge URL pattern.
- The ZFS mention has no reference of its own.

## Used in / Applications

- [Making Data Structures Persistent](../../papers/making-data-structures-persistent/index.md)
