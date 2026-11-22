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

A **B-tree** is a search tree with wide nodes. Each node holds many keys in order and has one more child than keys, so a node fills one disk page and a single page read chooses among hundreds of subtrees. The width is set by the **minimum degree** $t \ge 2$: every node except the root holds between $t - 1$ and $2t - 1$ keys, and all leaves are at the same depth.

The tree stays perfectly balanced because it never grows at the bottom. When a node is full it **splits**: its middle key moves up into the parent and the rest becomes two nodes. Only a split of the root adds a level, and it adds it at the top.

![The B-tree of minimum degree 2 after inserting 50, 20, 80, 10, 30, 60, 90, 40, 70, 25, 35, 15, 85, 95, 5, 65, 75, 45. The root holds 50. Its children hold 20 30 and 65 80. The six leaves hold 5 10 15, 25, 35 40 45, 60, 70 75, and 85 90 95. All leaves are at depth 2.](assets/insert.svg)

Press Play, or Step through it. The tree has $t = 2$, so a node holds 1 to 3 keys; it already holds 8 keys and 10 more wait below it. Each step is one event: a full node on the way down splits and its middle key flies up into the parent, the root splits and a new root appears above it (watch the height counter), or keys fly from the queue into leaves that have room.

To search for a key $k$, find in the current node the first key $\ge k$. If it equals $k$, stop; otherwise go down into the child just before it, and report "absent" at a leaf. Bayer and McCreight introduced the tree in 1972 to index files on disk.

### How tall it gets

<a id="height-bound"></a>**Height bound:** a B-tree with $n \ge 1$ keys has height at most $\log_t \frac{n + 1}{2}$, so a search reads at most $1 + \log_t \frac{n+1}{2}$ nodes (Cormen et al., Theorem 18.1). The emptiest tree of a given height already holds a lot: one key at the root, and below it every level has at least $t$ times as many nodes as the level above, each with at least $t - 1$ keys.

Worst-case nodes read by a search, against a balanced binary search tree; printed by `tools/figures/b-trees.py`:

| Keys $n$ | $t = 2$ | $t = 16$ | $t = 128$ | $t = 256$ | Balanced binary tree |
| --- | --- | --- | --- | --- | --- |
| $10^{6}$ | 19 | 5 | 3 | 3 | 20 |
| $10^{9}$ | 29 | 8 | 5 | 4 | 30 |

A billion keys take 4 or 5 page reads instead of 30, and the top one or two levels are usually in memory. With $t = 2$, the tree of the movable picture, nothing is gained over a binary tree: the gain comes from wide nodes, at the price of searching up to $2t - 1$ keys inside each page, which costs CPU time but no extra reads.

### Insertion with splits

![Splitting a full child for t = 3. Before: a parent with keys 20 and 60, and its child y holding 30, 35, 40, 45, 50, which is full, with the middle key 40 marked. After: the parent holds 20, 40, 60, and two children hang where y was: y with 30 and 35, and a new node z with 45 and 50.](assets/split.svg)

A new key always goes into a leaf. The insertion of Cormen et al. walks down from the root and splits every full node it meets before entering it. The parent then always has room for the middle key, and the leaf at the end always has room for the new key. If the root itself is full, a new root is made above it first.

<a id="insert-split"></a>**Insertion keeps a B-tree:** inserting with splits on the way down gives a B-tree with one more key, reads one root-to-leaf path, splits at most one node per level, and makes the tree one level taller exactly when the root was full (Bayer and McCreight, 1972; Cormen et al., section 18.2). In the picture, the $2t - 1$ keys of a full node become $t - 1$, one and $t - 1$, all within the limits and still in order, and no node changes depth; a new root lifts every leaf at once.

### Deletion

Deletion is the mirror image. Before entering a child that holds only $t - 1$ keys, it gives the child a key: it **borrows** one through the parent from a sibling that can spare one, or **merges** the child, the separating key and a sibling into one node of $2t - 1$ keys, the reverse of a split. If the root loses its last key in a merge, its only child becomes the root, so the tree also shrinks only at the top. Cormen et al. (section 18.3) give all the cases.

### B+ trees and SQLite

![A B+ tree. The inner node holds the separators 30 and 60. Its three leaves hold 10 20, then 30 40 50, then 60 70 80, each key with a small record box under it. Arrows link the first leaf to the second and the second to the third.](assets/bplus.svg)

<a id="b-plus-tree"></a>**B+ tree:** a B-tree in which every key and its record live in a leaf, inner nodes hold only separators (copies of keys that direct the search) and child pointers, and each leaf usually points to the next one (Comer, 1979). Every search ends at a leaf; inner nodes hold no records, so more of them fit in a page and the tree is lower; and a range query finds its first key once and then walks along the leaves.

SQLite stores each table and index as a tree of fixed-size pages. A **table b-tree**, keyed by rowid, keeps all row data in its leaves and only keys and child pointers in its inner pages: a B+ tree. An **index b-tree** keeps keys in its inner pages too: a plain B-tree. SQLite's leaves are not linked; a scan returns to the parent to reach the next leaf. A 4 KiB inner page holds a few hundred children, so $t$ is about 128 to 256. Building a SQLite reads these pages in [B-Tree Pages](../building-sqlite-03-b-tree-pages/index.md) and splits them in [Splitting Pages](../building-sqlite-11-splitting-pages/index.md).

