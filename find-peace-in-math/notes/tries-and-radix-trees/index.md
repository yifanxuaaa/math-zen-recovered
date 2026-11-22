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

A **trie** stores a set of strings by their prefixes. Each edge carries one symbol, each node stands for the string spelled on the way to it from the root, and keys that start alike share the start of their path. To look a key up, spell it from the root.

![The trie of the five keys bad, bat, bed, bee and cab: 11 nodes. From the root, an edge b leads to a node with edges a and e, and an edge c leads down a chain c, a, b. Under a, the edges d and t end at the keys bad and bat; under e, the edges d and e end at bed and bee. Every node is a prefix of a key, and the five leaves are the keys.](assets/trie.svg)
![The radix tree of the same five keys: 9 nodes. The root has an edge b and an edge labelled cab that ends at the key cab. Under b, the edges a and e lead to nodes with two children each: d and t under a, d and e under e. The chain c, a, b of the trie became the single edge cab.](assets/radix.svg)

Formally, let $S$ be a set of $n$ strings over an alphabet $\Sigma$ of $\sigma$ symbols, with total length $N$. The trie of $S$ has one node for every prefix of a key, the root being the empty string, an edge labelled $a$ from the node $p$ to the node $pa$, and a mark on the nodes that are keys:

$$
\text{nodes} = \{\, p : p \text{ is a prefix of some } w \in S \,\}, \qquad 1 \le |\text{nodes}| \le 1 + N .
$$

The trie was proposed by de la Briandais in 1959 for files with keys of variable length, and named by Fredkin in 1960, from re*trie*val.

> <a id="trie-lookup"></a>
> **Trie lookup:** to decide whether a string $w$ of length $m$ is in $S$, follow from the root the edges labelled $w_1, w_2, \dots, w_m$. Then $w \in S$ exactly when all $m$ edges exist and the node reached is marked. The lookup visits at most $m + 1$ nodes, so it takes $O(m)$ time when each node finds its child for a symbol in constant time, whatever the number $n$ of keys (Fredkin, 1960; Knuth, section 6.3).

The node reached after $j$ steps is the node of the prefix $w_1 \cdots w_j$, which exists exactly when some key starts with that prefix; the walk stops early as soon as no key does. Nothing in the walk ever looks at a key that does not share the prefix read so far.

How a node finds its child decides the constants. An array of $\sigma$ pointers per node makes each step $O(1)$ but costs $\sigma$ pointers per node, $O(N\sigma)$ in all; a hash table per node gives $O(1)$ expected steps in $O(N)$ space; a sorted list costs $O(\log \sigma)$ per step.

### Radix trees: compress the chains

