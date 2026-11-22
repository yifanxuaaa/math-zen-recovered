---
id: "note-content-addressing"
type: "note"
title: "Content Addressing"
primary_topic: "layerfs-storage"
status: "draft"
origin: "new"
tags: []
---

# Content Addressing

> Name every stored object by the hash of its bytes: equal bytes are stored once, damage is caught on read, and a name never goes stale.

## Prerequisites

- [Cryptographic Hash Functions and the Birthday Bound](../cryptographic-hash-functions/index.md)
- [Merkle Trees](../merkle-trees/index.md)
- [Hash Tables and Universal Hashing](../hash-tables-and-universal-hashing/index.md)

## Writing

<!-- recovered:start -->
### What it is

Content addressing names every stored object by the hash of its bytes:

$$
\operatorname{id}(x) = H\big(\operatorname{canon}(x)\big)
$$

$H$ is a [cryptographic hash function](../cryptographic-hash-functions/index.md) such as SHA-256 or BLAKE3, and $\operatorname{canon}(x)$ is a fixed encoding of the object as bytes. Three things follow:

- **Equal bytes are stored once.** Storing the same bytes again finds the name already taken and writes nothing.
- **Damage is caught on read.** The reader hashes what it got and compares it with the name it asked for.
- **A name never goes stale.** Changed bytes get a new name; an old name keeps meaning exactly the bytes it meant.

![The object "hello, world" with its first byte flipped by one bit, so it reads "iello, world". Its SHA-256 ID is drawn as a 16 by 16 grid of bits: 135 of the 256 bits changed, shown in rust, scattered over the whole grid. Below, the ID in hexadecimal, where almost every digit changed, and the store, which holds one object, "hello, world", under its own ID.](assets/avalanche.svg)

Press Play, or Step: store "hello, world", flip one bit, store, flip it back, store again. One flipped bit changes about half the name (128.03 of 256 bits on average over 100,000 random flips), and the last store finds its ID already in row 1 and writes nothing.

A store is a map from IDs to bytes with two operations:

- $\operatorname{put}(x)$: compute $k = \operatorname{id}(x)$; if $k$ is absent, write $k \mapsto \operatorname{canon}(x)$; return $k$.
- $\operatorname{get}(k)$: read the bytes $y$ under $k$; return them only if $H(y) = k$.

All three payoffs need distinct objects to get distinct IDs: the encoding must be unambiguous, and collisions of $H$ negligible.

### How likely a collision is

