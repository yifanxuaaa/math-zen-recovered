---
id: "note-rolling-hashes"
type: "note"
title: "Rolling Hashes"
primary_topic: "hashing"
status: "draft"
origin: "new"
tags: []
---

# Rolling Hashes

> Hashing every window of w bytes in a long string at a constant cost per byte, instead of w.

## Writing

<!-- recovered:start -->
### The idea

Many algorithms hash every window of $w$ consecutive bytes in a string: to find a pattern, to cut a file where its content says so, to spot blocks that occurred before. Hashing each window from scratch costs $w$ steps per position. A **rolling hash** is built so that the hash of the next window follows from the hash of the current one in a constant number of steps: take out the byte that leaves, put in the byte that enters.

The price is that two different windows can get the same hash. The picture slides a 6-byte window over a sentence and looks for the pattern "window". Press Play: each step shows the two moves of the update with real numbers, and a window whose hash equals the pattern's is underlined. With base 34, the window "de the" gets the pattern's hash although its bytes differ, a **false match**. With base 35 there is none: the base is drawn at random, and only a few bases are bad for a given pair of windows.

![A sentence, "hash the window, slide the window, hash again", as three rows of byte cells. The window of six cells "de the" is highlighted and underlined in rust; the first "window" is underlined in green. Above, the update reads: drop "i": (20 − 105·137) mod 257 = 27; add "e": (27·34 + 101) mod 257 = 248. Below, the window is at position 20, its hash H is 248, and there is 1 real and 1 false match. A last line says that "de the" ≠ "window" but both hash to 248.](assets/rolling.svg)

### The polynomial hash

Read a window $x_i, \dots, x_{i+w-1}$ of bytes as the digits of a number in base $B$, modulo a prime $p$ larger than every byte value (Karp and Rabin 1987):

$$
H_i = \Big( \sum_{j=0}^{w-1} x_{i+j}\, B^{\,w-1-j} \Big) \bmod p .
$$

> <a id="rolling-update"></a>
> **Rolling update:** with $c = B^{w-1} \bmod p$ computed once, the hash of the next window is
>
> $$
> H_{i+1} = \big( (H_i - x_i\, c)\, B + x_{i+w} \big) \bmod p ,
> $$
>
> two multiplications and two additions, whatever $w$ is.

**Why.** Subtracting $x_i B^{w-1}$ removes the leading digit, multiplying by $B$ shifts the remaining $w - 1$ digits up one place, and adding $x_{i+w}$ fills the last place; every step can be reduced mod $p$ as it goes. The first window costs $w$ steps by Horner's rule, $H = (\cdots((x_0 B + x_1) B + x_2) \cdots) B + x_{w-1}$.

> <a id="collision-bound"></a>
> **Collision bound:** draw the base $B$ uniformly from $\{0, \dots, p - 1\}$. For two different windows $a \ne b$ of length $w$, with byte values below $p$,
>
> $$
> \Pr_B\big[H_B(a) = H_B(b)\big] \;\le\; \frac{w - 1}{p} .
> $$

**Why.** Equal hashes mean that $B$ is a root of $D(z) = \sum_j (a_j - b_j)\, z^{w-1-j}$, a polynomial over the field $\mathbb{Z}_p$ that is not zero (the windows differ, and bytes below $p$ stay different mod $p$) and has degree at most $w - 1$, so it has at most $w - 1$ roots (Dietzfelbinger et al. 1992 analyse such polynomial hash functions). In the picture, $D$ for "de the" and "window" has exactly one root in $\mathbb{Z}_{257}$, and it is 34.

The bound is a worst case, and it is reached. For $w = 17$ and $p = 257$, the windows $(1, 0, \dots, 0)$ and $(0, \dots, 0, 1)$ give $D(z) = z^{16} - 1$, which has 16 roots because 16 divides $p - 1 = 256$; two random windows collide about as often as two random numbers mod $p$. Counted exactly, over all 257 bases (polynomial hash) or all 30 irreducible polynomials of degree 8 (Rabin fingerprint, below), with 2,000 random pairs:

| Hash | Windows | Worst pair | Random pairs, mean | Bound |
| --- | --- | ---: | ---: | ---: |
| Polynomial, $p = 257$ | 17 bytes | $16/257 = 0.0623$ | $0.0038$ | $(w-1)/p = 0.0623$ |
| Rabin, degree $k = 8$ | 4 bytes, $n = 32$ bits | $3/30 = 0.100$ | $0.0039$ | $\lfloor (n-1)/k \rfloor / I_k = 0.100$ |

With a 61-bit prime and windows of 64 bytes, the bound is $63/p \approx 2.7 \times 10^{-17}$ per pair of windows. Rabin–Karp string search compares the bytes whenever the hashes agree, so a false match costs time, never a wrong answer.