Most trie nodes have one child: in the trie above, `c`, `ca` lead nowhere but on. A **radix tree** (a compressed trie; Morrison's PATRICIA of 1968 is the binary version) merges every chain of nodes that have one child and are not keys into a single edge labelled with a string. The children of a node then have labels that start with different symbols, so a lookup still chooses its edge by one symbol and then compares the rest of the label with the key: $O(m)$ symbol comparisons, as in a trie.

![The radix tree of seven file paths drawn as a file listing: etc/hosts, then usr/ with the branches bin/ (env and git) and l (ib/libz and ocal/bin/node), then var/l with the branches ib/dpkg and og/syslog. Each node sits at the column of its prefix length, so every path reads left to right. Small dots on the rails mark the trie nodes that path compression removed. Beside it: 7 keys, 12 radix tree nodes, 5 branching, n − 1 = 6, 66 trie nodes.](assets/paths.svg)

Press Play, or Step through it: seven file paths go into a radix tree one by one, drawn as a file listing so that each path reads left to right along its rails. First a cursor runs over the characters the new key shares with the tree, which is exactly a lookup; then, where the key leaves the tree, the edge it left splits at a new branching node if needed, and the rest of the key becomes one new edge. The small dots are the trie nodes the compression saved; hide them to see only the radix tree.

> <a id="node-bound"></a>
> **Node bound:** a radix tree over $n \ge 1$ keys, none of which is a prefix of another, has exactly $n$ leaves and at most $n - 1$ nodes with two or more children. The only other node can be the root, so the tree has at most $2n$ nodes, however long the keys are (Morrison, 1968; Knuth, section 6.3).

Each key ends at its own leaf, since no key continues below another. And every node with two or more children joins at least two subtrees into one, which $n$ leaves allow at most $n - 1$ times, as in the picture: 7 keys, 5 branching nodes.

A set where one key is a prefix of another, such as `bat` and `bath`, is made prefix-free by an end marker: store `bat$` and `bath$`. The edge labels need not be copied either: each can be stored as a key and two positions in it, so a radix tree takes $O(n)$ space besides the keys themselves, against up to $1 + N$ nodes for the trie.

How much the compression saves, printed by `tools/figures/tries-and-radix-trees.py`. The word list is the one shipped with macOS 26.4.1, each word given an end marker:

| Keys | $n$ | Total length $N$ | Trie nodes | Radix tree nodes | Branching nodes |
| --- | --- | --- | --- | --- | --- |
| the seven paths | 7 | 87 | 66 | 12 | 5 |
| `/usr/share/dict/words` | 235,976 | 2,493,885 | 1,028,991 | 360,273 | 124,297 |

The trie of the word list has a node for 41% of all characters; the radix tree has $1.53$ nodes per word, below the bound of $2$.

### Example: looking up a path

A directory tree is a trie whose symbols are file names. The path `/usr/local/bin/node` is the string of four symbols `usr`, `local`, `bin`, `node`, and resolving it is a [trie lookup](#trie-lookup): look up `usr` in the root directory, `local` in the directory found, and so on. The cost is four directory lookups, set by the depth of the path and not by the number of files elsewhere on the disk. Each step is a lookup among one directory's entries, which a file system may keep in a list, a hash table or a [B-tree](../b-trees/index.md) for large directories.

The movable picture uses the other view, a radix tree over the characters of the paths: there, a directory with a single entry, such as `local/` holding only `bin/`, costs no node at all. Content-addressed stores name each directory of this trie by a hash of its entries, which makes it a [Merkle tree](../merkle-trees/index.md#example-directory-trees-in-git-and-ipfs).

### Cost

Sizes: $n$ keys of total length $N$, a key or query of length $m$, an alphabet of $\sigma$ symbols, a prefix $p$ whose $k$ matching keys have total length $L$. The trie and radix tree columns assume a child is found in $O(1)$: an array per node in the trie (hence its space), a small array or hash table in the radix tree. The balanced search tree compares whole strings, each comparison $O(m)$.

| Operation | Trie | Radix tree | Balanced search tree | Hash table |
| --- | --- | --- | --- | --- |
| Lookup | $O(m)$ worst | $O(m)$ worst | $O(m \log n)$ worst | $O(m)$ expected |
| Insert | $O(m)$ worst, up to $m$ new nodes | $O(m)$ worst, at most 2 new nodes | $O(m \log n)$ worst | $O(m)$ expected |
| Delete | $O(m)$ worst | $O(m)$ worst | $O(m \log n)$ worst | $O(m)$ expected |
| All keys with prefix $p$ | $O(\lvert p \rvert + L)$ worst | $O(\lvert p \rvert + L)$ worst | $O(\lvert p \rvert \log n + L)$ worst | $O(N)$: scan all |
| Longest key that is a prefix of $w$ | $O(m)$ worst | $O(m)$ worst | $O(m^2 \log n)$ | $O(m^2)$ expected: try every prefix |
| Keys in sorted order | $O(N\sigma)$ worst | $O(N)$ worst | $O(N)$ worst | sort first, $O(m\, n \log n)$ |
| Space | $O(N\sigma)$ pointers | $O(n)$ nodes plus the keys | $O(n)$ nodes plus the keys | $O(n)$ slots plus the keys |

The trie and the radix tree win wherever prefixes matter: prefix queries, longest-prefix match and sorted order come from the shape of the tree. A hash table is as fast for exact lookups and simpler, but knows nothing about prefixes.

### Remarks

**Longest-prefix match.** Walk $w$ down the tree and remember the last marked node passed: it is the longest key that is a prefix of $w$, found in $O(m)$. Routers use this to pick, among stored address prefixes, the most specific one that matches a destination address.

**Binary radix trees.** Over the alphabet $\{0, 1\}$ every branching node has exactly two children, and Morrison's PATRICIA stores in each one only the position of the bit to test next, skipping the bits in between without comparing them; the full key is compared once, at the leaf.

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
- The word-list counts depend on the file shipped with this macOS version (235,976 lines); rerun the script on another machine before comparing.
- "Routers use longest-prefix match" is stated without a citation.

## Used in / Applications

- [Merkle Trees](../merkle-trees/index.md)
