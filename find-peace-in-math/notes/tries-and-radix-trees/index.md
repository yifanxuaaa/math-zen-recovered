---
id: "note-tries-and-radix-trees"
type: "note"
title: "Tries and Radix Trees"
primary_topic: "trees"
status: "draft"
origin: "new"
tags: []
---

# Tries and Radix Trees

> Find a key by spelling it: the cost depends on the length of the key, not on how many keys are stored.

## Prerequisites

- Rooted trees, and strings over a finite alphabet.

## Writing

<!-- recovered:start -->
### What it is

A **trie** stores a set of strings by their prefixes. Each edge carries one symbol, each node stands for the string spelled on the way down to it, and keys that start alike share the start of their path. To look a key up, spell it from the root.

![The trie of the five keys bad, bat, bed, bee and cab: 11 nodes. From the root, an edge b leads to a node with edges a and e, and an edge c leads down a chain c, a, b. Under a, the edges d and t end at the keys bad and bat; under e, the edges d and e end at bed and bee.](assets/trie.svg)
![The radix tree of the same five keys: 9 nodes. The root has an edge b and an edge labelled cab that ends at the key cab. Under b, the edges a and e lead to nodes with two children each: d and t under a, d and e under e. The chain c, a, b of the trie became the single edge cab.](assets/radix.svg)

A hash table also finds a key in time proportional to its length. A trie is worth its extra structure when prefixes matter: all keys that start with "ca" for autocomplete, the longest stored prefix of an address for routing, or all keys in sorted order. Those questions come from the shape of the tree.

<a id="trie-lookup"></a>**Trie lookup:** to decide whether a string of length $m$ is a key, follow the edges labelled with its $m$ symbols from the root; it is a key when all of them exist and the node reached is marked as the end of a key. The walk visits at most $m + 1$ nodes, so it takes $O(m)$ time whatever the number $n$ of keys, provided each node finds its child for a symbol in constant time (Fredkin, 1960; Knuth, section 6.3). After $j$ steps the walk stands at the node of the first $j$ symbols, which exists exactly when some key starts with them, and it never looks at a key that does not.

A trie has one node per distinct prefix, so at most $1 + N$ nodes for keys of total length $N$. How a node finds its child sets the constants: an array of $\sigma$ pointers per node, for an alphabet of $\sigma$ symbols, gives $O(1)$ per step but $O(N\sigma)$ space; a small hash table gives $O(1)$ expected steps in $O(N)$ space.

### Radix trees: compress the chains

In large key sets most trie nodes have a single child: the trie of the 235,976 words of `/usr/share/dict/words`, each with an end marker, has 1,028,991 nodes, and 668,718 of them, 65%, have one child. A **radix tree** (a compressed trie) merges every chain of nodes that have one child and do not end a key into a single edge labelled with a string, like `cab` in the second picture. The children of a node still start with different symbols, so a lookup picks its edge by one symbol, then compares the rest of the label with the key: still $O(m)$.

![The radix tree of seven file paths drawn as a file listing: etc/hosts; usr/ with the branches bin/ (env and git) and l (ib/libz and ocal/bin/node); var/l with the branches ib/dpkg and og/syslog. Each node sits at the column of its prefix length, so every path reads left to right. Small dots on the rails mark the trie nodes that path compression removed.](assets/paths.svg)

Press Play, or Step through it: seven file paths go into a radix tree, drawn as a file listing so that each path reads left to right along its rails. A cursor first runs over the characters the new key shares with the tree, which is exactly a lookup. Where the key leaves the tree, the edge it left splits at a new branching node if needed, and the rest of the key becomes one new edge. The small dots are the trie nodes that compression saved; hide them to see only the radix tree.

<a id="node-bound"></a>**Node bound:** a radix tree over $n$ keys, none a prefix of another, has exactly $n$ leaves and at most $n - 1$ nodes with two or more children, so at most $2n$ nodes in all, however long the keys (Morrison, 1968; Knuth, section 6.3). Each key ends at its own leaf, and every node with two or more children joins at least two subtrees into one, which $n$ leaves allow at most $n - 1$ times: in the picture, 7 keys and 5 branching nodes.

For the word list, the radix tree has 360,273 nodes against the trie's 1,028,991: 1.53 per word, under the bound of 2 (`tools/figures/tries-and-radix-trees.py`). The end marker is how a set like `bat`, `bath` is made prefix-free: store `bat$` and `bath$`. Edge labels need not be copied either; each can be a key and two positions in it, so a radix tree takes $O(n)$ space besides the keys.

### Example: looking up a path

