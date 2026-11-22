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

A hash table keeps keys in $m$ buckets. A hash function $h$ sends each key to a bucket, and the keys that share a bucket form a short list, its chain. To find a key, compute its bucket and read only that chain. If the keys spread evenly, each chain holds about $n/m$ keys, and a lookup costs a constant.

Two things can go wrong, and the picture shows both fixes. Keys can pile up in one bucket: for any fixed $h$ with more than $(n-1)\,m$ possible keys, some bucket receives at least $n$ of them (pigeonhole), and a set of those $n$ keys lands all together. So $h$ is drawn at random, from a small family in which two keys rarely collide. And the table fills up: so it doubles when it is full, and moves every key. That move is expensive, but it is rare enough that it costs a constant per insert on average.

Press Play to insert sixteen keys, all multiples of 8, into a table that starts with one bucket. Each resize draws a new random hash function and moves every key. Then choose $x \bmod m$: every key has the same low three bits, so a fixed hash function piles them into one or two buckets.

![A hash table with chaining after all sixteen keys are in. The formula reads h(x) = ((64x + 48) mod 131) mod 16, and the last key, 64, has gone to bucket 3 since (64 · 64 + 48) mod 131 = 83 and 83 mod 16 = 3. The sixteen buckets hold chains of lengths 1, 0, 1, 2, 1, 0, 1, 3, 1, 0, 0, 3, 1, 0, 0, 2. Below, n / m = 16 / 16, α = 1.00, the longest chain has 3 keys, and the work per insert is 3.81.](assets/chaining.svg)

| Hash | Longest chain, 8 keys | 16 keys | Work |
| --- | ---: | ---: | ---: |
| Random $(a, b)$ | 2 | 3 | 61 |
| $x \bmod m$ | 8 | 8 | 61 |

The *Work* column is for all 16 inserts. Work counts one unit for each insert, each bucket allocated and each key moved. It is the same for both hash functions, $16 + 45$, because resizing does not depend on where keys land; what differs is the length of the chains a lookup has to scan.

### What it is

Keys come from a universe $U = \{0, 1, \dots, u - 1\}$. A **hash table with chaining** has buckets $T[0], \dots, T[m-1]$ and a **hash function** $h : U \to \{0, \dots, m - 1\}$; bucket $T[i]$ holds the list (chain) of stored keys $x$ with $h(x) = i$. Lookup, insert and delete of $x$ scan the chain $T[h(x)]$, then link or unlink $x$ there. With $n$ stored keys, the **load factor** is the average chain length,

$$
\alpha = \frac{n}{m}.
$$

A family $\mathcal{H}$ of functions $U \to \{0, \dots, m - 1\}$ is **universal** (Carter and Wegman 1979) when two different keys collide with probability at most $1/m$, as they would under a completely random function:

$$
\Pr_{h \in \mathcal{H}}\big[h(x) = h(y)\big] \;\le\; \frac{1}{m} \qquad \text{for all } x \ne y \text{ in } U.
$$

The family of the picture: take a prime $p \ge u$, so that every key is a residue mod $p$, and for $1 \le a \le p - 1$ and $0 \le b \le p - 1$ let

$$
h_{a,b}(x) = \big((a x + b) \bmod p\big) \bmod m .
$$

Drawing $h_{a,b}$ means drawing two numbers below $p$; computing it costs a multiplication, an addition and two remainders.

### What holds

> <a id="universal-family"></a>
> **Universal family:** for a prime $p$, keys in $\{0, \dots, p - 1\}$ and any $m \ge 1$, the family $\mathcal{H}_{p,m} = \{ h_{a,b} : 1 \le a \le p - 1,\ 0 \le b \le p - 1 \}$ is universal:
>
> $$
> \Pr_{a,b}\big[h_{a,b}(x) = h_{a,b}(y)\big] \;\le\; \frac{1}{m} \qquad (x \ne y).
> $$

**Why.** Because $p$ is prime, the map $(a, b) \mapsto (r, s) = \big((ax + b) \bmod p,\ (ay + b) \bmod p\big)$ is a bijection onto the pairs of different residues, so $(r, s)$ is a uniformly random pair with $r \ne s$, and for each $r$ at most $(p-1)/m$ of the possible $s$ share its class mod $m$ (Cormen et al., Section 11.3.3). The bound is nearly tight: for $p = 13$ and $m = 4$, the worst of the 78 pairs of keys collides under 30 of the 156 functions, $0.19 \le 1/4$.

> <a id="expected-lookup"></a>
> **Expected lookup:** let $h$ be drawn uniformly from a universal family, and let a table with chaining hold a set $S$ of $n$ keys in $m$ buckets, $\alpha = n/m$. For any key $x$, the chain $T[h(x)]$ has expected length
>
> $$
> \mathbb{E}\big[\,|T[h(x)]|\,\big] \;\le\; \begin{cases} \alpha & x \notin S, \\ 1 + \alpha & x \in S. \end{cases}
> $$
>
> So lookup, insert and delete take $O(1 + \alpha)$ expected time, for every set $S$ and every $x$.

