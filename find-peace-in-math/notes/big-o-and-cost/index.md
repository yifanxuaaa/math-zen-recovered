---
id: "note-big-o-and-cost"
type: "note"
title: "Big-O and Cost: Worst, Expected and Amortized"
primary_topic: "foundations"
status: "draft"
origin: "new"
tags: []
---

# Big-O and Cost: Worst, Expected and Amortized

> How to say what an operation costs: O, Θ and Ω over sizes with names, how fast the common counts grow at real sizes, and the four cases a Cost table names: worst, expected, amortized and exact.

## Prerequisites

- Some programming: loops, arrays and function calls. Powers and logarithms, nothing more.

## Writing

<!-- recovered:start -->
### The idea

Every lesson of "Building a SQLite" ends with a Cost table, and its rows read like "find a table, linear search · worst: O(E)" or "move to the next row · amortized: about (1 + 1/(f − 1))/r page reads". Each row answers one question: when the data grows, how does the work grow? The answer comes in a small vocabulary: an O(·) over sizes with names, and one word for the case, worst, expected, amortized or exact. This note explains that vocabulary with pictures, so the lessons can link here.

The habit under all of it: count steps, not seconds, and watch how the count grows with the input. Seconds depend on the machine; the count does not.

### Upper, tight and lower bounds

Say an operation takes f(n) steps on an input of size n. Big-O does not give f exactly. It names a simple function that f grows like, and it ignores constant factors and small n.

![The cost of an algorithm, a wavy curve, against n. From n0 = 4 on it stays between two straight lines, 1 times n below and 3 times n above, drawn as a shaded band. Staying under 3n is f = O(n); staying over 1n is f = Ω(n); both together is f = Θ(n). Before n0 the cost is above 3n, which does not matter.](assets/bounds.svg)

> <a id="o-theta-omega"></a>
> **O, Θ and Ω:** $f(n) = O(g(n))$ when there are a constant $c$ and a size $n_0$ such that $f(n) \le c\,g(n)$ for every $n \ge n_0$: g is an **upper bound**, and f grows no faster than g. $f(n) = \Omega(g(n))$ when instead $f(n) \ge c\,g(n)$ for some $c > 0$ and every $n \ge n_0$: a **lower bound**, f grows at least as fast. $f(n) = \Theta(g(n))$ when both hold: a **tight bound**, f grows like g.

In the picture the cost wobbles, but from $n_0 = 4$ on it stays between $n$ and $3n$, so it is $\Theta(n)$; before $n_0$ it pokes above $3n$, and that does not count.

