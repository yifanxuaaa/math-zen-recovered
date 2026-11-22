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

## Writing

<!-- recovered:start -->
### The idea

Git commits and ZFS or Btrfs snapshots keep every old version of a large tree while storing little more than what changed. This note shows how.

An ordinary data structure forgets: an insertion changes a few pointers, and the tree as it was before is gone. A **persistent** structure keeps every version. It is **partially persistent** when every version can be read but only the newest can be changed, and **fully persistent** when any version can be changed, which makes a new version and leaves the old one as it was.

Copying the whole structure at each update would do it, at a cost of $O(n)$ per update for $n$ nodes. Most of that copy is wasted, because an update touches only a few nodes. Both methods here store the untouched part once:

- **Path copying** never writes to an old node. It copies the nodes that change and the nodes above them, and lets the copies point to the old subtrees.
- **Fat nodes** do write to old nodes, but only by adding: each field keeps a list of its values, each stamped with the version it starts in.

Press Play. Three keys go into a search tree. Each insertion copies only its search path, and the four versions end up sharing most of their nodes. Choose a version under the picture to see which nodes it uses.

![Path copying on a binary search tree. Version 0 holds 10, 20, 30, 40, 50, 60, 70. Update 1 inserts 35 into version 0 and copies the path 40, 20, 30. Update 2 inserts 55 into version 1 and copies 40, 60, 50. Update 3 inserts 65 into version 1 again and copies 40, 60, 70. Each copy points to the old subtrees it did not change, so the four versions of 7, 8, 9 and 9 keys are held in 19 nodes.](assets/sharing.svg)

### Copying the path

Keep one root per version. To insert a key, search for its place as usual. Make the new leaf, then copy the nodes of the search path from the bottom up: each copy points to the copy below it on the path, and to the same old child as before on the other side. The copy of the root is the root of the new version. Nothing old is written, so every old version still reads exactly as it did.

> <a id="path-copying"></a>
> **Path copying:** an insertion into a search tree of height $h$ copies the at most $h + 1$ nodes on its search path and adds one leaf: $O(h)$ time and space. In a red-black tree $h \le 2\log_2(n + 1)$, and rebalancing changes only nodes on the search path or just below it, so an insertion or a deletion costs $O(\log n)$ time and space (Cormen et al., Problem 13-1; Driscoll et al., 1989, §4).

Why the whole path: once a node changes, its parent must point to the copy, so the parent changes too, and so on up to the root. In the picture, update 1 changes only the right pointer of 30, and the copies of 30, 20 and 40 follow. For the same reason the nodes must not have parent pointers, or every child of a copied node would have to change as well; red-black trees keep the search path on a stack instead.

> <a id="sharing"></a>
> **Sharing:** a node with no changed node below it is not copied, so the old and the new version share it together with its whole subtree. Each update adds only its copied path and its new nodes.

In the picture the four versions hold $7 + 8 + 9 + 9 = 33$ keys in $7 + 4 + 4 + 4 = 19$ nodes. Choose a version: the faded nodes are exactly the ones it does not share.

Update 3 starts from version 1, not from the newest version, and the method does not change at all. Path copying gives full persistence for free, and dropping an old version is just dropping its root: a garbage collector or reference counts free the nodes no other version uses. In a language without assignment every update is path copying, so its trees are persistent by construction (Okasaki, 1998).

### Fat nodes: keep every value

A **fat node** keeps, for each field, a list of pairs (stamp, value) in order of stamp. In partial persistence, update $j$ is always applied to the newest version:

- **Write** field $f$ in update $j$: append the pair $(j, x)$, or overwrite the value if the last pair already has stamp $j$.
- **Read** field $f$ in version $i$: take the pair with the largest stamp $\le i$, by binary search.

> <a id="fat-nodes"></a>
> **Fat nodes:** any linked structure becomes partially persistent at $O(1)$ space per field change, worst case, while every field read or write takes $O(\log m)$ time for $m$ versions (Driscoll et al., 1989, §2.2).

A write only appends a pair stamped with the newest version, so a reader of an older version, which looks at stamps up to its own, never sees it. The search in a list of up to $m + 1$ pairs is the $O(\log m)$.

![Fat nodes. Updates 1, 2 and 3 insert 35, 55 and 65, each into the newest version. The tree of version 0 gets three extra pointers: 30 points right to 35 from version 1, 50 points right to 55 from version 2, 70 points left to 65 from version 3. A table shows the left field of node 70 as two pairs, (0, empty) and (3, 65): read in version 2, the largest stamp at most 2 is 0, so the field is empty; read in version 3, it holds 65.](assets/fat-nodes.svg)

The picture uses the same keys as the animation, but each update goes into the newest version, so its version 3 also holds 55. Three insertions cost three leaves and three pairs; path copying would make twelve nodes for the same sequence. The price is paid on every read: each step down the tree is now a binary search.