A directory tree is a trie whose symbols are file names. The path `/usr/local/bin/node` is four symbols, `usr`, `local`, `bin`, `node`, and resolving it is a [trie lookup](#trie-lookup): look up `usr` in the root directory, `local` in the directory found, and so on. It costs four directory lookups, set by the depth of the path, not by how many files the disk holds. Each step searches one directory's entries, which a file system may keep in a list, a hash table or, for large directories, a [B-tree](../b-trees/index.md). Content-addressed stores name each directory of this trie by a hash of its entries, which makes it a [Merkle tree](../merkle-trees/index.md#example-directory-trees-in-git-and-ipfs).

### Cost

Sizes: $n$ keys of total length $N$ and at most $\ell$ symbols each, a query of length $m$, a prefix $p$ whose $k$ matching keys have total length $L$, an alphabet of $\sigma$ symbols. The trie uses an array of children per node; the radix tree finds a child in $O(1)$; the balanced search tree compares whole strings, $O(m)$ per comparison.

| Operation | Trie | Radix tree | Balanced search tree | Hash table |
| --- | --- | --- | --- | --- |
| Lookup | $O(m)$ worst | $O(m)$ worst | $O(m \log n)$ worst | $O(m)$ expected |
| Insert | $O(m)$ worst, up to $m$ new nodes | $O(m)$ worst, at most 2 new nodes | $O(m \log n)$ worst | $O(m)$ expected |
| Delete | $O(m)$ worst | $O(m)$ worst | $O(m \log n)$ worst | $O(m)$ expected |
| All keys with prefix $p$ | $O(\lvert p \rvert + L)$ worst | $O(\lvert p \rvert + L)$ worst | $O(\lvert p \rvert \log n + L)$ worst | $O(N)$: scan all |
| Longest key that is a prefix of $w$ | $O(m)$ worst | $O(m)$ worst | $O(m^2 \log n)$ worst | $O(m^2)$ expected: try every prefix |
| All keys in sorted order | $O(N\sigma)$ worst | $O(N)$ worst | $O(N)$ worst | sort first: $O(\ell\, n \log n)$ |
| Space | $O(N\sigma)$ | $O(n)$ plus the keys | $O(n)$ plus the keys | $O(n)$ plus the keys |

The trie family wins wherever prefixes matter; for exact lookups alone a hash table is as fast and simpler.

### Remarks

**Longest-prefix match.** Walk $w$ down the tree and remember the last key-ending node passed: it is the longest stored key that is a prefix of $w$, found in $O(m)$. Routers pick the most specific matching address prefix this way.

**History.** De la Briandais proposed the structure in 1959 for files with keys of variable length; Fredkin named it in 1960, from re*trie*val; Morrison's PATRICIA (1968) is the binary radix tree, which stores at each node only the position of the next bit to test.

### References

1. René de la Briandais. "File Searching Using Variable Length Keys." *Papers presented at the Western Joint Computer Conference (IRE-AIEE-ACM '59 Western)*, March 1959, pp. 295–298. [doi:10.1145/1457838.1457895](https://doi.org/10.1145/1457838.1457895)
2. Edward Fredkin. "Trie Memory." *Communications of the ACM* 3(9), 1960, pp. 490–499. [doi:10.1145/367390.367400](https://doi.org/10.1145/367390.367400)
3. Donald R. Morrison. "PATRICIA—Practical Algorithm To Retrieve Information Coded in Alphanumeric." *Journal of the ACM* 15(4), 1968, pp. 514–534. [doi:10.1145/321479.321481](https://doi.org/10.1145/321479.321481)
4. Donald E. Knuth. *The Art of Computer Programming*, Volume 3: *Sorting and Searching*, 2nd edition. Addison-Wesley, 1998. Section 6.3, "Digital Searching": tries and Patricia.

### Where it is used

- [Merkle Trees, directory trees in Git and IPFS](../merkle-trees/index.md#example-directory-trees-in-git-and-ipfs): a directory tree is a trie over file names, and content addressing turns it into a Merkle tree.
<!-- recovered:end -->

## Items to Recheck

- Written by an agent; the author has not reviewed this version yet. Following the author's rule 12, the results are stated with citations and a short reason, without proofs.
- Knuth, section 6.3, is cited for tries, Patricia and the node count from memory; the exact place of the node count there was not checked.
- The word-list counts depend on the file shipped with this macOS version (235,976 lines); rerun the script on another machine before comparing. The 668,718 one-child nodes are computed as trie nodes minus leaves minus branching nodes.
- "Routers use longest-prefix match" is stated without a citation.

## Used in / Applications

- [Merkle Trees](../merkle-trees/index.md)
