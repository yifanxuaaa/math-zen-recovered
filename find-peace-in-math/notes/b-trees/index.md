---
id: "note-b-trees"
type: "note"
title: "B-Trees"
primary_topic: "trees"
status: "draft"
origin: "new"
tags: []
---

# B-Trees

> A search tree with hundreds of keys per node, so that a lookup among a billion keys reads four or five disk pages.

## Prerequisites

- Binary search trees: keys in order, a search that goes left or right at each node.

## Writing

<!-- recovered:start -->
### What it is

A B-tree is a search tree whose nodes are wide: each holds many keys in order and has one more child than keys, so a node fills a disk page and one page read chooses among hundreds of subtrees. It stays perfectly balanced, every leaf at the same depth, because it never grows at the bottom: a full node is split in two and passes its middle key up, and only a split of the root adds a level.

![The B-tree of minimum degree 2 after inserting 50, 20, 80, 10, 30, 60, 90, 40, 70, 25, 35, 15, 85, 95, 5, 65, 75, 45. The root holds 50. Its children hold 20 30 and 65 80. The six leaves hold 5 10 15, 25, 35 40 45, 60, 70 75, and 85 90 95. All leaves are at depth 2.](assets/insert.svg)

Press Play, or Step through it: eighteen keys go one by one into a tree where a node holds 1 to 3 keys. Each step is one event: the root splits and a new root appears above it, a full node met on the way down splits and its middle key flies up into the parent, or the key flies from the queue into its leaf. Watch the height: it changes only when the root splits.

Formally, fix an integer $t \ge 2$, the **minimum degree**. A **B-tree** of minimum degree $t$ is a rooted tree with these properties (the conventions of Cormen, Leiserson, Rivest and Stein, chapter 18):

- **Keys.** A node $x$ holds $x.n$ keys in increasing order, $x.\mathit{key}_1 < \dots < x.\mathit{key}_{x.n}$, and an inner node has $x.n + 1$ children.
- **Order.** The keys of $x$ separate its subtrees: every key under child $c_i$ lies between $x.\mathit{key}_{i-1}$ and $x.\mathit{key}_i$.
- **Depth.** All leaves have the same depth, the **height** $h$.
- **Fill.** Every node other than the root holds between $t - 1$ and $2t - 1$ keys; the root holds between $1$ and $2t - 1$. A node with $2t - 1$ keys is **full**.

To search for $k$, find in the current node the first key $\ge k$: if it equals $k$, stop; otherwise go down into the child just before it, and report "absent" at a leaf. Bayer and McCreight introduced the tree in 1972 to index files on disk.

### The height bound

![The B-tree of minimum degree 3 and height 2 with the fewest keys. The root holds the single key 9. Its two children hold 3, 6 and 12, 15. Under them are six leaves of two keys each: 1 2, 4 5, 7 8, 10 11, 13 14, 16 17. Beside the levels: depth 0, 1 node times 1 key; depth 1, 2 nodes times t − 1; depth 2, 2t nodes times t − 1. In all n = 1 + 4 + 12 = 17 = 2t² − 1.](assets/height.svg)

> <a id="height-bound"></a>
> **Height bound:** a B-tree of minimum degree $t \ge 2$ with $n \ge 1$ keys has height
>
> $$
> h \;\le\; \log_t \frac{n + 1}{2},
> $$
>
> so a search reads at most $1 + \log_t \frac{n+1}{2}$ nodes (Cormen et al., Theorem 18.1).

The picture is the emptiest tree of height 2: one key at the root, then every level holds at least $t$ times as many nodes as the one above, each with at least $t - 1$ keys. Adding up gives $n \ge 1 + 2(t - 1)(1 + t + \dots + t^{h-1}) = 2t^h - 1$.

Worst-case nodes read by a search, $1 + \lfloor \log_t \frac{n+1}{2} \rfloor$, against a balanced binary search tree, which reads $\lceil \log_2(n + 1) \rceil$. Printed by `tools/figures/b-trees.py`:

| Keys $n$ | $t = 2$ | $t = 16$ | $t = 128$ | $t = 512$ | Balanced binary tree |
| --- | --- | --- | --- | --- | --- |
| $10^{6}$ | 19 | 5 | 3 | 3 | 20 |
| $10^{9}$ | 29 | 8 | 5 | 4 | 30 |
| $10^{12}$ | 39 | 10 | 6 | 5 | 40 |

With $t = 2$ (a 2-3-4 tree) nothing is gained over a binary tree. The gain comes from wide nodes: $t = 128$ divides the height by $\log_2 128 = 7$, at the price of searching up to 255 keys inside each node, which costs CPU time in memory but no extra page reads.

### Insertion with splits