Update 3 of the animation, which goes back to version 1, is beyond plain fat nodes: stamps compared as numbers would let version 3 see 55. Full persistence needs the versions kept in a version list, which [Making Data Structures Persistent](../../papers/making-data-structures-persistent/index.md#full-persistence) explains.

### Cost

For a red-black tree of $n$ keys with $m$ versions kept, per insertion or deletion:

| Method | Persistence | Space per update | Time per update | Search in any version |
| --- | --- | --- | --- | --- |
| Copy everything | full | $O(n)$ worst | $O(n)$ worst | $O(\log n)$ worst |
| Path copying | full | $O(\log n)$ worst | $O(\log n)$ worst | $O(\log n)$ worst |
| Fat nodes | partial; full with a version list | $O(1)$ worst | $O(\log n \cdot \log m)$ worst | $O(\log n \cdot \log m)$ worst |
| [Node copying](../../papers/making-data-structures-persistent/index.md#node-copying) | partial | $O(1)$ amortized | $O(\log n)$ worst | $O(\log n)$ worst |
| Node splitting | full | $O(1)$ amortized | $O(\log n)$ amortized | $O(\log n)$ worst |

Path copying keeps reads as fast as in an ordinary tree but pays $\log n$ space per update; fat nodes pay $O(1)$ space, but every read step costs $\log m$. Node copying and node splitting, from the 1989 paper, get both: constant space per update on average and no slowdown on reads, for structures in which few pointers lead into each node.

### Git and copy-on-write file systems

Git is path copying with hashes as pointers: a commit points to the tree of the root directory, and changing one file makes a new file object, a new tree for each directory on its path, and a new commit, while every other tree is shared (Chacon and Straub, §10.2), the picture of a [Merkle tree](../merkle-trees/index.md). Copy-on-write file systems such as WAFL, ZFS and Btrfs do the same with disk blocks, Btrfs on [B-trees](../b-trees/index.md): a changed block is written elsewhere, so its parents up to the root are rewritten, and a snapshot is an old root that is kept (Hitz, Lau and Malcolm, 1994; Rodeh, 2008).

### References

1. James R. Driscoll, Neil Sarnak, Daniel D. Sleator and Robert E. Tarjan. "Making Data Structures Persistent." *Journal of Computer and System Sciences* 38(1), 1989, pp. 86–124. [doi:10.1016/0022-0000(89)90034-2](https://doi.org/10.1016/0022-0000(89)90034-2)
2. Thomas H. Cormen, Charles E. Leiserson, Ronald L. Rivest and Clifford Stein. *Introduction to Algorithms*, 3rd edition. MIT Press, 2009. Chapter 13, Problem 13-1 "Persistent dynamic sets".
3. Chris Okasaki. *Purely Functional Data Structures*. Cambridge University Press, 1998.
4. Scott Chacon and Ben Straub. *Pro Git*, 2nd edition. Apress, 2014. Section 10.2, "Git Objects". [git-scm.com](https://git-scm.com/book/en/v2/Git-Internals-Git-Objects)
5. Dave Hitz, James Lau and Michael Malcolm. "File System Design for an NFS File Server Appliance." *USENIX Winter 1994 Technical Conference*. [usenix.org](https://www.usenix.org/conference/usenix-winter-1994-technical-conference/file-system-design-nfs-file-server-appliance)
6. Ohad Rodeh. "B-trees, Shadowing, and Clones." *ACM Transactions on Storage* 3(4), 2008. [doi:10.1145/1326542.1326544](https://doi.org/10.1145/1326542.1326544)

### Where it is used

- [Making Data Structures Persistent, the method](../../papers/making-data-structures-persistent/index.md#node-copying): node copying starts from fat nodes and caps their size.
- [Making Data Structures Persistent, full persistence](../../papers/making-data-structures-persistent/index.md#full-persistence): the version list that fat nodes need for full persistence.
<!-- recovered:end -->

## Items to Recheck

- Written by an agent; the author has not reviewed this version yet.
- Under rule 12 the note states its results with citations and short reasons, without proofs.
- The bound "rebalancing changes only nodes on the search path or just below it" for red-black trees is from the paper's §4 (recolouring along the path and its children, at most two or three rotations) and CLRS Problem 13-1; the exact distance below the path was not checked.
- The fat-node picture is a different sequence from the animation on purpose: plain fat nodes cannot update version 1 after version 2 exists.
- CLRS problem number 13-1 is from the 3rd edition, checked against solution sites, not the book itself.
- ZFS has no reference of its own.
- The fat-node update time in the table follows the paper (field lists in search trees, $O(\log m)$ per step).

## Used in / Applications

- [Making Data Structures Persistent](../../papers/making-data-structures-persistent/index.md)