### Cost

Sizes: $n$ keys, minimum degree $t$, height $h \le \log_t \frac{n+1}{2}$, $m$ keys returned by a range query. One node is one page; node reads are what a disk-based tree pays for. CPU time searches inside each node with binary search.

| Operation | Nodes read | CPU time | Extra space | Case |
| --- | --- | --- | --- | --- |
| Search | $h + 1 = O(\log_t n)$ | $O(\log n)$ | $O(1)$ | worst |
| Insert | $h + 1$, and at most $3(h + 1)$ written | $O(t \log_t n)$: a split moves $t$ keys | at most $h + 1$ new nodes | worst |
| Delete | $O(\log_t n)$, siblings included | $O(t \log_t n)$ | none | worst |
| Range query, B+ tree | $O(\log_t n + m/t)$ | $O(\log n + m)$ | $O(1)$ | worst |
| The whole tree | | | at most $1 + \frac{n-1}{t-1}$ nodes, each at least half full | worst |

Against the other two ways to index $n$ keys, for $n = 10^9$ keys:

| | B-tree, $t = 128$ | Balanced binary tree | Hash index |
| --- | --- | --- | --- |
| Point lookup | $O(\log_t n)$: 5 page reads | $O(\log_2 n)$: 30 node reads | $O(1)$ expected: 1 or 2 page reads |
| Range query, sorted order | yes | yes | no: scan everything |
| Grows by | splitting one page | rotations | rehashing, or extendible schemes |

A hash index wins only for exact-key lookups; a B-tree gives nearly the same few reads and also keeps the keys in order, which is why databases and file systems default to it.

### Remarks

**On the way down or on the way up.** The insertion above splits full nodes before entering them, in one pass. SQLite and many other systems insert into the leaf first and split it only if it overflows, passing the middle key up and splitting the parent in turn if needed; that splits only nodes that must split, but has to remember the path back up.

**Other conventions.** Some books count the maximum number of children, the **order** $m = 2t$, instead of the minimum degree. With $t = 2$ a B-tree is a 2-3-4 tree, the structure that red-black trees encode in binary form.

### References

1. Rudolf Bayer and Edward M. McCreight. "Organization and Maintenance of Large Ordered Indexes." *Acta Informatica* 1(3), 1972, pp. 173–189. [doi:10.1007/BF00288683](https://doi.org/10.1007/BF00288683)
2. Thomas H. Cormen, Charles E. Leiserson, Ronald L. Rivest and Clifford Stein. *Introduction to Algorithms*, 3rd edition. MIT Press, 2009. Chapter 18, "B-Trees": Theorem 18.1 (the height bound), insertion in section 18.2, deletion in section 18.3.
3. Douglas Comer. "The Ubiquitous B-Tree." *ACM Computing Surveys* 11(2), 1979, pp. 121–137. [doi:10.1145/356770.356776](https://doi.org/10.1145/356770.356776)
4. SQLite. *Database File Format*, section 1.6, "B-tree Pages". [sqlite.org/fileformat2.html](https://www.sqlite.org/fileformat2.html)

### Where it is used

- [Cryptographic Hashes and Content Addressing, Cost](../content-addressing/index.md#cost): a store indexed by a B-tree, such as an SQLite table keyed by ID, finds an object in $O(\log_t N)$ page reads for $N$ objects, the [height bound](#height-bound).
- [Building a SQLite, B-Tree Pages](../building-sqlite-03-b-tree-pages/index.md): the table and index b-trees of an SQLite file, and the [B+ tree](#b-plus-tree) layout of tables.
- [Building a SQLite, Splitting Pages](../building-sqlite-11-splitting-pages/index.md): what an insertion does when a page is full, the [split](#insert-split).
<!-- recovered:end -->

## Items to Recheck

- Written by an agent; the author has not reviewed this version yet.
- Following the author's rule 12, the results are stated with citations and a short reason, without proofs.
- The two Building a SQLite bullets point at lessons that are planned in their layout but may not yet cite this note; check that they do once those lessons are written.
- The B+ tree statements are summarized from Comer's survey from memory; the exact attribution of the B+ tree (Comer credits it to others) was not rechecked.
- The SQLite statements follow the file format document (checked 23 November 2026): table b-trees keep all data in leaves, index b-trees keep keys in interior pages, and no sibling pointer between leaves is described. "t about 128 to 256" is arithmetic on the cell sizes (4-byte child page, 1 to 9-byte rowid, 2-byte cell pointer: at most about 580 cells in a 4 KiB page), not measured. That SQLite splits on the way up (insert into the page, then balance) is from memory of its source, not checked.
- The hash index row ("1 or 2 page reads") is a typical figure, not cited.
- The correspondence between 2-3-4 trees and red-black trees is stated from memory without a citation.

## Used in / Applications

- [Building a SQLite, B-Tree Pages](../building-sqlite-03-b-tree-pages/index.md)
- [Building a SQLite, Splitting Pages](../building-sqlite-11-splitting-pages/index.md)
