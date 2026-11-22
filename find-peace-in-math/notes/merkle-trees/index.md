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

You trust one short hash, and you download data from someone you do not trust: a mirror, a peer, a disk that may be damaged. A **Merkle tree** lets you check any single block of the data against that one hash, without downloading the rest.

Build it bottom up. Hash every block; then hash the hashes in groups of $k$ (the **fanout**), and the results again, until one hash is left: the **root hash**. A leaf's label is $H(\mathtt{00} \Vert \text{block})$ and an inner node's label is $H(\mathtt{01} \Vert \text{its children's labels in order})$, where $\Vert$ joins byte strings. Every label vouches for everything below it, so the root vouches for every block.

![A binary Merkle tree over 8 blocks, labelled with the first four hex digits of real SHA-256 values. Block 5 and the path above it are shaded green: 1230, 4647, 229a, up to the root 2de6, the trusted root r. The three siblings on the way, 749f, 4bc4 and 9461, are shaded blue: they are the proof.](assets/proof.svg)

Press Play, or Step through it. You hold only the root $r$; someone sends block 5 and the three blue hashes, its **inclusion proof**. You hash the block, then at each level your hash and the blue sibling travel up and meet in the parent's label, until the computed root is compared with $r$. Click another block to prove that one. Choose "altered" to send a changed block with the same proof: each recomputed label comes out different from the stored one (struck through below it), and the comparison at the root fails.

Merkle invented the tree in his 1979 thesis, to sign many messages with one public key, and published it at CRYPTO '87.

### One root for the whole tree

![Two trees T and T′ side by side with the same root r. In both, r has children a and b, and b has children c and d. Between the trees, at the levels of r and b: same bytes. At the bottom, the two nodes d are shaded rust: same hash d, other bytes. Below: H(bytes of d in T) = H(bytes of d in T′), two different inputs, one hash, a collision.](assets/walk.svg)

<a id="root-authenticates"></a>**One root authenticates the whole tree:** two different trees with the same root hash always contain a collision of the hash, two different inputs with the same output, so for a collision-resistant hash nobody can produce a second tree with your root (Merkle, 1987; Katz and Lindell, section 5.6.2). The picture shows why: walk down both trees from the root; while two nodes have the same bytes they have the same child hashes, so follow a pair of children that still differ, and the walk must end at two nodes with the same hash and different bytes.

Nothing in that walk needs the tree to be balanced or to have a fixed fanout, so it holds for directory trees of any shape.

### Inclusion proofs

<a id="inclusion-proof"></a>**Inclusion proof:** to show that a block sits at position $i$, send the labels of the $k - 1$ siblings of every node on its path to the root. With $n$ blocks the tree has $\log_k n$ levels, so the proof has

$$
(k - 1) \log_k n \ \text{ hashes.}
$$

The verifier rebuilds the path, as in the movable picture: the bits (base-$k$ digits) of $i$ say on which side of the siblings its hash goes at each level. A true block always ends at $r$. A false block starts with different bytes and ends at the same $r$, so at the last level where the two runs still differ, two different inputs give the same hash: again a collision (RFC 6962, section 2.1.1).

### Updating one block

![A tree of fanout 4 over 16 leaves numbered 0 to 15, with two levels above them. Leaf 6, its parent and the root are shaded green: their labels are rewritten. The other three children of leaf 6's parent, leaves 4, 5 and 7, and the other three nodes of the middle level are outlined in ink: their labels are read.](assets/update.svg)

<a id="update-path"></a>**Update path:** changing one block changes only the labels on its path to the root, $\log_k n + 1$ of them. Each is rehashed from its $k - 1$ stored siblings, which are exactly the block's inclusion proof, so an update costs $O(k \log_k n)$ besides hashing the new block. This picture uses fanout 4, which the movable one does not: each rewritten label reads three siblings.

Every other label stays the same, so the old and the new tree share all but $\log_k n + 1$ nodes. That is [path copying](../path-copying-and-fat-nodes/index.md#path-copying), and it is how content-addressed stores keep many versions cheaply.

### Choosing the fanout

For $n = 2^{20}$, about a million blocks, and 32-byte SHA-256 labels, printed by `tools/figures/merkle-trees.py`:

| Fanout $k$ | Height | Proof size |
| --- | --- | --- |
| 2 | 20 | 640 bytes |
| 16 | 5 | 2,400 bytes |

Binary trees give the shortest proofs, because $(k - 1)/\ln k$ grows with $k$; wide trees have fewer levels and fewer nodes to fetch when the tree lives on disk or across a network. Certificate Transparency logs use $k = 2$; directory trees have whatever width the directories have.

### Cost

Sizes: $n$ blocks of at most $s$ bytes each, fanout $k$, labels of 32 bytes. Time is the number of bytes hashed or copied, since a hash runs in time linear in its input.

| Operation | Time | Space | Case |
| --- | --- | --- | --- |
| Build the tree | $O(ns)$ | about $n k/(k - 1)$ labels | worst |
| Compare two trees | $O(1)$: compare the roots | none | worst |
| Make an inclusion proof | $O(k \log_k n)$ | $(k - 1) \log_k n$ labels | worst |
| Verify an inclusion proof | $O(s + k \log_k n)$ | $O(k)$ labels | worst |
| Update one block | $O(s + k \log_k n)$ | $\log_k n + 1$ new labels | worst |
| Find the $d$ blocks where two trees differ | $O(d\, k \log_k n)$: enter only children whose labels differ | $O(\log_k n)$ | worst, barring collisions |

Against the two simpler ways to check $n$ blocks with one trusted hash ($k = 2$):

| | One hash of all the data | One hash of the list of block hashes | Merkle tree |
| --- | --- | --- | --- |
| Check one block | rehash all $ns$ bytes | fetch all $n$ block hashes | fetch $\log_2 n$ hashes |
| Update one block | rehash all $ns$ bytes | rehash the list, $O(n)$ | $\log_2 n + 1$ hashes |
| Stored besides the data | 1 hash | $n + 1$ hashes | $2n - 1$ hashes |

The Merkle tree is the only one of the three where checking or changing one block costs a logarithm instead of the whole data, at the price of storing about twice as many hashes as blocks.

### Example: directory trees in Git and IPFS

In Git, a file's contents are a **blob**, a directory is a **tree** object listing each entry's name, mode and hash, and a commit names the hash of the top tree; every object is hashed with a header giving its type, which plays the role of the tag byte. So a commit hash is a [root](#root-authenticates) for the whole snapshot, and editing `src/util.c` writes a new blob, a new `src` tree and a new top tree while sharing every other object, the [update path](#update-path). IPFS builds the same structure, a Merkle DAG of content-addressed objects (Benet, 2014). The note on [content addressing](../content-addressing/index.md#root-authenticates) shows such an edit with real hashes. Git used SHA-1, for which a collision was computed in 2017 (Stevens et al.), and now detects that attack and also supports SHA-256.

### Remarks

**Why the tag byte.** Without $\mathtt{00}$ and $\mathtt{01}$, the bytes of an inner node, two labels side by side, could also be presented as a block, and a verifier would accept that "block" with a shorter proof. RFC 6962 tags leaves and inner nodes this way for that reason.

**Any number of blocks.** RFC 6962 builds a binary tree on any $n$ by splitting at the largest power of two below $n$; its proofs have at most $\lceil \log_2 n \rceil$ hashes.

### References

1. Ralph C. Merkle. *Secrecy, Authentication, and Public Key Systems*. Ph.D. thesis, Stanford University, June 1979 (Information Systems Laboratory, Technical Report 1979-1). [ralphmerkle.com](https://www.ralphmerkle.com/papers/Thesis1979.pdf)
2. Ralph C. Merkle. *Method of providing digital signatures*. US Patent 4,309,569, filed September 1979, granted January 1982. [patents.google.com](https://patents.google.com/patent/US4309569A/en)
3. Ralph C. Merkle. "A Digital Signature Based on a Conventional Encryption Function." *Advances in Cryptology: CRYPTO '87*, Lecture Notes in Computer Science 293, Springer, 1988, pp. 369–378. [doi:10.1007/3-540-48184-2_32](https://doi.org/10.1007/3-540-48184-2_32)
4. Ben Laurie, Adam Langley and Emilia Kasper. *Certificate Transparency*. RFC 6962, IETF, June 2013. Section 2.1 defines the tree with the leaf and node prefixes; section 2.1.1 defines audit paths, the inclusion proofs. [doi:10.17487/RFC6962](https://doi.org/10.17487/RFC6962)
5. Jonathan Katz and Yehuda Lindell. *Introduction to Modern Cryptography*, 2nd edition. CRC Press, 2014. Section 5.6.2, "Merkle Trees". (Section 6.6.2 in the 3rd edition.)
6. Scott Chacon and Ben Straub. *Pro Git*, 2nd edition, Apress, 2014. Section 10.2, "Git Objects". [git-scm.com](https://git-scm.com/book/en/v2/Git-Internals-Git-Objects)
7. Juan Benet. "IPFS: Content Addressed, Versioned, P2P File System." arXiv:1407.3561, 2014. [arxiv.org/abs/1407.3561](https://arxiv.org/abs/1407.3561)
8. Marc Stevens, Elie Bursztein, Pierre Karpman, Ange Albertini and Yarik Markov. "The First Collision for Full SHA-1." *Advances in Cryptology: CRYPTO 2017*, Lecture Notes in Computer Science, Springer, pp. 570–596. [doi:10.1007/978-3-319-63688-7_19](https://doi.org/10.1007/978-3-319-63688-7_19)

### Where it is used

- [Cryptographic Hashes and Content Addressing, Merkle trees](../content-addressing/index.md#root-authenticates): the LayerFS note states that one root ID authenticates a snapshot; [one root authenticates the whole tree](#root-authenticates) is the general statement, for trees of any shape.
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
