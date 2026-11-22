---
id: "note-cryptographic-hash-functions"
type: "note"
title: "Cryptographic Hash Functions and the Birthday Bound"
primary_topic: "hashing"
status: "draft"
origin: "new"
tags: []
---

# Cryptographic Hash Functions and the Birthday Bound

> Why a b-bit hash resists collisions only up to about 2^(b/2) tries, and how one fixed-size compression function hashes messages of any length.

## Writing

<!-- recovered:start -->
### The idea

A cryptographic hash function turns any string of bytes into a short fingerprint of $b$ bits, $256$ for SHA-256 and BLAKE3. Two different inputs with the same fingerprint, a **collision**, must exist, since there are infinitely many inputs and only $2^b$ fingerprints. What the function promises is that nobody can find one.

The simplest attack hashes many inputs and waits for two equal outputs. It needs far fewer tries than $2^b$: with $n$ outputs there are $n(n-1)/2$ pairs, and each pair matches with probability $2^{-b}$, so a match becomes likely once $n^2$ is about $2^b$, that is after about $2^{b/2}$ tries. This is the **birthday bound**, named after the 23 people among whom two probably share a birthday. A $b$-bit hash therefore gives only $b/2$ bits of security against collisions.

The picture runs the attack on a hash cut down to 8 bits: the first byte of SHA-256, one of $N = 256$ values. Press Play to hash the messages "file 1-1", "file 1-2", ... one at a time until two of them share a byte. Beside the grid is the probability of a collision among $n$ messages, which passes $1/2$ at $n = 20$, far below 256.

![A grid of 16 by 16 cells, one per 8-bit ID. Twenty-one messages have been hashed: twenty cells are green, and one cell, 7f, is rust, because "file 1-16" and "file 1-21" both have SHA-256 starting with the byte 7f. Beside the grid, the probability of a collision among n messages rises in an S shape from 0 at n = 0 to nearly 1 at n = 64, with its lower bound on top of it and its upper bound n(n−1)/512 rising faster; a dot marks n = 21, where the probability is 0.57. Under the grid: n = 21, P = 0.57, bound 0.82.](assets/birthday.svg)

Over many runs the first collision comes, on average, at message $20.7$. The rest of this note makes the bound exact in both directions and then turns to how real hash functions are built: from a compression function of fixed size, chained so that a collision in the whole hash would give one in the compression function.

### What it is

A **hash function** is a function $H : \{0,1\}^* \to \{0,1\}^b$ (in practice inputs are shorter than some huge bound, $2^{64}$ bits for SHA-256). Three tasks should be infeasible:

- **Preimage**: given $y = H(x)$ for an unknown random $x$, find any $x'$ with $H(x') = y$.
- **Second preimage**: given $x$, find $x' \ne x$ with $H(x') = H(x)$.
- **Collision**: find any $x \ne x'$ with $H(x) = H(x')$.

A function is **collision resistant**, second-preimage resistant or preimage resistant when no known algorithm does the task with much less work than the generic attacks below. A second preimage is a collision, so collision resistance implies second-preimage resistance. For a fixed, unkeyed function such as SHA-256 "infeasible" cannot be a theorem, because a collision exists and so does a program that prints it; the claim is that nobody knows one (Rogaway 2006). Rogaway and Shrimpton (2004) set out the formal definitions and how the three properties relate.

### The birthday bound

> <a id="birthday-bound"></a>
> **Birthday bound:** let $n$ IDs be drawn independently and uniformly from a set of $N = 2^b$ values, with $1 \le n \le N$, and let $p$ be the probability that two of them are equal. Then
>
> $$
> 1 - e^{-n(n-1)/2^{b+1}} \;\le\; p \;\le\; \frac{n(n-1)}{2^{b+1}} .
> $$

**Why.** The upper bound adds the chance $1/N$ of a match over the $n(n-1)/2$ pairs. The lower bound computes the chance of no match exactly, $1 - p = \prod_{i<n} (1 - i/N)$, and uses $1 - x \le e^{-x}$ on each factor (Bellare and Rogaway, Theorem A.1).

While $n(n-1)/2^{b+1}$ is small the two bounds agree, $p \approx n^2/2^{b+1}$. The lower bound passes $1/2$ near $n \approx 1.18 \cdot 2^{b/2}$, and the upper bound stays below $1/2$ for fewer than about $2^{b/2}$ IDs: either way the threshold is $\Theta(2^{b/2})$. In the picture, $N = 256$ and the probability passes $1/2$ at $n = 20$.

### Generic attacks

An attack is **generic** when it uses $H$ only as a black box. To measure such attacks, model $H$ as a random function: its values at different inputs are independent and uniform on $\{0,1\}^b$.