- **O is only an upper bound.** Linear search over E names is O(E), and also, truthfully but uselessly, O(E²). A Cost table gives the smallest bound it can, so its O is almost always tight too; the [External-Memory Model](../external-memory-model/index.md#scan) writes Θ to say so.
- **The constant is free.** 3n and 1,000n are both O(n). That is why one formula holds on every machine, and it is also [what O hides](#what-o-hides).
- **Smaller terms vanish.** $n^2 + 100n + 7 = \Theta(n^2)$. For the same reason the base of a logarithm does not matter inside O: $\log_2 n = 3.32 \log_{10} n$.

Ω is the word for what no method can beat: every sort that compares items needs Ω(n log n) comparisons in the worst case (Cormen et al., Theorem 8.1), and reading every row of a table stored r to a page needs Ω(N/r) page reads.

### Sizes with names

A textbook writes O(n), with one n for the size of the input. A database has several sizes that move independently: a table gets more rows without its pages getting bigger. So the lessons give each size its own letter, the same in every lesson. The last column is big.db, the test file of Lesson 3:

| Letter | Size | big.db |
| --- | --- | --- |
| N | rows in a table | 400,000 |
| M | pages in the file | 11,141 |
| P | page size, bytes | 4,096 |
| r | rows in a leaf page | about 36 |
| f | fan-out: children of an interior page | about 384 |
| h | height: pages on a path from the root to a leaf | 3 |
| E | schema entries: tables, indexes, views and triggers | 1 |

> <a id="named-sizes"></a>
> **Named sizes:** a cost is written over the sizes that change it, each with its own letter, and one formula may use several. A scan reads O(N/r) pages for N rows stored r to a leaf; holding a root-to-leaf path takes O(h·P) bytes of RAM, h pages of P bytes.

O(N) would be just as true for the scan, but it would hide the factor that makes the scan cheap: it reads 36 times fewer pages than there are rows, and r depends on the size of a row and on P, not on N. O(h·P) says the same about memory: h grows with N, very slowly, while P is fixed when the file is created, and "O(h)" would hide that each of the h is 4 KiB.

### How fast the counts grow

Four counts make up most of the costs in the lessons: log n (a search that halves the range, or a walk down a B-tree), n (a scan), n log n (a sort) and n² (comparing every pair). Press Play to move n up one power of ten at a time, or drag the slider; then switch the time per step from 1 ns, about one simple operation, to 86 µs, one random page read from the SSD ([latency numbers](../external-memory-model/index.md#latency-numbers)).

![Four counts of steps against n, both on log scales: log n stays near the bottom, n and n log n climb together, n² climbs twice as steeply and reaches 10 to the 18 at n = 10 to the 9. Dashed lines mark how many steps fit in 1 ms, 1 s, 1 day and 1 year at 1 ns a step. At n = 10 to the 9: log n is 30 ns, n is 1 s, n log n is 30 s and n² is 32 years.](assets/growth.svg)

<a id="growth-table"></a>
**The growth table:** the time each count takes at 1 ns a step, with logarithms to base 2.

| n | log n | n | n log n | n² |
| --- | --- | --- | --- | --- |
| 10 | 3 ns | 10 ns | 33 ns | 100 ns |
| 10³ | 10 ns | 1 µs | 10 µs | 1 ms |
| 10⁶ | 20 ns | 1 ms | 20 ms | 17 min |
| 10⁹ | 30 ns | 1 s | 30 s | 32 years |

- **log n is almost free at any size**: 30 steps for a billion items, which is why a lookup through an index stays fast however big the table gets.
- **n is fine in memory and costly on disk**: a billion steps take a second, but a million random page reads take 86 s. A scan survives because it reads N/r pages, in order.
- **n log n is close to n**: the extra factor is about 30 even at 10⁹.
- **n² is fine at a thousand and hopeless at a million**, so the lessons never do anything n² over the rows of a table.

### Worst case and expected cost

The same size of input can cost very different amounts. To find a name among E names, a linear search compares from the front: the first name costs 1 comparison, the last one, or a name that is not there, costs E. Which number goes in the table? The case says.

The picture keeps the same names twice: in a list, and in a [hash table](../hash-tables-and-universal-hashing/index.md) with as many buckets as names, numbered from 0, where a name's hash picks one bucket and only that bucket's short chain is compared. Press Play to look up every name, then one that is missing; move E to change the number of names. A fixed hash function, 32-bit FNV-1a, stands in for a random one.

![Looking up each of 16 names, then one missing name. Top: the names in a list; linear search compares them in order. Middle: the same names in 16 buckets of a hash table, with chains of at most 2. Bottom: comparisons per lookup as pairs of bars: the list climbs from 1 to 16, and 16 again for the missing name; the hash table stays at 1 to 2. Averages over the names found: 8.5 against 1.25.](assets/lookup.svg)

> <a id="worst"></a>
> **Worst case:** the most steps an operation takes over every input of the given sizes. Linear search over E names is O(E) in the worst case: a name that is last, or missing, makes it compare all E. No input does worse, so the worst case is a promise that needs no assumption about the data.

The lessons give the worst case unless they say otherwise: a B-tree lookup reads h pages, and binary search makes at most ⌊log₂ n⌋ + 1 probes. An average needs something random to average over, and a row marked "expected" says what it is.

> <a id="expected"></a>
> **Expected cost:** the average number of steps over random choices that are stated: either the algorithm's own random choices, such as a hash function or a pivot drawn at random, for every input; or inputs drawn at random from a stated distribution.

- **Over the algorithm's own random choices.** A hash table whose hash function is drawn from a universal family looks up a key in O(1) expected time, whatever keys it holds ([Hash Tables, expected lookup](../hash-tables-and-universal-hashing/index.md#expected-lookup)). Quicksort with random pivots is the same kind: O(n log n) expected on every input, O(n²) in the worst case.
- **Over the inputs.** Linear search for a name that is there, every name equally likely, compares (E + 1)/2 names on average. If a program always looks up the last table, it pays E every time.

With 16 names the list averages 8.5 comparisons and its worst is 16; the hash table averages 1.25 and never needs more than 2. With 32 names the list doubles, to 16.5 and 32, and the hash table stays at 1.34 and 3. That is the difference between O(E) and O(1). [Lesson 4](../building-sqlite-04-schema-table/index.md#cost) finds a table by name with a hash table of its own, linear probing in slots kept at most half full: O(1) expected, assuming its hash spreads names as a random one would; a linear search there would be O(E) worst.

**Expected is not typical.** An average says nothing certain about one call: one hash lookup can still walk a long chain, and if every name lands in one bucket, it costs E. When the randomness is in the inputs, the promise holds only for those inputs, and someone who knows a fixed hash function can pick keys that all collide.

### Amortized cost

Some operations are cheap nearly every time and expensive now and then, on a schedule the data structure sets itself. One append to a growing array can copy the whole array, O(n), yet n appends never cost more than 3n in all. Nothing is random here, so expected is the wrong word too.

When the array is full, the next append makes a new array twice the size and copies every element across. Count 1 for writing an element and 1 for each element copied. Press Play to append 33 elements: the row on top is the array, the bars are the cost of each append, and the line is a bank.

![33 appends to an array that starts with 1 slot and doubles when full. Bars show the cost of each append: 1 to write, and at appends 2, 3, 5, 9, 17 and 33 also a copy of every element, 2, 3, 5, 9, 17 and 33 in all. A line shows the bank: each append pays 3, so the bank climbs between copies and each copy spends it, down to 3, never below zero. The array ends with 33 of 64 slots used; total cost 96, 2.9 per append.](assets/doubling.svg)

> <a id="amortized"></a>
> **Amortized cost:** an operation costs O(g) amortized when every sequence of m operations, starting from empty, costs O(m·g) in total, though one operation alone may cost more. Picture a running balance: every operation pays the same fixed price; a cheap step puts the change into a bank, and a rare expensive step spends the bank. If the balance never goes below zero, the fixed price pays for everything.

For the array the price is 3. An append that finds room costs 1 and saves 2. When an array of m slots fills up, the m/2 appends since the last doubling have saved m, enough to copy m elements: the bank holds 33 just before append 33 copies 32 elements and writes one. So 33 appends cost 96, 2.91 each: O(1) amortized, though one append is O(n) (Cormen et al., Section 17.4; Tarjan 1985). Growing by a fixed number of slots instead makes n appends cost Θ(n²), as the [hash tables note](../hash-tables-and-universal-hashing/index.md#amortized-resize) shows.

Amortized is a guarantee about totals, with no probability in it. When a single slow step hurts, such as one request that waits for a big copy, the worst case is the number to look at.

### The B-tree cursor

Lessons 3 and 5 walk a table's rows in order with a cursor that keeps the pages on its path, from the root to the current leaf. The next row is usually the next cell of the leaf it holds: no page read. At the end of a leaf it goes back to the parent it still holds and reads the next leaf, 1 read; at the end of a parent it climbs higher and comes down again, one read per level, up to h − 1. Press Play to walk a small tree:

![A B-tree of height 3: a root, 3 interior pages and 9 leaves of 3 rows, 27 rows. A cursor visits the rows in order. Bars show the page reads at each step: 3 at the first row (root, interior page and leaf), 0 for a row in the same leaf, 1 when it moves to the next leaf, 2 when it also moves to the next interior page. 13 reads for 27 rows: every page once, 0.48 per row.](assets/cursor.svg)

So one step costs O(h) reads in the worst case. But over a full scan the cursor reads every page of the tree once, as [Lesson 3's walk](../building-sqlite-03-b-tree-pages/index.md#walk) shows: about (1 + 1/(f − 1))/r reads a row, 1/r for the leaves plus one interior page for every f − 1 leaves, and O(1) amortized work a step. In the small tree f = 3, so the interior share is large: 13 reads for 27 rows, 0.48 a row, against 1/r = 0.33. In big.db it nearly vanishes: 11,140 reads for 400,000 rows, 0.028 a row, about 1/36.

### Exact counts

> <a id="exact"></a>
> **Exact:** a row marked "exact" gives the count itself, not a bound, the same for every input with the sizes named, so a test can check it to the unit. Counting big.db's rows reads every page of its tree once: 11,140 page reads, plus the 100-byte header, predicted and then measured in [Lesson 3](../building-sqlite-03-b-tree-pages/index.md#cost).

### What O hides

O drops constant factors, and on a real machine the constants are large and uneven.

- **The constant per step.** Two programs both read all 10⁶ rows of a table, so both are O(N). One spends 7 ns on a row, the other 9 ns: 7 ms against 9 ms. O calls them equal, and for how the time grows they are. When the O is the same, or n is small, the constant is all that is left to choose by, and it is measured, not derived: the lessons give measured times beside every table. Across different growths it stops mattering: at n = 10⁶ an n² method a hundred times cheaper per step still takes 10 s, against 20 ms for n log₂ n.
- **What a step is.** A step may be an addition, under a nanosecond, or a page read from an SSD, 86 µs. For data on disk the [External-Memory Model](../external-memory-model/index.md#io-cost) counts block reads, not instructions, which is why the lessons have a column for page reads and another for CPU time.
- **Caches.** A load from the L1 cache took 1.55 ns on the Mac of the External-Memory Model note, a load from a random place in RAM about 190 ns. Two O(n) loops over the same data, one in order and one jumping around, can differ a hundredfold; for a handful of names, a list read in order can beat a hash table.

So read a cost in two parts: the O(·) says how it grows and which sizes drive it; the measured times and each lesson's sentence on what dominates say what the constant turned out to be.

### Cost

Sizes: n elements of an array or items to search or sort; E names; N rows, r rows in a leaf, f fan-out, h height, P page size. Time is counted in steps (comparisons, elements written or copied) unless page reads are named. Space is the memory the structure holds, or the extra memory an operation needs.

| Operation | Time | Space | Case |
| --- | --- | --- | --- |
| Append to a growing array that doubles | O(1) amortized; O(n) worst for one append | O(n) | amortized |
| Read element i of an array | 1 step, O(1) | O(1) extra | exact |
| Linear search over E names | O(E): E comparisons for a missing name | O(1) extra | worst |
| Linear search for a name that is there, all equally likely | (E + 1)/2 comparisons on average, O(E) | O(1) extra | expected, over inputs |
| Hash lookup, E names, random hash function | O(1) expected; O(E) worst | O(E) for the table | expected, over the hash function |
| Hash insert, table doubles when full | O(1) amortized expected; O(E) worst for one insert | O(E) | amortized |
| [Binary search](../binary-search/index.md) over n sorted items | O(log n): at most ⌊log₂ n⌋ + 1 probes | O(1) extra | worst |
| Sort n items, merge sort | O(n log n) | O(n) extra | worst |
| Sort n items, quicksort with random pivots | O(n log n) expected; O(n²) worst | O(log n) expected, the stack | expected, over the pivots |
| Any sort by comparisons | Ω(n log n) comparisons | – | worst, lower bound |
| B-tree cursor: next row | O(1) amortized over a scan, about (1 + 1/(f − 1))/r page reads; O(h) worst | O(h·P) | amortized |
| Walk all N rows of a B-tree table | (N/r)(1 + 1/(f − 1)) page reads, every page once | O(h·P) | exact |

All but the last two rows run in memory, where what dominates in practice is how many cache lines they touch; the last two read pages, and there the page reads dominate.

### References

1. Thomas H. Cormen, Charles E. Leiserson, Ronald L. Rivest and Clifford Stein. *Introduction to Algorithms*, 3rd edition. MIT Press, 2009. Chapter 3, "Growth of Functions" (O, Θ and Ω); Chapter 5 (probabilistic analysis); Sections 7.3–7.4 (randomized quicksort); Theorem 8.1 (the lower bound for comparison sorts); Chapter 11 (hash tables); Chapter 17, "Amortized Analysis" (dynamic tables in Section 17.4).
2. Robert Endre Tarjan. "Amortized Computational Complexity." *SIAM Journal on Algebraic and Discrete Methods* 6(2), 1985, pp. 306–318. [doi:10.1137/0606031](https://doi.org/10.1137/0606031)
3. Donald E. Knuth. "Big Omicron and Big Omega and Big Theta." *ACM SIGACT News* 8(2), 1976, pp. 18–24. [doi:10.1145/1008328.1008329](https://doi.org/10.1145/1008328.1008329)

### Where it is used

- [The Database File, Cost](../building-sqlite-01-file-and-pages/index.md#cost): every row is [exact](#exact) and O(1); opening reads 100 bytes whatever the file's size.
- [B-Tree Pages, Cost](../building-sqlite-03-b-tree-pages/index.md#cost): costs over [named sizes](#named-sizes); walking the rows is [exact](#exact), 11,140 page reads on big.db.
- [The Schema Table, Cost](../building-sqlite-04-schema-table/index.md#cost): a linear search over E entries, O(E) [worst](#worst), against its hash table's O(1) [expected](#expected) lookup and O(1) [amortized](#amortized) insert.
- [A Full Table Scan, Cost](../building-sqlite-05-full-table-scan/index.md#cost): counts the cursor's next row as about (1 + 1/(f − 1))/r reads [amortized](#amortized), up to h − 1 [worst](#worst).
- [Inserting into a Leaf Page, Cost](../building-sqlite-10-inserting-into-a-leaf/index.md#cost): plans an [exact](#exact) insert of h reads and 2 writes, and a [worst case](#worst) that defragments the page.
- [Splitting Pages, Cost](../building-sqlite-11-splitting-pages/index.md#cost): plans splits as rare, O(1/r) extra writes per insert [amortized](#amortized), every level in the [worst case](#worst).
- [Deleting Rows and Merging Pages, Cost](../building-sqlite-12-deleting-and-merging/index.md#cost): plans rebalancing as O(1) [amortized](#amortized), every level in the [worst case](#worst).
- [The Write-Ahead Log, Cost](../building-sqlite-16-write-ahead-log/index.md#cost): plans an O(1) [expected](#expected) wal-index lookup and an [exact](#exact) commit of D frames.
- [Hash Tables and Universal Hashing](../hash-tables-and-universal-hashing/index.md#expected-lookup): the details behind the [expected](#expected) lookup and the [amortized](#amortized) resize.
- [B-Trees, Cost](../b-trees/index.md#cost): [worst-case](#worst) search and insert bounds over the minimum degree t.
- [The External-Memory Model](../external-memory-model/index.md#io-cost): counts block reads, the change of unit in [what O hides](#what-o-hides), and writes tight bounds, [Θ](#o-theta-omega).
<!-- recovered:end -->

## Items to Recheck

- Written by an agent; the author has not reviewed this version yet. Status is draft. Following rule 12 and the decision of 23 November 2026, no proofs: each result is stated with a citation and a reason in a sentence, and taught with pictures. Revised after a review on 23 November 2026: E for schema entries, Lesson 4's hash table, shorter text.
- Numbers from other notes. 1.55 ns for an L1 load, about 190 ns for a random RAM load and 86 µs for a random 4 KiB page read from the SSD are the External-Memory Model note's measurements (Apple M3 Max, macOS 26.4.1, 23 November 2026). "1 ns a step" is a round figure, not a measurement. big.db's 400,000 rows, 11,141 pages in the file (45,633,536 / 4,096), 11,140 tree pages (11,111 leaves and 29 interior), r ≈ 36, f ≈ 384 and h = 3 are from Lesson 3 and the External-Memory Model note; "11,140 page reads plus the header, predicted and measured" from Lesson 3's measured table. big.db's schema has one entry, the table t (E = 1): `minisql/tests/fixtures/make.sh` creates nothing else in it. Lesson 4's hash table (linear probing, at most half full, 16 or more slots numbered from 0) is described from Lesson 4 as of 23 November 2026.
- Numbers computed by `math-zen/tools/figures/big-o-and-cost.py`, which prints them: the growth table (log₂ 10⁹ = 29.9, rounded to 30; 10¹² ns = 17 min; 10¹⁸ ns = 32 years); 10⁶ random page reads = 86 s; 10⁶ rows at 7 ns and 9 ns = 7 ms and 9 ms (an illustration with chosen costs per row, not a measurement); n²/100 at 10⁶ = 10 s against n log₂ n = 20 ms; the doubling array (costs 1, 2, 3, 1, 5, …, 33; bank never below 2; 96 for 33 appends, 2.91 each); the lookups for E = 16 (list 8.5 and 16, hash 1.25 and 2) and E = 32 (16.5 and 32; 1.34 and 3), with FNV-1a mod E over the 32 names in the script; the cursor (13 reads for 27 rows, 0.48 a row; 1/r = 0.33; (1 + 1/(f − 1))/r = 0.5); big.db 11,140 / 400,000 = 0.028 a row, and (N/r)(1 + 1/(f − 1)) = 11,140 for r = 36, f = 384.
- Cormen et al., 3rd edition: chapter, section and theorem numbers (Chapter 3, Chapter 5, Sections 7.3–7.4, Theorem 8.1, Chapter 11, Chapter 17, Section 17.4) are from memory and not checked against the book; the 4th edition (2022) renumbers chapters (amortized analysis becomes Chapter 16).
- Tarjan 1985: volume, issue, pages 306–318 and the DOI are from memory. Knuth 1976: the issue, pages and DOI are from memory.
- "Quicksort with random pivots needs O(log n) stack, expected" holds for the usual implementation; one that recurses into the smaller part first needs O(log n) in the worst case. Not cited.
- The bounds picture's cost curve, 1.5n + 4 + 2 sin(1.7n), is made up to show the definition; the script checks that it stays between n and 3n from n₀ = 4 on.
- Lessons 5, 10, 11, 12 and 16 are planned; their "Where it is used" bullets say what their planned Cost tables give, and should be rechecked when they are written. Lesson 5's worst case for one step ("up to h − 1" reads) assumes the cursor keeps the pages on its path, as in Lesson 3's walk.
- The binary search note is still planned; ⌊log₂ n⌋ + 1 is the usual bound for the worst number of probes and should agree with that note when it is written.

## Topic

[Algorithms & Data Structures](../../topics/algorithms/index.md)
