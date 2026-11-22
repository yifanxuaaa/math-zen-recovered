---
id: "note-external-memory-model"
type: "note"
title: "The External-Memory Model"
primary_topic: "memory-and-disk"
status: "draft"
origin: "new"
tags: []
---

# The External-Memory Model

> Why programs that work on data from disk count block reads instead of instructions: the memory hierarchy in real numbers, blocks of B items, the cost of a scan and of a search, sequential against random reads, and why databases use fixed-size pages.

## Prerequisites

- [Big-O and Cost](../big-o-and-cost/index.md): $O$, $\Theta$, worst case.
- [Binary Search and Sorted Keys](../binary-search/index.md): halving a sorted range until one key is left.

## Writing

<!-- recovered:start -->
### The idea

The usual way to judge an algorithm is to count its steps: comparisons, additions, loads from memory. That works while the data is in memory. Once it is on a disk, one read from the disk costs as much as about 450 loads from RAM, or 55,000 loads from the fastest cache, and the steps stop mattering. What matters is how many times the program goes to the disk, and the disk always answers with a whole block.

So the **external-memory model** counts only that: blocks moved between disk and memory. This note shows where the model comes from, with numbers measured on a Mac, and what it says about scanning and searching. The database lessons, "Building a SQLite", count their cost in page reads for this reason, and link here.

### The memory hierarchy

A computer keeps data in several places at once, each larger and slower than the one before: small caches beside each processor core, RAM, and storage, today usually an SSD. The operating system also keeps recently read parts of files in spare RAM, its **page cache**, so that reading them again does not go to the SSD.

Press Step to go down the ladder. The bars are on a log scale: each grid line is ten times slower than the one before.

![The memory hierarchy on a log scale, top to bottom: L1 cache, 128 KiB a core, 1.5 ns a random load; L2 cache, 16 MiB, 9 ns; RAM, 36 GiB, about 0.2 µs; the OS page cache, part of RAM, 1.6 µs for a 4 KiB pread; the SSD, 1 TB, 86 µs for a random 4 KiB pread; a hard disk, about 8 ms a seek. All but the disk are measured on an Apple M3 Max in 2026; open marks are the classic table of 2001 (0.5 ns, 7 ns, 100 ns, 8 ms) and about 2012 for the SSD (150 µs).](assets/ladder.svg)

> <a id="latency-numbers"></a>
> **Latency numbers:** one access at a random place costs about 1 ns in the L1 cache, 10 ns in L2, 100 to 200 ns in RAM, a few µs for a file read served by the OS page cache, about 100 µs from an SSD and about 10 ms from a hard disk. Each step down is roughly 10 to 100 times slower; from RAM to the SSD it is about 450 times.

If an L1 load took one second, a RAM load would take about 2 minutes, a read from the page cache 17 minutes, a read from the SSD 15 hours, and a hard disk seek 60 days.

**SSDs changed the numbers.** The models and the databases were designed for spinning disks, where each random read waits for an arm to move and the platter to turn: milliseconds. An SSD has no moving parts and answers a random read in tens of microseconds, about a hundred times sooner. But RAM did not get faster by the same factor, so a read from storage still costs hundreds of RAM loads, and the model still holds.

**Where the OS page cache fits.** A `pread` does not go straight to the SSD: the kernel first looks in its page cache. If the page is there because something read it recently, the call copies it from RAM, 1.4 to 1.8 µs here, fifty times less than the 86 µs of a read from the SSD. In the model below, M is then all the RAM that holds the data, and only a read that misses every cache is a block read. That is why the lessons count page reads, the calls that may go to the disk, and say whether a timing was taken with a cold or a warm cache. Even a cache hit in the kernel costs a system call and a 4 KiB copy, so [Lesson 9](../building-sqlite-09-pager-and-page-cache/index.md) builds minisql's own cache, the pager, which hands back a page it already holds without either.

<details>
<summary>The numbers in a table, and how they were measured</summary>

