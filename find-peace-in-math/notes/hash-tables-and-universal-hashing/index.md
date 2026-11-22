---
id: "note-hash-tables-and-universal-hashing"
type: "note"
title: "Hash Tables and Universal Hashing"
primary_topic: "hashing"
status: "draft"
origin: "new"
tags: []
---

# Hash Tables and Universal Hashing

> How to store n keys so that a lookup takes constant expected time, whatever the keys are.

## Writing

<!-- recovered:start -->
### The idea

A hash table keeps keys in $m$ buckets. A hash function $h$ sends each key to a bucket, and the keys that share a bucket form a short list, its chain. To find a key, compute its bucket and read only that chain. If the keys spread evenly, each chain holds about $n/m$ keys and a lookup costs a constant.

Two things can go wrong. Keys can pile up: for any fixed $h$, some set of keys all lands in one bucket. So $h$ is drawn at random from a small family in which two keys rarely collide. And the table fills up: so it doubles when full and moves every key, which is expensive but rare.

Press Play to insert sixteen keys, all multiples of 8, into a table that starts with one bucket. Then switch the hash to $x \bmod m$: these keys share their low three bits, so a fixed hash piles them into one or two chains of 8.

![A hash table with chaining after all sixteen keys are in. The formula reads h(x) = ((64x + 48) mod 131) mod 16, and the last key, 64, has gone to bucket 3 since (64 · 64 + 48) mod 131 = 83 and 83 mod 16 = 3. The sixteen buckets hold chains of lengths 1, 0, 1, 2, 1, 0, 1, 3, 1, 0, 0, 3, 1, 0, 0, 2. Below, n / m = 16 / 16, α = 1.00, the longest chain has 3 keys, and the total work is 61.](assets/chaining.svg)

The last step inserts 64 with $h(x) = ((64x + 48) \bmod 131) \bmod 16$: $(64 \cdot 64 + 48) \bmod 131 = 83$, and $83 \bmod 16 = 3$, so 64 joins the chain of bucket 3. At the end the longest chain has 3 keys with the random hash and 8 with $x \bmod m$; the work, 61 units, is the same for both, since resizing does not depend on where keys land.

### Universal hashing

The **load factor** $\alpha = n/m$ is the average chain length. A family of hash functions is **universal** (Carter and Wegman 1979) when two different keys land in the same bucket with probability at most $1/m$ over the choice of $h$, as they would under a completely random function. The family of the picture: take a prime $p$ larger than every key and draw $1 \le a < p$ and $0 \le b < p$; then

$$
h_{a,b}(x) = \big((a x + b) \bmod p\big) \bmod m .
$$

<a id="universal-family"></a>
**Universal family:** for any $m$, the functions $h_{a,b}$ form a universal family. Because $p$ is prime, $ax + b$ and $ay + b$ are a uniformly random pair of different numbers mod $p$, and the final $\bmod\ m$ puts at most a $1/m$ share of such pairs together (Cormen et al., Section 11.3.3).

<a id="expected-lookup"></a>
**Expected lookup:** with $h$ drawn from a universal family, a lookup, insert or delete takes $O(1 + \alpha)$ expected time, whatever the $n$ stored keys are. Each other key lands in the bucket of $x$ with probability at most $1/m$, so the chain of $x$ holds $\alpha$ others on average; in the picture, 16 keys in 16 buckets give chains of 1 on average, 3 at most.

The guarantee needs keys chosen without knowledge of $h$: someone who can see which keys collide can learn $h$ and pick colliding keys.

### Growing the table

The **doubling rule**: before inserting into a table with $n = m$, allocate $2m$ buckets and move every key, so $\alpha \le 1$ and $m \le 2n$. Count work as in the picture: one unit per insert, per bucket allocated and per key moved. The animation draws a new $(a, b)$ at each resize; keeping the old pair would do as well, since only $m$ changes.

<a id="amortized-resize"></a>
**Amortized resize:** under the doubling rule, $N$ inserts into an empty table cost less than $7N$ units, so $O(1)$ per insert amortized, though one insert that triggers a resize costs $\Theta(n)$. The resizes come when the table holds $1, 2, 4, 8, \dots$ keys, so their costs form a geometric series below $6N$ (Cormen et al., Section 17.4).

![Total work of n inserts, for n from 0 to 64. The doubling rule climbs in steps where the table holds 1, 2, 4, 8, 16 and 32 keys and resizes, and stays under the dashed line 7n, ending at 253. Growing by 4 buckets each time climbs in a parabola of steps and ends at 1,120.](assets/resize.svg)

Growing by a fixed number of buckets instead moves every key every few inserts, and $N$ inserts cost $\Theta(N^2)$.

### Open addressing

