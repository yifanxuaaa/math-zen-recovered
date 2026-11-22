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

Many algorithms hash every window of $w$ consecutive bytes in a string: to find a pattern, to cut a file where its content says so, to spot blocks seen before. Hashing each window from scratch costs $w$ steps per position. A **rolling hash** gets the next window's hash from the current one in a constant number of steps: take out the byte that leaves, put in the byte that enters.

The price is that two different windows can get the same hash. The picture slides a 6-byte window over a sentence and looks for the pattern "window". Press Play: each step shows the two moves of the update with real numbers, and a window whose hash equals the pattern's is underlined, green when its bytes really are "window", rust when they are not. With base 34 the window "de the" is such a **false match**. Base 7 has two ("he win", twice); base 35 has none. The base is drawn at random, and only a few bases are bad for a given pair of windows.

![A sentence, "hash the window, slide the window, hash again", as three rows of byte cells. The window of six cells "de the" is outlined and underlined in rust; the first "window" is underlined in green. The header reads: window of 6 bytes, mod 257, base 34, c = 137. The update reads: drop "i": (20 − 105·137) mod 257 = 27; add "e": (27·34 + 101) mod 257 = 248. Below, the window is at position 20, its hash H is 248, and there is 1 real and 1 false match. A last line says that "de the" ≠ "window" but both hash to 248.](assets/rolling.svg)

### The polynomial hash

Read a window $x_i, \dots, x_{i+w-1}$ as the digits of a number in base $B$, modulo a prime $p$ larger than every byte value (Karp and Rabin 1987):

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

**Why.** Subtracting $x_i\, c$ removes the leading digit, multiplying by $B$ shifts the other digits up one place, and adding $x_{i+w}$ fills the last place. In the picture $c = 34^5 \bmod 257 = 137$: dropping "i" (byte 105) gives $(20 - 105 \cdot 137) \bmod 257 = 27$, and adding "e" (byte 101) gives $(27 \cdot 34 + 101) \bmod 257 = 248$.

> <a id="collision-bound"></a>
> **Collision bound:** for a base $B$ drawn uniformly from $\{0, \dots, p - 1\}$ and two different windows $a \ne b$ of length $w$,
>
> $$
> \Pr_B\big[H_B(a) = H_B(b)\big] \;\le\; \frac{w - 1}{p} .
> $$

**Why.** Equal hashes mean that $B$ is a root of the nonzero polynomial $\sum_j (a_j - b_j)\, z^{w-1-j}$ of degree at most $w - 1$, which has at most $w - 1$ roots mod $p$. For "de the" and "window" there is exactly one root, 34, the base of the picture.

The bound can be reached: for $w = 17$ and $p = 257$, the windows $(1, 0, \dots, 0)$ and $(0, \dots, 0, 1)$ differ by $z^{16} - 1$, which has 16 roots mod 257. With a prime near $2^{61}$ and 64-byte windows the bound is about $3 \times 10^{-17}$. Rabin–Karp search compares the bytes whenever the hashes agree, so a false match costs time, never a wrong answer.

### Rabin fingerprints

A **Rabin fingerprint** (Rabin 1981) is the same idea with polynomials over bits: the window is a polynomial with coefficients 0 and 1, reduced modulo a random irreducible polynomial of degree $k$. Addition is XOR, so the update has no carries: shift by 8 bits, XOR in the new byte and XOR out the old one, with two small tables computed once (Broder 1993). Two different windows of $w$ bytes collide with chance about $8w/2^k$.

### The Gear hash

The **Gear hash** (Xia et al. 2014) drops the subtraction altogether. Fill a table $G$ with 256 random 64-bit numbers, one per byte value, and per byte shift left by one bit and add:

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
> so $h_i$ depends only on the last 64 bytes, and bit $b$ of it only on the last $b + 1$ bytes.

**Why.** Each shift doubles the contribution of every earlier byte, so the byte from $j$ steps back has been multiplied by $2^j$, which is 0 mod $2^{64}$ once $j \ge 64$; and a multiple of $2^j$ never touches the low $j$ bits, which gives the triangle below.

![A grid for a Gear hash with 8-bit values. Rows are bits 7 down to 0, columns are bytes counted back from the newest, 0 to −9. Bit b depends on bytes 0 to −b, so the filled cells form a triangle: bit 0 depends only on the newest byte, bit 7 on the last eight. A dashed line marks the window of the last 8 bytes; bytes −8 and −9 affect nothing.](assets/gear-window.svg)

