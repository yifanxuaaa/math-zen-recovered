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

> Why a b-bit hash resists collisions only up to about 2^(b/2) tries.

## Writing

<!-- recovered:start -->
### The idea

A cryptographic hash function turns any string of bytes into a short fingerprint of $b$ bits, 256 for SHA-256 and BLAKE3. Two different inputs with the same fingerprint, a **collision**, must exist, since there are infinitely many inputs and only $2^b$ fingerprints. What the function promises is that nobody can find one.

The simplest attack hashes many inputs and waits for two equal outputs. It needs far fewer tries than $2^b$: $n$ outputs make $n(n-1)/2$ pairs, each pair matches with chance $2^{-b}$, so a match becomes likely once $n^2$ is about $2^b$, after about $2^{b/2}$ tries. This is the **birthday bound**, after the 23 people among whom two probably share a birthday.

The picture runs the attack on a hash cut down to 8 bits: the first byte of SHA-256, one of $N = 256$ values. Press Play to hash "file 1-1", "file 1-2", ... until two messages share a byte. The curve beside the grid is the chance of a collision among $n$ messages; it passes ½ at $n = 20$, far below 256.

![A 16 by 16 grid of 8-bit IDs after 21 messages: twenty cells are green and one, 7f, is rust, because "file 1-16" and "file 1-21" both hash to a first byte 7f. Beside it, the collision probability rises in an S shape between its bounds and passes ½ at n = 20; a dot marks n = 21, where it is 0.57.](assets/birthday.svg)

Press New run for fresh messages: the first collision comes at message 20.7 on average.

### What a hash must resist

A hash function $H$ maps any input to $b$ bits. Three tasks should be out of reach:

- **Preimage:** given a fingerprint, find an input that has it.
- **Second preimage:** given an input, find a different one with the same fingerprint.
- **Collision:** find any two different inputs with the same fingerprint.

A second preimage is a collision, so collision resistance is the strongest of the three. For a fixed function like SHA-256 this is a claim about the best known attacks, not a theorem.

### The birthday bound

> <a id="birthday-bound"></a>
> **Birthday bound:** let $n \le 2^b$ IDs be drawn independently and uniformly from $2^b$ values, and let $p$ be the chance that two of them are equal. Then
>
> $$
> 1 - e^{-n(n-1)/2^{b+1}} \;\le\; p \;\le\; \frac{n(n-1)}{2^{b+1}} .
> $$

**Why.** The upper bound adds the chance $2^{-b}$ of a match over the $n(n-1)/2$ pairs; the lower bound computes the chance of no match exactly, $\prod_{i<n} (1 - i/2^b)$, and bounds each factor by $e^{-i/2^b}$ (Bellare and Rogaway, Theorem A.1). In the picture the dashed lower bound lies almost on the exact curve, while the upper bound pulls away and is capped at 1.

So the threshold is $\Theta(2^{b/2})$: the chance passes ½ near $n \approx 1.18 \cdot 2^{b/2}$ for large $b$ (for $N = 256$, between 19 and 20).

### What an attack costs

A generic attacker uses $H$ only as a black box. Each guess hits a fixed fingerprint with chance $2^{-b}$, so a preimage or second preimage takes about $2^b$ tries; by the birthday bound a collision takes only about $2^{b/2}$. A 256-bit hash therefore gives 128-bit security against collisions.

| Output $b$ | Collision, $2^{b/2}$ | Preimage, $2^b$ | Hash with this output |
| ---: | ---: | ---: | --- |
| 64 | $2^{32}$ | $2^{64}$ | a 64-bit checksum |
| 128 | $2^{64}$ | $2^{128}$ | MD5: collisions found far faster by cryptanalysis |
| 160 | $2^{80}$ | $2^{160}$ | SHA-1: first collision in 2017, about $2^{63}$ work |
| 256 | $2^{128}$ | $2^{256}$ | SHA-256; BLAKE3 targets $2^{128}$ for all three tasks |
| 512 | $2^{256}$ | $2^{512}$ | SHA-512 |

The same bound says how many objects a store can name by hash before an accidental collision becomes likely, with no attacker at all:

| Objects $n$ | $b = 64$ | $b = 128$ | $b = 256$ |
| ---: | ---: | ---: | ---: |
| $10^9$ | $p \le 0.027$ | $p \le 1.5 \times 10^{-21}$ | $p \le 4.3 \times 10^{-60}$ |
| $10^{12}$ | $p \approx 1$ | $p \le 1.5 \times 10^{-15}$ | $p \le 4.3 \times 10^{-54}$ |

### How real hashes are built

A hash of any length is built from a **compression function** $f$ that maps a chaining value and one fixed-size block to a new chaining value. **Merkle–Damgård** (Merkle 1989, Damgård 1989) pads the message, appends its length, splits it into blocks $m_1, \dots, m_t$ and chains:

$$
h_0 = \mathrm{IV}, \qquad h_i = f(h_{i-1}, m_i), \qquad H(M) = h_t .
$$

![The Merkle–Damgård chain for three blocks: blocks m1, m2 and m3, the last ending with the padding 1 0…0 and the length |M|, each feed a box f; a chain of arrows runs from IV through the boxes, via h1 and h2, to H(M).](assets/md.svg)