**Why.** Each of the other stored keys lands in the bucket of $x$ with probability at most $1/m$, and expected counts add even when the events are dependent; a stored $x$ adds one for itself (Cormen et al., Section 11.3). The expectation is over the choice of $h$ alone, so it holds for any keys chosen without knowledge of $h$.

The doubling rule keeps $\alpha$ bounded while $n$ grows: start with $m = 1$; before inserting a new key into a table with $n = m$, allocate $2m$ empty buckets, draw a new hash function and move every key. Then $\alpha \le 1$ always, and $m \le 2n$ once $n \ge 1$. Count **work** as in the picture: 1 per insert, 1 per bucket allocated, 1 per key moved.

> <a id="amortized-resize"></a>
> **Amortized resize:** under the doubling rule, any $N \ge 1$ inserts into an empty table do total work less than $7N$. So an insert costs $O(1)$ amortized, although a single insert that triggers a resize costs $\Theta(n)$.

**Why.** Resizes come at $n = 1, 2, 4, 8, \dots$, and resize $j$ costs $2^j + 2^{j-1}$, so their costs form a geometric series that sums to less than $6N$; the inserts add $N$ (Cormen et al., Section 17.4). In the picture below the doubling staircase stays under the line $7n$, while growing by a fixed 4 buckets moves every key every 4 inserts and costs $\Theta(N^2)$.

![Total work of n inserts, for n from 0 to 64. The doubling rule climbs in steps at n = 2, 3, 5, 9, 17 and 33, where it resizes, and stays under the dashed line 7n, ending at 253. Growing by 4 buckets each time climbs in a parabola of steps and ends at 1,120.](assets/resize.svg)

### Open addressing and linear probing

**Open addressing** keeps the keys in the buckets themselves, one key per bucket, so $n \le m$. **Linear probing** looks for $x$ in buckets $h(x), h(x) + 1, h(x) + 2, \dots$ (mod $m$) until it finds $x$ or an empty bucket; an insert puts $x$ in that empty bucket. It has no pointers, and the probes read neighbouring memory, so it is often faster than chaining in practice, but runs of full buckets grow together and lookups slow down sharply as $\alpha$ nears 1.

<a id="linear-probing"></a>
**Linear probing bound:** for a hash function whose values are independent and uniform, with $n = \alpha m$ keys and $m \to \infty$, the expected number of buckets probed is

$$
\approx \frac12\Big(1 + \frac{1}{1 - \alpha}\Big) \text{ for a key that is found}, \qquad \approx \frac12\Big(1 + \frac{1}{(1 - \alpha)^2}\Big) \text{ for a key that is not.}
$$

Knuth derived these in 1963, in the first analysis of linear probing; they are proved in *The Art of Computer Programming*, Volume 3, Section 6.4. A universal family is not enough for them: Pagh, Pagh and Ružić (2009) show that with some pairwise independent families linear probing takes $\Theta(\log n)$ expected time per operation, and that 5-wise independent families give $O(1)$ expected time when $\alpha$ is bounded away from 1. Deleting a key needs care, because emptying its bucket would cut the runs that pass through it; the usual fixes move later keys of the run back or leave a marker.

![Keys or buckets examined per lookup against the load factor α from 0 to 1. The two chaining bounds are straight lines, 1 + α for a key that is found and α for a key that is not. The two linear probing curves start at 1 and turn sharply upwards: the one for a missing key passes 12 near α = 0.8, the one for a found key near α = 0.95.](assets/probes.svg)

