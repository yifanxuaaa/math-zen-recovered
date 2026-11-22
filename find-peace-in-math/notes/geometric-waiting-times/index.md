---
id: "note-geometric-waiting-times"
type: "note"
title: "Geometric Waiting Times"
primary_topic: "probability"
status: "draft"
origin: "new"
tags: []
---

# Geometric Waiting Times

> How long to wait for the first success in independent trials, and what a minimum and a maximum do to the wait.

## Prerequisites

- [Big-O and Cost: Worst, Expected and Amortized](../big-o-and-cost/index.md)

## Writing

<!-- recovered:start -->
### The idea

Flip a coin that lands heads with probability $p$ and count the flips until the first head: that is the **wait**. Cut a long run of flips after every head and the pieces are independent waits: many short, a few long, $1/p$ flips on average.

The picture does this with $p = 1/8$: a green 1 is a success, and a black bar cuts the tape after it. Below, the lengths so far are counted against the law (rust dots). Press Step for one trial, Play to keep going, or "+100 chunks" to watch the histogram settle on the dots.

![A tape of 40 trials cut after every success, and a histogram of 300 piece lengths that falls from length 1 and follows the rust dots of the law.](assets/waiting.svg)

### What it is

Take independent trials, each a success with probability $p$, $0 < p \le 1$. The **waiting time** $T$ is the position of the first success. A trial is anything that succeeds independently with a fixed chance: a coin, a file position whose hash has $k$ chosen bits all zero ($p = 2^{-k}$), a probe for a free slot in a hash table.

### The geometric law

![The geometric law for p = 1/8: bars that fall by 7/8 at each step from 0.125, with the mean 8 and one standard deviation, 7.48, marked.](assets/law.svg)

> <a id="geometric-law"></a>
> **Geometric law:** $T$ is geometric with parameter $p$:
>
> $$
> \begin{gathered}
> \Pr[T > t] = (1-p)^t, \qquad \Pr[T = t] = (1-p)^{t-1}\, p, \\
> \mathbb{E}[T] = \frac{1}{p}, \qquad \operatorname{Var}[T] = \frac{1-p}{p^2}.
> \end{gathered}
> $$

**Why.** The wait is longer than $t$ exactly when the first $t$ trials all fail, which happens with probability $(1-p)^t$; so each bar is $1 - p$ times the one before. Adding up the tail gives the mean, $\sum_{t \ge 0} (1-p)^t = 1/p$ (Mitzenmacher and Upfal, section 2.4).

So a success with $p = 2^{-k}$ takes $2^k$ trials on average, and the spread is almost as large as the mean: the most likely wait is 1, and waits of several times the mean are not rare.

### The wait has no memory

![The tail P(T > t) for p = 1/8 on a log scale, a straight line; after s = 8 a dashed copy of it starts again at 1.](assets/memoryless.svg)

> <a id="memoryless"></a>
> **No memory:** for $p < 1$ and all whole numbers $s, t \ge 0$,
>
> $$
> \Pr[T > s + t \mid T > s] = \Pr[T > t],
> $$
>
> so after $s$ failures the wait that is left has the same law as $T$. The geometric law is the only law on $\{1, 2, \dots\}$ with this property.

**Why.** On a log scale the tail $(1-p)^t$ is a straight line. Knowing that the first $s$ trials failed divides by $(1-p)^s$, which lifts the rest of the line back to 1: the same line, started at $s$. The trials after $s$ are fresh.

### A minimum and a maximum