| Level | Size on this Mac | Moves data in | One access, measured here | Classic table |
| --- | --- | --- | --- | --- |
| L1 cache | 128 KiB a core | lines of 128 B | 1.5 ns, random load | 0.5 ns (2001) |
| L2 cache | 16 MiB for 5 cores | lines of 128 B | 9.3 ns, random load | 7 ns (2001) |
| RAM | 36 GiB | lines of 128 B | 150 to 230 ns, random load | 100 ns (2001) |
| OS page cache | part of RAM | pages of 16 KiB | 1.4 to 1.8 µs, 4 KiB `pread` | none |
| SSD | 1 TB | blocks of 4 KiB | 86 µs, random 4 KiB `pread` | 150 µs (~2012) |
| Hard disk | none here | sectors | not measured | 8 ms a seek (2001), 10 ms (~2012) |

**Where the numbers come from.** The "classic" column is the table in Peter Norvig's essay "Teach Yourself Programming in Ten Years" (2001), and, for the SSD, the "Latency Numbers Every Programmer Should Know" table credited to Jeff Dean, with figures from about 2012. The measured column is a small C program run twice on an Apple M3 Max with 36 GiB of RAM and a 1 TB Apple SSD, macOS 26.4.1, on 23 November 2026, each figure the median of three runs. The cache and RAM rows follow a chain of pointers in random order through 32 KiB, 2 MiB and 1 GiB of memory, so that each load must wait for the one before; the RAM figure includes finding the memory page as well as the load. The SSD rows read a 2 GiB file with `pread` after `fcntl(F_NOCACHE)`, which asks macOS not to keep the file's data in its page cache, so each read goes to the drive; they issue one read at a time, while an SSD can serve many at once. The page cache row reads the same file after reading it whole twice.

</details>

### Memory moves in blocks

No level of the ladder hands over a single byte. The caches move **lines** of 128 bytes; the operating system manages memory and its page cache in **pages** of 16 KiB on this Mac; the SSD reads and writes **blocks** of 4 KiB; a SQLite file is cut into pages of 4 KiB. Ask for one byte, and the whole block that holds it comes along.

> <a id="blocks"></a>
> **Blocks:** memory and storage move data in fixed-size blocks of B bytes. Reading one byte brings in the whole block that holds it, so one block read costs about the same whether the program uses 1 byte of it or all B.

Measured on the same SSD, reads at random places with the page cache bypassed:

| Bytes asked for | Time per read |
| --- | --- |
| 1 | 113 to 116 µs |
| 4 KiB | 86 µs |
| 16 KiB | 111 to 113 µs |
| 64 KiB | 161 µs |

Asking for one byte was slower than asking for 4 KiB: 113 to 116 µs against 86 µs, about what 16 KiB cost. Why is a guess: perhaps the system fetched a whole 16 KiB memory page to hand back one byte. Either way a byte never came cheaper than a block. Sixteen times the bytes, from 4 KiB to 64 KiB, cost less than twice the time. What a read costs is mostly the trip, not the bytes it carries.

### The model

![The external-memory model. Above, the CPU and a memory that holds M items, drawn as M/B = 4 slots of one block each. Below, the disk: N items in N/B blocks of B items. An arrow carries one whole block between them; each block moved costs 1. Work on items already in memory costs nothing.](assets/model.svg)

Alok Aggarwal and Jeffrey Vitter turned this into a model in 1988. It keeps only two levels, a memory and a disk, and only what makes the disk different: it is read in blocks, and reading is what costs.

> <a id="io-cost"></a>
> **I/O cost:** in the external-memory model, the data is N items on a disk, stored in blocks of B items, and memory holds M items, that is M/B blocks. An algorithm's cost is the number of blocks it moves between disk and memory, reads and writes; anything it does with items already in memory is free.

N, M and B are counted in the same unit, items: with bytes as items, memory is M bytes and a block is B bytes; with rows of a table, a block is a page and B the rows that fit in it. The model ignores the CPU entirely, which is fair when one block read costs as much as tens of thousands of loads from the cache. The paper also lets several blocks move at once; here one block moves at a time. Its main result is the cost of sorting, $\Theta\big(\frac{N}{B}\log_{M/B}\frac{N}{B}\big)$ block moves, which is what an external merge sort achieves.

**Letters in the database lessons.** There a block is a page of P bytes, 4,096 by default, and some letters mean other things:

| This note | In the lessons |
| --- | --- |
| B, items in a block | r, rows in a leaf page, or f, children of an interior page |
| M/B, memory counted in blocks | B, pages in minisql's own cache |
| N/B, the data counted in blocks | about M, pages in the file |

