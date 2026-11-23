---
id: "note-floating-point-numbers"
type: "note"
title: "Floating-Point Numbers"
primary_topic: "foundations"
status: "draft"
origin: "new"
tags: []
---

# Floating-Point Numbers

> How a real number fits in 8 bytes: the IEEE 754 double, its sign, exponent and fraction; why the doubles thin out, which integers are exact, why 0.1 is not, how many digits to print, what sqlite3 prints, the special values, and how to compare an integer with a double exactly.

## Prerequisites

- [Numbers in Bytes](../numbers-in-bytes/index.md): binary, hexadecimal, [byte order](../numbers-in-bytes/index.md#byte-order) and [two's complement](../numbers-in-bytes/index.md#twos-complement).

## Writing

<!-- recovered:start -->
### The idea

A SQL table can hold 0.1, but a computer cannot: one tenth has no finite form in binary, as one third has none in decimal. It stores the nearest **double** instead, a number in the 64-bit format of the IEEE 754 standard: C's `double`, SQLite's REAL.

Most surprises with decimals come from three facts. A double is 8 bytes in three parts. The doubles are close together near zero and far apart for big numbers. And every decimal, and every result of a sum, is stored as the nearest double. This note shows each with a picture, then what follows: which integers survive, how many digits to print, what sqlite3 prints, the special values, and comparing an integer with a double. The database lessons link here.

### Eight bytes: sign, exponent, fraction

A double is scientific notation in base 2. Where a decimal might be written $-1.25 \times 10^{3}$, a double is a sign, a number between 1 and 2 written in binary, and a power of two. The 64 bits hold the three parts in a fixed order.

SQLite stores a REAL in a record as serial type 7: these 8 bytes, most significant byte first, [big-endian](../numbers-in-bytes/index.md#byte-order). The value 0.1 in a table is the bytes `3f b9 99 99 99 99 99 9a`. A reader puts the bytes together into a 64-bit integer with shifts, as for any big-endian field, and copies those bits into a `double` with `memcpy`; the processor's own byte order then does not matter. Choose a value and press Step to take it apart.

![The 8 bytes of 0.1, 3f b9 99 99 99 99 99 9a, as SQLite stores them. Below, the 64 bits in four rows of 16, coloured by part: the sign bit 0, the exponent 01111111011 = 1019, and 52 fraction bits. Rebuilt: 1019 − 1023 = −4; the significand 1 + f/2^52 is 1.6000000000000000888…; the value is that times 2^−4, exactly 0.1000000000000000055511151….](assets/layout.svg)

> <a id="layout"></a>
> **Layout of a double:** bit 63 is the sign s, bits 62 to 52 are the exponent field e (11 bits), and bits 51 to 0 are the fraction f (52 bits). For e from 1 to 2046 the value is $(-1)^s \times (1 + f/2^{52}) \times 2^{e - 1023}$.

The exponent is stored with 1023 added, so the field is a plain unsigned number and the power of two runs from −1022 to 1023. The leading 1 of the significand is never stored, so 52 stored bits give 53 significant bits. The field values 0 and 2047 are kept for [special values](#special-values).

For 0.1: sign 0, exponent field 1019, so $2^{-4}$, and a significand a little over 1.6; $1.6 \times \tfrac{1}{16} = 0.1$, almost.

One exception: a column declared REAL stores a whole value such as 100.0 as an integer, here 1 byte, and turns it back into a real when it is read.

### The doubles thin out

There are $2^{52}$ doubles from 1 up to 2, evenly spaced, $2^{-52}$ apart. From 2 up to 4 there are again $2^{52}$, spread over twice the distance, so they are twice as far apart. Too many to draw, so the picture uses a toy format that keeps 3 fraction bits instead of 52: 8 values in each power of two. The axis is a true number line. Press Step to zoom out by 2 and watch the old dots crowd towards 0 while the next power of two arrives with its values twice as far apart; the last step shows a real double.

![A toy floating-point format with 3 fraction bits, on a true number line from 0 to 32. It holds 8 values in each power of two: from 8 to 16 they are 1 apart, the integers 8 to 15; from 16 to 32 they are 2 apart, so the odd integers 17 to 31, drawn as open dots, have no value. Below 8 the values crowd towards 0. The movable picture starts at 0 to 2 and zooms out to this, then shows the doubles near 2^53, where the gap becomes 2 in the same way.](assets/numberline.svg)

> <a id="spacing"></a>
> **Spacing:** the doubles from $2^j$ up to $2^{j+1}$ are evenly spaced, $2^{j-52}$ apart. So the gap grows with the number: it is always between $2^{-53}$ and $2^{-52}$ times the number, about $1.1$ to $2.2 \times 10^{-16}$ of it.

That is what "floating" means: the number of significant bits is fixed and the point moves, so a double is as precise near 0.001 as near a billion, relative to the number's size.

| Near | Gap to the next double up |
| --- | --- |
| 1 | $2^{-52} \approx 2.22 \times 10^{-16}$ |
| 1,024 | $2^{-42} \approx 2.27 \times 10^{-13}$ |
| $2^{52}$ | 1 |
| $2^{53}$ | 2 (and 1 just below it) |
| $10^{16}$ | 2 |
| $2^{63}$ | 2,048 |
| $10^{100}$ | about $1.94 \times 10^{84}$ |

$10^{16}$ lies between $2^{53}$ and $2^{54}$, so its gap is 2 as well: `1e16 + 1` in C gives exactly `1e16` back.

### Which integers are exact

A double has 53 significant bits, and an integer up to $2^{53}$ needs at most 53. Past that, the last bit would have to be dropped.

![Integers from 4 below to 4 above 2^52, 2^53 and 2^54. Filled dots are doubles, open dots are integers with no double. Near 2^52 every integer is a double. Near 2^53 every integer up to 2^53 is, and above it only the even ones. Near 2^54 only the even integers below 2^54 are doubles, and above it only the multiples of 4.](assets/integers.svg)

> <a id="exact-integers"></a>
> **Exact integers:** every integer from $-2^{53}$ to $2^{53}$ is a double. Above $2^{53}$ only every second integer is one, above $2^{54}$ every fourth, and so on. $2^{53} + 1$ = 9,007,199,254,740,993 is the first positive integer that is not a double.

Converting such an integer rounds it: in C, `(double)9007199254740993LL` printed with `%.17g` is `9007199254740992`, and sqlite3 prints `9007199254740993.0` as `9007199254740992.0` in quote mode. Most 64-bit integers, which go up to $2^{63} - 1$, have no double, so a database has to [compare them with care](#comparing-int-and-real).

### Why 0.1 is not exact

In binary, one tenth is 0.000110011001100…, with 0011 repeating forever. The double keeps 53 significant bits of it and rounds the rest away, to the nearest double. So the stored 0.1 is not one tenth but exactly `0.1000000000000000055511151231257827021181583404541015625` (printed with 60 decimals in C, and by Python's `Decimal(0.1)`).

That is why `0.1 + 0.2 != 0.3`: the stored 0.1 and 0.2 are each a little too large, their exact sum falls exactly halfway between the double that 0.3 becomes and the next one up, $2^{-55}$ from each, and the tie goes to the upper one.

![Top: the decimal 0.1 lies between two neighbouring doubles, 0.099999999999999991673… and 0.10000000000000000555…, and is stored as the nearer one, the upper. Bottom: the exact sum of the stored 0.1 and 0.2, 0.30000000000000001665…, lies exactly halfway between the double that 0.3 becomes, 0.29999999999999998889…, and the next one, 0.30000000000000004440…; the tie goes to the upper one, whose last bit is 0.](assets/rounding.svg)

> <a id="rounding"></a>
> **Rounding:** a decimal read from text, and the result of every addition, subtraction, multiplication, division and square root, is rounded to the nearest double; when two are equally near, to the one whose last bit is 0 ("round half to even"). IEEE 754 requires this: the result is the exact answer, rounded once.

sqlite3 agrees: `SELECT 0.1 + 0.2 = 0.3` gives `0`. List mode still prints the sum as `0.3`, because 15 digits cannot tell the two doubles apart. Quote mode prints `0.3000000000000000445`, though the exact value is `0.30000000000000004440…`: SQLite's digits are [approximate](#sqlite-printing).

### Printing a double

Every double has an exact decimal value, often very long, so printing means choosing how many significant digits to show. C's `%.Ng` prints N of them, correctly rounded, and drops trailing zeros; it switches to the form with `e` when the power of ten is below −4 or at least N. Choose a value and press Step to print it with 15, 17 and 20 digits and in the shortest form, and to read each text back.

![The double that 0.1 + 0.2 gives, whose exact value starts 0.300000000000000044408920985006…, printed four ways and read back. %.15g gives 0.3, which reads back as another double, 0.3. %.17g gives 0.30000000000000004, %.20g gives 0.30000000000000004441, and the shortest form is 0.30000000000000004; all three read back as the same double.](assets/printing.svg)

![Two round trips. Text, double, text: any decimal of 15 significant digits comes back the same; 16 digits can fail, as 9007199254740993 becomes the double 9007199254740992. Double, text, double: 17 significant digits always give the same double back; 16 can fail, as the double 0.1 + 0.2 printed with %.16g is 0.3, which reads back as another double.](assets/roundtrip.svg)

> <a id="printing"></a>
> **Digits that are enough:** 15 significant digits always survive text → double → text: any decimal with at most 15 digits, read into a double and printed with `%.15g`, comes back the same. 17 significant digits always survive double → text → double: any double printed with `%.17g` reads back as the same double.

C names the two numbers in `<float.h>`: `DBL_DIG` is 15 and `DBL_DECIMAL_DIG` is 17. They differ because 53 bits are worth about 15.95 decimal digits: in some places the doubles are closer together than a 16th digit can tell apart, in others farther.

> <a id="round-trip"></a>
> **Round trip:** 16 digits are not enough in either direction. Text → double → text: `9007199254740993` reads as the double 9007199254740992. Double → text → double: the double 0.1 + 0.2 printed with `%.16g` is `0.3`, which reads back as another double.

Measured with Python, whose `%` gives C's digits: of 1,000,000 random doubles none changed through `%.17g` and 453,729 through `%.16g`; of 1,000,000 random 15-digit decimals none changed through `%.15g`, and of as many 16-digit ones 92,489 did.

So a program must choose. Fifteen digits show people what they typed but print 0.1 + 0.2 and 0.3 alike, as `0.3`. Seventeen lose nothing but print 0.1 as `0.10000000000000001`. The **shortest round-trip** form has both: the fewest digits that read back as the same double, `0.1` and `0.30000000000000004`. Guy Steele and Jon White showed in 1990 how to print it accurately; Ulf Adams's Ryū (2018) finds it with a few 64-bit and 128-bit integer operations and small tables. JavaScript and Python print doubles this way by default.

### What sqlite3 prints

sqlite3's default output, list mode, prints a REAL with SQLite's own printf format `%!.15g` (`vdbeMemRenderNum` in `vdbemem.c`); quote mode uses `%!.20g`. The `!` is SQLite's flag, not C's. Lesson 2's `.rows` does not print what quote mode prints: it uses C's `%.20g`, so 0.1 is `0.10000000000000000555` there and `0.1000000000000000055` in sqlite3. Lesson 5 ports SQLite's own way of making the digits, for list mode.

![The same doubles printed by C with %.15g and by sqlite3 in list mode, %!.15g. 100.0: 100 and 100.0. 1e14: 100000000000000 and 100000000000000.0. 1e15: 1e+15 and 1.0e+15. 1e100: 1e+100 and 1.0e+100. 0.1: 0.1 both. −0.0: −0 and 0.0. 1e999, infinity: inf and Inf.](assets/sqlite.svg)

> <a id="sqlite-printing"></a>
> **The `!` flag:** in SQLite's printf (`printf.c`), `!` on a floating-point conversion always prints the decimal point, and when trailing zeros are trimmed down to a bare point it puts a 0 back after it: `100.0`, `1.0e+15`. It also raises the limit on significant digits from 16 to 26.

SQLite's printf also prints −0.0 as `0.0`, because `sqlite3FpDecode` in `util.c` tests `r < 0.0`, which is false for −0.0, and infinity as `Inf` and `-Inf`. The `e` form follows C's rule: with 15 digits, when the power of ten is below −4 or above 14.

<details>
<summary>What sqlite3 3.51.0 printed for eight values, in list mode and quote mode</summary>

| SQL | list mode, `%!.15g` | quote mode, `%!.20g` |
| --- | --- | --- |
| `100.0` | `100.0` | `100.0` |
| `0.1` | `0.1` | `0.1000000000000000055` |
| `1e100` | `1.0e+100` | `1.000000000000000015e+100` |
| `1.0/3` | `0.333333333333333` | `0.3333333333333333148` |
| `-0.0` | `0.0` | `0.0` |
| `1e15` | `1.0e+15` | `1000000000000000.0` |
| `1e16` | `1.0e+16` | `10000000000000000.0` |
| `123456789012345678.0` | `1.23456789012346e+17` | `123456789012345680.0` |

</details>

**Where the digits come from.** C's printf rounds the exact value; SQLite never has it. `sqlite3FpDecode` multiplies the double by powers of ten, in a two-double arithmetic, into a 64-bit integer of 18 or 19 digits, and rounds that, a tie upwards. So `%!.20g` shows at most 19 digits, not always the exact ones: 1e100 shows `…015` for the exact `1.0000000000000000159…e+100`. With 15 digits, 1,741 of 250,000 doubles differed from C in the last digit. With powers of ten from −22 to 22 only exact ties differed, 29 of 49,861: `730817312552034.5` is `730817312552034` in C, which rounds a tie to even, and `730817312552035.0` in sqlite3. Beyond that the approximation drifts. The 15-digit promise held: 100,000 random 15-digit decimals came back unchanged.

### Zero, infinity and NaN

The exponent fields 0 and 2047 mean something else.

![The special values by their bits. +0: all 64 bits 0. −0: only the sign bit is 1. +Inf: exponent all 1s, fraction 0; −Inf the same with sign 1. NaN: exponent all 1s and a fraction that is not 0, here 1 followed by 51 zeros. The smallest subnormal: exponent all 0s, fraction 0…01, which is 2^−1074.](assets/special.svg)

> <a id="special-values"></a>
> **Special values:** an exponent field of all 0s is zero when the fraction is 0, and otherwise a **subnormal**, $f \times 2^{-1074}$, a number smaller than the smallest normal double, down to $2^{-1074} \approx 4.94 \times 10^{-324}$. An exponent field of all 1s is **infinity** when the fraction is 0 and **NaN**, "not a number", otherwise. Each has both signs.

- **±0.** `-0.0 == 0.0` is true; the sign shows only in cases like `1 / -0.0`, which is −∞ in C. sqlite3 prints −0.0 as `0.0`.
- **±Inf.** A result too large for a double, or a decimal like `1e999`, becomes infinity; sqlite3 prints `Inf`.
- **NaN.** The result of 0/0 or ∞ − ∞, equal to nothing, itself included.

SQLite has no NaN: it turns every NaN into NULL, in `sqlite3VdbeMemSetDouble` (`vdbemem.c`) for a double passed in or returned by a function, in the arithmetic opcodes of `vdbe.c`, and in `sqlite3VdbeSerialGet` (`vdbeaux.c`) for 8 stored bytes that hold a NaN. Measured: `SELECT 1e999 - 1e999` gives NULL, Python's `float('nan')` inserted as a parameter is stored as NULL, and stored bytes changed by hand to `7f f8 00 00 00 00 00 00` read back as NULL.

### Comparing an integer with a double

SQLite keeps integers as 64-bit integers and reals as doubles, and a query may compare the two. Turning the integer into a double is wrong beyond $2^{53}$, because the conversion [rounds](#exact-integers): in C, `(double)9007199254740993LL == 9007199254740992.0` is true.

![Two comparisons of an integer with a double. 9223372036854775807, the largest 64-bit integer, against 9223372036854775808.0, which is 2^63: converting the integer to a double rounds it up to 2^63, so a plain comparison says equal; SQLite sees that the double is at least 2^63, beyond every 64-bit integer, so the integer is smaller. 9007199254740993 against 9007199254740992.0: the conversion rounds the integer down, so a plain comparison says equal; SQLite truncates the double to the integer 9007199254740992 instead, and 9007199254740993 is larger.](assets/compare.svg)

> <a id="comparing-int-and-real"></a>
> **Exact comparison:** to compare an integer i with a double r, SQLite's `sqlite3IntFloatCompare` (`vdbeaux.c`) never rounds the integer. If r is NaN, i is larger (NaN counts as NULL). If $r < -2^{63}$ or $r \ge 2^{63}$, r is beyond every 64-bit integer, which decides. Otherwise it truncates r to an integer y, which is exact, and compares i with y; only when they are equal does it compare i with r as doubles, to see a fractional part of r.

The last step is safe: below $2^{53}$ the integer converts exactly, and above it r has no fractional part. Measured in sqlite3: `9007199254740993 > 9007199254740992.0` gives 1, `9223372036854775807 < 9223372036854775808.0` gives 1, and `CAST(9223372036854775807 AS REAL) = 9223372036854775807` gives 0, because the cast rounds up to $2^{63}$ first.

### Cost

Sizes: p significant digits printed, n characters of text read. A double is always 64 bits, so most rows are a few machine instructions.

| Operation | Time | Space | Case |
| --- | --- | --- | --- |
| Decode 8 big-endian bytes into a double | O(1) | O(1) | exact |
| Encode a double as 8 bytes | O(1) | O(1) | exact |
| Add or multiply two doubles | O(1), one rounding | O(1) | worst |
| Print with p significant digits | O(p) for fixed p | O(p) | correctly rounded in C |
| Print the shortest round-trip form | O(1) with Ryū | O(1) | worst, for doubles |
| Parse n characters of text to a double, correctly rounded | O(n) | O(1) | worst, for doubles |
| Compare an integer with a double exactly | O(1) | O(1) | worst |

Parsing reads each character once; its rare hard cases need big-number arithmetic, bounded for doubles. In a database, reading the pages costs far more than any of this.

### References

1. IEEE. *IEEE Standard for Floating-Point Arithmetic*, IEEE Std 754-2008, revised as IEEE Std 754-2019. [doi:10.1109/IEEESTD.2019.8766229](https://doi.org/10.1109/IEEESTD.2019.8766229)
2. David Goldberg. "What Every Computer Scientist Should Know About Floating-Point Arithmetic." *ACM Computing Surveys* 23(1), 1991, pp. 5–48. [doi:10.1145/103162.103163](https://doi.org/10.1145/103162.103163)
3. Guy L. Steele Jr. and Jon L. White. "How to Print Floating-Point Numbers Accurately." *PLDI 1990*, pp. 112–126. [doi:10.1145/93542.93559](https://doi.org/10.1145/93542.93559)
4. Ulf Adams. "Ryū: Fast Float-to-String Conversion." *PLDI 2018*, pp. 270–282. [doi:10.1145/3192366.3192369](https://doi.org/10.1145/3192366.3192369)
5. SQLite 3.51.0 source: `printf.c`, `sqlite3FpDecode` in `util.c`, `vdbemem.c`, `sqlite3IntFloatCompare` and `sqlite3VdbeSerialGet` in `vdbeaux.c`, `shell.c.in`. [sqlite.org/download.html](https://www.sqlite.org/download.html)
6. SQLite. *Datatypes In SQLite*, on REAL affinity. [sqlite.org/datatype3.html](https://www.sqlite.org/datatype3.html)

### Where it is used

- [Varints and the Record Format](../building-sqlite-02-varints-and-records/index.md): decodes serial type 7, the 8 bytes of a REAL, as a big-endian [double](#layout), and prints it with C's `%.20g` plus a point, close to quote mode's [`%!.20g`](#sqlite-printing) but not the same: the two differ when the exact value has more than 18 significant digits, as 0.1 has.
- [A Full Table Scan](../building-sqlite-05-full-table-scan/index.md#real): prints REALs exactly as sqlite3's list mode does, [`%!.15g`](#sqlite-printing), through a port of `sqlite3FpDecode`: 15 digits, a tie rounded half up, `.0` on whole numbers, `0.0` for −0.0 and `Inf` for infinity.
- [Filtering and Counting](../building-sqlite-07-filtering-and-counting/index.md): will compare integer and real values in a `WHERE` clause [exactly](#comparing-int-and-real), as `sqlite3IntFloatCompare` does, and will treat a NaN as NULL, as SQLite [does](#special-values).
- [Numbers in Bytes](../numbers-in-bytes/index.md): the integer half of the story; a double's 8 bytes are read with the same [big-endian shifts](../numbers-in-bytes/index.md#reading-a-field-with-shifts) as an 8-byte integer, whose values go far beyond the [exact integers](#exact-integers) of a double.
<!-- recovered:end -->

## Items to Recheck

- Written by an agent on 23 November 2026; the author has not reviewed it. Status is draft. Following rule 12, no proofs: each result is stated with a citation and a short reason.
- Machine for every measurement: Apple M3 Max, macOS 26.4.1, arm64, Apple clang 16.0.0 (`cc -O2`), Python 3.14.3, `/usr/bin/sqlite3` 3.51.0 (Apple build, `2025-06-12 … f0ca7bba…aapl`). The source read is the official amalgamation `sqlite-amalgamation-3510000.zip` (3.51.0), not Apple's build: Apple's may differ, though every output quoted here matched what the source says.
- Bytes and parts, from a C program and Python `struct`: 0.1 = `3f b9 99 99 99 99 99 9a` (e = 1019, f = 0x999999999999a); 1.0 = `3ff0…`; 100.0 = `40 59 00…` (e = 1029); −2.5 = `c0 04 00…` (s = 1, e = 1024); 2⁵³ = `43 40 00…` (e = 1076); smallest normal = `00 10 00…` (e = 1, 2.2250738585072014e-308); 1e100 = `54 b2 49 ad 25 94 c3 7d` (e = 1355). NaN from C's `NAN` is `7ff8000000000000`, smallest subnormal `0000000000000001` = 5e-324 = 2⁻¹⁰⁷⁴.
- REAL affinity: `CREATE TABLE t(a REAL, b)` with `INSERT … VALUES(100.0, 100.0)` gave the record header `03 01 07`: a as serial type 1 (the byte `64`), b as type 7. The reason ("an internal optimization", ints converted back on read) is from the datatype page, not reread today.
- Gaps, from C `nextafter` and Python `math.ulp`: 1 → 2.2204460492503131e-16; 1,024 → 2.2737367544323206e-13; 2⁵² → 1; 2⁵³ → 2; 1e16 → 2; 2⁶³ → 2,048; 1e100 → 1.9426688922257291e+84. `1e16 + 1` printed with `%.0f` is 10000000000000000. "Between 2⁻⁵³ and 2⁻⁵² times the number" is the usual bound for normal doubles, not checked against a source.
- Exact values from C `%.60f` and Python `Decimal`: 0.1, 0.2, 0.3 and 0.1 + 0.2 as quoted; the exact sum 0.3000000000000000166533453693773481063544750213623046875 is 2⁻⁵⁵ from each neighbour (checked with `fractions.Fraction`); 0x1.3333333333333p-2 (0.3) and 0x1.3333333333334p-2 (0.1 + 0.2), so the tie goes to the even significand.
- Printed strings, from C and Python: see the table in `printing.js`, written by the figure script. `%.16g` of 0.1 + 0.2 is `0.3`; `%.16g` of 9007199254740993 read as a double is `9007199254740992`. Round-trip counts (Python, `random.seed(1)`): 1,000,000 random finite doubles from random 64-bit patterns, `%.17g` 0 failures, `%.16g` 453,729; 1,000,000 random 15-digit integers times 10^e for e from −300 to 290 (so from about 10⁻²⁸⁶ to 10³⁰⁵), 0 changed; 1,000,000 such 16-digit ones, 92,489 changed. "15.95 digits" is 53 × log₁₀ 2.
- sqlite3 outputs, list mode and quote mode, exactly as in the table; also `SELECT 1e14` → `100000000000000.0`, `0.1 + 0.2` → `0.3` (list) and `0.3000000000000000445` (quote; rerun after review, the exact value rounds to …444 at 19 digits), `0.1 + 0.2 = 0.3` → 0, `9007199254740993.0` → `9007199254740992.0` (quote), `1e999` → `Inf`, `-1e999` → `-Inf`. C `%.15g` of 1e999 is `inf`.
- The `!` flag, read in the 3.51.0 amalgamation: `sqlite3FpDecode(&s, realvalue, iRound, flag_altform2 ? 26 : 16)`; `flag_dp = … | flag_altform2`; after trimming zeros, `if( flag_altform2 ) *(bufpt++) = '0'`; the `%s`/`%q` character counting; NaN printed as `NaN` (`null` with the zero-pad flag) and Inf as `Inf` (`9.0e+999` with the zero-pad flag). List mode text comes from `vdbeMemRenderNum`, `"%!.15g"`; quote mode from `shell.c.in`, `"%!.20g"`; insert mode (used by `.dump`) prints whole-valued reals with `%lld.0` and infinities as `9.0e+999`, which this note does not use. Recheck these against the release when Lesson 5 is written.
- The comparison of sqlite3 with C on 250,000 doubles (200,000 from random 64-bit patterns, 50,000 random decimals of 1 to 17 digits, seed 7): 1,741 differed. By power of ten: from −22 to 22, 29 of 49,861, all exact ties; from ±23 to ±100, 33 of 65,480; beyond ±100, 1,679 of 134,659, none ties. "Rounds a tie upwards" is from `if( z[iRound]>='5' )` in `sqlite3FpDecode`, which rounds the magnitude, so away from zero. The ±22 boundary is where this sample changed, not a documented limit. 100,000 random 15-digit decimals (powers of ten −300 to 290, seed 3) through sqlite3 list mode: 0 changed.
- NaN as NULL: `sqlite3VdbeMemSetDouble` in `vdbemem.c`, `serialGet7` / `sqlite3VdbeSerialGet` in `vdbeaux.c`, and `arithmetic_result_is_null` in `vdbe.c`; whether `sqlite3_bind_double` goes through `sqlite3VdbeMemSetDouble` was inferred from the Python result, not read. The NaN file test changed the 8 bytes of 1.5 at offset 8172 of a one-row table.
- `sqlite3IntFloatCompare` read in the 3.51.0 amalgamation (vdbeaux.c); "the last step is safe" is my reasoning, not a comment in the source. The four sqlite3 comparisons were measured as stated.
- Cost table: "parsing O(n), hard cases bounded" relies on the known fact that deciding the rounding of a decimal needs at most about 770 significant digits for doubles (the longest exact double has 767); not checked against a source. "Ryū is O(1)" is for doubles, with fixed tables; check the paper. "Print with p digits O(p)" is as asked; a correctly rounded `%.pg` may do big-number work, bounded for doubles.
- Citations: IEEE 754-2019 DOI and Goldberg's pages, Steele and White's PLDI 1990 pages and DOI, and Adams's PLDI 2018 pages and DOI are from memory; check them. "JavaScript and Python print the shortest form by default" is stated without a citation (Python's `repr` since 3.1).
- The movable pictures render about 309 px wide at a 375 px page; their labels use 12 to 14 units on a 360-unit viewBox, about 10.3 px at the smallest; the static pictures render at 11.1 px. Powers inside pictures are written 2^53, not with superscript glyphs, which drew at 6–7 px. Checked in the browser at 375 px and at desktop width.
- The spacing picture uses a toy format (3 fraction bits, values 2^i × (1 + m/8) for i from −4 to 4, and 32) so that the dots can be seen; its last step shows real doubles near 2^53. The static numberline.svg is its step at 0 to 32, not its first step; the alt text says so.
- Lesson 5 is written: it prints REALs as list mode does through a port of `sqlite3FpDecode`, and has a `#real` anchor, linked here. Lesson 2's `.rows` still prints with C's `%.20g`, which differs from quote mode on 0.1. The Lesson 7 bullet describes what it is planned to do; recheck it, and link the exact section, once it is written.

## Used in / Applications

- [Varints and the Record Format](../building-sqlite-02-varints-and-records/index.md)
- [A Full Table Scan](../building-sqlite-05-full-table-scan/index.md)
- [Filtering and Counting](../building-sqlite-07-filtering-and-counting/index.md)

## Topic

[Algorithms & Data Structures](../../topics/algorithms/index.md)