[Content-defined chunking](../content-defined-chunking/index.md#chunk-length) cuts a file wherever a hash of the last few bytes has $k$ zero bits, so a chunk is one wait with $p = 2^{-k}$. Plain waits are often tiny and sometimes huge, so chunkers add two rules, with $1 \le m \le M$:

- **minimum $m$:** a success in the first $m - 1$ positions of a chunk does not count;
- **maximum $M$:** a chunk that reaches position $M$ without a counted success is cut there.

The chunk length $L$ is then the position of the first counted success at or after $m$, or $M$ if none comes first. Switch the picture above to "Minimum 4, maximum 16": the shaded cells at the start of each chunk do not count, the histogram starts at 4, and a rust bar at 16 collects the chunks cut by the maximum.

> <a id="truncated-mean"></a>
> **Minimum and maximum:** the chunk length $L$ has the mean
>
> $$
> \mathbb{E}[L] = m + \frac{1-p}{p}\,\Big(1 - (1-p)^{M-m}\Big),
> $$
>
> and a share $(1-p)^{M-m}$ of chunks reaches the maximum. Below the maximum, $\Pr[L = \ell] = (1-p)^{\ell - m}\, p$ for $m \le \ell < M$. Without a maximum the mean is $m - 1 + 1/p$.

**Why.** By [no memory](#memoryless) the wait from position $m$ on is a fresh geometric wait, so the law is the geometric one moved $m - 1$ places to the right. The maximum folds the tail beyond $M$ into one spike, the rust bar, and the mean is $m$ plus the tail summed up to $M$. A chunk cut at $M$ is cut by position, not by content.

### Formula against simulation

Each row cuts one stream of independent trials into 400,000 chunks; the rows with $p = 2^{-12}$ are the content-defined chunking note's setting.

| Rule | Mean: law | Mean: simulated | At the maximum: law | At the maximum: simulated |
| --- | ---: | ---: | ---: | ---: |
| $p = 1/8$, minimum 4, maximum 16 | 9.59 | 9.59 | 20.14 % | 20.14 % |
| $p = 2^{-12}$, minimum 2 KiB, maximum 16 KiB | 6,019.39 | 6,022.04 | 3.02 % | 3.03 % |
| $p = 2^{-12}$, minimum 2 KiB, maximum 8 KiB | 5,229.45 | 5,233.26 | 22.31 % | 22.37 % |

Lowering the maximum from 16 KiB to 8 KiB shortens the mean by only 790 bytes, but then more than a fifth of all chunks are cut by position, not by content (from `tools/figures/geometric-waiting-times.py --table`).

### Cost

Sizes: success probability $p$, minimum $m$, maximum $M$, a stream of $n$ trials.

| Operation | Time | Space | Case |
| --- | --- | --- | --- |
| Wait for one success | $1/p$ trials | $O(1)$ | expected; unbounded in the worst case |
| Wait under a minimum and a maximum | at most $m - 1 + 1/p$ trials | $O(1)$ | expected; at most $M$ in the worst case |
| Cut a stream of $n$ trials into chunks | $O(n)$, $O(1)$ per trial | $O(1)$ beyond the output | worst |

The maximum turns an expected bound into a worst-case one, at the price of the forced cuts above.

### Remarks

**Two conventions.** Some books count the failures before the first success, $T - 1$, with mean $(1-p)/p$; this note counts the trials, success included.

**Real data.** A chunker's trials come from overlapping windows, so they are not quite independent, and on repetitive data the law fails; the content-defined chunking note measures real data.

### References

- Michael Mitzenmacher and Eli Upfal. *Probability and Computing: Randomization and Probabilistic Techniques in Algorithms and Data Analysis*, 2nd edition. Cambridge University Press, 2017. Section 2.4, "The Geometric Distribution". ISBN 978-1-107-15488-9. [Contents (PDF)](https://assets.cambridge.org/97811071/54889/frontmatter/9781107154889_frontmatter.pdf).
- Athicha Muthitacharoen, Benjie Chen and David Mazières. A Low-Bandwidth Network File System. *Proceedings of the 18th ACM Symposium on Operating Systems Principles (SOSP '01)*, pages 174–187, 2001. [doi:10.1145/502034.502052](https://doi.org/10.1145/502034.502052). Section 3.1.1: content-defined cuts with a minimum and a maximum chunk size.

### Where it is used

- [Content-Defined Chunking, Chunk length](../content-defined-chunking/index.md#chunk-length): the chunk lengths of the plain rule follow the [geometric law](#geometric-law) with $p = 2^{-k}$, and the mean and the share of forced cuts with a minimum and a maximum are the [formulas above](#truncated-mean).
<!-- recovered:end -->

## Items to Recheck

- Written by an agent, revised after an educational review; not reviewed by the author.
- "At the maximum" counts chunks of length exactly $M$; the chunking note's "cuts forced at $M$" differs by a factor $1 - p$, negligible for $p = 2^{-12}$.
- Mitzenmacher and Upfal, section 2.4, checked against the publisher's table of contents only.
- The animation's seed (249) was chosen so that the first chunks are typical under both rules.

## Used in / Applications

- [Content-Defined Chunking](../content-defined-chunking/index.md)
