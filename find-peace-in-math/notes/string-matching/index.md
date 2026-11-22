---
id: "note-string-matching"
type: "note"
title: "String Matching: KMP and Rabin–Karp"
primary_topic: "strings"
status: "draft"
origin: "new"
tags: []
---

# String Matching: KMP and Rabin–Karp

> Finding every place where a pattern occurs in a text: why the obvious method can take n × m steps, and two ways to take n + m.

## Writing

<!-- recovered:start -->
### The idea

Slide a pattern along a text and, at each place, compare it character by character: that is the obvious matcher, and it forgets. After several characters agree and one fails, it moves the pattern one place and compares the same text characters again. Two classic ideas stop the forgetting.

- **Knuth–Morris–Pratt** remembers. The characters that agreed are a piece of the pattern itself, so how far the pattern may jump, and how much of it is already known to match after the jump, depends on the pattern alone. One table, the [failure function](#failure-function), stores it, and the text is read once, left to right: $O(n + m)$ time always.
- **Rabin–Karp** fingerprints. It compares a number computed from each window of the text with the pattern's number, and computes the next window's number from the last in $O(1)$. It reads the characters of a window only when the numbers agree: $O(n + m)$ time in expectation, $O(nm)$ at worst.

Run both matchers below. The pattern $ababcabab$ fails on its fifth character at the very start; the naive matcher then tries shift 1 and compares from scratch, while KMP jumps to shift 2, where the first two characters $ab$ are known to match, and compares the same text character again. On this text the naive matcher makes 42 comparisons, KMP 23.

![The pattern ababcabab under the text abababcababababcabab. At shift 0 the first four characters agree and the fifth fails, a against c. KMP sets q to π(4) = 2 and moves the pattern to shift 2, where its first two characters ab are already known to match, and compares the same text character with P[3].](assets/kmp.svg)

### The problem

Let $\Sigma$ be a finite alphabet, $T = t_1 t_2 \cdots t_n$ a **text** and $P = p_1 p_2 \cdots p_m$ a **pattern** over $\Sigma$, with $1 \le m \le n$. Write $X[i..j]$ for $x_i \cdots x_j$, the empty string when $j < i$. The pattern **occurs at shift** $s$ when it agrees with the text from position $s + 1$ on, and the task is to report all such shifts:

$$
\mathrm{Occ}(P, T) = \{\, s \in \{0, 1, \dots, n - m\} \;:\; t_{s+j} = p_j \ \text{ for } 1 \le j \le m \,\}.
$$

The naive matcher makes at most $(n - m + 1)\,m$ character comparisons, and exactly that many on $T = a^n$ and $P = a^{m-1}b$, where at every shift the first $m - 1$ characters agree and the last differs: $\Theta(nm)$ for $m \le n/2$.

### The failure function

A **border** of a string $X$ is a string that is both a proper prefix and a proper suffix of $X$; it may be empty. The borders of $abab$ are $ab$ and the empty string. When KMP has matched $q$ characters and the next one fails, the matched text is $P[1..q]$, and the pattern can only line up again on a border of it.

> <a id="failure-function"></a>
> **Failure function:** for $1 \le q \le m$, $\pi(q)$ is the length of the longest border of $P[1..q]$:
>
> $$
> \pi(q) = \max \{\, k < q \;:\; P[1..k] = P[q - k + 1..q] \,\}.
> $$

![The failure function of the pattern ababcabab: the values of π for q from 1 to 9 are 0, 0, 1, 2, 0, 1, 2, 3, 4. Below, the chain of borders of the whole pattern: P[1..9] has the border abab of length 4, P[1..4] has the border ab of length 2, and P[1..2] only the empty border.](assets/failure.svg)

> <a id="border-chain"></a>
> **Border chain:** the borders of $P[1..q]$ are exactly $P[1..\pi(q)]$, $P[1..\pi(\pi(q))]$, and so on down to the empty string (Knuth, Morris and Pratt 1977; CLRS, section 32.4).

A border of a border is again a border, and a border shorter than $\pi(q)$ is also a border of $P[1..\pi(q)]$, so following $\pi$ skips none. In the picture, the borders of $ababcabab$ are $abab$, then the borders of $abab$, which is $ab$, then the empty string.

The table is built by running the matcher below on the pattern against itself (text $p_2 \cdots p_m$), in $O(m)$ time.

### The Knuth–Morris–Pratt matcher

The matcher keeps one number $q$, how many characters of the pattern match the text up to the current position, and reads the text once:

```text
q = 0
for i = 1 to n:
    while q > 0 and P[q+1] != T[i]:  q = pi(q)
    if P[q+1] == T[i]:               q = q + 1
    if q == m:                       report shift i - m;  q = pi(m)
```

On a mismatch the `while` line tries the borders of the matched part, longest first; that is the slide by $q - \pi(q)$ in the picture at the top.

> <a id="kmp-linear"></a>
> **KMP runs in linear time:** after reading $t_i$, the matcher holds the length of the longest prefix of $P$ that ends at position $i$ of the text, so it reports exactly the occurrences. It makes at most $2n$ character comparisons, and building $\pi$ at most $2(m - 1)$: $O(n + m)$ time and $O(m)$ space in the worst case (Knuth, Morris and Pratt 1977; CLRS, section 32.4).

Correctness is the border chain: the prefixes ending at $t_i$ are borders of the longest one ending at $t_{i-1}$, extended by one character. For the count, every comparison either raises $q$ by one, at most once per text character, or fails and lowers $q$ by at least one; $q$ never drops below zero, so the failures are at most $n$.

### Rabin–Karp

Read each character as a number in $\{0, \dots, |\Sigma| - 1\}$. Fix a prime $p \ge |\Sigma|$, draw a **base** $r$ uniformly from $\{0, 1, \dots, p - 1\}$, and give every string $X = x_1 \cdots x_m$ the fingerprint

$$
h(X) = \Big( \sum_{j=1}^{m} x_j \, r^{m-j} \Big) \bmod p .
$$

Let $h_s$ be the fingerprint of the window $T[s+1..s+m]$. Moving the window one place removes the term of the character that leaves, raises the rest by one power of $r$, and adds the character that enters:

$$
h_{s+1} = \big( (h_s - t_{s+1} \, r^{m-1}) \, r + t_{s+m+1} \big) \bmod p .
$$

![Twelve text characters with a window of five at shift 2 and the window at shift 3. The character at position 3 leaves, the character at position 8 enters, and the formula h at s+1 equals (h at s minus t at s+1 times r to the m−1) times r plus t at s+m+1, modulo p.](assets/rolling.svg)

Equal strings always have equal fingerprints; different strings collide rarely. For $X \ne Y$ of length $m$, $h(X) - h(Y)$ is a nonzero polynomial in $r$ of degree at most $m - 1$ over $\mathbb{Z}_p$, so at most $m - 1$ of the $p$ bases are roots (the [collision bound](../rolling-hashes/index.md#collision-bound) of the Rolling Hashes note):

$$
\Pr_r\big[\, h(X) = h(Y) \,\big] \le \frac{m - 1}{p} .
$$

The matcher compares $h_s$ with $h(P)$ for every shift and, on equality, checks the window character by character before reporting it. A window that passes the fingerprint test but differs from $P$ is a **false match**.

> <a id="rabin-karp"></a>
> **Rabin–Karp:** the matcher reports exactly $\mathrm{Occ}(P, T)$, whatever the base. Its expected number of false matches is at most $(n - m + 1)(m - 1)/p$; with $p \ge nm$ its expected time is $O(n + m + m\,|\mathrm{Occ}|)$, which is $O(n + m)$ when occurrences do not overlap, and its worst case is $O((n - m + 1)\,m)$ (Karp and Rabin 1987; CLRS, section 32.2).

Every reported shift is checked, so only the time is random: linear work for the fingerprints, plus $m$ for each window that passes, and by the collision bound fewer than one false match is expected when $p \ge nm$. The worst case is $T = a^n$, $P = a^m$, where every window is a real occurrence and must be checked in full. Skipping the check gives an algorithm that always runs in $O(n + m)$ and is wrong with probability at most $(n - m + 1)(m - 1)/p$.

### The matchers in numbers

Character comparisons made by the three matchers, counted by `math-zen/tools/figures/string-matching.py`, for $n = 20{,}000$ and $m = 100$. Rabin–Karp uses $p = 2^{31} - 1$ and a random base; besides the comparisons in its checks it compares $n - m + 1 = 19{,}901$ fingerprints in every row.

| Text and pattern | Occurrences | Naive | KMP | Rabin–Karp checks | False matches |
| --- | ---: | ---: | ---: | ---: | ---: |
| $a^n$, pattern $a^{m-1}b$ | 0 | 1,990,100 | 39,901 | 0 | 0 |
| $a^n$, pattern $a^m$ | 19,901 | 1,990,100 | 20,000 | 1,990,100 | 0 |
| random over $\{a, b\}$, random pattern | 0 | 39,842 | 29,584 | 0 | 0 |
| random over $\{a, b\}$, pattern taken from the text | 1 | 39,686 | 27,346 | 100 | 0 |

The first row is the naive worst case and the second Rabin–Karp's: there all 19,901 shifts are occurrences, so any matcher that checks them must read them. On random text the naive matcher is fast, about two comparisons per shift, because a mismatch comes early; its trouble is repetitive text. KMP stays under $2n = 40{,}000$ in every row.

The collision bound is a bound on the average over the base. With a short pattern, $m = 8$, on 20,000 random characters over $\{a, b\}$, and 50 random bases for each prime:

| Prime $p$ | Bound $(n - m + 1)(m - 1)/p$ | Mean false matches | Most in one run |
| ---: | ---: | ---: | ---: |
| 101 | 1,390 | 327.56 | 5,463 |
| 1,009 | 139 | 23.82 | 271 |
| 10,007 | 14 | 1.52 | 76 |
| 100,003 | 1.4 | 0.00 | 0 |
| 2,147,483,647 | 0.000065 | 0.00 | 0 |

The means stay under the bound, but a single unlucky base can do far worse than the mean, as the last column shows for small $p$. A prime of machine-word size makes false matches vanish in practice.

### Cost

Sizes: $n$ characters of text, $m$ of pattern, $|\mathrm{Occ}|$ occurrences reported. Arithmetic modulo $p$ is taken as $O(1)$, and the space does not count the input or the list of occurrences.

| Operation | Time | Space | Case |
| --- | --- | --- | --- |
| Naive matcher | $O((n - m + 1)\,m)$ | $O(1)$ | worst |
| Failure function | $O(m)$, at most $2(m - 1)$ comparisons | $O(m)$ | worst |
| KMP matcher | $O(n)$, at most $2n$ comparisons | $O(m)$ for $\pi$ | worst |
| Rabin–Karp, fingerprints of $P$ and the first window | $O(m)$ | $O(1)$ | worst |
| Rabin–Karp scan, $p \ge nm$ | $O(n + m + m\,\lvert\mathrm{Occ}\rvert)$ | $O(1)$ | expected over $r$ |
| Rabin–Karp scan | $O((n - m + 1)\,m)$ | $O(1)$ | worst |
| Rabin–Karp without checks | $O(n + m)$, wrong with probability $\le (n - m + 1)(m - 1)/p$ | $O(1)$ | worst |

### Remarks

**Karp and Rabin's own fingerprint** reduces the numeric value of a window modulo a randomly chosen prime instead of evaluating a polynomial at a random base. Both have an $O(1)$ rolling update and a provable collision probability.

**What each idea extends to.** KMP's table is a finite automaton for one pattern. Rabin–Karp extends where a table does not: many patterns of one length (keep their fingerprints in a hash table) and two-dimensional patterns, which the 1987 paper treats.

### References

1. D. E. Knuth, J. H. Morris Jr. and V. R. Pratt. [Fast Pattern Matching in Strings](https://doi.org/10.1137/0206024). *SIAM Journal on Computing* 6(2), 323–350, 1977.
2. R. M. Karp and M. O. Rabin. [Efficient Randomized Pattern-Matching Algorithms](https://doi.org/10.1147/rd.312.0249). *IBM Journal of Research and Development* 31(2), 249–260, 1987.
3. T. H. Cormen, C. E. Leiserson, R. L. Rivest and C. Stein. *Introduction to Algorithms*, 3rd edition, chapter 32, "String Matching" (section 32.2 Rabin–Karp, section 32.4 Knuth–Morris–Pratt). MIT Press, 2009.

### Where it is used

- [Content-Defined Chunking, What it is](../content-defined-chunking/index.md#what-it-is): the rolling hash that chooses the cut points is updated in $O(1)$ per byte, as Rabin–Karp's fingerprint is.
- [Delta Encoding, Finding a short delta](../delta-encoding/index.md#finding-a-short-delta): the encoder looks up blocks of the target by their contents and then checks and extends each candidate byte by byte, the filter-then-check step of Rabin–Karp with many fingerprints at once.
<!-- recovered:end -->

## Items to Recheck

- Written by an agent; the author has not reviewed this version yet.
- The collision bound is linked to the Rolling Hashes note (`#collision-bound`), which states it for a window of $w$ bytes as $(w - 1)/p$; this page uses $m$ for the window length.
- The description of Karp and Rabin's original fingerprint (a random prime modulus) and of the paper's two-dimensional extension is from the paper's abstract and secondary sources (lecture notes), not from the paper itself.
- The CLRS citation (3rd edition, sections 32.2 and 32.4) is from memory of its numbering, not checked against the book; the statements here follow the 1977 and 1987 papers.
- Following rule 12, the page states the results with citations and short reasons, without proofs.
- The tables come from `math-zen/tools/figures/string-matching.py` with fixed seeds; another seed changes the random rows slightly.

## Used in / Applications

- [Content-Defined Chunking](../content-defined-chunking/index.md)
- [Delta Encoding](../delta-encoding/index.md)
