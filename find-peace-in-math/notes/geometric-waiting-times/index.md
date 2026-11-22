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

None beyond basic probability: independence, expectation and variance.

## Writing

<!-- recovered:start -->
### The idea

Flip a coin that lands heads with probability $p$ until it lands heads. The number of flips is the wait. Cut a long run of flips after every head and the pieces have the lengths of independent waits: many short ones, a few long ones, and on average $1/p$ flips. A chunker that cuts a file where a hash value has $k$ zero bits does exactly this with $p = 2^{-k}$. Its two safety rules, "no cut in the first $m - 1$ positions" and "always cut at $M$", shift the waits to the right and fold their long tail into a spike at $M$.

The picture runs this on trials with $p = 1/8$. A success is filled green; a trial in the first $m - 1$ positions of a chunk is shaded, because a success there does not count; a black bar is a cut at a success and a rust bar a cut at the maximum. Below, the lengths of all chunks so far are counted against the law. Press Play or Step to add trials, or "+100 chunks" to watch the histogram settle on the law; switch the rule to see the plain geometric law.

![A tape of 40 trials, 0 or 1, in two rows, cut into chunks with minimum 4 and maximum 16, and below it a histogram of the lengths of 300 chunks. The histogram has no bars below 4, falls from 4 to 15, and has a rust bar at 16 for the chunks cut at the maximum; the expected counts of the law are drawn as dots joined by a rust line and follow the bars.](assets/waiting.svg)

### What it is

Let $X_1, X_2, \dots \in \{0, 1\}$ be independent trials with $\Pr[X_i = 1] = p$, $0 < p \le 1$. The **waiting time** is the position of the first success,

$$
T = \min\{\, i \ge 1 : X_i = 1 \,\}.
$$

A trial is anything that succeeds independently with a fixed chance: a coin, a position whose hash has $k$ chosen bits all zero ($p = 2^{-k}$), a probe that finds a free slot in a hash table.

### The geometric law

![The geometric law for p = 1/8, drawn as bars for lengths 1 to 32. The first bar is the tallest, at 0.125, and every next bar is 7/8 of the one before. A dashed line marks the mean 8, and a bar of one standard deviation, 7.48, is drawn around it.](assets/law.svg)

> <a id="geometric-law"></a>
> **Geometric law:** $T$ is geometric with parameter $p$:
>
> $$
> \begin{gathered}
> \Pr[T > t] = (1-p)^t, \qquad \Pr[T = t] = (1-p)^{t-1}\, p, \\
> \mathbb{E}[T] = \frac{1}{p}, \qquad \operatorname{Var}[T] = \frac{1-p}{p^2}.
> \end{gathered}
> $$

**Why.** The wait is longer than $t$ exactly when the first $t$ independent trials all fail, which gives the tail; each bar in the picture is $1 - p$ times the one before it. The mean is the sum of the tail, $\sum_{t \ge 0} (1-p)^t = 1/p$ (Mitzenmacher and Upfal, section 2.4).

A rare success, $p = 2^{-k}$, takes $2^k$ trials on average, and the standard deviation, $\sqrt{1-p}/p$, is almost as large as the mean: the single most likely wait is 1, and waits several times the mean are not rare.

### The wait has no memory

![The tail P(T > t) for p = 1/8 drawn on a log scale, where it is a straight line falling from 1. A vertical line marks s = 8. From there a dashed line starts again at 1 and falls with the same slope: the tail of the wait that is left after 8 failures, which is the first line moved 8 to the right.](assets/memoryless.svg)

> <a id="memoryless"></a>
> **No memory:** for $p < 1$ and all integers $s, t \ge 0$,
>
> $$
> \Pr[T > s + t \mid T > s] = \Pr[T > t],
> $$
>
> so after $s$ failures the wait that is left has the same geometric law as $T$. The geometric law is the only law on $\{1, 2, \dots\}$ with this property.

**Why.** On a log scale the tail $(1-p)^t$ is a straight line, and conditioning on $T > s$ divides by $(1-p)^s$, which lifts the rest of the line back to 1: the same line, started at $s$. Equivalently, the trials after position $s$ are fresh independent trials, whatever happened before.

For a chunker this means that the position of the last cut says nothing about where the next candidate falls: after the $m - 1$ skipped positions the wait starts from scratch.

### A minimum and a maximum

A **chunk rule** with bounds $1 \le m \le M$ ignores successes in the first $m - 1$ positions of a chunk and cuts at $M$ if no counted success came first. With positions counted from the start of the chunk, the length is

