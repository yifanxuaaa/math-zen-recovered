---
id: "note-merkle-trees"
type: "note"
title: "Merkle Trees"
primary_topic: "trees"
status: "draft"
origin: "new"
tags: []
---

# Merkle Trees

> One hash at the root vouches for every block below it, a few hashes prove that one block is there, and changing a block rewrites only its path.

## Prerequisites

- [Cryptographic Hash Functions and the Birthday Bound](../cryptographic-hash-functions/index.md): hash functions and collision resistance.

## Writing

<!-- recovered:start -->
### What it is

Hash every block. Then hash the hashes in groups of $k$, and the results in groups of $k$, until one hash is left: the **root hash**. Each hash in the tree vouches for everything below it, so the root vouches for every block.

![A binary Merkle tree over 8 blocks, labelled with the first six hex digits of real SHA-256 values. Block 5 and the path above it are shaded green: 123016, 464771, 229a17, up to the root 2de6bc, the trusted root r. The three siblings on the way, 749f0e at level 0, 4bc48a at level 1 and 946124 at level 2, are shaded blue: they are the proof.](assets/proof.svg)

Press Play, or Step through it. A verifier who trusts only the root $r$ is sent block 5 and the three blue hashes, its **inclusion proof**. It hashes the block, then at each level the running hash and the blue sibling travel up and meet in the parent's label, until the computed root is compared with $r$. Click any block to prove that one instead. Choose "altered" to send a changed block with the same proof: every label on the path comes out different, and the comparison fails.

Formally, fix a hash function $H : \{0,1\}^* \to \{0,1\}^b$ and a **fanout** $k \ge 2$. A **Merkle tree** is an ordered rooted tree whose leaves hold data blocks $x_v$ and whose inner nodes have at most $k$ children. Each node gets a **label**, the hash of its encoding:

$$
\lambda(v) = H\big(\operatorname{enc}(v)\big), \qquad
\operatorname{enc}(v) =
\begin{cases}
\mathtt{00} \mathbin{\Vert} x_v & v \text{ a leaf} \\
\mathtt{01} \mathbin{\Vert} \lambda(c_1) \mathbin{\Vert} \cdots \mathbin{\Vert} \lambda(c_m) & v \text{ inner, children } c_1, \dots, c_m
\end{cases}
$$

The tag bytes $\mathtt{00}$ and $\mathtt{01}$ keep a leaf's bytes from ever being read as an inner node's, and the root hash is $r(T) = \lambda(\operatorname{root} T)$. Merkle introduced the tree in his 1979 thesis and patent, to sign many messages with one public value, and published it in 1987.

### One root for the whole tree

![Two trees T and T′ drawn side by side with the same root label r. In both, the root has children a and b, and b has children c and d. The path r, b is shaded green, with "equal encodings" written between the trees at each of these levels. At the bottom, the two nodes labelled d are shaded rust: their labels are equal but their encodings u and u′ differ. Below: H(u) = d = H(u′) with u ≠ u′, a collision of H.](assets/walk.svg)

