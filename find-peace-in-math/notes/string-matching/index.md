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

Slide a pattern along a text and, at each place, compare it character by character. That obvious matcher forgets: after several characters agree and one fails, it moves the pattern one place and compares the same text characters again. Watch it below, then switch to KMP, which jumps instead and never goes back in the text.

![The pattern ababcabab under the text abababcababababcabab. At shift 0 four characters agree and the fifth fails; KMP moves the pattern to shift 2, where ab is known to match, and compares the same text character again.](assets/kmp.svg)

On this text the naive matcher makes 42 comparisons and KMP 23. Two classic ideas stop the forgetting:

- **Knuth–Morris–Pratt** remembers. The characters that agreed are a piece of the pattern, so how far it may jump depends on the pattern alone: one table, the text read once, linear time always.
- **Rabin–Karp** fingerprints. It compares a number computed from each window of the text with the pattern's number, and reads the window only when they agree: linear time on average.

### The problem

Given a text $T = t_1 \cdots t_n$ and a pattern $P = p_1 \cdots p_m$, report every shift $s$ at which $P$ matches the text starting at position $s + 1$. The naive matcher tries every shift and can make about $n \cdot m$ comparisons: on $T = aaa\cdots a$ and $P = a\cdots ab$, every shift agrees on $m - 1$ characters before it fails.

### The failure function

After $q$ matched characters and a failure, the text just read is $P[1..q]$, so the pattern can line up again only where a beginning of $P$ is also an ending of that piece.

<a id="failure-function"></a>
**Failure function:** $\pi(q)$ is the length of the longest proper prefix of $P[1..q]$ that is also a suffix of it. After a mismatch with $q$ characters matched, KMP slides the pattern by $q - \pi(q)$ and keeps $\pi(q)$ characters as already matched.

![The failure function of ababcabab: π = 0, 0, 1, 2, 0, 1, 2, 3, 4. Below, the chain for the whole pattern: abab, then ab, then nothing.](assets/failure.svg)

If that overlap fails too, KMP tries $\pi(\pi(q))$, and so on down the chain in the picture. The table is built in $O(m)$ time by running the matcher on the pattern against itself.

### The Knuth–Morris–Pratt matcher

The matcher keeps one number $q$, how many characters of the pattern match the text up to the current position:

```text
q = 0
for i = 1 to n:
    while q > 0 and P[q+1] != T[i]:
        q = pi(q)
    if P[q+1] == T[i]:
        q = q + 1
    if q == m:
        report shift i - m
        q = pi(m)
```

<a id="kmp-linear"></a>
**KMP runs in linear time:** it reports every occurrence and makes at most $2n$ comparisons, because $q$ goes up at most once per text character and every failed comparison lowers it. With the table, that is $O(n + m)$ time and $O(m)$ space in the worst case (Knuth, Morris and Pratt 1977).

### Rabin–Karp fingerprints

Read characters as numbers, fix a prime $p$, and draw a base $r$ at random from $\{0, \dots, p - 1\}$. The fingerprint of a window $x_1 \cdots x_m$ is

$$
h = \Big( \sum_{j=1}^{m} x_j \, r^{m-j} \Big) \bmod p .
$$

Moving the window one place removes the term of the character that leaves, shifts the rest by one power of $r$, and adds the character that enters, a few operations instead of $m$:

$$
h_{s+1} = \big( (h_s - t_{s+1} \, r^{m-1}) \, r + t_{s+m+1} \big) \bmod p .
$$

![A window of five characters moving one place: the character at position 3 leaves, the one at position 8 enters, and the fingerprint is updated by the formula above.](assets/rolling.svg)