$$
L = \min(T_m, M), \qquad T_m = \min\{\, i \ge m : X_i = 1 \,\}.
$$

This is the rule of [content-defined chunking](../content-defined-chunking/index.md#chunk-length), with a success at every candidate cut.

![The law of the chunk length for p = 1/8 with minimum 4 and maximum 16. There are no bars below 4. From 4 to 15 the bars fall by 7/8 at each step, starting at 0.125, and at 16 a single taller bar in rust holds the mass 0.201 of all chunks that reached the maximum. A dashed line marks the mean 9.59.](assets/truncated.svg)

> <a id="truncated-mean"></a>
> **Minimum and maximum:** the chunk length $L$ has the law
>
> $$
> \Pr[L = \ell] = (1-p)^{\ell - m}\, p \quad (m \le \ell < M), \qquad \Pr[L = M] = (1-p)^{M-m},
> $$
>
> and the mean
>
> $$
> \mathbb{E}[L] = m + \frac{1-p}{p}\,\Big(1 - (1-p)^{M-m}\Big).
> $$
>
> A share $(1-p)^{M-m}$ of chunks reaches the maximum. Without a maximum the mean is $m - 1 + 1/p$.

**Why.** By [no memory](#memoryless) the wait from position $m$ on is geometric, which shifts the law $m - 1$ places to the right; the maximum folds the tail beyond $M$ into the spike at $M$, the rust bar in the picture. The mean is $m$ plus the geometric tail summed up to the cut, a finite geometric series.

The minimum adds about $m$ to the mean; the maximum removes the tail beyond it and puts a spike of mass $(1-p)^{M-m} \approx e^{-(M-m)p}$ at $M$. Each cut depends only on the trials since the previous one, so the chunks of a long stream are independent copies of $L$: their average tends to $\mathbb{E}[L]$, and $n$ trials give about $n / \mathbb{E}[L]$ chunks.

### Formula against simulation

Each row cuts one stream of independent trials (uniform $k$-bit integers, a success at 0) into 400,000 chunks. The standard deviation of a row with a maximum is computed from the law above. The rows with $p = 2^{-12}$ are the setting of the content-defined chunking note; the last row has LBFS's 13-bit rule with its 2 KiB minimum and 64 KiB maximum (Muthitacharoen, Chen and Mazières 2001, section 3.1.1).

| Trials | Mean: law | Mean: simulated | sd: law | sd: simulated | At the maximum: law | At the maximum: simulated |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| $p = 1/8$, plain | 8.00 | 8.01 | 7.48 | 7.51 | | |
| $p = 1/8$, minimum 4, maximum 16 | 9.59 | 9.59 | 4.33 | 4.33 | 20.14 % | 20.14 % |
| $p = 2^{-12}$, plain | 4,096.00 | 4,095.72 | 4,095.50 | 4,094.22 | | |
| $p = 2^{-12}$, minimum 2 KiB, maximum 16 KiB | 6,019.39 | 6,022.04 | 3,635.07 | 3,637.63 | 3.02 % | 3.03 % |
| $p = 2^{-12}$, minimum 2 KiB, maximum 8 KiB | 5,229.45 | 5,233.26 | 2,170.70 | 2,172.10 | 22.31 % | 22.37 % |
| $p = 2^{-13}$, minimum 2 KiB, maximum 64 KiB | 10,235.47 | 10,236.21 | 8,164.12 | 8,168.36 | 0.04 % | 0.05 % |

Every simulated mean is within about one standard error, $\mathrm{sd}/\sqrt{400{,}000}$, of the law. Lowering the maximum from 16 KiB to 8 KiB shortens the mean by only 790 bytes but cuts more than a fifth of all chunks by position, where a cut no longer moves with the content. The table comes from `tools/figures/geometric-waiting-times.py --table`.

### Cost

Sizes: success probability $p$, minimum $m$, maximum $M$, a stream of $n$ trials cut into $c \approx n / \mathbb{E}[L]$ chunks.

| Operation | Time | Space | Case |
| --- | --- | --- | --- |
| Wait for one success by running trials | $1/p$ trials | $O(1)$ | expected; unbounded in the worst case |
| Wait under a minimum and a maximum | $\mathbb{E}[L] \le m - 1 + 1/p$ trials | $O(1)$ | expected; at most $M$ in the worst case |
| Cut a stream of $n$ trials into chunks | $O(n)$, $O(1)$ per trial | $O(1)$ beyond the output | worst |
| Keep the cut positions | — | $O(c)$ | expected |
| Draw $T$ directly as $\lceil \ln U / \ln(1-p) \rceil$, $U$ uniform on $(0, 1)$ | $O(1)$ | $O(1)$ | worst |
| Mean, tail or share at the maximum from the formulas | $O(1)$ | $O(1)$ | worst |

Drawing $T$ directly works because $\Pr[\lceil \ln U / \ln(1-p) \rceil > t] = \Pr[U < (1-p)^t] = (1-p)^t$, so a simulation can jump from success to success instead of drawing every trial; the table above draws every trial on purpose.

### Remarks

**Two conventions.** Some books count the failures before the first success, $T - 1$, with mean $(1-p)/p$ and the same variance. This note counts the trials, success included.

**The continuous version.** With a trial every $\Delta$ seconds and $p = \lambda\Delta$, the tail $(1 - \lambda\Delta)^{x/\Delta}$ tends to $e^{-\lambda x}$ as $\Delta \to 0$: the exponential law, the memoryless law on $[0, \infty)$.

**Probabilities that change with the position.** If position $i$ of a chunk succeeds with probability $p_i$, the tail becomes the product $\Pr[L > \ell] = \prod_{i=m}^{\ell} (1 - p_i)$ and the mean is $m + \sum_{\ell=m}^{M-1} \Pr[L > \ell]$. FastCDC's normalized chunking is such a rule: a harder test before the target size and an easier one after it, which narrows the spread of lengths (Xia et al. 2016).

**When trials are not independent.** A chunker's trials are hash bits of overlapping windows, so they are not literally independent, and on repetitive data the law fails: a repeated stretch shows the same windows again and again. The content-defined chunking note measures how close real data comes.

### References

- Michael Mitzenmacher and Eli Upfal. *Probability and Computing: Randomization and Probabilistic Techniques in Algorithms and Data Analysis*, 2nd edition. Cambridge University Press, 2017. Section 2.4, "The Geometric Distribution". ISBN 978-1-107-15488-9. [Contents (PDF)](https://assets.cambridge.org/97811071/54889/frontmatter/9781107154889_frontmatter.pdf).
- Athicha Muthitacharoen, Benjie Chen and David Mazières. A Low-Bandwidth Network File System. *Proceedings of the 18th ACM Symposium on Operating Systems Principles (SOSP '01)*, pages 174–187, 2001. [doi:10.1145/502034.502052](https://doi.org/10.1145/502034.502052), [PDF](https://pdos.csail.mit.edu/papers/lbfs:sosp01/lbfs.pdf).
- Wen Xia, Yukun Zhou, Hong Jiang, Dan Feng, Yu Hua, Yuchong Hu, Qing Liu and Yucheng Zhang. FastCDC: a Fast and Efficient Content-Defined Chunking Approach for Data Deduplication. *2016 USENIX Annual Technical Conference (USENIX ATC 16)*, pages 101–114. [Paper page](https://www.usenix.org/conference/atc16/technical-sessions/presentation/xia).

### Where it is used

- [Content-Defined Chunking, Chunk length](../content-defined-chunking/index.md#chunk-length): the chunk lengths of the plain rule follow the [geometric law](#geometric-law) with $p = 2^{-k}$, and the mean and the share of forced cuts with a minimum and a maximum are the [formulas above](#truncated-mean).
- [Content-Defined Chunking, An edit moves only nearby cuts](../content-defined-chunking/index.md#an-edit-moves-only-nearby-cuts): the chance that the cuts agree again after an edit, about $e^{-m/2^k}$ per candidate, is a tail of the geometric law.
<!-- recovered:end -->

## Items to Recheck

- Written by an agent; the author has not reviewed this version yet. Rewritten without proofs after rule 12 (23 November 2026).
- Anchors other pages may use: `geometric-law`, `memoryless`, `truncated-mean`.
- "At the maximum" counts chunks of length exactly $M$, which includes the share $p$ of them with a success at position $M$ itself; the content-defined chunking note calls the same share "cuts forced at $M$". The two differ by a factor $1 - p$, negligible for $p = 2^{-12}$.
- Mitzenmacher and Upfal, section 2.4, was checked against the publisher's table of contents only.
- The LBFS bounds were checked in the paper text (section 3.1.1). LBFS ignores candidates "in the first 2K after a breakpoint"; whether that makes the first counted position 2048 or 2049 is left open, and the table uses $m = 2048$.
- The table is one run of `geometric-waiting-times.py --table` with fixed seeds (about 40 s).

## Used in / Applications

- [Content-Defined Chunking](../content-defined-chunking/index.md)