**Linear probing** keeps one key per bucket: look in $h(x), h(x) + 1, h(x) + 2, \dots$ until you find $x$ or an empty bucket. It has no pointers and reads neighbouring memory, so it is often faster than chaining, but runs of full buckets merge and lookups blow up as $\alpha$ nears 1. For a random hash function a lookup probes about $\frac12\big(1 + 1/(1-\alpha)^2\big)$ buckets for a missing key (Knuth, *The Art of Computer Programming*, Volume 3, Section 6.4); a universal family is not enough for constant time, but 5-wise independence is (Pagh, Pagh and Ružić 2009).

![Keys or buckets examined per lookup against the load factor α from 0 to 1. The two chaining bounds are straight lines, 1 + α for a key that is found and α for a key that is not. The two linear probing curves start at 1 and turn sharply upwards: the one for a missing key passes 12 near α = 0.8, the one for a found key near α = 0.95.](assets/probes.svg)

### Time and space

Sizes: $n$ stored keys, $m$ buckets, $\alpha = n/m$; keys fit in a machine word, and computing $h_{a,b}$ takes $O(1)$ time and space.

| Operation | Chaining, universal $h$ | Linear probing, random $h$ | Balanced search tree |
| --- | --- | --- | --- |
| Lookup, delete | $O(1 + \alpha)$ expected; $O(n)$ worst | $O(1/(1-\alpha)^2)$ expected; $O(n)$ worst | $O(\log n)$ worst |
| Insert, with doubling | $O(1)$ amortized expected; $O(n)$ worst for one insert | the same, for $\alpha$ kept below a constant $< 1$ | $O(\log n)$ worst |
| Resize to $2m$ buckets | $O(n + m)$ worst | $O(n + m)$ worst | — |
| All keys in order | $O(m + n \log n)$ | $O(m + n \log n)$ | $O(n)$ |
| Space | $O(n + m)$ | $O(m)$, $m > n$ | $O(n)$ |

A hash table wins on lookups by key; a search tree wins when order matters, and its bounds hold in the worst case rather than in expectation.

<a id="string-keys"></a>
**String keys:** they are first turned into numbers, for example by a [polynomial hash](../rolling-hashes/index.md#collision-bound), whose own small collision chance then adds to that of $h_{a,b}$.

### References

- J. Lawrence Carter and Mark N. Wegman. Universal Classes of Hash Functions. *Journal of Computer and System Sciences* 18(2), pages 143–154, 1979. [doi:10.1016/0022-0000(79)90044-8](https://doi.org/10.1016/0022-0000(79)90044-8).
- Thomas H. Cormen, Charles E. Leiserson, Ronald L. Rivest and Clifford Stein. *Introduction to Algorithms*, 3rd edition. MIT Press, 2009. Sections 11.2–11.4 (chaining, universal hashing, open addressing) and 17.4 (dynamic tables).
- Donald E. Knuth. *The Art of Computer Programming*, Volume 3: Sorting and Searching, 2nd edition. Addison-Wesley, 1998. Section 6.4; first analysed in his 1963 memo Notes on "Open" Addressing, [scanned copy (PDF)](https://www.cs.auckland.ac.nz/~mcw/Teaching/refs/hashing/knuth-OALP.pdf).
- Anna Pagh, Rasmus Pagh and Milan Ružić. Linear Probing with Constant Independence. *SIAM Journal on Computing* 39(3), pages 1107–1120, 2009. [doi:10.1137/070702278](https://doi.org/10.1137/070702278).

### Where it is used

- [Content Addressing, Cost](../content-addressing/index.md#cost): a hash index from ID to location makes `put` and `get` one expected $O(1)$ lookup each, by [the expected lookup](#expected-lookup).
- [Content-Defined Chunking, Cost](../content-defined-chunking/index.md#cost): the dedup lookup of each chunk in a hash index takes $O(1)$ expected time.
- [Delta Encoding, Finding a short delta](../delta-encoding/index.md#finding-a-short-delta): the practical encoder indexes the base's blocks in a hash table and looks up the target's blocks in it.
<!-- recovered:end -->

## Items to Recheck

- Written by an agent; the author has not reviewed this version yet.
- Section numbers in Cormen et al. are for the 3rd edition and were not checked against the book; the 4th edition (2022) renumbers chapters.
- Knuth's 1963 memo is linked through a third-party scan (cs.auckland.ac.nz); the Section 6.4 location in TAOCP Volume 3 was not checked against the book.
- The numbers in the picture and the figures come from `tools/figures/hash-tables-and-universal-hashing.py`, which also prints a measured table of chaining and linear probing against Knuth's formulas (cut from the page for length).

## Used in / Applications

- [Content Addressing](../content-addressing/index.md)
- [Content-Defined Chunking](../content-defined-chunking/index.md)
- [Delta Encoding](../delta-encoding/index.md)