> <a id="generic-attacks"></a>
> **Generic attack costs:** if $H$ is a random function, an algorithm that evaluates $H$ at $q$ different inputs, chosen one after another in any way,
>
> - finds an input with $H(x') = y$, for a target $y$ fixed before it starts, with probability at most $q/2^b$;
> - finds a collision with probability at most $q(q-1)/2^{b+1}$;
> - finds a collision with probability at least $1 - e^{-q(q-1)/2^{b+1}}$ if it hashes any $q \le 2^b$ different inputs and looks for two equal outputs.

**Why.** A new input's output is uniform and independent of everything the algorithm has seen, so each try hits a fixed target with probability $2^{-b}$, and the $q$ outputs are $q$ independent uniform values to which the [birthday bound](#birthday-bound) applies.

Finding a preimage or a second preimage costs about $2^b$ evaluations, a collision only about $2^{b/2}$: a hash meant to give 128-bit security against collisions needs 256-bit outputs. The search need not store the outputs: following $x \mapsto H(x)$ until the walk repeats finds a collision with $O(2^{b/2})$ evaluations and constant memory, and van Oorschot and Wiener (1999) spread that walk over many machines.

| Output $b$ | Collision, $2^{b/2}$ | $n$ with $p = 1/2$ | Preimage, $2^b$ | Hash with this output |
| ---: | ---: | ---: | ---: | --- |
| 64 | $2^{32}$ | $2^{32.2}$ | $2^{64}$ | a 64-bit checksum |
| 128 | $2^{64}$ | $2^{64.2}$ | $2^{128}$ | MD5 (broken far below this) |
| 160 | $2^{80}$ | $2^{80.2}$ | $2^{160}$ | SHA-1 (a collision was computed in 2017) |
| 256 | $2^{128}$ | $2^{128.2}$ | $2^{256}$ | SHA-256; BLAKE3 targets $2^{128}$ for all three tasks |
| 512 | $2^{256}$ | $2^{256.2}$ | $2^{512}$ | SHA-512 |

The second column is $\sqrt{2 \ln 2}\; 2^{b/2} \approx 1.177 \cdot 2^{b/2}$, from the lower bound. The same bound decides how many objects a store can name by their hashes before an accidental collision becomes likely, with no attacker at all:

| Objects $n$ | $b = 64$ | $b = 128$ | $b = 256$ |
| ---: | ---: | ---: | ---: |
| $10^9$ | $p \le 0.027$ | $p \le 1.5 \times 10^{-21}$ | $p \le 4.3 \times 10^{-60}$ |
| $10^{12}$ | $p \approx 1$ | $p \le 1.5 \times 10^{-15}$ | $p \le 4.3 \times 10^{-54}$ |

The entries are the upper bound $n(n-1)/2^{b+1}$, except for $b = 64$ and $n = 10^{12}$, where the lower bound gives $p \ge 1 - e^{-27{,}105}$.

### Merkle–Damgård: long messages from a fixed-size function

A **compression function** maps a chaining value of $c$ bits and a message block of $\ell$ bits to a new chaining value, $f : \{0,1\}^c \times \{0,1\}^\ell \to \{0,1\}^c$. The **Merkle–Damgård construction** (Merkle 1989, Damgård 1989) turns it into a hash of messages of any length below $2^{64}$ bits:

- **Pad.** $\operatorname{pad}(M) = M \,\|\, 1 \,\|\, 0^k \,\|\, \langle |M| \rangle_{64}$, with the smallest $k \ge 0$ that makes the length a multiple of $\ell$; the last 64 bits are the length of $M$ in binary. Split the result into blocks $m_1, \dots, m_t$.
- **Chain.** Start from a fixed $h_0 = \mathrm{IV}$ and compress one block at a time; the last chaining value is the hash.

  $$
  h_i = f(h_{i-1}, m_i) \quad (1 \le i \le t), \qquad H(M) = h_t
  $$

SHA-256 is built this way with $c = 256$ and $\ell = 512$.

![The Merkle–Damgård chain for a message of three blocks. The padded message is drawn on top as blocks m1, m2 and m3; the last block holds the end of M, then the bits 1 0…0, then the length |M|, shaded. Each block goes down into a box f. A chain of arrows runs from IV through the three boxes, with h1 and h2 between them, and the last arrow is labelled H(M). A note under it says that the last block ends with the length |M|, so two messages of different lengths differ in their last block.](assets/md.svg)

Two facts about the padding make the construction safe. The last block $m_t$ ends with $\langle |M| \rangle_{64}$, so messages of different lengths have different last blocks. And $\operatorname{pad}$ is injective: $M$ is the first $|M|$ bits of $\operatorname{pad}(M)$, and $|M|$ can be read from its last 64 bits.

> <a id="merkle-damgard"></a>
> **Merkle–Damgård theorem:** if $M \ne M'$ and $H(M) = H(M')$, then two different inputs of the compression function have the same output, and they are found by computing both chains, with $t + t'$ evaluations of $f$. So if $f$ is collision resistant, so is $H$.