Equal windows always have equal fingerprints, and two different windows collide with probability at most $(m - 1)/p$, the [collision bound](../rolling-hashes/index.md#collision-bound) of the Rolling Hashes note. Whenever the fingerprints agree, the matcher checks the window character by character, so it never reports a wrong shift.

<a id="rabin-karp"></a>
**Rabin–Karp:** the matcher is always exact; with $p \ge nm$ fewer than one false match is expected, so it runs in expected $O(n + m)$ time when occurrences do not overlap, and in $O(nm)$ time in the worst case, when the pattern really occurs almost everywhere (Karp and Rabin 1987).

### The matchers in numbers

Character comparisons for $n = 20{,}000$ and $m = 100$, counted by `math-zen/tools/figures/string-matching.py` (Rabin–Karp: characters compared in its checks, with $p = 2^{31} - 1$).

| Text and pattern | Occurrences | Naive | KMP | Rabin–Karp |
| --- | ---: | ---: | ---: | ---: |
| $a^n$, pattern $a^{m-1}b$ | 0 | 1,990,100 | 39,901 | 0 |
| $a^n$, pattern $a^m$ | 19,901 | 1,990,100 | 20,000 | 1,990,100 |
| random over $\{a, b\}$ | 0 | 39,842 | 29,584 | 0 |

The first row is the naive worst case, the second Rabin–Karp's: every shift is an occurrence and each check costs $m$. On random text a mismatch comes early, so even the naive matcher is fast. A machine-word prime made false matches vanish.

### Cost

Sizes: $n$ characters of text, $m$ of pattern, $k$ occurrences. Space does not count the input or the output.

| Operation | Time | Space | Case |
| --- | --- | --- | --- |
| Naive matcher | $O(nm)$ | $O(1)$ | worst |
| KMP failure function | $O(m)$ | $O(m)$ | worst |
| KMP matcher | $O(n)$, at most $2n$ comparisons | $O(m)$ | worst |
| Rabin–Karp, $p \ge nm$ | $O(n + m + mk)$ | $O(1)$ | expected |
| Rabin–Karp | $O(nm)$ | $O(1)$ | worst |

KMP is linear always; Rabin–Karp is linear on average and extends to many patterns of one length (their fingerprints in a hash table) and to two-dimensional patterns.

### References

1. D. E. Knuth, J. H. Morris Jr. and V. R. Pratt. [Fast Pattern Matching in Strings](https://doi.org/10.1137/0206024). *SIAM Journal on Computing* 6(2), 323–350, 1977.
2. R. M. Karp and M. O. Rabin. [Efficient Randomized Pattern-Matching Algorithms](https://doi.org/10.1147/rd.312.0249). *IBM Journal of Research and Development* 31(2), 249–260, 1987.
3. T. H. Cormen, C. E. Leiserson, R. L. Rivest and C. Stein. *Introduction to Algorithms*, 3rd edition, chapter 32, "String Matching". MIT Press, 2009.

### Where it is used

- [Content-Defined Chunking, What it is](../content-defined-chunking/index.md#what-it-is): the rolling hash that chooses the cut points is updated in $O(1)$ per byte, as Rabin–Karp's fingerprint is.
- [Delta Encoding, Finding a short delta](../delta-encoding/index.md#finding-a-short-delta): the encoder looks up blocks of the target by their contents and then checks each candidate byte by byte, Rabin–Karp's filter-then-check with many fingerprints at once.
<!-- recovered:end -->

## Items to Recheck

- Written by an agent; the author has not reviewed this version yet.
- The collision bound is linked to the Rolling Hashes note (`#collision-bound`), which states it for a window of $w$ bytes as $(w - 1)/p$; this page uses $m$ for the window length.
- Karp and Rabin's 1987 paper reduces a window modulo a random prime rather than evaluating a polynomial at a random base; this page uses the polynomial form of the Rolling Hashes note. The two-dimensional extension is from the paper's abstract.
- The CLRS citation (3rd edition, chapter 32) is from memory, not checked against the book.
- Following rule 12, results are stated with citations and short reasons, without proofs.
- The table comes from `math-zen/tools/figures/string-matching.py` with fixed seeds; it also prints a table of false matches against the prime, which the page no longer shows.