<a id="birthday-bound"></a>
**Collisions:** among $n$ objects with $b$-bit IDs, the chance of any collision is about $n^2/2^{b+1}$, the [birthday bound](../cryptographic-hash-functions/index.md#birthday-bound), so $b$-bit IDs are safe only for far fewer than $2^{b/2}$ objects.

The values of $1 - e^{-n(n-1)/2^{b+1}}$, printed by `tools/figures/content-addressing-stats.py`:

| Objects $n$ | $b = 64$ | $b = 128$ | $b = 256$ |
| --- | --- | --- | --- |
| $10^{6}$ | $2.7 \times 10^{-8}$ | $1.5 \times 10^{-27}$ | $4.3 \times 10^{-66}$ |
| $10^{9}$ | $0.027$ | $1.5 \times 10^{-21}$ | $4.3 \times 10^{-60}$ |
| $10^{12}$ | $\approx 1$ | $1.5 \times 10^{-15}$ | $4.3 \times 10^{-54}$ |

A 64-bit name is unsafe at a billion objects; a 256-bit one is safe at any size a store can reach. That is about accidents: against an attacker, what counts is that no collision can be found, which SHA-1 lost in 2017 (Stevens et al.); see [SHA-256 and BLAKE3](../cryptographic-hash-functions/index.md#how-real-hashes-are-built).

### Merkle trees

A directory is an object too: its bytes list each child's name and ID. So the root's ID depends on every byte below it, and one root names a whole snapshot.

![Two snapshots of a small tree drawn as one graph of objects, each labelled with the first eight hex digits of its SHA-256 ID. Snapshot 1 has a root, a README.md, a src directory, and the files main.c and util.c. Snapshot 2 edits util.c: the new util.c, the new src directory that lists it, and the new root are shaded as new objects. README.md and main.c have the same IDs in both snapshots and are drawn once, with arrows from both versions.](assets/merkle.svg)

Step through the edit of `util.c`: its new ID changes the bytes of `src/`, which changes the root. Three new objects, one per level (the [update path](../merkle-trees/index.md#update-path)); `README.md` and `main.c` are reused, and snapshot 1 stays whole.

<a id="root-authenticates"></a>
**One root authenticates a snapshot:** two snapshots with the same root ID are equal unless the trees contain a collision of $H$, since the first place where they differ would be two different byte strings with one ID ([Merkle Trees](../merkle-trees/index.md#root-authenticates); Merkle, 1987).

### Cost

Sizes: an object of $n$ bytes, a store of $N$ objects with a [hash table](../hash-tables-and-universal-hashing/index.md) from ID to location, a tree of fanout $k$ and depth $h$, and a snapshot of $M$ objects holding $S$ bytes.

| Operation | Time | Extra space | Case |
| --- | --- | --- | --- |
| Hash $n$ bytes | $O(n)$ | $O(1)$ for SHA-256; $O(\log n)$ for BLAKE3, at most 54 chaining values | worst |
| $\operatorname{put}$ | $O(n)$ | $O(n)$ if new, else none | expected |
| $\operatorname{get}$ and verify | $O(n)$ | $O(n)$ for the bytes | expected |
| Update one file in a tree | $O(n + hk)$ | $h + 1$ new objects, $O(n + hk)$ bytes | worst |
| Verify a snapshot | $O(S)$, with $M$ lookups | $O(hk)$ for the walk | worst |

A [B-tree](../b-trees/index.md) index, as in an SQLite table keyed by ID, makes each lookup $O(\log N)$ worst case.

Measured on an Apple M3 Max (macOS 26.4.1) by `tools/figures/content-addressing-cost.py` (Python 3.14.3, `hashlib` SHA-256 from OpenSSL 3.6.3): 100,000 objects of 1 KiB, 90,000 distinct, in a dict, and a tree of fanout 16 and depth 3 with 4,096 files. Fastest CPU time of three runs, and the growth of peak resident memory (`ru_maxrss`) during the operation:

| Operation | Operations | CPU per operation | Peak RAM added |
| --- | --- | --- | --- |
| SHA-256 of 1 KiB | 100,000 | 1.20 µs | 8.8 MB |
| put 1 KiB, dict index | 100,000 | 1.26 µs | 18.5 MB |
| get and verify 1 KiB, dict index | 100,000 | 1.20 µs | 0.0 MB |
| Merkle update: one file and its path | 1,000 | 12.40 µs | 3.9 MB |

In memory, hashing is nearly all the work; one thread hashes about 2 GB/s with SHA-256 and 1.5 GB/s with BLAKE3 (`content-addressing-stats.py --speed`). On disk, uncached reads and durable writes dominate: a 4 KiB write plus `F_FULLFSYNC` took a median of 4,847 µs, about 4,000 hashes of 1 KiB.

### In LayerFS

LayerFS (from its concepts guide and its CAS, CDC and delta encoding handbook) names every canonical object $c$ by a 32-byte

$$
\text{ObjectId}(c) = \operatorname{BLAKE3}\big(t \,\Vert\, \operatorname{canon}(c)\big)
$$

where $t$ is the fixed tag `layerfs/object/v2` followed by a zero byte.

- **Canonical bytes, not file bytes.** $\operatorname{canon}(c)$ is a framed envelope (magic, kind, lengths, value). A chunked file's root names its mapping structure, so identical file bytes built along different histories can have different roots.
- **Identity is not representation.** Compression, a delta against a base object and the pack an object lives in do not change its ID; decoding must rebuild canonical bytes that authenticate against it.
- **Insert, read, never update.** Inserts deduplicate, reads authenticate, bytes are never updated in place, and forking a branch reuses roots without copying payload.
- **An equal ID is checked.** When an inserted ID is already present, storage compares the canonical bytes exactly; a mismatch is a collision error, never reuse.

### References

1. National Institute of Standards and Technology. *Secure Hash Standard (SHS)*. FIPS PUB 180-4, August 2015. [doi:10.6028/NIST.FIPS.180-4](https://doi.org/10.6028/NIST.FIPS.180-4)
2. Jack O'Connor, Jean-Philippe Aumasson, Samuel Neves and Zooko Wilcox-O'Hearn. *BLAKE3: one function, fast everywhere*. Specification, 2020. [github.com/BLAKE3-team/BLAKE3-specs](https://github.com/BLAKE3-team/BLAKE3-specs/blob/master/blake3.pdf)
3. Ralph C. Merkle. "A Digital Signature Based on a Conventional Encryption Function." *Advances in Cryptology: CRYPTO '87*, Lecture Notes in Computer Science, Springer, 1988, pp. 369–378. [doi:10.1007/3-540-48184-2_32](https://doi.org/10.1007/3-540-48184-2_32)
4. Sean Quinlan and Sean Dorward. "Venti: A New Approach to Archival Storage." *Conference on File and Storage Technologies (FAST 2002)*, USENIX. An early store whose blocks are addressed by their SHA-1 fingerprints. [usenix.org](https://www.usenix.org/legacy/publications/library/proceedings/fast02/quinlan/quinlan_html/index.html)
5. Marc Stevens, Elie Bursztein, Pierre Karpman, Ange Albertini and Yarik Markov. "The First Collision for Full SHA-1." *Advances in Cryptology: CRYPTO 2017*, Lecture Notes in Computer Science, Springer, pp. 570–596. [doi:10.1007/978-3-319-63688-7_19](https://doi.org/10.1007/978-3-319-63688-7_19)

### Where it is used

- [Content-Defined Chunking](../content-defined-chunking/index.md): the chunks a file is cut into are content-addressed objects, so a chunk that two files or two versions share is stored once.
- [Delta Encoding](../delta-encoding/index.md): a delta changes how an object is stored, never its ID; the reconstructed bytes are checked against the ID on read.
- Canonical Identity and Physical Representation in LayerFS (planned): the ObjectId, the canonical envelope and the split between identity and stored form.
- CAS, CDC and Delta Encoding Together in LayerFS (planned): exact reuse on insert, with the byte comparison when an ID is already present.
<!-- recovered:end -->

## Items to Recheck

- Written by an agent; the author has not reviewed this version yet.
- The measured Cost numbers are one run of `content-addressing-cost.py` and `content-addressing-stats.py --speed` on one machine (23 November 2026); rerun them before relying on them.
- Shortened after an educational review: the hash properties, the birthday bound and the SHA-256/BLAKE3 table now live in Cryptographic Hash Functions, the Merkle argument in Merkle Trees.
- The "Where it is used" bullets for the two sibling notes were written before those notes were final; check they still match.
- The LayerFS section is summarized from the handbook (sections 2 and 4) and the concepts guide; recheck it when the planned LayerFS pages are written.

## Used in / Applications

- [Content-Defined Chunking](../content-defined-chunking/index.md)
- [Delta Encoding](../delta-encoding/index.md)