### Rabin fingerprints

A **Rabin fingerprint** (Rabin 1981) works over $\mathrm{GF}(2)$ instead of $\mathbb{Z}_p$. Read a window of $n$ bits as a polynomial $A(t)$ with coefficients in $\{0, 1\}$, choose an irreducible polynomial $P(t)$ of degree $k$ at random, and take the remainder:

$$
f(A) = A(t) \bmod P(t), \qquad \text{a polynomial of degree} < k, \text{ stored in } k \text{ bits}.
$$

Addition is XOR, so the rolling update has no carries: shift the fingerprint by 8 bits, XOR in the entering byte, and XOR out the leaving byte's contribution $x_{\text{out}}(t)\, t^{8w} \bmod P$, with both reductions read from tables of 256 entries computed once for $P$ (Broder 1993).

> <a id="rabin-fingerprint"></a>
> **Rabin collision bound:** for two different bit strings $A \ne B$ of length $n$ and $P$ drawn uniformly from the $I_k$ irreducible polynomials of degree $k$ over $\mathrm{GF}(2)$,
>
> $$
> \Pr_P\big[f(A) = f(B)\big] \;\le\; \frac{\lfloor (n-1)/k \rfloor}{I_k} \;\le\; \frac{n - 1}{2^k - 2^{k/2+1}} \;\approx\; \frac{n}{2^k}.
> $$

**Why.** Equal fingerprints mean that $P$ divides $A(t) - B(t)$, a nonzero polynomial of degree at most $n - 1$, which has at most $(n-1)/k$ different irreducible factors of degree $k$; and there are many candidates, $k\, I_k \ge 2^k - 2^{k/2+1}$, from the identity $\sum_{d \mid k} d\, I_d = 2^k$ (Rabin 1981; Broder 1993; the identity is in Lidl and Niederreiter, Chapter 3). For 48-byte windows ($n = 384$) and $k = 64$ the bound is about $2 \times 10^{-17}$.

### The Gear hash

The **Gear hash** (Xia et al. 2014) drops the subtraction altogether. Fill a table $G$ with 256 random 64-bit numbers, one per byte value, start from $h_0 = 0$, and per byte shift left by one bit and add:

$$
h_i = \big( 2\, h_{i-1} + G[x_i] \big) \bmod 2^{64} .
$$

> <a id="gear-window"></a>
> **Gear window:** after at least 64 bytes,
>
> $$
> h_i = \sum_{j=0}^{63} 2^j\, G[x_{i-j}] \bmod 2^{64},
> $$
>
> so $h_i$ depends only on the last 64 bytes, and its low $b + 1$ bits only on the last $b + 1$ bytes.

**Why.** Unrolling the recurrence multiplies the byte from $j$ steps back by $2^j$, and $2^j \equiv 0 \bmod 2^{64}$ once $j \ge 64$, so old bytes fall off the top by themselves; a multiple of $2^j$ leaves the low $j$ bits alone, which gives the triangle in the picture.

![A grid for a Gear hash with 8-bit values. Rows are bits 7 down to 0, columns are bytes counted back from the newest, 0 to −9. Bit b depends on bytes 0 to −b, so the filled cells form a triangle: bit 0 depends only on the newest byte, bit 7 on the last eight. A dashed line marks the window of the last 8 bytes; bytes −8 and −9 affect nothing.](assets/gear-window.svg)

The window is implicit: nothing has to be remembered or subtracted, and the state is the 64-bit $h$ alone. The triangle is why content-defined chunking tests the high bits of a Gear hash: a test on the low $k$ bits would look at only the last $k$ bytes. Gear has no collision bound like the two above; it is used to choose cut points, where only its spread over the window matters, and chunks are then named by a cryptographic hash.

### Time and space

Sizes: a string of $n$ bytes, a window of $w$ bytes, a Rabin polynomial of degree $k$, $m$ matches to check.

| Hash | Per byte, rolling | Per byte, from scratch | State while rolling | Collision bound per pair |
| --- | --- | --- | --- | --- |
| Polynomial mod $p$ | $O(1)$: 2 multiplications, 2 additions | $O(w)$ | $O(w)$: the window, to know the leaving byte | $(w-1)/p$, random base |
| Rabin fingerprint, degree $k$ | $O(1)$: 2 table lookups, shifts, XORs ($k \le 64$) | $O(w)$ | $O(w)$ window, two tables of 256 entries | $\approx 8w/2^k$, random $P$ |
| Gear, 64 bits | $O(1)$: 1 shift, 1 add, 1 lookup | $O(64)$ | $O(1)$: one word, one table of 256 entries | none |