![Splitting a full child for t = 3. Before: a parent with keys 20 and 60, and its middle child y holding 30, 35, 40, 45, 50, which is full, with the median 40 marked. After: the parent holds 20, 40, 60, and two children hang where y was, y with 30 and 35, and a new node z with 45 and 50. Each half has three child pointers.](assets/split.svg)

A new key always goes into a leaf, and a full leaf has no room. **Splitting** a full node moves its median key up into the parent and leaves two nodes of $t - 1$ keys, as in the picture. The insertion of Cormen et al. splits every full node it meets on its way down, so the parent always has room for the median and the leaf at the end has room for the key; if the root itself is full, a new root is made above it first.

> <a id="insert-split"></a>
> **Insertion keeps a B-tree:** inserting a key with splits on the way down gives a B-tree with one more key. It reads the $h + 1$ nodes of one root-to-leaf path, splits at most one node per level, and the height grows by one exactly when the root was full (Bayer and McCreight, 1972; Cormen et al., section 18.2).

A split under a parent with room keeps every property: $2t - 1 = (t - 1) + 1 + (t - 1)$ keys land within the limits, the median sits in order between the two halves, and no node changes depth. A new root lifts every leaf by one level at once, so all leaves stay at the same depth; that is why a B-tree only ever grows at the top, as the movable picture shows.

### Deletion with merges and borrows

Deletion runs the same single pass in reverse. Its promise is that every node it enters, other than the root, holds at least $t$ keys, one more than the minimum, so that a key can be taken out of it. To keep the promise before entering a child $c$ that holds only $t - 1$ keys, it uses one of two moves:

- **Borrow.** If a neighbouring sibling has at least $t$ keys, move the separating key of the parent down into $c$, move the sibling's nearest key up into the parent in its place, and move the sibling's nearest child over to $c$. Order is kept, as in a rotation of a binary search tree.
- **Merge.** If both neighbours have only $t - 1$ keys, merge $c$, the separating key and one neighbour into a single node of $(t - 1) + 1 + (t - 1) = 2t - 1$ keys: the reverse of a split.

The key itself is removed from a leaf directly. A key in an inner node is replaced by its predecessor or successor taken from a child that has at least $t$ keys; if both children around it have $t - 1$, they are merged around the key and the deletion continues in the merged node. If the root loses its last key in a merge, its one child becomes the root and the height drops by one: a B-tree also shrinks only at the top. Cormen et al. (section 18.3) give the cases in full; the pass reads $O(h)$ nodes and does $O(t h)$ work.

### B+ trees

![A B+ tree. The inner node holds the separators 30 and 60, which are copies of keys. Its three leaves hold 10 20, then 30 40 50, then 60 70 80, each key with a small record box under it. Arrows link the first leaf to the second and the second to the third.](assets/bplus.svg)

<a id="b-plus-tree"></a>
**B+ tree:** a variant in which every key, with its record, is stored in a leaf, and the inner nodes hold only **separators**, copies of keys that direct the search, and child pointers. Each leaf usually points to the next leaf in key order.

Three things follow from that layout, as Comer's survey describes.