The window is implicit: nothing is remembered or subtracted, and the state is one word. The triangle is why content-defined chunking tests the high bits of a Gear hash, which see the whole window. Gear has no collision bound; it only chooses cut points, and chunks are then named by a cryptographic hash.

### Time and space

Sizes: a string of $n$ bytes, a window of $w$ bytes, a Rabin polynomial of degree $k$, and $r$ hash matches to check.

| Hash | Per byte, rolling | Per byte, from scratch | State while rolling | Collision chance per pair |
| --- | --- | --- | --- | --- |
| Polynomial mod $p$ | $O(1)$: 2 multiplications, 2 additions | $O(w)$ | $O(w)$: the window, to know the leaving byte | $\le (w-1)/p$, random base |
| Rabin fingerprint | $O(1)$: 2 table lookups, shifts, XORs | $O(w)$ | $O(w)$ window, two tables of 256 entries | $\approx 8w/2^k$, random polynomial |
| Gear, 64 bits | $O(1)$: 1 shift, 1 add, 1 lookup | $O(64)$ | $O(1)$: one word, one table of 256 entries | no guarantee |

Rolling hashes every window of a string in $O(n + w)$ time instead of $O(nw)$; Rabin–Karp search adds $O(w)$ per hash match, $O(n + w + rw)$ in all. Gear is the cheapest but gives no collision guarantee; the polynomial hash and Rabin fingerprints trade a little cost for a bound, which holds only while the base or polynomial stays secret.

### References

- Richard M. Karp and Michael O. Rabin. Efficient Randomized Pattern-Matching Algorithms. *IBM Journal of Research and Development* 31(2), pages 249–260, 1987. [doi:10.1147/rd.312.0249](https://doi.org/10.1147/rd.312.0249).
- Michael O. Rabin. *Fingerprinting by Random Polynomials*. Technical Report TR-15-81, Center for Research in Computing Technology, Harvard University, 1981. [Scanned copy (PDF)](http://www.xmailserver.org/rabin.pdf).
- Andrei Z. Broder. Some Applications of Rabin's Fingerprinting Method. In *Sequences II: Methods in Communications, Security, and Computer Science*, pages 143–152, Springer, 1993. [PDF](https://softwarepreservation.computerhistory.org/modula3/doc/Broder-Applications_of_Rabins_fingerprinting_method-1993.pdf).
- Wen Xia, Hong Jiang, Dan Feng, Lei Tian, Min Fu and Yukun Zhou. Ddelta: A Deduplication-Inspired Fast Delta Compression Approach. *Performance Evaluation* 79, pages 258–272, 2014. [doi:10.1016/j.peva.2014.07.016](https://doi.org/10.1016/j.peva.2014.07.016). The Gear hash.

### Where it is used

- [String Matching, Rabin–Karp](../string-matching/index.md#rabin-karp): the matcher hashes every window of the text with the [rolling update](#rolling-update) and checks the bytes on a hash match.
- [Content-Defined Chunking, What it is](../content-defined-chunking/index.md#what-it-is): a rolling hash of the last $w$ bytes decides the cut points, with a Rabin fingerprint or a Gear hash.
- [Content-Defined Chunking, In LayerFS](../content-defined-chunking/index.md#in-layerfs): LayerFS cuts with a Gear hash, whose [implicit window](#gear-window) is why its masks sit in the high bits.
- [Hash Tables and Universal Hashing, String keys](../hash-tables-and-universal-hashing/index.md#string-keys): a polynomial hash turns string keys into numbers before a universal hash function.
<!-- recovered:end -->

## Items to Recheck

- Written by an agent; the author has not reviewed this version yet.
- The Rabin collision chance "about $8w/2^k$" follows Broder's equation (7); Rabin's 1981 report was not read, and it is linked through a third-party scan.
- The tightness example ($z^{16} - 1$ has 16 roots mod 257) and the numbers of the picture come from `tools/figures/rolling-hashes.py`, which also prints exact collision counts for random pairs (cut from the page for length).

## Used in / Applications

- [String Matching](../string-matching/index.md)
- [Content-Defined Chunking](../content-defined-chunking/index.md)
- [Hash Tables and Universal Hashing](../hash-tables-and-universal-hashing/index.md)