All of them hash every window of a string in $O(n + w)$ time in the worst case, against $O(n w)$ from scratch. Rabin–Karp search for a pattern of length $w$ adds $O(w)$ per hash match to check the bytes, so it takes $O(n + w + m w)$, which is $O(n + w)$ expected when the base is random and the matches are few.

### Remarks

**Bytes and primes.** The collision bound needs byte values below $p$, so that different windows give a nonzero $D$; with $p = 257$ and bytes, that holds. A prime near $2^{61}$, with products reduced in 128-bit arithmetic, gives tiny bounds at little cost.

**Fixed against random.** The bounds are over the random base or polynomial, for windows chosen without knowing it. Someone who knows $B$ or $P$ can build colliding windows, as the bad bases in the picture show.

### References

- Richard M. Karp and Michael O. Rabin. Efficient Randomized Pattern-Matching Algorithms. *IBM Journal of Research and Development* 31(2), pages 249–260, 1987. [doi:10.1147/rd.312.0249](https://doi.org/10.1147/rd.312.0249).
- Michael O. Rabin. *Fingerprinting by Random Polynomials*. Technical Report TR-15-81, Center for Research in Computing Technology, Harvard University, 1981. [Scanned copy (PDF)](http://www.xmailserver.org/rabin.pdf).
- Andrei Z. Broder. Some Applications of Rabin's Fingerprinting Method. In R. Capocelli, A. De Santis and U. Vaccaro (editors), *Sequences II: Methods in Communications, Security, and Computer Science*, pages 143–152, Springer, 1993. [PDF](https://softwarepreservation.computerhistory.org/modula3/doc/Broder-Applications_of_Rabins_fingerprinting_method-1993.pdf).
- Martin Dietzfelbinger, Joseph Gil, Yossi Matias and Nicholas Pippenger. Polynomial Hash Functions Are Reliable. *Automata, Languages and Programming (ICALP 1992)*, Lecture Notes in Computer Science 623, pages 235–246, Springer, 1992. [doi:10.1007/3-540-55719-9_77](https://doi.org/10.1007/3-540-55719-9_77).
- Rudolf Lidl and Harald Niederreiter. *Finite Fields*, 2nd edition. Encyclopedia of Mathematics and its Applications 20, Cambridge University Press, 1997. Chapter 3, the number of irreducible polynomials.
- Wen Xia, Hong Jiang, Dan Feng, Lei Tian, Min Fu and Yukun Zhou. Ddelta: A Deduplication-Inspired Fast Delta Compression Approach. *Performance Evaluation* 79, pages 258–272, 2014. [doi:10.1016/j.peva.2014.07.016](https://doi.org/10.1016/j.peva.2014.07.016). The Gear hash.
- Wen Xia, Yukun Zhou, Hong Jiang, Dan Feng, Yu Hua, Yuchong Hu, Qing Liu and Yucheng Zhang. FastCDC: a Fast and Efficient Content-Defined Chunking Approach for Data Deduplication. *2016 USENIX Annual Technical Conference (USENIX ATC 16)*, pages 101–114. [Paper page](https://www.usenix.org/conference/atc16/technical-sessions/presentation/xia).

### Where it is used

- [String Matching, Rabin–Karp](../string-matching/index.md#rabin-karp): the matcher hashes every window of the text with the [rolling update](#rolling-update) and checks the bytes on a hash match.
- [Content-Defined Chunking, What it is](../content-defined-chunking/index.md#what-it-is): a rolling hash of the last $w$ bytes decides the cut points; both the Rabin fingerprint and the Gear hash are described there.
- [Content-Defined Chunking, In LayerFS](../content-defined-chunking/index.md#in-layerfs): LayerFS cuts with a Gear hash, whose [implicit window](#gear-window) is why its masks sit in the high bits.
- [Hash Tables and Universal Hashing, Remarks](../hash-tables-and-universal-hashing/index.md#remarks): a polynomial hash turns string keys into numbers before a universal hash function.
<!-- recovered:end -->

## Items to Recheck

- Written by an agent; the author has not reviewed this version yet.
- The Rabin bound is derived here in Broder's form (his equation (7) uses the count of irreducible polynomials); the exact statement in Rabin's 1981 report was not read, and the report is linked through a third-party scan.
- The identity $\sum_{d \mid k} d\, I_d = 2^k$ is cited to Lidl and Niederreiter, Chapter 3, without a theorem number; the chapter was not checked.
- "Dietzfelbinger et al. 1992 analyse such polynomial hash functions": the root-counting bound is standard; the paper's own statements were read only in its abstract.
- The collision table and the numbers of the picture come from `tools/figures/rolling-hashes.py`.

## Used in / Applications

- [String Matching](../string-matching/index.md)
- [Content-Defined Chunking](../content-defined-chunking/index.md)
- [Hash Tables and Universal Hashing](../hash-tables-and-universal-hashing/index.md)