- **Every search ends at a leaf.** It reads exactly $h + 1$ nodes, because a separator is only a signpost: a key equal to a separator is looked for on one fixed side of it, in a leaf.
- **Wider inner nodes.** An inner node holds keys and pointers but no records, so more of them fit in a page, $t$ is larger and the tree is lower. The [height bound](#height-bound) holds for the inner levels with this larger $t$.
- **Range scans.** A query for all keys in $[a, b]$ searches for $a$ once and then walks along the leaves: $O(\log_t n + m/t)$ page reads for $m$ results, with no return to the inner levels when the leaves are linked.

Insertion splits a full leaf by copying its middle key up as a new separator, rather than moving it, because the key must stay in a leaf; inner nodes split as in a B-tree.

**SQLite** stores every table and every index in a file of fixed-size pages, each page one node, and uses both kinds of tree. A **table b-tree**, keyed by the 64-bit rowid, keeps all row data in its leaves; its inner pages hold only rowid keys and child page numbers. That is a B+ tree in the sense above. An **index b-tree** stores keys and no data; its inner pages hold keys as well as child page numbers, each key appearing once, which is a B-tree in the sense of the definition at the top. The SQLite file format describes no pointer from a leaf page to the next one: a scan moves to the next leaf by going back up through the inner pages it came from. With 4096-byte pages, an inner page of a table b-tree holds cells of a 4-byte page number and a rowid of 1 to 9 bytes, plus a 2-byte cell pointer, so it has a few hundred children: the $t = 128$ to $t = 512$ columns of the table above. The lessons of Building a SQLite read these pages ([B-Tree Pages](../building-sqlite-03-b-tree-pages/index.md)) and split them ([Splitting Pages](../building-sqlite-11-splitting-pages/index.md)).

### Cost

Sizes: $n$ keys, minimum degree $t$, height $h \le \log_t \frac{n+1}{2}$, $m$ keys returned by a range query. One node is one page. "Reads" and "writes" count nodes; CPU time is for searching inside nodes linearly, and $O(\log t)$ per node with binary search.

| Operation | Nodes read | Nodes written | CPU time | Case |
| --- | --- | --- | --- | --- |
| Search | $h + 1 = O(\log_t n)$ | none | $O(t \log_t n)$, or $O(\log n)$ with binary search | worst |
| Insert | $h + 1$ | $\le 3(h + 1)$, a new root included | $O(t \log_t n)$ | worst |
| Delete | $O(h)$, with siblings for borrows and merges | $O(h)$ | $O(t \log_t n)$ | worst |
| Minimum or maximum | $h + 1$ | none | $O(\log_t n)$ | worst |
| Range query, B+ tree with linked leaves | $O(\log_t n + m/t)$ | none | $O(t \log_t n + m)$ | worst |
| Space | at most $1 + \frac{n - 1}{t - 1}$ nodes | | $O(n)$ | worst |

The space row: every node but the root holds at least $t - 1$ keys, so nodes are at least half full and the tree takes at most about twice the space of its keys. On disk, the reads dominate: the CPU work inside a page is microseconds, a page read from a disk that is not cached is far slower, which is why $t$ is chosen as large as a page allows.

### Remarks

**Why "minimum degree".** Other books count the maximum number of children instead, the **order** $m = 2t$; Bayer and McCreight used a parameter $k$ with between $k$ and $2k$ keys per node. The proofs are the same with the constants moved.

**Splitting on the way down or on the way up.** The insertion above splits full nodes before entering them, in one pass. The other common version inserts into the leaf first and, if it overflows, splits it and pushes the median up, which can overflow the parent in turn. It splits only nodes that must split but has to remember the path, or come back up it.

**2-3-4 trees and red-black trees.** With $t = 2$ every node has 2, 3 or 4 children. Such a tree corresponds to a red-black tree, each node of $k$ keys becoming a black node with $k - 1$ red children, and the B-tree split corresponds to the recolouring of a red-black insertion.

### References

1. Rudolf Bayer and Edward M. McCreight. "Organization and Maintenance of Large Ordered Indexes." *Acta Informatica* 1(3), 1972, pp. 173–189. [doi:10.1007/BF00288683](https://doi.org/10.1007/BF00288683)
2. Thomas H. Cormen, Charles E. Leiserson, Ronald L. Rivest and Clifford Stein. *Introduction to Algorithms*, 3rd edition. MIT Press, 2009. Chapter 18, "B-Trees": the definition, Theorem 18.1 (the height bound), insertion with B-TREE-SPLIT-CHILD, and deletion in section 18.3.
3. Douglas Comer. "The Ubiquitous B-Tree." *ACM Computing Surveys* 11(2), 1979, pp. 121–137. [doi:10.1145/356770.356776](https://doi.org/10.1145/356770.356776)
4. SQLite. *Database File Format*, section 1.6, "B-tree Pages": table and index b-trees, interior and leaf pages. [sqlite.org/fileformat2.html](https://www.sqlite.org/fileformat2.html)

### Where it is used

- [Cryptographic Hashes and Content Addressing, Cost](../content-addressing/index.md#cost): a store indexed by a B-tree, such as an SQLite table keyed by ID, finds an object in $O(\log_B N)$ page reads, the [height bound](#height-bound) with $B$ entries per page.
- [Building a SQLite, B-Tree Pages](../building-sqlite-03-b-tree-pages/index.md): the table and index b-trees of an SQLite file, and the [B+ tree](#b-plus-tree) layout of tables.
- [Building a SQLite, Splitting Pages](../building-sqlite-11-splitting-pages/index.md): what an insertion does when a page is full, the [split](#insert-split).
<!-- recovered:end -->

## Items to Recheck

- Written by an agent; the author has not reviewed this version yet.
- Following the author's rule 12, the results are stated with citations and a short reason, without proofs.
- The two Building a SQLite bullets point at lessons that are planned in their layout but may not yet cite this note; check that they do once those lessons are written.
- The B+ tree statements are summarized from Comer's survey from memory; the exact attribution of the B+ tree (Comer credits it to others) was not rechecked.
- The SQLite statements follow the file format document (checked 23 November 2026): table b-trees keep all data in leaves, index b-trees keep keys in interior pages, and no sibling pointer between leaves is described. The fanout "a few hundred" is arithmetic on the cell sizes, not measured.
- The correspondence between 2-3-4 trees and red-black trees is stated from memory without a citation.

## Used in / Applications

- [Building a SQLite, B-Tree Pages](../building-sqlite-03-b-tree-pages/index.md)
- [Building a SQLite, Splitting Pages](../building-sqlite-11-splitting-pages/index.md)