**Why.** Walk both chains backwards from their equal ends: as long as the two inputs to $f$ agree, their outputs one step earlier agree too, so the first pair of different inputs has equal outputs. Such a pair must come before the walk runs out, since otherwise the last blocks would agree, hence the lengths stored in them, hence every block and the messages (Bellare and Rogaway, Theorem 6.8).

The length at the end of the padding, called Merkle–Damgård strengthening, is what handles messages of different lengths. Without it, one block $m$ with $f(\mathrm{IV}, m) = \mathrm{IV}$ would make $M$ and $m \,\|\, M$ collide for every $M$, although $f$ itself has no collision.

<a id="length-extension"></a>
**Length extension.** The hash of a Merkle–Damgård function is its whole final state. Given only $H(M)$ and $|M|$, anyone can continue the chain from $h_t$ and compute $H(\operatorname{pad}(M) \,\|\, X)$ for any $X$ without knowing $M$. That breaks the naive message authentication code $H(\text{key} \,\|\, \text{message})$: from one tag an attacker can forge the tag of a longer message. HMAC hashes twice to avoid this, and functions that output less than their state (SHA-512/256) or mark the final compression (BLAKE3, below) are not affected. It does not contradict the theorem: a length extension is not a collision.

### SHA-256 and BLAKE3

| | SHA-256 | BLAKE3 |
| --- | --- | --- |
| Output | 256 bits | 256 bits by default; any length (extendable output) |
| Structure | Merkle–Damgård chain of 64-byte blocks | binary Merkle tree over 1,024-byte chunks; each chunk is a chain of 64-byte blocks |
| Compression | 64 rounds on 32-bit words | 7 rounds on 32-bit words (BLAKE2s has 10) |
| Security target | collisions $2^{128}$, preimages $2^{256}$ | 128 bits for every goal |
| Length extension | yes | no: the last compression sets a ROOT flag |
| State while streaming | 32 bytes, plus a 64-byte block | a stack of up to 54 chaining values (1,728 bytes), plus a chunk |
| Parallel | no, one chain | yes, chunks and subtrees independently |
| Longest input | $2^{64} - 1$ bits | $2^{64} - 1$ bytes |
| Standard | NIST FIPS 180-4 | specification by its designers (2020) |

