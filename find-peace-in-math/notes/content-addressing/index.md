---
id: "note-content-addressing"
type: "note"
title: "Cryptographic Hashes and Content Addressing"
primary_topic: "layerfs-storage"
status: "draft"
origin: "new"
tags: []
---

# Cryptographic Hashes and Content Addressing

> Naming every object by the hash of its bytes, what that name guarantees, and why b-bit names almost never collide.

## Prerequisites

None beyond basic probability: independence and the union bound.

## Writing

<!-- recovered:start -->
### What it is

A **hash function** is a fixed, public function

$$
H : \{0,1\}^* \to \{0,1\}^b
$$

from byte strings of any length to $b$-bit strings. It is **cryptographic** when three tasks are infeasible for any efficient algorithm:

- **Preimage resistance.** Given $y = H(x)$ for a random unknown $x$, find any $x'$ with $H(x') = y$.
- **Second-preimage resistance.** Given $x$, find $x' \neq x$ with $H(x') = H(x)$.
- **Collision resistance.** Find any pair $x \neq x'$ with $H(x) = H(x')$.

Collisions always exist, since there are infinitely many inputs and only $2^b$ outputs; the claim is that none can be found. A second preimage is a collision, so collision resistance implies second-preimage resistance. For an ideal $b$-bit function, trying inputs until one fits costs about $2^b$ evaluations for the first two tasks but only about $2^{b/2}$ for a collision, by the [birthday bound](#birthday-bound) below. SHA-256 and BLAKE3 both have $b = 256$.

**Content addressing** names every stored object by the hash of its canonical bytes:

$$
\operatorname{id}(x) = H\big(\operatorname{canon}(x)\big)
$$

Here $\operatorname{canon}(x)$ is a fixed, unambiguous encoding of the object as bytes: equal objects give equal bytes, and different objects different bytes. A content-addressed store is a map from IDs to bytes with two operations:

- $\operatorname{put}(x)$: compute $k = \operatorname{id}(x)$; if $k$ is not in the store, write $k \mapsto \operatorname{canon}(x)$; return $k$.
- $\operatorname{get}(k)$: read the bytes $y$ stored under $k$; return them only if $H(y) = k$.

This buys three things.

- **Deduplication on insert.** Equal objects get equal names, so a second $\operatorname{put}$ of the same bytes finds its ID present and writes nothing. Every distinct object is stored once, however many snapshots, files or users hold it.
- **Integrity on read.** The name is a checksum the reader already holds. A damaged or substituted $y$ passes $\operatorname{get}$ only if $H(y) = H(\operatorname{canon}(x))$, which is a second preimage.
- **Immutability.** The bytes under a name cannot change without changing the name. Updating an object means writing a new object with a new ID; an old ID keeps meaning exactly what it meant.

All three rest on one assumption: distinct objects in the store have distinct IDs. A collision would make $\operatorname{put}$ skip a new object as a "duplicate" of a different one, and $\operatorname{get}$ accept the wrong bytes.

![The object "hello, world" with its first byte flipped by one bit, so it reads "iello, world". Its SHA-256 ID is drawn as a 16 by 16 grid of bits: 135 of the 256 bits changed, shown in rust, scattered over the whole grid. Beside it, the ID in hexadecimal, where almost every digit changed. Below, the store holds one object, "hello, world", under its own ID.](assets/avalanche.svg)

Press Play for a short tour, or Step through it: store "hello, world", flip one bit of its first byte, store the result, flip the bit back, and store again. The ID changes in about half its bits each time a single input bit changes, and the third store writes nothing. You can also type in the field: every keystroke gives an unrelated-looking name. Over 100,000 random one-bit flips of 32-byte messages, the number of changed output bits of SHA-256 had mean 128.03 and standard deviation 8.01, what 256 independent fair coins give (128 and 8). This is why the IDs of distinct objects are modelled below as independent and uniform.

### Merkle trees

A tree object, such as a directory, is itself an object. Its canonical bytes list its entries, each a name and the ID of a child:

$$
\begin{aligned}
\operatorname{id}(d) &= H\big(\operatorname{canon}(e_1, \dots, e_k)\big) \\
e_i &= \big(\text{name}_i,\ \operatorname{id}(c_i)\big)
\end{aligned}
$$

So the ID of a root depends on every byte below it. This is Merkle's tree of hashes (Merkle, 1987); a whole snapshot is named by one root ID.

<a id="root-authenticates"></a>
**One root authenticates a snapshot:** two snapshots with the same root ID are equal, unless the trees contain a collision of $H$ (Merkle, 1987; the general idea is in [Merkle Trees](../merkle-trees/index.md#root-authenticates)).

Walking down from equal roots, the first place where the two snapshots differ is a pair of different canonical byte strings with the same ID. So a reader who holds only the root can check any file by hashing along its path.

![Two snapshots of a small tree drawn as one graph of objects, each labelled with the first twelve hex digits of its SHA-256 ID. Snapshot 1 has a root, a README.md, a src directory, and the files main.c and util.c. Snapshot 2 edits util.c: the new util.c, the new src directory that lists it, and the new root are shaded as new objects. README.md and main.c have the same IDs in both snapshots and are drawn once, with arrows from both versions.](assets/merkle.svg)

Editing `util.c` changes its ID, hence the bytes and the ID of `src/` that lists it, hence the root. Everything off that path keeps its ID and is shared: storing snapshot 2 writes three new objects, not five. In general an edit writes one new object per level of the tree, and two snapshots that share most of their content share most of their objects.

### How likely a collision is

Model the IDs of $n$ distinct objects as independent and uniform on $\{0,1\}^b$.

> <a id="birthday-bound"></a>
> **Birthday bound:** for $n$ independent uniform $b$-bit IDs, the probability $p$ that two of them are equal is
>
> $$
> p \approx 1 - e^{-n(n-1)/2^{b+1}} \;\le\; \frac{n^2}{2^{b+1}}
> $$
>
> More exactly, $1 - e^{-x} \le p \le x$ with $x = n(n-1)/2^{b+1}$; Bellare and Rogaway prove both bounds (Theorem A.1 in their *Introduction to Modern Cryptography*, Appendix A). [Cryptographic Hash Functions](../cryptographic-hash-functions/index.md#birthday-bound) shows where the bound comes from.

There are $n(n-1)/2$ pairs of IDs and each pair is equal with probability $2^{-b}$, so $x$ is the expected number of equal pairs and bounds $p$. While $x$ is small, two equal pairs at once are rare, so $p$ is almost exactly $x$.

![The birthday bound for 16-bit IDs, N = 65,536, as the number of objects n goes from 0 to 800. The exact collision probability rises in an S shape from 0 to nearly 1; the dashed lower bound 1 − exp(−n(n−1)/2N) lies on top of it. The upper bound n(n−1)/2N follows both while they are small, then rises faster and reaches 1 near n = 362. At n = 2^8 = 256 the probability is 0.39, and it passes 1/2 at n = 302.](assets/birthday.svg)

**So** $p \approx n^2/2^{b+1}$ while it is small, and $p$ reaches $1/2$ near $n \approx \sqrt{2 \ln 2}\, 2^{b/2} \approx 1.18 \cdot 2^{b/2}$. A $b$-bit ID is safe from accidental collisions only for far fewer than $2^{b/2}$ objects: half its bits. In the picture, $b = 16$ and the halfway point is at $n = 302$, close to $2^8 = 256$; the exact curve and the lower bound cannot be told apart.

### The numbers

The collision probability $1 - e^{-n(n-1)/2^{b+1}}$ for $n$ objects with $b$-bit IDs. The table is printed by `tools/figures/content-addressing-stats.py`, which also checks that the exact probability $1 - \prod_{i=1}^{n-1}(1 - i/2^b)$ agrees with every entry to the digits shown; where an entry is below $10^{-3}$, the upper bound agrees too.

| Objects $n$ | $b = 64$ | $b = 128$ | $b = 160$ | $b = 256$ |
| --- | --- | --- | --- | --- |
| $10^{6}$ | $2.7 \times 10^{-8}$ | $1.5 \times 10^{-27}$ | $3.4 \times 10^{-37}$ | $4.3 \times 10^{-66}$ |
| $10^{9}$ | $0.027$ | $1.5 \times 10^{-21}$ | $3.4 \times 10^{-31}$ | $4.3 \times 10^{-60}$ |
| $10^{12}$ | $> 1 - 10^{-11{,}771}$ | $1.5 \times 10^{-15}$ | $3.4 \times 10^{-25}$ | $4.3 \times 10^{-54}$ |
| $10^{15}$ | $> 1 - 10^{-11{,}771{,}575{,}519}$ | $1.5 \times 10^{-9}$ | $3.4 \times 10^{-19}$ | $4.3 \times 10^{-48}$ |

A 64-bit ID is already unsafe at a billion objects, about 3%, and certain to collide at a trillion. Each step from $10^{6}$ to $10^{15}$ multiplies $p$ by $10^{6}$, the square of the growth in $n$; each 32 extra bits divide it by $2^{32} \approx 4.3 \times 10^{9}$. A store of $10^{15}$ objects of 64 KiB, about 65 exabytes, has a chance below $10^{-47}$ of any accidental collision with 256-bit IDs.

The two hash functions most used for content addressing, side by side. Security strengths are in bits, from NIST SP 800-107 for SHA-256 and from the BLAKE3 specification, which targets 128-bit security for every goal:

| | Output | Collision | Second preimage | Preimage |
| --- | --- | --- | --- | --- |
| SHA-256 | 256 bits | 128 | 201 to 256, by message length | 256 |
| BLAKE3 | 256 bits by default, extendable | 128 | 128 | 128 |

### Cost

Sizes: an object of $n$ bytes, a store of $N$ objects, a tree of fanout $k$ and depth $h$, and a snapshot of $M$ objects holding $S$ bytes in all. A hash index is a hash table from ID to location; a B-tree index, such as an SQLite table keyed by ID, keeps the IDs sorted.

| Operation | Time | Extra space | Case |
| --- | --- | --- | --- |
| Hash $n$ bytes | $O(n)$ | $O(1)$ | worst |
| $\operatorname{put}$, hash index | $O(n)$: hash, then $O(1)$ lookup | $O(n)$ if new, else none | expected |
| $\operatorname{put}$, B-tree index | $O(n + \log N)$ | $O(n)$ if new, else none | worst |
| $\operatorname{get}$ and verify, hash index | $O(n)$: $O(1)$ lookup, read, hash | $O(n)$ for the bytes | expected |
| $\operatorname{get}$ and verify, B-tree index | $O(n + \log N)$ | $O(n)$ for the bytes | worst |
| Merkle update of one file | $O(n + hk)$: the file and $h$ directories of $k$ entries | $O(n + hk)$ in $h + 1$ new objects | worst |
| Verify a whole snapshot | $O(S)$ hashing and $M$ lookups | $O(hk)$ for the walk, plus the largest object | worst |

The store itself takes the bytes of its distinct objects plus one index entry, an ID of $b/8$ bytes and a location, per object. On disk, a B-tree lookup reads $O(\log_B N)$ pages for $B$ entries per page, usually all cached but the last.

Measured on this machine (Apple M3 Max, macOS 26.4.1) by `tools/figures/content-addressing-cost.py`, with Python 3.14.3, SHA-256 from `hashlib` (OpenSSL 3.6.3) and SQLite 3.51.2 in memory. The store gets 100,000 objects of 1 KiB, 90,000 of them distinct, so 90,000 are stored; the tree has fanout 16 and depth 3, 4,096 files of 1 KiB and 273 directories, 4,369 objects. Each measurement runs in its own process, three times; the table gives the fastest CPU time (`time.process_time`) and the largest peak resident memory (`getrusage` `ru_maxrss`). Peak RSS includes the inputs; extra RSS is how much the peak grew during the operation.

| Measurement | Operations | CPU per operation | CPU total | Peak RSS | Extra RSS |
| --- | --- | --- | --- | --- | --- |
| SHA-256 of 1 KiB | 100,000 | 1.16 µs | 0.116 s | 239.6 MB | 8.9 MB |
| SHA-256 of 64 KiB | 1,000 | 35.59 µs | 0.036 s | 239.6 MB | 8.9 MB |
| put, dict index | 100,000 | 1.36 µs | 0.136 s | 167.6 MB | 18.7 MB |
| get and verify, dict index | 100,000 | 1.40 µs | 0.140 s | 167.2 MB | 0.0 MB |
| put, SQLite B-tree index | 100,000 | 3.77 µs | 0.377 s | 322.6 MB | 173.7 MB |
| get and verify, SQLite B-tree index | 100,000 | 3.48 µs | 0.348 s | 322.5 MB | 0.0 MB |
| Merkle: build the tree | 1 | 6.57 ms | 0.007 s | 43.3 MB | 13.5 MB |
| Merkle: update one file | 1,000 | 12.04 µs | 0.012 s | 43.3 MB | 13.5 MB |
| Merkle: verify the snapshot | 1 | 5.64 ms | 0.006 s | 43.3 MB | 13.5 MB |

In memory, hashing is most of the cost: a dict $\operatorname{put}$ or $\operatorname{get}$ of 1 KiB takes about 1.4 µs, of which SHA-256 is 1.16 µs. The dict keeps references to the input bytes, so its 18.7 MB is the index alone; SQLite copies the 92 MB of distinct payload into its pages, 173.7 MB in all. A Merkle update hashes one file and three directories, 12 µs, against 5.6 ms to verify all 4,369 objects.

Throughput, measured on this machine (Apple M3 Max, macOS 26.4.1) by `content-addressing-stats.py --speed`: one thread, best of seven runs of 0.4 s each, in GB/s ($10^9$ bytes per second). BLAKE3 is the `blake3` 1.8.7 Rust crate and SHA-256 the `sha2` 0.10.9 crate, both built with rustc 1.96.0, plus SHA-256 from OpenSSL 3.6.3 called through Python's `hashlib`:

| Input size | SHA-256 (OpenSSL) | SHA-256 (sha2 crate) | BLAKE3 (blake3 crate) |
| --- | --- | --- | --- |
| 4 KiB | 1.63 | 0.33 | 1.46 |
| 64 KiB | 1.96 | 0.33 | 1.50 |
| 16 MiB | 2.00 | 0.33 | 1.50 |

On this processor, OpenSSL's SHA-256 is slightly faster than one-threaded BLAKE3, and six times faster than the Rust `sha2` build measured here: the implementation matters as much as the function. BLAKE3 hashes its input as a tree of 1 KiB chunks, so one large input can also be spread over several threads; that was not measured.

In a store on disk, the cost that dominates is not hashing but reading pages that are not cached and making writes durable: on this machine the same script measured a median of 4,857 µs for `F_FULLFSYNC` after a 4 KiB write (and 38 µs for plain `fsync`, which on macOS does not flush the drive's cache), the time of over 4,000 SHA-256 hashes of 1 KiB.

### Remarks

**Random inputs versus an adversary.** The birthday bound is about IDs that behave like random ones, which a good hash gives on data nobody chose to attack it. Against someone who chooses the inputs, what matters is collision resistance, and that is a claim about cryptanalysis, not probability. SHA-1 has 160-bit outputs, but a collision for it was computed in 2017 (Stevens et al.), with far less work than $2^{80}$; the $b = 160$ column above says nothing about SHA-1 under attack.

**Canonical bytes.** A store sees only bytes. The same object in two encodings gets two IDs and is stored twice, and an ambiguous encoding can give two different objects the same bytes, a collision that has nothing to do with $H$. Encodings therefore fix field order and record lengths and kinds, and often start with a tag (`file`, `dir` in the picture above) so that bytes of one kind can never be read as another.

**Comparing bytes anyway.** Equal IDs make equal bytes overwhelmingly likely, but a store can still compare the bytes when a $\operatorname{put}$ finds its ID present, turning a collision from silent corruption into a reported error. Venti (Quinlan and Dorward, 2002), an early archival store addressed by SHA-1 fingerprints, lets the client and the server recompute the fingerprint of a retrieved block and compare it with the one requested.

**Truncated IDs.** Keeping the first $\lambda$ bits of a hash gives a $\lambda$-bit ID, with collision strength $\lambda/2$. The twelve hex digits in the picture are 48 bits, enough for a person to tell objects apart in a small tree, not for a store.

### In LayerFS

LayerFS, from its concepts guide and its CAS, CDC and delta encoding handbook, applies the idea directly. Every canonical object $c$ is named by a 32-byte

$$
\text{ObjectId}(c) = \operatorname{BLAKE3}\big(t \,\Vert\, \operatorname{canon}(c)\big)
$$

where $t$ is the fixed tag `layerfs/object/v2` followed by a zero byte.

- **Canonical bytes, not file bytes.** The canonical bytes are a framed envelope (magic, kind, lengths, then a role-specific value), and the tag $t$ separates this version's IDs from any other use of BLAKE3. A chunked file's root names its mapping structure, not the raw file, so identical file bytes built along different histories can have different roots; deciding that two files hold the same bytes needs more than comparing roots.
- **Identity is not representation.** Compression, a delta against a base object, and the pack an object lives in do not change its ID. Whatever the stored form, decoding must rebuild canonical bytes that authenticate against the ID.
- **Insert, read, never update.** Inserts deduplicate on ObjectId, reads authenticate bytes against it, object bytes are never updated in place, and normal operations do not delete objects. Forking a branch or publishing a layer reuses existing roots and copies no payload, which is the Merkle tree above.
- **An equal ID is checked.** When an inserted object's ID is already present, storage checks its role and length and compares the canonical bytes exactly. A mismatch is reported as a collision error, never treated as reuse.

### References

1. National Institute of Standards and Technology. *Secure Hash Standard (SHS)*. FIPS PUB 180-4, August 2015. [doi:10.6028/NIST.FIPS.180-4](https://doi.org/10.6028/NIST.FIPS.180-4)
2. Quynh Dang. *Recommendation for Applications Using Approved Hash Algorithms*. NIST Special Publication 800-107 Revision 1, 2012. Table 1 gives the security strengths of SHA-256. [doi:10.6028/NIST.SP.800-107r1](https://doi.org/10.6028/NIST.SP.800-107r1)
3. Jack O'Connor, Jean-Philippe Aumasson, Samuel Neves and Zooko Wilcox-O'Hearn. *BLAKE3: one function, fast everywhere*. Specification, 2020. [github.com/BLAKE3-team/BLAKE3-specs](https://github.com/BLAKE3-team/BLAKE3-specs/blob/master/blake3.pdf)
4. Mihir Bellare and Phillip Rogaway. *Introduction to Modern Cryptography*. Lecture notes, May 2005. Appendix A, "The Birthday Problem", Theorem A.1 proves both bounds of the birthday bound. [web.cs.ucdavis.edu](https://web.cs.ucdavis.edu/~rogaway/classes/227/spring05/book/main.pdf)
5. Phillip Rogaway and Thomas Shrimpton. "Cryptographic Hash-Function Basics: Definitions, Implications, and Separations for Preimage Resistance, Second-Preimage Resistance, and Collision Resistance." *Fast Software Encryption (FSE 2004)*, Lecture Notes in Computer Science, Springer, pp. 371–388. [doi:10.1007/978-3-540-25937-4_24](https://doi.org/10.1007/978-3-540-25937-4_24)
6. Ralph C. Merkle. "A Digital Signature Based on a Conventional Encryption Function." *Advances in Cryptology: CRYPTO '87*, Lecture Notes in Computer Science, Springer, 1988, pp. 369–378. [doi:10.1007/3-540-48184-2_32](https://doi.org/10.1007/3-540-48184-2_32)
7. Sean Quinlan and Sean Dorward. "Venti: A New Approach to Archival Storage." *Conference on File and Storage Technologies (FAST 2002)*, USENIX. [usenix.org](https://www.usenix.org/legacy/publications/library/proceedings/fast02/quinlan/quinlan_html/index.html)
8. Marc Stevens, Elie Bursztein, Pierre Karpman, Ange Albertini and Yarik Markov. "The First Collision for Full SHA-1." *Advances in Cryptology: CRYPTO 2017*, Lecture Notes in Computer Science, Springer, pp. 570–596. [doi:10.1007/978-3-319-63688-7_19](https://doi.org/10.1007/978-3-319-63688-7_19)

### Where it is used

- [Content-Defined Chunking](../content-defined-chunking/index.md): the chunks a file is cut into are content-addressed objects, so a chunk that two files or two versions share is stored once.
- [Delta Encoding](../delta-encoding/index.md): a delta changes how an object is stored, never its ID; the reconstructed bytes are checked against the ID on read.
- Canonical Identity and Physical Representation in LayerFS (planned): the ObjectId, the canonical envelope and the split between identity and stored form.
- CAS, CDC and Delta Encoding Together in LayerFS (planned): exact reuse on insert, with the byte comparison when an ID is already present.
<!-- recovered:end -->

## Items to Recheck

- Written by an agent; the author has not reviewed this version yet.
- The throughput table is one machine and one run of the script (23 November 2026); rerun `content-addressing-stats.py --speed` before relying on it.
- The measured Cost table is one run of `content-addressing-cost.py` (23 November 2026); rerun it before relying on the numbers.
- The `sha2` crate result (0.33 GB/s) is far below OpenSSL on the same processor; it may not be using the processor's SHA-256 instructions in this build. Not investigated.
- The "Where it is used" bullets for the two sibling notes were written before those notes were final; check they still match.
- The LayerFS section is summarized from the handbook (sections 2 and 4) and the concepts guide; recheck it when the planned LayerFS pages are written.

## Used in / Applications

- [Content-Defined Chunking](../content-defined-chunking/index.md)
- [Delta Encoding](../delta-encoding/index.md)