### Scanning

The simplest thing to do with data on disk is to read all of it, in order. Press Step to read one block in both rows: the top scan uses every item, the bottom one only one item per block.

![A scan of 48 items stored 8 to a block, 6 blocks. Top: every item is used, 48 items. Bottom: one item per block is used, 6 items. Both read the same 6 blocks, because a block is read whole either way.](assets/scan.svg)

> <a id="scan"></a>
> **Scan:** reading N items stored one after another costs $\lceil N/B \rceil$ block reads, $\Theta(N/B)$, whatever the program does with each item, and needs only one block of memory at a time.

In the 45 MB test file of the database lessons, big.db, a table of 400,000 rows fills 11,111 leaf pages of 36 or 37 rows each, plus 29 interior pages. Counting its rows reads those 11,140 pages, not 400,000: B is about 36 here. The bottom row of the picture is the other lesson: a query that wants one value from each page still reads every page.

### Searching

Finding one item in a sorted file is where block counting changes the answer. Binary search halves the range at every probe, so in memory it needs $\log_2 N$ probes. On disk, each probe that lands in a block not yet read costs a read, and the first probes are far apart. Only near the end, once the range is narrower than one block, do the probes fall into a block already in memory.

A [B-tree](../b-trees/index.md) puts many keys in each node and makes each node one block, so one read chooses among B subtrees instead of two. Press Play to run the same lookup both ways over the same blocks, and move the sliders to change the block size and the key.

![Finding key 45 among keys 1 to 64 stored 4 to a block, 16 blocks. Top: binary search over the sorted file probes positions 32, 48, 40, 44, 46 and 45; the first four probes land in four different blocks, and the last two in a block already read, so it reads 4 blocks. Bottom: a B-tree whose nodes are blocks of 4: the root, one block of the level below, and one leaf, 3 block reads.](assets/search.svg)

> <a id="search"></a>
> **Search:** binary search over a sorted file of N items reads about $\log_2(N/B)$ blocks, $\Theta(\log_2(N/B))$: only its last $\log_2 B$ probes share a block. A B-tree whose nodes are blocks of about B keys reads one block per level, $\Theta(\log_B N)$.

With 64 keys the two are close. With real sizes they are not. Take rows that fit 36 to a 4 KiB page, as in big.db, and interior pages with about 384 children, which is what big.db's 29 interior pages hold on average. With r = 36 rows per leaf and f = 384 children, binary search reads $\lceil \log_2(N/r) \rceil$ pages and the B-tree $1 + \lceil \log_f(N/r) \rceil$, one per interior level and one leaf:

| Rows N | Leaf pages | Binary search over the sorted rows | B-tree |
| --- | --- | --- | --- |
| 400,000 (big.db) | 11,111 | 14 | 3 |
| 10,000,000 | 277,778 | 19 | 4 |
| 1,000,000,000 | 27,777,778 | 25 | 4 |

For big.db the B-tree height of 3 is also the real one, read from SQLite's `dbstat` table, and running the binary search over all 400,000 rows reads 13.3 pages on average and 15 at most. At 86 µs per read from the SSD, 14 reads take 1.2 ms and 3 take 0.26 ms. In practice the root and the interior level are almost always in a cache, so a lookup in big.db reads one page from the disk.