A [Merkle tree](../merkle-trees/index.md#root-authenticates) lets many cores and SIMD lanes hash different chunks at once, and lets a reader verify one part of a large file without hashing the rest. BLAKE3's 54 levels come from $2^{64}$ bytes split into chunks of $2^{10}$.

### Time and space

Sizes: a message of $n$ bytes, output of $b$ bits, $q$ evaluations of $H$, messages of $t$ and $t'$ blocks.

| Operation | Time | Space | Case |
| --- | --- | --- | --- |
| SHA-256 of $n$ bytes | $O(n)$: $\lceil (n + 9)/64 \rceil$ compressions | $O(1)$: 32-byte state, 64-byte block | worst |
| BLAKE3 of $n$ bytes | $O(n)$ work, $O(n/p + \log n)$ on $p$ cores | $O(\log n)$: at most 54 chaining values | worst |
| Generic preimage or second preimage | about $2^b$ evaluations; success at most $q/2^b$ | $O(1)$ | random function |
| Generic collision, store and compare | about $2^{b/2}$ evaluations, $O(1)$ expected per [hash-table](../hash-tables-and-universal-hashing/index.md#expected-lookup) lookup | $O(2^{b/2})$ outputs | random function, expected |
| Generic collision, cycle finding | $O(2^{b/2})$ evaluations | $O(1)$ | random function, expected |
| Collision of $f$ from a collision of $H$ | $t + t'$ evaluations of $f$ | $O(t + t')$ chaining values | worst |

### Remarks

**Broken functions.** The birthday bound is a ceiling, not a guarantee: cryptanalysis can do better. MD5 collisions are found in seconds, and the first SHA-1 collision (Stevens et al. 2017) took about $2^{63.1}$ SHA-1 computations, against the generic $2^{80}$.

**Truncation.** Cutting a good $b$-bit hash to its first $k$ bits gives a $k$-bit hash with $k/2$ bits of collision security, as the 8-bit picture above shows.

### References

- Mihir Bellare and Phillip Rogaway. *Introduction to Modern Cryptography*. Lecture notes, 2005. Appendix A, "The Birthday Problem", Theorem A.1 (both bounds of the birthday bound); Chapter 6, Section 6.5, "The MD transform", Theorem 6.8. [PDF](https://web.cs.ucdavis.edu/~rogaway/classes/227/spring05/book/main.pdf).
- Ivan B. Damgård. A Design Principle for Hash Functions. *Advances in Cryptology: CRYPTO '89*, Lecture Notes in Computer Science 435, pages 416–427, Springer, 1990. [doi:10.1007/0-387-34805-0_39](https://doi.org/10.1007/0-387-34805-0_39).
- Ralph C. Merkle. One Way Hash Functions and DES. *Advances in Cryptology: CRYPTO '89*, Lecture Notes in Computer Science 435, pages 428–446, Springer, 1990. [doi:10.1007/0-387-34805-0_40](https://doi.org/10.1007/0-387-34805-0_40).
- Phillip Rogaway and Thomas Shrimpton. Cryptographic Hash-Function Basics: Definitions, Implications, and Separations for Preimage Resistance, Second-Preimage Resistance, and Collision Resistance. *Fast Software Encryption (FSE 2004)*, Lecture Notes in Computer Science 3017, pages 371–388, Springer, 2004. [doi:10.1007/978-3-540-25937-4_24](https://doi.org/10.1007/978-3-540-25937-4_24).
- Phillip Rogaway. Formalizing Human Ignorance: Collision-Resistant Hashing without the Keys. *VIETCRYPT 2006*, Lecture Notes in Computer Science 4341, pages 211–228, Springer, 2006. [doi:10.1007/11958239_14](https://doi.org/10.1007/11958239_14), [ePrint 2006/281](https://eprint.iacr.org/2006/281).
- National Institute of Standards and Technology. *Secure Hash Standard (SHS)*. FIPS PUB 180-4, August 2015. [doi:10.6028/NIST.FIPS.180-4](https://doi.org/10.6028/NIST.FIPS.180-4).
- Jack O'Connor, Jean-Philippe Aumasson, Samuel Neves and Zooko Wilcox-O'Hearn. *BLAKE3: one function, fast everywhere*. Specification, version of 9 January 2020. [PDF](https://github.com/BLAKE3-team/BLAKE3-specs/blob/master/blake3.pdf).
- Paul C. van Oorschot and Michael J. Wiener. Parallel Collision Search with Cryptanalytic Applications. *Journal of Cryptology* 12(1), pages 1–28, 1999. [doi:10.1007/PL00003816](https://doi.org/10.1007/PL00003816).
- Marc Stevens, Elie Bursztein, Pierre Karpman, Ange Albertini and Yarik Markov. The First Collision for Full SHA-1. *Advances in Cryptology: CRYPTO 2017*, Lecture Notes in Computer Science 10401, pages 570–596, Springer, 2017. [doi:10.1007/978-3-319-63688-7_19](https://doi.org/10.1007/978-3-319-63688-7_19).

### Where it is used

- [Content Addressing, How likely a collision is](../content-addressing/index.md#how-likely-a-collision-is): the birthday bound for $n$ stored objects with $b$-bit IDs, stated there and [proved here](#birthday-bound).
- [Content Addressing, What it is](../content-addressing/index.md#what-it-is): the three resistance properties of the hash that names objects, and the generic costs $2^b$ and $2^{b/2}$.
- [Content-Defined Chunking, In LayerFS](../content-defined-chunking/index.md#in-layerfs): chunks are identified by BLAKE3.
<!-- recovered:end -->

## Items to Recheck

- Written by an agent; the author has not reviewed this version yet.
- The SHA-1 cost $2^{63.1}$ is from a search-result summary of Stevens et al. 2017, not from the paper itself.
- "MD5 collisions are found in seconds" is from memory, without a citation.
- The BLAKE3 numbers (7 rounds, 1,024-byte chunks, 64-byte blocks, 128-bit target for all goals, 54-level stack of 1,728 bytes, ROOT flag) were checked in the 9 January 2020 specification; the link points to the specification in the BLAKE3-specs repository, which was not opened.
- SHA-256's 64 rounds, its padding and its limit of $2^{64}$ bits are from memory and from implementations; Section 5.1 of FIPS 180-4 was not read.
- The numbers in the picture and the tables come from `tools/figures/cryptographic-hash-functions.py`.

## Used in / Applications

- [Content Addressing](../content-addressing/index.md)
- [Content-Defined Chunking](../content-defined-chunking/index.md)
