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

- [Hash Tables and Universal Hashing](../hash-tables-and-universal-hashing/index.md)
- [Big-O and Cost: Worst, Expected and Amortized](../big-o-and-cost/index.md)

## Writing

<!-- recovered:start -->
### The idea

A store with millions of objects on disk is asked again and again whether it already has one; usually the answer is no, and a disk read to learn that is wasted. A **Bloom filter** keeps, in memory, a row of $m$ bits, all 0 at first, and $k$ hash functions. To **insert** a key, set the $k$ bits it hashes to. To **look up** a key, read its $k$ bits: if one of them is 0, the key was never inserted; if all are 1, it may have been, and only then is the disk read.

![A 32-bit Bloom filter after six names with k = 3. "olive", never inserted, reads bits 4, 14 and 17; all are 1, set by lime, plum and lime: a false positive.](assets/filter.svg)

The picture inserts six fruit names into 32 bits with $k = 3$, then looks up five. "lemon" and "mango" hit a 0 bit: a certain "no". "fig" was inserted: "maybe". "olive" and "orange" were never inserted but find their bits set by other names, shown under the bits: **false positives**. With $k = 6$, "olive" is caught by a 0 bit; "orange" still slips through.

Three facts make the filter useful:

- [**"no" is always right**](#no-false-negatives): an inserted key always gets "maybe";
- [**"maybe" is wrong**](#false-positive-rate) for a share of about $\big(1 - e^{-kn/m}\big)^k$ of absent keys, with $n$ keys inserted;
- [**the best $k$**](#optimal-k) is $(m/n) \ln 2$, and then each halving of the error costs a fixed $1.44$ bits per key.

### "No" is always right

> <a id="no-false-negatives"></a>
> **No false negatives:** after a key $x$ is inserted, every later lookup of $x$ answers "maybe", whatever other keys are inserted.

**Why.** Inserting $x$ set its $k$ bits to 1, and nothing ever sets a bit back to 0: in the picture, bits only turn green. For the same reason a key cannot be deleted: another key may share its bits.

### How often "maybe" is wrong

![The false-positive rate against bits per key on a log scale, one curve each for k = 1, 2, 4 and 8, and a dashed rust curve for the best k.](assets/rate.svg)

> <a id="false-positive-rate"></a>
> **False-positive rate:** if the hash values behave like independent uniform positions, a bit is still 0 after $n$ insertions with probability $(1 - 1/m)^{kn} \approx e^{-kn/m}$, and a key that was never inserted gets "maybe" with probability
>
> $$
> \Pr[\text{maybe}] \approx \big(1 - e^{-kn/m}\big)^k .
> $$

**Why.** About a share $1 - e^{-kn/m}$ of the bits is set, and an absent key gets "maybe" when all $k$ of its bits land in that share. The formula, Bloom's (1970), slightly underestimates the rate, most visibly for tiny filters, because the $k$ bits of one lookup are not independent; Bose et al. (2008) and Christensen, Roginsky and Jimeno (2010) give the exact rate.

The picture's filter is such a tiny case: 16 of its 32 bits are set, so an absent name gets "maybe" with chance $(16/32)^3 = 12.5\,\%$, while the formula assumes the expected $43\,\%$ set and says $8.0\,\%$. At real sizes the formula is accurate. Each row builds a filter of 100,000 keys hashed with SHA-512 and looks up a million absent keys:

| Bits per key $m/n$ | $k$ | Formula | Measured |
| ---: | ---: | ---: | ---: |
| 4 | 3 | 14.7 % | 14.7 % |
| 10 | 7 | 0.82 % | 0.82 % |
| 16 | 11 | 0.046 % | 0.044 % |

### The best number of hash functions

![The false-positive rate at 10 bits per key against k: lowest near k = 7, marked at k* = 10 ln 2 = 6.93.](assets/k.svg)

More hash functions check more bits per lookup but also set more bits per key, so the rate first falls and then rises with $k$.

> <a id="optimal-k"></a>
> **Best $k$:** for fixed $m$ and $n$, the rate $\big(1 - e^{-kn/m}\big)^k$ is smallest at
>
> $$
> k^* = \frac{m}{n} \ln 2,
> $$
>
> where half the bits are set and the rate is $2^{-k^*} \approx 0.6185^{m/n}$. A target rate $\varepsilon$ therefore needs
>
> $$
> \frac{m}{n} = \frac{\log_2(1/\varepsilon)}{\ln 2} \approx 1.44 \log_2\frac{1}{\varepsilon} \text{ bits per key}, \qquad k^* = \log_2\frac{1}{\varepsilon} .
> $$

**Why.** A lookup learns the most from a bit that is as likely 1 as 0, and the bottom of the curve is exactly where half the bits are set (Broder and Mitzenmacher 2004). Then each of the $k$ bits halves the chance of a wrong "maybe". Sizing a filter, with $k$ rounded to the better integer:

| Target rate | Bits per key | Integer $k$ | Rate with that $k$ |
| ---: | ---: | ---: | ---: |
| 10 % | 4.8 | 3 | 10.1 % |
| 1 % | 9.6 | 7 | 1.00 % |
| 0.1 % | 14.4 | 10 | 0.100 % |
| one in a million | 28.8 | 20 | 0.000100 % |

A filter of 32-byte object IDs at 1 % uses about 9.6 bits per object instead of 256.

### In practice

The Data Domain deduplication file system keeps a Bloom filter of all stored segment IDs, its "Summary Vector", in front of its on-disk index, so a new segment gets "no" without a disk read (Zhu, Li and Patterson 2008, section 4.1). Git keeps, for each commit, a filter of the paths it changed, so `git log -- path` skips most commits without reading their trees; its defaults, 7 hash functions and 10 bits per path (`bloom.h`), are the best $k$ for a rate of about 0.82 %.

### Cost

Sizes: $n$ keys of $\ell$ bytes each, $m$ bits, $k$ hash functions, target rate $\varepsilon$; $\rho \approx 1 - e^{-kn/m}$ is the share of bits set.

| Operation | Time | Space | Case |
| --- | --- | --- | --- |
| Insert, or look up a stored key | $O(\ell + k)$: hash, then $k$ bits | — | worst |
| Look up an absent key | $O(\ell)$ plus about $1/(1 - \rho) \approx 2$ bit reads at the best $k$, stopping at the first 0 | — | expected |
| The filter | — | $1.44\, n \log_2(1/\varepsilon)$ bits | for rate $\varepsilon$ |
| For comparison: an exact hash set | $O(\ell)$ per operation | over $8 n \ell$ bits | expected |
| Delete a key | not possible | — | — |

A Bloom filter's size does not depend on the key length: 9.6 bits per key at 1 %, for 8-byte numbers or 32-byte IDs alike. The price is false positives and no deletion.

### Remarks

**Two hashes are enough.** $h_i(x) = h_1(x) + i\, h_2(x) \bmod m$ does as well as $k$ independent hashes, asymptotically (Kirsch and Mitzenmacher 2008).

**Deleting.** A counting Bloom filter keeps a small counter instead of each bit, so keys can be removed (Broder and Mitzenmacher 2004).

### References

- Burton H. Bloom. Space/time trade-offs in hash coding with allowable errors. *Communications of the ACM* 13(7), pages 422–426, 1970. [doi:10.1145/362686.362692](https://doi.org/10.1145/362686.362692).
- Prosenjit Bose, Hua Guo, Evangelos Kranakis, Anil Maheshwari, Pat Morin, Jason Morrison, Michiel Smid and Yihui Tang. On the false-positive rate of Bloom filters. *Information Processing Letters* 108(4), pages 210–213, 2008. [doi:10.1016/j.ipl.2008.05.018](https://doi.org/10.1016/j.ipl.2008.05.018).
- Ken Christensen, Allen Roginsky and Miguel Jimeno. A new analysis of the false positive rate of a Bloom filter. *Information Processing Letters* 110(21), pages 944–949, 2010. [doi:10.1016/j.ipl.2010.07.024](https://doi.org/10.1016/j.ipl.2010.07.024).
- Andrei Broder and Michael Mitzenmacher. Network Applications of Bloom Filters: A Survey. *Internet Mathematics* 1(4), pages 485–509, 2004. [doi:10.1080/15427951.2004.10129096](https://doi.org/10.1080/15427951.2004.10129096).
- Adam Kirsch and Michael Mitzenmacher. Less hashing, same performance: Building a better Bloom filter. *Random Structures & Algorithms* 33(2), pages 187–218, 2008. [doi:10.1002/rsa.20208](https://doi.org/10.1002/rsa.20208).
- Benjamin Zhu, Kai Li and Hugo Patterson. Avoiding the Disk Bottleneck in the Data Domain Deduplication File System. *6th USENIX Conference on File and Storage Technologies (FAST '08)*, 2008. [Paper page](https://www.usenix.org/conference/fast-08/avoiding-disk-bottleneck-data-domain-deduplication-file-system).
- Git documentation: [gitformat-commit-graph](https://git-scm.com/docs/gitformat-commit-graph) (the Bloom filter chunks); defaults in [`bloom.h`](https://github.com/git/git/blob/v2.47.1/bloom.h) of Git 2.47.1.

### Where it is used

- [Content-Defined Chunking, Cost](../content-defined-chunking/index.md#cost): the dedup lookup of each chunk becomes a random disk read once the chunk index outgrows memory; a Bloom filter of the stored IDs in front of the index answers "no" for new chunks without that read, at the [false-positive rate](#false-positive-rate).
<!-- recovered:end -->

## Items to Recheck

- Written by an agent, revised after an educational review; not reviewed by the author.
- The formula $\big(1 - e^{-kn/m}\big)^k$ is below the exact rate for every $k$; the form $\big(1 - (1 - 1/m)^{kn}\big)^k$ is below it for $k \ge 2$ (Bose et al.). The page says "slightly underestimates", which holds for both.
- "Broder and Mitzenmacher 2004" for the best $k$ is from memory; the section was not checked.
- Measured rates: one run of `bloom-filters.py --table`, rounded to two significant figures. Git's defaults read from `bloom.h` (Git 2.47.1); Data Domain checked in the paper (section 4.1).

## Used in / Applications

- [Content-Defined Chunking](../content-defined-chunking/index.md)