**Why wide and shallow wins.** $\log_B N = \log_2 N / \log_2 B$, so a node with 384 children does the work of $\log_2 384 \approx 8.6$ halvings in one read. The search among the 384 keys inside the node is a binary search in memory, about 9 comparisons, which the model counts as free and which takes nanoseconds next to the microseconds of the read. So a disk-based tree should be as wide as a block allows, and its height grows by one only when N grows by a factor of B. The B-trees note gives the exact [height bound](../b-trees/index.md#height-bound), how [splits](../b-trees/index.md#insert-split) keep every leaf at the same depth as the tree grows, and why the [B+ tree](../b-trees/index.md#b-plus-tree) keeps rows only in its leaves, which makes interior pages hold more children still.

A range query also profits: after one descent the m results sit next to each other in the leaves, so it reads $\log_B N + m/B$ blocks, not $m$ separate lookups.

### Sequential and random reads

The model charges one for every block. Real devices do not: reading blocks in the order they sit on the device costs much less per block than reading the same blocks at scattered places. Press Play to read the same 1 MiB from the SSD three ways.

![One MiB read from the SSD three ways, with the OS cache bypassed. 256 random 4 KiB reads take 22 ms; 256 sequential 4 KiB reads take 6.9 ms; one sequential 1 MiB read takes 0.36 ms, 60 times faster than the random reads.](assets/timeline.svg)

> <a id="sequential-vs-random"></a>
> **Sequential against random:** a read at a random place pays a fixed price, the trip, before any data moves; reads in order pay it once for many blocks. On this SSD a random 4 KiB read took 86 µs, a sequential one 27 µs, and a 4 KiB share of one sequential 1 MiB read 1.4 µs, sixty times less than the random read.

Measured: 4 KiB reads in order, 25 to 30 µs each; a 1 MiB read, 358 to 369 µs, which is 2.8 to 2.9 GB/s. Read whole in 1 MiB pieces, big.db's 45 MB take about 16 ms; read as 11,141 pages in random order, one at a time, they take about a second. On a hard disk the gap is wider, and every number is larger: with the 2001 table's figures a seek costs 8 ms, while reading a whole megabyte in order costs 20 ms, so a random 4 KiB read costs about a hundred times its share of a sequential one.

So external-memory algorithms read in order when they can. A scan reads its blocks one after another, and the operating system notices and reads ahead. A B+ tree's leaves hold neighbouring keys, so a range is a run of leaf reads. And a plan that reads many scattered pages, such as going back from an index to the table once for every row it finds, can lose to a plain scan that reads more pages, but in order.

### Why pages have a fixed size

A database or a file system cuts its storage into pages of one size, a power of two, aligned to the device's blocks. SQLite's page is 4,096 bytes by default, one SSD block; APFS, the file system of this Mac, allocates in blocks of 4,096 bytes as well. The reasons follow from the model:

- **One page, one read.** A page that is a whole number of device blocks and starts on a block boundary never straddles two blocks, so reading it is one read, never two. A page of 4,000 bytes would sometimes cross a block boundary and cost two.
- **A page number is an address.** With one size P, page p starts at byte $(p - 1)P$, found by arithmetic, with no table of where each page begins ([Lesson 1](../building-sqlite-01-file-and-pages/index.md#pages)).
- **Every page fits every slot.** A cache of pages, the operating system's or the program's own, is an array of equal slots; any page can go in any slot, and a freed page can be reused for anything.

The size is a trade-off. Bigger pages make the tree wider and lower and a scan cheaper per byte, but every random read then moves more bytes the query does not need, and every change rewrites a bigger page: a random 64 KiB read took 161 µs here, against 86 µs for 4 KiB.

### Cost

Sizes: N items, stored B to a block; memory of M items; m results of a range query; k items fetched one by one. Time is counted in blocks moved between disk and memory; work on items in memory is free in the model, and nanoseconds against the microseconds of a read in practice.

| Operation | Time (block reads) | Space | Case |
| --- | --- | --- | --- |
| Read the block at a known position, such as page p | 1 | $O(B)$ | exact |
| Scan N items | $\Theta(N/B)$ | $O(B)$ | worst |
| Binary search a sorted file | $\Theta(\log_2(N/B))$ | $O(B)$ | worst |
| B-tree search | $\Theta(\log_B N)$ | $O(B \log_B N)$ if the path is kept, else $O(B)$ | worst |
| Range of m results from a B-tree | $\Theta(\log_B N + m/B)$ | $O(B \log_B N)$ | worst |
| Fetch k items stored at scattered places | up to k | $O(B)$ | worst |
| Sort N items (Aggarwal and Vitter) | $\Theta\big(\frac{N}{B}\log_{M/B}\frac{N}{B}\big)$ | $O(M)$ | worst |

The reads dominate everything else, and among reads the random ones dominate: on this SSD one random 4 KiB read costs 86 µs, sixty times its share of a sequential read; on a hard disk a seek alone costs milliseconds. A warm cache can make a read cost a microsecond or less, which is why a measurement always says whether the cache was cold.

### References

1. Alok Aggarwal and Jeffrey Scott Vitter. "The Input/Output Complexity of Sorting and Related Problems." *Communications of the ACM* 31(9), 1988, pp. 1116–1127. [doi:10.1145/48529.48535](https://doi.org/10.1145/48529.48535)
2. Peter Norvig. "Teach Yourself Programming in Ten Years." 2001, the table "Approximate timing for various operations on a typical PC". [norvig.com/21-days.html](https://norvig.com/21-days.html)
3. "Latency Numbers Every Programmer Should Know", credited to Jeff Dean, originally by Peter Norvig; figures from about 2012. [gist.github.com/jboner/2841832](https://gist.github.com/jboner/2841832)
4. SQLite. *Database File Format*, section 1.3, "Pages". [sqlite.org/fileformat2.html](https://www.sqlite.org/fileformat2.html)

### Where it is used

- [The Database File](../building-sqlite-01-file-and-pages/index.md#pages): cuts the file into pages of one size P because storage is read in [blocks](#blocks); page p starts at $(p - 1)P$, so reading any page is one block read at a known position.
- [B-Tree Pages](../building-sqlite-03-b-tree-pages/index.md): interior pages hold about 384 children, so the table of 400,000 rows is a tree only 3 pages tall, wide and shallow because a B-tree [search](#search) costs $\log_B N$ reads; counting its rows reads all 11,140 pages, a [scan](#scan).
- [A Full Table Scan](../building-sqlite-05-full-table-scan/index.md): reads every leaf once, about N/r page reads, the cost of a [scan](#scan), and reads them in order, the cheap side of [sequential against random](#sequential-vs-random).
- [Looking Up Rows with an Index](../building-sqlite-08-index-lookup/index.md): a lookup costs one descent of the index tree and one of the table tree, B-tree [searches](#search); a range through an index goes back to the table for every row, scattered reads that make it [random](#sequential-vs-random).
- [The Pager and the Page Cache](../building-sqlite-09-pager-and-page-cache/index.md): counts page reads as the model's [block reads](#io-cost), and keeps pages in its own cache because even a read served by the OS page cache costs a system call and a copy ([latency numbers](#latency-numbers)).
- [A Simple Query Planner](../building-sqlite-18-query-planner/index.md): estimates the page reads of a [scan](#scan) and of an index plan, made of B-tree [searches](#search) and one random read per row, and picks the plan with fewer reads.
- [B-Trees](../b-trees/index.md#height-bound): the height bound is this note's $\log_B N$ search cost, with B the number of children of a node, between t and 2t; the B+ tree's range query is the $\log_B N + m/B$ row of the [Cost](#cost) table.
<!-- recovered:end -->

## Items to Recheck

- Written by an agent; the author has not reviewed this version yet. Status is draft. Following rule 12, no proofs: the model and its results are stated with a citation and a short reason.
- Measured numbers. Machine: Apple M3 Max (Mac15,10), 36 GiB RAM, 1 TB APPLE SSD AP1024Z, APFS (4,096-byte blocks), macOS 26.4.1, Apple clang 16.0.0 `-O2`, 23 November 2026. A C program wrote a 2 GiB file of random bytes with `F_NOCACHE`, then read it; each line is the median of 3 runs, two runs given as run 1 / run 2. With `F_NOCACHE`: sequential 4 KiB `pread` 27.78 / 27.05 µs; random 4 KiB 86.40 / 86.69 µs; random 1 byte at 4 KiB-aligned offsets 112.62 / 116.36 µs; random 16 KiB 111.34 / 113.27 µs; random 64 KiB 161.02 / 161.04 µs; sequential 1 MiB 369.11 / 358.40 µs (2,841 / 2,926 MB/s). With the page cache warm (the file read whole twice first): random 4 KiB 1.77 / 1.38 µs, sequential 4 KiB 0.72 / 0.72 µs. Random pointer chase: 32 KiB 1.55 / 1.54 ns, 2 MiB 9.33 / 9.35 ns, 64 MiB 232.85 / 148.27 ns, 1 GiB 202.23 / 176.75 ns. Sequential sum over 1 GiB: 51.9 / 38.0 GB/s (not quoted). The program is not kept in the repository; whether to add it (for example under `math-zen/tools/`) is the author's call. Peak RAM of the run: 2.29 GB (the 1 GiB arrays).
- Rounded values used in the text and pictures: L1 1.55 ns, L2 9.3 ns, RAM 190 ns, page cache 1.6 µs, SSD 86 µs, sequential 4 KiB 27 µs, 1 MiB 0.36 ms; "about 450 RAM loads" = 86 µs / 190 ns; "50,000 L1 loads" ≈ 86 µs / 1.55 ns = 55,000; the human scale (2 minutes, 17 minutes, 15 hours, 60 days) is printed by the figure script. The RAM figure mixes the load with TLB misses (16 KiB pages over 1 GiB); it is a random-access figure, not the DRAM latency alone.
- Sizes: L1 data cache 128 KiB per performance core, L2 16 MiB per 5 performance cores, cache line 128 B and VM page 16 KiB are from `sysctl` (`hw.perflevel0.*`, `hw.cachelinesize`, `hw.pagesize`). "The page cache works in 16 KiB pages" and "perhaps the system fetched a whole 16 KiB memory page" (why a 1-byte read was slower than a 4 KiB one) are guesses from the page size and the timings, not checked in the macOS source. The timeline's "probably because the drive fetches the next blocks before they are asked for" is also a guess at why sequential reads are cheaper with `F_NOCACHE`.
- Cited numbers: Norvig's table (L1 0.5 ns, L2 7 ns, main memory 100 ns, disk seek 8 ms, read 1 MB sequentially from disk 20 ms) and the gist's SSD row (read 4K randomly from SSD 150 µs, marked as assuming about 1 GB/s SSD; disk seek 10 ms; "~2012"), both fetched 23 November 2026. The essay has no date on the page itself (footer "Copyright 2001—2014"); 2001 is the year usually given for it. "An SSD cuts a random read about a hundredfold" is 8 ms / 86 µs = 93.
- big.db: rebuilt with the command in `minisql/tests/fixtures/make.sh` and sqlite3 3.51.0 (Apple build): 45,633,536 bytes; `dbstat` gives 11,111 leaf pages (36 or 37 cells), 29 interior pages with 11,110 cells (27 in the root, up to 446), 3 levels. "Fan-out about 384" = 11,110 / 29 + 1. The other rows of the search table assume 36 rows per leaf and 384 children per interior page; binary search counts are $\lceil\log_2(N/r)\rceil$ and B-tree counts $1 + \lceil\log_f(N/r)\rceil$ (r = 36, f = 384), and the 13.3 average / 15 worst come from simulating the search over all 400,000 positions (figure script). These match Lesson 3's Cost section (11,111 leaves, 29 interior, r ≈ 36, f ≈ 384); recheck when Lesson 3 is written.
- Aggarwal and Vitter: the volume, pages and DOI, the sorting bound and the parameter for parallel block transfers are from memory; check against the paper. That an external merge sort meets the bound is standard but not cited.
- "SQLite's default page size is 4,096", "section 1.3, Pages" of the file format document, and "APFS allocates in 4,096-byte blocks" (from `diskutil info /` on this Mac) should be rechecked; the section number is from memory.
- The movable search picture uses a B-tree of fan-out exactly B, so with B = 2 it is a binary tree and reads more blocks than binary search; the text says so. Its tree is a simplification (all nodes full), not SQLite's layout.
- The "Where it is used" bullets describe what Lessons 3, 5, 8, 9 and 18 plan to do. Lesson 1 links here from "A page is what gets read, written and cached" (no anchor yet: `#blocks` fits); Lesson 3 should link `#search` where it explains why the tree is wide and shallow. Once those lessons are written, link each bullet to the exact section.

## Used in / Applications

- [The Database File](../building-sqlite-01-file-and-pages/index.md)
- [B-Tree Pages](../building-sqlite-03-b-tree-pages/index.md)
- [A Full Table Scan](../building-sqlite-05-full-table-scan/index.md)
- [Looking Up Rows with an Index](../building-sqlite-08-index-lookup/index.md)
- [The Pager and the Page Cache](../building-sqlite-09-pager-and-page-cache/index.md)
- [A Simple Query Planner](../building-sqlite-18-query-planner/index.md)
- [B-Trees](../b-trees/index.md)

## Topic

[Algorithms & Data Structures](../../topics/algorithms/index.md)
