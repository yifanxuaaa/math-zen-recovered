---
id: "note-bloom-filters"
type: "note"
title: "Bloom Filters"
primary_topic: "probability"
status: "draft"
origin: "new"
tags: []
---

# Bloom Filters

> A row of bits that answers "is this key in the set?" with "no" or "maybe", in far less space than the keys.

## Prerequisites

None beyond basic probability and hashing.

## Writing

<!-- recovered:start -->
### The idea

A store that keeps millions of objects on disk is asked again and again whether it already has one. Most of the time the answer is no, and a disk read to find that out is wasted. A **Bloom filter** keeps, in memory, a row of $m$ bits and $k$ hash functions. To insert a key, set the $k$ bits it hashes to. To look a key up, read its $k$ bits: if one of them is 0, the key was never inserted; if all are 1, it may have been, and only then is the disk read.

A "no" is always right, because bits are only ever set. A "maybe" can be wrong: other keys may have set all $k$ bits of a key that was never inserted. That is a **false positive**, and its rate is the price of the small size. With 10 bits per key and 7 hash functions, fewer than 1 in 100 lookups of absent keys get a wrong "maybe".

The picture inserts six fruit names into 32 bits and then looks up five names. Step through it and watch "olive", which was never inserted, find its three bits already set by others. Try $k = 1$ and $k = 6$: with one hash function few bits are set but one bit is weak evidence; with six, each name is checked more thoroughly but the row fills up.

![A Bloom filter of 32 bits in two rows, after apple, pear, plum, fig, kiwi and lime were inserted with k = 3. Sixteen bits are 1, shaded green. The name "olive", which was never inserted, is looked up: lines go from it to bits 4, 14 and 17, and all three are 1, so the answer is "maybe", a false positive.](assets/filter.svg)

### What it is

Let $U$ be a universe of keys and $h_1, \dots, h_k : U \to \{0, \dots, m-1\}$ hash functions. A Bloom filter for a set $S \subseteq U$ of $n$ keys is the bit array $B[0..m-1]$ with

$$
B[j] = 1 \iff j = h_i(x) \text{ for some } x \in S,\ 1 \le i \le k .
$$

It is built by starting from all zeros and **inserting** each key $x$: set $B[h_i(x)] = 1$ for $i = 1, \dots, k$. A **lookup** of $y$ answers

$$
\text{maybe} \iff B[h_1(y)] = \dots = B[h_k(y)] = 1, \qquad \text{no otherwise.}
$$

For $y \notin S$, "maybe" is a false positive. The **false-positive rate** is the probability of that answer for a fixed $y \notin S$, over the choice of the hash functions. The three facts that make the filter useful:

- [no false negatives](#no-false-negatives): every inserted key gets "maybe";
- [the false-positive rate](#false-positive-rate) is about $\big(1 - e^{-kn/m}\big)^k$;
- [the best $k$](#optimal-k) is $(m/n) \ln 2$, and then a target rate $\varepsilon$ needs $\log_2(1/\varepsilon)/\ln 2 \approx 1.44 \log_2(1/\varepsilon)$ bits per key.

### "No" is always right

> <a id="no-false-negatives"></a>
> **No false negatives:** after the keys of $S$ are inserted, in any order and with any other keys as well, a lookup of any $x \in S$ answers "maybe".

**Why.** Inserting $x$ set its $k$ bits to 1, and nothing ever sets a bit back to 0, as the picture shows: bits only turn green. The same fact is why a key cannot be deleted by clearing its bits, since another key may share them.

### How often "maybe" is wrong

The rate depends on how the hash functions spread the keys, so it needs a model of them.

**Uniform hashing.** The $k(n+1)$ values $h_i(x)$ for $x \in S \cup \{y\}$ and $1 \le i \le k$ are independent and uniform on $\{0, \dots, m-1\}$. This is more than a [universal family](../hash-tables-and-universal-hashing/index.md#universal-family) promises, which bounds only the collision probability of pairs of keys. Good hash functions behave like this on keys that do not depend on them; the tables below test it with SHA-512.

![The false-positive rate against bits per key b = m/n, from 0 to 20, on a log scale from 1 down to one in a million. One curve for each of k = 1, 2, 4 and 8: each falls as b grows, and k = 1 falls slowest. A dashed rust curve below all of them is the rate with the best k for each b, 0.6185 to the power b.](assets/rate.svg)

> <a id="false-positive-rate"></a>
> **False-positive rate:** under uniform hashing, a bit is still 0 after $n$ insertions with probability $(1 - 1/m)^{kn} \approx e^{-kn/m}$, and for $y \notin S$
>
> $$
> \Pr[\text{maybe}] \approx \big(1 - e^{-kn/m}\big)^k .
> $$
>
> The formula is a lower bound, strict for $k \ge 2$, and the error vanishes as $m$ grows with $kn/m$ fixed.

**Why.** Each of the $kn$ hash values misses a given bit with probability $1 - 1/m$, so a share of about $1 - e^{-kn/m}$ of the bits is set, and an absent key gets "maybe" when all $k$ of its bits land in that share. The formula treats those $k$ events as independent, which they are not: they all depend on how many bits happen to be set, and by [Jensen's inequality](../jensens-inequality/index.md) averaging over that number can only raise the rate (Bose et al. 2008; Christensen, Roginsky and Jimeno 2010 give the exact rate).

The formula is Bloom's (1970). For filters of thousands of bits or more the gap is far below the noise of any measurement, as the first table below shows; for tiny filters it is visible, as the second shows.

### The best number of hash functions

![The false-positive rate for 10 bits per key against the number of hash functions k from 0 to 16, on a log scale. The curve falls, reaches its lowest point near k = 7, and rises again. A dashed rust line marks k* = 10 ln 2 = 6.93, and the dot at k = 7 is labelled 0.819 %.](assets/k.svg)

More hash functions check more bits per lookup but also set more bits per key. With $m/n$ fixed, the rate first falls and then rises with $k$.

> <a id="optimal-k"></a>
> **Best $k$:** for fixed $m$ and $n$, the rate $\big(1 - e^{-kn/m}\big)^k$ is smallest at
>
> $$
> k^* = \frac{m}{n} \ln 2,
> $$
>
> where half the bits are 0 and the rate is $2^{-k^*} \approx 0.6185^{m/n}$. A target rate $\varepsilon$ therefore needs
>
> $$
> \frac{m}{n} = \frac{\log_2(1/\varepsilon)}{\ln 2} \approx 1.44 \log_2\frac{1}{\varepsilon} \text{ bits per key}, \qquad k^* = \log_2\frac{1}{\varepsilon} .
> $$

**Why.** Writing the rate in terms of the share $q = e^{-kn/m}$ of 0 bits gives $\ln(\text{rate}) = -\frac{m}{n} \ln q \,\ln(1 - q)$, which is symmetric under $q \leftrightarrow 1 - q$ and smallest at $q = 1/2$: the curve in the picture bottoms out where half the bits are set (Broder and Mitzenmacher 2004, section 2.1). In practice $k$ is an integer, and the best one is $\lfloor k^* \rfloor$ or $\lceil k^* \rceil$.

Each halving of the error costs a fixed $1/\ln 2 \approx 1.44$ bits per key, whatever the keys are: a filter of 32-byte object IDs at 1 % uses about 9.6 bits per object instead of 256.

### Formula against real filters

Each row builds a filter of $n = 100{,}000$ keys (`key-0`, `key-1`, …) with $m = bn$ bits and $k = \operatorname{round}(b \ln 2)$, taking the $k$ positions of a key from the first $k$ 32-bit words of its SHA-512 digest modulo $m$. It then looks up 1,000,000 keys that were never inserted (`absent-0`, …). The column $(\text{bits set}/m)^k$ is the rate of this particular filter: an absent key needs each of its $k$ independent positions to land on a set bit.

| Bits per key $b$ | $k$ | Formula $(1 - e^{-k/b})^k$ | $(\text{bits set}/m)^k$ | Simulated | False positives |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 4 | 3 | 14.6892 % | 14.6780 % | 14.6691 % | 146,691 of 1,000,000 |
| 6 | 4 | 5.6057 % | 5.5933 % | 5.6294 % | 56,294 of 1,000,000 |
| 8 | 6 | 2.1577 % | 2.1436 % | 2.1520 % | 21,520 of 1,000,000 |
| 10 | 7 | 0.8194 % | 0.8185 % | 0.8210 % | 8,210 of 1,000,000 |
| 12 | 8 | 0.3142 % | 0.3127 % | 0.3059 % | 3,059 of 1,000,000 |
| 16 | 11 | 0.0459 % | 0.0459 % | 0.0436 % | 436 of 1,000,000 |

The simulated rates agree with the formula within about two standard errors of a million lookups (for the row of 10 bits one standard error is $0.009$ percentage points). For tiny filters the gap between the formula and the true rate shows. The exact rate under uniform hashing, $\mathbb{E}[(X/m)^k]$, is computed from the exact law of $X$, the number of bins hit by $kn$ balls thrown into $m$ bins:

| $m$ | $n$ | $k$ | Formula $(1 - e^{-kn/m})^k$ | $(1 - (1 - 1/m)^{kn})^k$ | Exact $\mathbb{E}[(X/m)^k]$ |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 32 | 6 | 3 | 7.963 % | 8.249 % | 8.502 % |
| 32 | 6 | 6 | 9.488 % | 9.985 % | 11.024 % |
| 64 | 8 | 5 | 2.168 % | 2.230 % | 2.342 % |
| 256 | 32 | 6 | 2.158 % | 2.175 % | 2.212 % |
| 1024 | 128 | 6 | 2.158 % | 2.162 % | 2.171 % |

The first two rows are the filter of the picture with $k = 3$ and $k = 6$. Both tables come from `tools/figures/bloom-filters.py --table`.

Sizing a filter for a target rate with the [best $k$](#optimal-k), rounded to the better integer:

| Target $\varepsilon$ | Bits per key $\log_2(1/\varepsilon)/\ln 2$ | $k^* = \log_2(1/\varepsilon)$ | Integer $k$ | Rate with that $k$ |
| ---: | ---: | ---: | ---: | ---: |
| 10 % | 4.79 | 3.32 | 3 | 10.07 % |
| 1 % | 9.59 | 6.64 | 7 | 1.004 % |
| 0.1 % | 14.38 | 9.97 | 10 | 0.1000 % |
| 0.01 % | 19.17 | 13.29 | 13 | 0.01001 % |
| one in a million | 28.76 | 19.93 | 20 | 0.0001000 % |

### Is this object already stored?

A content-addressed store keeps an index from object IDs to locations, and once the index is larger than memory every lookup is a disk read. Writing new data asks the same question for every chunk, and most chunks of new data are new. A Bloom filter of all stored IDs, kept in memory, answers "no" for a new chunk without touching the disk; only a "maybe", which is either a stored chunk or a false positive, goes to the index. With 10 bits per stored ID, 7 hash functions and $N$ stored objects, the filter takes $10N/8$ bytes and sends fewer than 1 % of the lookups of new chunks to the disk for nothing.

- The Data Domain deduplication file system keeps such a filter, its "Summary Vector", in front of its on-disk segment index (Zhu, Li and Patterson 2008, section 4.1).
- Git stores, for each commit in its commit-graph file, a Bloom filter of the paths the commit changed, so that `git log -- path` can skip commits that did not touch the path without reading their trees. Its defaults are 10 bits per entry and 7 hash functions (`DEFAULT_BLOOM_FILTER_SETTINGS` in Git's `bloom.h`), the integer $k$ closest to $k^* = 10 \ln 2 = 6.93$, for a rate of about 0.82 %.

### Cost

Sizes: $n$ keys, $m$ bits, $k$ hash functions, target rate $\varepsilon$, $\ell$ bytes per key, word size $w$ bits.

| Operation | Time | Space | Case |
| --- | --- | --- | --- |
| Insert a key | $O(\ell + k)$: hash once or twice, set $k$ bits | — | worst |
| Look up a stored key | $O(\ell + k)$: all $k$ bits are read | — | worst |
| Look up an absent key | $O(\ell)$ plus about $1/(1 - \rho) \approx 2$ bit reads at $k = k^*$, stopping at the first 0 | — | expected |
| Build from $n$ keys | $O(n(\ell + k))$ | $m$ bits | worst |
| The filter | — | $m = \dfrac{n \log_2(1/\varepsilon)}{\ln 2} \approx 1.44\, n \log_2(1/\varepsilon)$ bits | for rate $\varepsilon$ |
| Union of two filters with the same $m$ and hash functions | $O(m / w)$: bitwise OR | $m$ bits | worst |
| Delete a key | not possible (see Remarks) | — | — |

The expected bit reads for an absent key come from the model: the $i$-th bit is read only if the first $i - 1$ were 1, so with $\rho$ the share of set bits the expected count is about $\sum_{i=0}^{k-1} \rho^i < 1/(1 - \rho)$, and $\rho \approx 1/2$ at the best $k$. Each bit read is a random memory access, so a lookup costs about $k$ cache misses when the key is present; the hashing of a long key costs more than the bits.

### Remarks

**Two hash functions are enough.** Computing $k$ independent hashes is not needed: $h_i(x) = h_1(x) + i\, h_2(x) \bmod m$ gives the same asymptotic false-positive rate (Kirsch and Mitzenmacher 2008). Git uses this double hashing with seeded murmur3.

**Deleting.** A **counting Bloom filter** replaces each bit by a small counter, incremented on insert and decremented on delete, and answers "maybe" when all $k$ counters are positive; it costs a few bits per position instead of one (Broder and Mitzenmacher 2004 survey it).

**How small can it be?** Any structure that answers "no" or "maybe" for sets of $n$ keys with false-positive rate $\varepsilon$ needs at least $n \log_2(1/\varepsilon)$ bits, so a Bloom filter at the best $k$ is within a factor $1/\ln 2 \approx 1.44$ of the minimum (Broder and Mitzenmacher 2004, section 2.3).

**Adversarial keys.** The model assumes keys that do not depend on the hash functions. Someone who knows the functions can choose keys that all land on the same bits, or absent keys whose bits are all set; a keyed hash with a secret seed prevents this.

### References

- Burton H. Bloom. Space/time trade-offs in hash coding with allowable errors. *Communications of the ACM* 13(7), pages 422–426, 1970. [doi:10.1145/362686.362692](https://doi.org/10.1145/362686.362692).
- Prosenjit Bose, Hua Guo, Evangelos Kranakis, Anil Maheshwari, Pat Morin, Jason Morrison, Michiel Smid and Yihui Tang. On the false-positive rate of Bloom filters. *Information Processing Letters* 108(4), pages 210–213, 2008. [doi:10.1016/j.ipl.2008.05.018](https://doi.org/10.1016/j.ipl.2008.05.018), [author's PDF](https://www.cglab.ca/~morin/publications/ds/bloom-ipl.pdf).
- Ken Christensen, Allen Roginsky and Miguel Jimeno. A new analysis of the false positive rate of a Bloom filter. *Information Processing Letters* 110(21), pages 944–949, 2010. [doi:10.1016/j.ipl.2010.07.024](https://doi.org/10.1016/j.ipl.2010.07.024).
- Andrei Broder and Michael Mitzenmacher. Network Applications of Bloom Filters: A Survey. *Internet Mathematics* 1(4), pages 485–509, 2004. [doi:10.1080/15427951.2004.10129096](https://doi.org/10.1080/15427951.2004.10129096).
- Adam Kirsch and Michael Mitzenmacher. Less hashing, same performance: Building a better Bloom filter. *Random Structures & Algorithms* 33(2), pages 187–218, 2008. [doi:10.1002/rsa.20208](https://doi.org/10.1002/rsa.20208).
- Michael Mitzenmacher and Eli Upfal. *Probability and Computing*, 2nd edition. Cambridge University Press, 2017. Section 5.5.3, "Bloom Filters".
- Benjamin Zhu, Kai Li and Hugo Patterson. Avoiding the Disk Bottleneck in the Data Domain Deduplication File System. *6th USENIX Conference on File and Storage Technologies (FAST '08)*, 2008. [Paper page](https://www.usenix.org/conference/fast-08/avoiding-disk-bottleneck-data-domain-deduplication-file-system).
- Git documentation: [gitformat-commit-graph](https://git-scm.com/docs/gitformat-commit-graph), the Bloom filter chunks BIDX and BDAT; defaults in [`bloom.h`](https://github.com/git/git/blob/v2.47.1/bloom.h) (Git 2.47.1).

### Where it is used

- [Content-Defined Chunking, Cost](../content-defined-chunking/index.md#cost): the dedup lookup of each chunk becomes a random disk read once the chunk index outgrows memory; a Bloom filter of the stored IDs in front of the index answers "no" for new chunks without that read, at the [false-positive rate](#false-positive-rate).
<!-- recovered:end -->

## Items to Recheck

- Written by an agent; the author has not reviewed this version yet.
- Rewritten without proofs after rule 12 (23 November 2026).
- "Broder and Mitzenmacher 2004, section 2.1" for the best $k$ by the symmetry in $q$ is from memory; the section number was not checked. Mitzenmacher and Upfal, section 5.5.3, was checked against the publisher's table of contents only.
- "Broder and Mitzenmacher 2004, section 2.3" for the lower bound of $n \log_2(1/\varepsilon)$ bits is from memory; the section number was not checked.
- Git's defaults (7 hash functions, 10 bits per entry, double hashing with murmur3) were read from `bloom.h` and the commit-graph format documentation of Git 2.47.1.
- The Data Domain Summary Vector being a Bloom filter was checked in the paper text (section 4.1); the page range in the FAST '08 proceedings was not found.
- The tables are one run of `bloom-filters.py --table` (about 10 s); the keys and therefore the numbers are deterministic.

## Used in / Applications

- [Content-Defined Chunking](../content-defined-chunking/index.md)