Measured, with $m = 2^{14}$ buckets, random distinct keys below $p = 2^{31} - 1$, and $h$ from $\mathcal{H}_{p,m}$, averaged over 5 draws of $(a, b)$ and 20,000 absent keys each. Chaining counts the keys compared (a new key is put at the end of its chain here, so a found key's count is its position); linear probing counts the buckets probed, the last empty one included.

| $\alpha$ | Chaining, miss | Chaining, hit | Linear probing, miss | Knuth | Linear probing, hit | Knuth |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 0.25 | 0.251 | 1.124 | 1.39 | 1.39 | 1.17 | 1.17 |
| 0.5 | 0.505 | 1.250 | 2.53 | 2.50 | 1.50 | 1.50 |
| 0.75 | 0.752 | 1.377 | 8.39 | 8.50 | 2.47 | 2.50 |
| 0.9 | 0.899 | 1.450 | 47.40 | 50.50 | 5.26 | 5.50 |

Chaining stays under its bounds $\alpha$ and $1 + \alpha$; a found key sits on average halfway along its chain, so its count is near $1 + \alpha/2$. Linear probing matches Knuth's formulas on these random keys, and at $\alpha = 0.9$ a miss probes about 50 buckets where chaining compares fewer than one key.

### Time and space

Sizes: $n$ stored keys, $m$ buckets, $\alpha = n/m$; keys and hash values fit in a machine word.

| Operation | Chaining, universal $h$ | Linear probing, random $h$ | Balanced search tree |
| --- | --- | --- | --- |
| Lookup, delete, insert with duplicate check | $O(1 + \alpha)$ expected; $O(n)$ worst | $\approx \frac12\big(1 + (1-\alpha)^{-2}\big)$ probes for a miss, $\approx \frac12\big(1 + (1-\alpha)^{-1}\big)$ for a hit, expected | $O(\log n)$ worst |
| Insert, resizes included (doubling) | $O(1)$ amortized, plus the search | $O(1)$ amortized, plus the search | — |
| One resize to $2m$ buckets | $O(n + m)$ worst | $O(n + m)$ worst | — |
| Keys in sorted order | $O(n \log n)$: sort first | $O(n \log n)$ | $O(n)$ |
| Space | $O(n + m)$: buckets and one link per key | $O(m)$, $m > n$ | $O(n)$ |
| Hash function $h_{a,b}$ | $O(1)$ time, $O(1)$ space ($a$, $b$, $p$, $m$) | | |

A hash table wins on lookups by key; a search tree wins when order matters, and its bound is a worst case rather than an expectation.

### Remarks

**Shrinking.** If deletions should also give space back, halve the table when $\alpha$ falls below $1/4$, not $1/2$. With the gap between the two thresholds, a resize leaves $\alpha = 1/2$, so at least $m/4$ operations come before the next one, and inserts and deletes together stay $O(1)$ amortized (Cormen et al., Section 17.4).

**Keys that are not numbers.** A string or a record is first turned into a residue mod $p$, for example by a [polynomial hash](../rolling-hashes/index.md#collision-bound), whose collision probability for two different keys of length $w$ is at most $(w - 1)/p$; the two collision probabilities then add.

### References

- J. Lawrence Carter and Mark N. Wegman. Universal Classes of Hash Functions. *Journal of Computer and System Sciences* 18(2), pages 143–154, 1979. [doi:10.1016/0022-0000(79)90044-8](https://doi.org/10.1016/0022-0000(79)90044-8).
- Thomas H. Cormen, Charles E. Leiserson, Ronald L. Rivest and Clifford Stein. *Introduction to Algorithms*, 3rd edition. MIT Press, 2009. Section 11.2 (chaining), Section 11.3.3 (universal hashing and the family $((ak + b) \bmod p) \bmod m$), Section 11.4 (open addressing), Section 17.4 (dynamic tables).
- Donald E. Knuth. Notes on "Open" Addressing. Unpublished memorandum, 1963. [Scanned copy (PDF)](https://www.cs.auckland.ac.nz/~mcw/Teaching/refs/hashing/knuth-OALP.pdf). The analysis is in *The Art of Computer Programming*, Volume 3: Sorting and Searching, 2nd edition, Addison-Wesley, 1998, Section 6.4.
- Anna Pagh, Rasmus Pagh and Milan Ružić. Linear Probing with Constant Independence. *SIAM Journal on Computing* 39(3), pages 1107–1120, 2009. [doi:10.1137/070702278](https://doi.org/10.1137/070702278), [arXiv:cs/0612055](https://arxiv.org/abs/cs/0612055).

### Where it is used

- [Content Addressing, Cost](../content-addressing/index.md#cost): a hash index from ID to location makes `put` and `get` one expected $O(1)$ lookup each, by [the expected lookup](#expected-lookup).
- [Content-Defined Chunking, Cost](../content-defined-chunking/index.md#cost): the dedup lookup of each chunk in a hash index takes $O(1)$ expected time.
- [Delta Encoding, Finding a short delta](../delta-encoding/index.md#finding-a-short-delta): the practical encoder indexes the base's blocks in a hash table and looks up the target's blocks in it.
<!-- recovered:end -->

## Items to Recheck

- Written by an agent; the author has not reviewed this version yet.
- Section numbers in Cormen et al. are for the 3rd edition and were not checked against the book; the 4th edition (2022) renumbers chapters.
- Knuth's 1963 memo is linked through a third-party scan (cs.auckland.ac.nz); the Section 6.4 location in TAOCP Volume 3 was not checked against the book.
- The measured table and the numbers in the picture come from `tools/figures/hash-tables-and-universal-hashing.py`; rerun it if the keys, the draws or the parameters change.

## Used in / Applications

- [Content Addressing](../content-addressing/index.md)
- [Content-Defined Chunking](../content-defined-chunking/index.md)
- [Delta Encoding](../delta-encoding/index.md)