> <a id="root-authenticates"></a>
> **One root authenticates the tree:** if two different Merkle trees $T \neq T'$ have the same root hash $r(T) = r(T')$, then they contain two different encodings with the same hash, a collision of $H$, and walking down from the roots finds it in at most $1 + \min(\operatorname{height} T, \operatorname{height} T')$ steps (Merkle, 1987; Katz and Lindell, section 5.6.2).

Walk down from the two roots, as in the picture: while two nodes have equal labels and equal encodings, they have equal child labels, so go to a pair of children whose subtrees still differ. The walk must stop somewhere, and it can only stop at two nodes whose labels are equal but whose encodings are not.

So whoever holds a trusted root hash holds the whole tree: showing a different tree with the same root means finding a collision, which for a collision-resistant $H$ is infeasible. Nothing here needs the tree to be balanced or of fixed fanout, so it holds for directory trees of any shape too.

### Inclusion proofs

In the complete tree of fanout $k$ and height $h$ over $n = k^h$ blocks (pad with empty blocks otherwise), the path from leaf $i$ to the root passes one node per level. At level $j$ that node is child number $d_j$ of its parent, where $d_0, d_1, \dots, d_{h-1}$ are the digits of $i$ in base $k$, lowest first.

> <a id="inclusion-proof"></a>
> **Inclusion proof:** the proof that $x$ is block $i$ is the list $\pi_i = (S_0, \dots, S_{h-1})$ of the labels of the $k - 1$ siblings of the path node at each level,
>
> $$
> |\pi_i| = (k - 1)\, h = (k - 1) \log_k n \ \text{ hashes.}
> $$
>
> The verifier computes $a_0 = H(\mathtt{00} \mathbin{\Vert} x)$, then $a_{j+1} = H(\mathtt{01} \mathbin{\Vert} S_j \text{ with } a_j \text{ inserted at position } d_j)$, and accepts when $a_h = r$. An honest proof is always accepted, and a false block is accepted only if $H$ has a collision on the path (RFC 6962, section 2.1.1; Katz and Lindell, section 5.6.2).

With the true block, each $a_j$ is exactly the label of the path node, as the movable picture shows level by level. With a false block, the computed strings differ from the true ones at the bottom and agree with them above the root, so at the highest level where they still differ, two different strings have the same hash.

### Updating one block

![A tree of fanout 4 over 16 leaves numbered 0 to 15, with two levels above them. Leaf 6, its parent and the root are shaded green: their labels are rewritten. The other three children of leaf 6's parent, leaves 4, 5 and 7, and the other three nodes of the middle level are outlined in ink: their labels are read. Everything else is untouched.](assets/update.svg)

> <a id="update-path"></a>
> **Update path:** replacing block $x_i$ changes the labels of the $h + 1$ nodes on its path and no others. They are recomputed bottom up by the verifier's recursion with the stored siblings $\pi_i$: the update reads $(k - 1)h$ labels, writes $h + 1$, and hashes $h$ strings of $1 + kb/8$ bytes, $O(k \log_k n)$ work besides hashing the new block.

A label depends only on the blocks under its node, and only the nodes on the path have block $i$ under them; the picture shows those three green nodes and the six labels they read. So the old and the new tree share all but $h + 1$ nodes, which is [path copying](../path-copying-and-fat-nodes/index.md#path-copying), and how content-addressed stores keep many versions cheaply.

### Choosing the fanout

For $n = 2^{20} = 1{,}048{,}576$ blocks and 32-byte labels (SHA-256), with complete trees. Printed by `tools/figures/merkle-trees.py`, which also checks the proof length on a real tree of fanout 4:

| Fanout $k$ | Height $h$ | Proof, hashes | Proof, bytes | Inner nodes | Inner bytes hashed by an update |
| --- | --- | --- | --- | --- | --- |
| 2 | 20 | 20 | 640 | 1,048,575 | 1,300 |
| 4 | 10 | 30 | 960 | 349,525 | 1,290 |
| 16 | 5 | 75 | 2,400 | 69,905 | 2,565 |
| 32 | 4 | 124 | 3,968 | 33,825 | 4,100 |

Proofs are shortest for $k = 2$, since $(k - 1)\log_k n = \frac{k - 1}{\ln k} \ln n$ and $\frac{k-1}{\ln k}$ grows with $k$ ($1.44$ at $k = 2$, $5.4$ at $k = 16$). A wider tree has fewer levels and $(n - 1)/(k - 1)$ inner nodes, so fewer labels to store and fewer nodes to fetch, one per level, when the nodes live on disk or across a network. Certificate Transparency logs use $k = 2$ for short proofs; file systems and version control use directories of any width.

### Cost

Sizes: $n$ blocks of at most $B$ bytes, fanout $k$, height $h = \lceil \log_k n \rceil$, labels of $b$ bits. Times count bytes hashed and labels read or compared; the hash runs in time linear in its input.

| Operation | Time | Space | Case |
| --- | --- | --- | --- |
| Build the tree | $O(nB + nkb/(k-1))$: every block, then $(n-1)/(k-1)$ inner nodes | $n + (n-1)/(k-1)$ labels | worst |
| Compare two trees by their roots | $O(b)$ | none | worst |
| Make an inclusion proof | read $(k-1)h$ labels | $(k-1)h$ labels | worst |
| Verify an inclusion proof | $O(B + khb)$: $h + 1$ hashes | $O(kb)$ | worst |
| Update one block | $O(B + khb)$: read $(k-1)h$ labels, write $h + 1$ | $h + 1$ new labels | worst |
| Find the $d$ blocks where two trees differ | $O(d\,k\,h\,b)$: descend only into children with different labels | $O(h)$ for the walk | worst, if $H$ has no collision in the trees |

The last row uses [one root for the whole tree](#root-authenticates) the other way round: equal labels mean equal subtrees unless there is a collision, so a walk that skips children with equal labels misses nothing.

Against the two simpler ways to authenticate $n$ blocks with one trusted value:

| | One hash of all the data | One hash of the list of $n$ block hashes | Merkle tree, $k = 2$ |
| --- | --- | --- | --- |
| Check one block | rehash all $nB$ bytes | the block and all $n$ block hashes | the block and $\log_2 n$ hashes |
| Update one block | rehash all $nB$ bytes | rehash the list, $O(nb)$ | $\log_2 n + 1$ hashes |
| Stored besides the data | 1 hash | $n + 1$ hashes | $2n - 1$ hashes |

### Example: directory trees in Git and IPFS

A directory tree whose objects are named by hashes is a Merkle tree with fanout limited only by the size of a directory. In Git, a file's contents are a **blob** object, a directory is a **tree** object that lists one entry per child (its mode, its name and the binary hash of the child object), and a commit names the hash of the top tree. Each object is hashed with a header of its type and size, so a tree's bytes can never be read as a blob's: that header plays the role of the tag byte above. IPFS builds the same kind of structure, a Merkle DAG of content-addressed objects whose directories link to their entries by hash (Benet, 2014).

The three results read as follows there.

- **[One root](#root-authenticates).** A commit hash fixes every file and directory of the snapshot. Two clones that agree on it hold the same tree, unless the hash has a collision. Git used SHA-1, for which a collision was computed in 2017 (Stevens et al.); Git now detects that attack and also supports SHA-256 object names.
- **[Inclusion](#inclusion-proof).** To show that `src/util.c` has some contents under a given root, show the root tree, the `src` tree and the blob: each tree is the full list of its siblings, so a proof costs the sizes of the directories on the path, not $k - 1$ hashes each.
- **[Update path](#update-path).** Editing `src/util.c` writes a new blob, a new `src` tree and a new root tree, and the new commit shares every other object with the old one. The same picture, with real hashes, is in the note on [content addressing](../content-addressing/index.md#root-authenticates).

### Remarks

**Why the tag byte.** Without $\mathtt{00}$ and $\mathtt{01}$, the encoding of an inner node is a string that could also be a block, so a verifier could be shown "block $i$" equal to the concatenation of two labels one level down and accept it with a shorter proof. RFC 6962 (Certificate Transparency) prefixes leaves with $\mathtt{00}$ and inner nodes with $\mathtt{01}$ for this reason.

**Trees that are not complete.** RFC 6962 builds a binary tree on any $n$ by splitting the list of blocks at the largest power of two below $n$. Its proofs have at most $\lceil \log_2 n \rceil$ hashes. The verifier computes from $i$ and $n$ the length of the path and the side of each sibling.

**Signatures.** Merkle's purpose was a signature scheme: the root of a tree over many one-time public keys is the one public key, and each signature carries the inclusion proof of the one-time key it used.

### References

1. Ralph C. Merkle. *Secrecy, Authentication, and Public Key Systems*. Ph.D. thesis, Stanford University, June 1979 (Information Systems Laboratory, Technical Report 1979-1). [ralphmerkle.com](https://www.ralphmerkle.com/papers/Thesis1979.pdf)
2. Ralph C. Merkle. *Method of providing digital signatures*. US Patent 4,309,569, filed September 1979, granted January 1982. [patents.google.com](https://patents.google.com/patent/US4309569A/en)
3. Ralph C. Merkle. "A Digital Signature Based on a Conventional Encryption Function." *Advances in Cryptology: CRYPTO '87*, Lecture Notes in Computer Science 293, Springer, 1988, pp. 369–378. [doi:10.1007/3-540-48184-2_32](https://doi.org/10.1007/3-540-48184-2_32)
4. Ben Laurie, Adam Langley and Emilia Kasper. *Certificate Transparency*. RFC 6962, IETF, June 2013. Section 2.1 defines the tree with the leaf and node prefixes; section 2.1.1 defines audit paths, the inclusion proofs. [doi:10.17487/RFC6962](https://doi.org/10.17487/RFC6962)
5. Jonathan Katz and Yehuda Lindell. *Introduction to Modern Cryptography*, 2nd edition. CRC Press, 2014. Section 5.6.2, "Merkle Trees": the construction and the proof that it is collision resistant when the hash is.
6. Scott Chacon and Ben Straub. *Pro Git*, 2nd edition, Apress, 2014. Section 10.2, "Git Objects": blobs, trees and commits. [git-scm.com](https://git-scm.com/book/en/v2/Git-Internals-Git-Objects)
7. Juan Benet. "IPFS: Content Addressed, Versioned, P2P File System." arXiv:1407.3561, 2014. [arxiv.org/abs/1407.3561](https://arxiv.org/abs/1407.3561)
8. Marc Stevens, Elie Bursztein, Pierre Karpman, Ange Albertini and Yarik Markov. "The First Collision for Full SHA-1." *Advances in Cryptology: CRYPTO 2017*, Lecture Notes in Computer Science, Springer, pp. 570–596. [doi:10.1007/978-3-319-63688-7_19](https://doi.org/10.1007/978-3-319-63688-7_19)

### Where it is used

- [Cryptographic Hashes and Content Addressing, Merkle trees](../content-addressing/index.md#root-authenticates): the LayerFS note states that one root ID authenticates a snapshot; [the root statement](#root-authenticates) here is the general version, for trees of any shape.
<!-- recovered:end -->

## Items to Recheck

- Written by an agent; the author has not reviewed this version yet.
- The patent details (number 4,309,569, filed September 1979, granted January 1982) and the thesis report number come from search results and the patent page, not from reading the scanned thesis.
- The Git statements (object header of type and size, tree entries of mode, name and binary hash, hardened SHA-1 and SHA-256 object format) are from Pro Git and memory; the SHA-1 detection and the SHA-256 support are not cited to a Git document.
- Katz and Lindell section 5.6.2 "Merkle Trees" (2nd edition) was checked against the table of contents only, not the text; in the 3rd edition it is section 6.6.2.
- Following the author's rule 12, the results are stated with citations and a short reason, without proofs.
- The table assumes complete trees with $n = 2^{20}$; padding changes the counts for other $n$.

## Used in / Applications

- [Cryptographic Hashes and Content Addressing](../content-addressing/index.md)