<a id="merkle-damgard"></a>
**Merkle–Damgård theorem:** a collision of $H$ gives a collision of $f$, found by walking both chains back from their equal ends to the first step where the inputs differ; so if $f$ is collision resistant, so is $H$ (Bellare and Rogaway, Theorem 6.8). The appended length is what makes the walk always succeed: messages of different lengths differ in their last block.

The hash is the whole final state, so anyone who knows $H(M)$ and $|M|$ can continue the chain and hash a longer message without knowing $M$: **length extension**. It is not a collision, but it breaks the naive authentication tag $H(\text{key} \,\|\, \text{message})$; HMAC hashes twice to avoid it.

| | SHA-256 | BLAKE3 |
| --- | --- | --- |
| Output | 256 bits | 256 bits by default, any length on request |
| Structure | Merkle–Damgård chain of 64-byte blocks | [Merkle tree](../merkle-trees/index.md#root-authenticates) over 1 KiB chunks |
| Parallel | no, one chain | yes, chunks and subtrees |
| Length extension | yes | no: the last compression is flagged |

### Time and space

Sizes: a message of $n$ bytes, output of $b$ bits.

| Operation | Time | Space | Case |
| --- | --- | --- | --- |
| SHA-256 of $n$ bytes | $O(n)$: $\lceil (n + 9)/64 \rceil$ compressions | $O(1)$: 32-byte state, 64-byte block | worst |
| BLAKE3 of $n$ bytes | $O(n)$ work, spread over cores | $O(\log n)$: at most 54 chaining values | worst |
| Preimage or second preimage, generic | about $2^b$ hash evaluations | $O(1)$ | random function |
| Collision, store and compare | about $2^{b/2}$ evaluations, $O(1)$ [expected per lookup](../hash-tables-and-universal-hashing/index.md#expected-lookup) | $O(2^{b/2})$ outputs | random function, expected |
| Collision, cycle finding (van Oorschot and Wiener 1999) | $O(2^{b/2})$ evaluations | $O(1)$ | random function, expected |

Hashing is linear and cheap; the security comes from the gap between $O(n)$ to compute a hash and $2^{b/2}$ to find a collision.

### References

- Mihir Bellare and Phillip Rogaway. *Introduction to Modern Cryptography*. Lecture notes, 2005. Appendix A, Theorem A.1 (the birthday bound); Section 6.5, Theorem 6.8 (the MD transform). [PDF](https://web.cs.ucdavis.edu/~rogaway/classes/227/spring05/book/main.pdf).
- Ivan B. Damgård. A Design Principle for Hash Functions. *CRYPTO '89*, Lecture Notes in Computer Science 435, pages 416–427, Springer, 1990. [doi:10.1007/0-387-34805-0_39](https://doi.org/10.1007/0-387-34805-0_39).
- Ralph C. Merkle. One Way Hash Functions and DES. *CRYPTO '89*, Lecture Notes in Computer Science 435, pages 428–446, Springer, 1990. [doi:10.1007/0-387-34805-0_40](https://doi.org/10.1007/0-387-34805-0_40).
- National Institute of Standards and Technology. *Secure Hash Standard (SHS)*. FIPS PUB 180-4, 2015. [doi:10.6028/NIST.FIPS.180-4](https://doi.org/10.6028/NIST.FIPS.180-4).
- Jack O'Connor, Jean-Philippe Aumasson, Samuel Neves and Zooko Wilcox-O'Hearn. *BLAKE3: one function, fast everywhere*. Specification, 2020. [PDF](https://github.com/BLAKE3-team/BLAKE3-specs/blob/master/blake3.pdf).
- Paul C. van Oorschot and Michael J. Wiener. Parallel Collision Search with Cryptanalytic Applications. *Journal of Cryptology* 12(1), pages 1–28, 1999. [doi:10.1007/PL00003816](https://doi.org/10.1007/PL00003816).
- Marc Stevens, Elie Bursztein, Pierre Karpman, Ange Albertini and Yarik Markov. The First Collision for Full SHA-1. *CRYPTO 2017*, Lecture Notes in Computer Science 10401, pages 570–596, Springer, 2017. [doi:10.1007/978-3-319-63688-7_19](https://doi.org/10.1007/978-3-319-63688-7_19).

### Where it is used

- [Content Addressing, How likely a collision is](../content-addressing/index.md#how-likely-a-collision-is): the birthday bound for $n$ stored objects with $b$-bit IDs, [stated here](#birthday-bound).
- [Content Addressing, What it is](../content-addressing/index.md#what-it-is): the three tasks the hash that names objects must resist, and their generic costs.
- [Content-Defined Chunking, In LayerFS](../content-defined-chunking/index.md#in-layerfs): chunks are identified by BLAKE3.
<!-- recovered:end -->

## Items to Recheck

- Written by an agent; the author has not reviewed this version yet.
- The SHA-1 cost (about $2^{63}$, reported as $2^{63.1}$) is from a search-result summary of Stevens et al. 2017, not from the paper itself; "MD5 collisions found far faster" has no citation on the page.
- The BLAKE3 facts (1 KiB chunks, 128-bit target for all goals, 54 chaining values, flagged root) were checked in the 9 January 2020 specification; the link points to the BLAKE3-specs repository, which was not opened.
- SHA-256's padding and block count are from implementations; Section 5.1 of FIPS 180-4 was not read.
- The numbers in the picture and the tables come from `tools/figures/cryptographic-hash-functions.py`.

## Used in / Applications

- [Content Addressing](../content-addressing/index.md)
- [Content-Defined Chunking](../content-defined-chunking/index.md)
