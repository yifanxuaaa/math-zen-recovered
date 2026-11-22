---
id: "note-numbers-in-bytes"
type: "note"
title: "Numbers in Bytes: Binary, Two's Complement and Byte Order"
primary_topic: "foundations"
status: "draft"
origin: "new"
tags: []
---

# Numbers in Bytes: Binary, Two's Complement and Byte Order

> How a number becomes bytes in a file, and how C reads it back: binary and hexadecimal, the range of a field, negative numbers, byte order, shifts and masks.

## Prerequisites

- Some C: `uint8_t`, `uint32_t`, arrays and pointers to bytes.

## Writing

<!-- recovered:start -->
### The idea

A file is a long row of bytes and nothing else. When a SQLite database says its pages are 4,096 bytes long, it says so with the two bytes `10 00` at offset 16; its version number, 3,051,000, is the four bytes `00 2e 8d f8` at offset 96. To read such a number back a program needs four things: how one byte holds a number, how many values a field of a few bytes can hold, how a negative number is written, and which byte comes first. This note shows each with a picture. The database lessons link here instead of explaining them.

### Bits, bytes and hexadecimal

A **bit** is 0 or 1. A **byte** is eight bits, and it holds a number from 0 to 255 in binary: each bit has a weight, 128, 64, 32 down to 1, and the byte's value is the sum of the weights of its 1 bits.

![One byte, 0010 1110. Over the eight bits are their weights, 128, 64, 32, 16, 8, 4, 2 and 1. The bits with weights 32, 8, 4 and 2 are 1, so the byte is 46. The left four bits, 0010, are the hexadecimal digit 2 and the right four, 1110, are the digit e, which is 14: 2 × 16 + 14 = 46.](assets/byte.svg)

Long rows of 0s and 1s are hard to read, so bytes are written in **hexadecimal**, base 16, with the digits 0 to 9 and a to f for 10 to 15. Four bits make exactly one hexadecimal digit, so a byte is always two digits: the left four bits and the right four. In C a hexadecimal number starts with `0x`.

> <a id="hex"></a>
> **Hexadecimal:** one hexadecimal digit is four bits, so one byte is exactly two digits, from `00` to `ff`. A number of n bytes is 2n digits, and each pair is one byte: `0x002e8df8` is the bytes `00`, `2e`, `8d`, `f8`.

The tool `xxd` prints a file this way. `-g 1` puts a space between bytes and `-l 112` stops after 112 bytes; here it shows the start of a small database made by `sqlite3`:

```text title=Terminal
$ xxd -g 1 -l 112 test.db
00000000: 53 51 4c 69 74 65 20 66 6f 72 6d 61 74 20 33 00  SQLite format 3.
00000010: 10 00 01 01 0c 40 20 20 00 00 00 02 00 00 00 02  .....@  ........
00000020: 00 00 00 00 00 00 00 00 00 00 00 01 00 00 00 04  ................
00000030: 00 00 00 00 00 00 00 00 00 00 00 01 00 00 00 00  ................
00000040: 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00  ................
00000050: 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 02  ................
00000060: 00 2e 8d f8 0d 00 00 00 01 0f d1 00 0f d1 00 00  ................
```

Each line has three columns:

- **Offset**, in hexadecimal: where in the file the line starts. `00000010` is byte 16, `00000060` is byte 96.
- **The bytes**, sixteen per line. To find byte 18, go to line `00000010` and count two bytes in, from 0: it is `01`.
- **The same bytes as text**: a byte that is a printable ASCII character is shown as that character, any other byte as a dot. The first line is the text `SQLite format 3` and a zero byte; the `@` and two spaces on the second line are the bytes `40 20 20`, which here are numbers, not text.

The page size is the two bytes at offset 16, `10 00`: $16 \times 256 + 0 = 4{,}096$. The version number is the four bytes at offset 96, `00 2e 8d f8`. How to put those four together is [byte order](#byte-order).

### How big a field can be

A field of n bytes has $8n$ bits, and each bit can be 0 or 1 independently, so it has $2^{8n}$ different patterns. Read without a sign they are the numbers 0 to $2^{8n} - 1$: the pattern of all 1s, `ff ff …`, is the largest.

![Fields of 1, 2, 3 and 4 bytes with every bit set: ff is 255, ff ff is 65,535, ff ff ff is 16,777,215 and ff ff ff ff is 4,294,967,295. Below them, 65,536 is 01 00 00: one more than ff ff needs a third byte, so the 2-byte page-size field stores 65,536 as 1.](assets/range.svg)

> <a id="field-range"></a>
> **Range of an n-byte field:** an unsigned field of n bytes holds every whole number from 0 to $2^{8n} - 1$, and no other. Two bytes stop at 65,535.

| Bytes | Bits | Largest unsigned value | C type |
| --- | --- | --- | --- |
| 1 | 8 | 255 | `uint8_t` |
| 2 | 16 | 65,535 | `uint16_t` |
| 3 | 24 | 16,777,215 | none |
| 4 | 32 | 4,294,967,295 | `uint32_t` |
| 6 | 48 | 281,474,976,710,655 | none |
| 8 | 64 | 18,446,744,073,709,551,615 | `uint64_t` |

A format that needs one value more than a field can hold has to make a special case. SQLite's page size is a power of two from 512 to 65,536, kept in the 2-byte field at offset 16. The largest size, 65,536, is `01 00 00`, three bytes, so the file stores it as 1, a value no real page size can have; a reader turns 1 back into 65,536. The start of the cell content area in a B-tree page header has the same problem and the same kind of fix: there, 0 means 65,536.

Adding 1 to the largest value wraps around to 0: in a `uint16_t`, 65,535 + 1 is 0. C defines that wrap for unsigned types.

### Negative numbers: two's complement

Bytes have no minus sign, so a signed number has to be one of the bit patterns. Almost every machine, and every format in this chapter, uses **two's complement**: the top bit counts negative. In one byte the top bit weighs −128 instead of +128, so `ff` is −128 + 127 = −1 and `80` is −128.

The picture shows four bits on a wheel, because sixteen stops fit on the page; a byte is the same wheel with 256 stops. Going clockwise adds 1. On the right half the top bit is 0 and the numbers are 0 to 7, as unsigned; on the left half the top bit is 1 and the same patterns mean −8 to −1.

![Four bits on a wheel of 16 stops, 0000 at the top, going clockwise. Outside each stop is its bit pattern; inside, in green, the values 0 to 7 for 0000 to 0111, and in rust −8 to −1 for 1000 to 1111. Two marks show where the top bit changes: between 0111 and 1000, where 7 + 1 = −8, and between 1111 and 0000, where −1 + 1 = 0.](assets/wheel.svg)

> <a id="twos-complement"></a>
> **Two's complement:** in a signed integer of n bits the top bit weighs $-2^{n-1}$ instead of $+2^{n-1}$, and the other bits keep their weights. So a pattern whose top bit is 1 means its unsigned value minus $2^n$, and n bits hold the numbers $-2^{n-1}$ to $2^{n-1} - 1$.

Two things make it the common choice. Adding, subtracting and multiplying are the same bit operations as for unsigned numbers, so a processor needs only one adder; and there is one zero, not a +0 and a −0. To negate a number, flip every bit and add 1: 5 is `0000 0101`, flipping gives `1111 1010`, adding 1 gives `1111 1011` = `fb` = −5. The cost is a lopsided range: one byte holds −128 but only +127.

| Bytes | Smallest | Largest |
| --- | --- | --- |
| 1 | −128 | 127 |
| 2 | −32,768 | 32,767 |
| 3 | −8,388,608 | 8,388,607 |
| 4 | −2,147,483,648 | 2,147,483,647 |
| 6 | −140,737,488,355,328 | 140,737,488,355,327 |
| 8 | −9,223,372,036,854,775,808 | 9,223,372,036,854,775,807 |

C's exact-width types `int8_t` to `int64_t` are two's complement by definition, and C23 requires it of every signed type.

### Making a signed number wider

A SQLite record stores an integer in 1, 2, 3, 4, 6 or 8 bytes, whichever is the smallest that holds it, always two's complement. C has no 3-byte or 6-byte integer, so a reader puts those bytes into a wider one, and there a negative number goes wrong: −100,000 is `fe 79 60` in three bytes, but placed in the low three bytes of a 32-bit word, with `00` above, it reads as 16,677,216. Bit 23, which counted −2²³ in three bytes, counts +2²³ in the wider word.

The fix is to copy the top bit upwards. Press Play, or Step through it, and switch to 100,000 to see the same steps on a positive number, where the copied bit is 0 and nothing changes.

![Sign-extending the three bytes fe 79 60 to 32 bits. Read into the low three bytes, with 00 above, they give 16,677,216. Bit 23, the top bit of the three bytes, is 1, so it is copied into bits 24 to 31, which makes the top byte ff. The 32-bit word ff fe 79 60 is −100,000, and in 8 bytes the same number is ff ff ff ff ff fe 79 60.](assets/extend.svg)

> <a id="sign-extension"></a>
> **Sign extension:** to widen a two's complement number, copy its top bit into every new bit above it. The value stays the same.

It stays the same because of the weights: after the copy, bit 31 weighs −2³¹ and the 1s in bits 30 to 23 add back 2³¹ − 2²³, which leaves −2²³, what bit 23 alone weighed before. In code the simplest way is the definition itself: if the top bit of the field is 1, the value is the unsigned reading minus $2^{8n}$.

```c
/* A big-endian two's complement field of n = 1, 2, 3, 4 or 6 bytes. */
int64_t read_signed(const uint8_t *p, int n) {
    uint64_t u = 0;
    for (int i = 0; i < n; i++)
        u = u << 8 | p[i];                 /* the unsigned reading */
    int64_t v = (int64_t)u;                /* fits: u < 2^48 */
    if (u >> (8 * n - 1))                  /* top bit of the field is 1 */
        v -= (int64_t)1 << (8 * n);        /* so the value is u - 2^(8n) */
    return v;
}
```

For `fe 79 60` it computes $16{,}677{,}216 - 16{,}777{,}216 = -100{,}000$. An 8-byte field already fills an `int64_t`, so there is nothing to extend: its top bit is bit 63. SQLite does the same with another trick: it reads the first byte as a signed `char`, which the compiler sign-extends, and multiplies it by 65,536 instead of shifting.

### Which byte comes first

A number of four bytes has a most significant byte, the one worth $2^{24}$ times its value, and a least significant one, worth 1 times. Written down, `0x002e8df8`, the most significant comes first. In memory or in a file the bytes take four addresses in a row, and there are two common orders:

- **big-endian**: the most significant byte at the lowest address, the way the number is written;
- **little-endian**: the least significant byte at the lowest address.

Press Step to place the bytes of 3,051,000 one at a time, and switch the order to watch them trade places.

![The number 3,051,000 is 00 2e 8d f8 in hexadecimal, most significant byte first. Big-endian, as in a SQLite file, puts 00 at offset 96 and f8 at offset 99. Little-endian, as in the memory of a Mac or PC, puts f8 first and 00 last.](assets/order.svg)

> <a id="byte-order"></a>
> **Byte order:** big-endian puts the most significant byte of a number at the lowest address, little-endian the least significant. SQLite writes every integer in its file big-endian, so the bytes `00 2e 8d f8` at offset 96 are 3,051,000; read little-endian by mistake they are 4,170,001,920.

A processor uses one order for its own memory: x86 and Apple silicon are little-endian. A file is different, because it is written on one machine and read on another. If a format said "use the order of your machine", a file written on one kind of machine would hold other numbers when read on the other. So every file format and network protocol names one order. SQLite chose big-endian, as most network protocols did ("network byte order"); some formats, such as ZIP, chose little-endian. Either works, as long as everyone reads it the same way.

On a Mac the mistake is easy to make. The obvious way to read four bytes into a `uint32_t` is to copy them:

```c
uint32_t v;
memcpy(&v, p, 4);    /* p points at offset 96 */
```

`memcpy` copies the bytes as they are: `00` to the lowest address of `v`, `f8` to the highest. The processor then reads `v` little-endian, so `f8` becomes the most significant byte and `v` is `0xf88d2e00` = 4,170,001,920. The same code gives 3,051,000 on a big-endian machine. Code that depends on the machine like this works on one and fails on the other.

### Reading a field with shifts

The way out is not to copy bytes but to compute the number from them, which does not depend on the machine. Shifting a value left by 8 bits multiplies it by 256 and moves it up one byte; OR puts the pieces together, since they do not overlap. Press Play to build the number one shift at a time, and switch to "memcpy on a Mac" to see where the same bytes land when they are copied instead.

![The four bytes p[0] to p[3], 00 2e 8d f8, each shifted left by 24, 16, 8 and 0 bits into its own byte of a 32-bit number v. Together they make 0x002e8df8 = 3,051,000.](assets/shifts.svg)

```c
uint32_t get4(const uint8_t *p) {    /* a big-endian 4-byte field */
    return (uint32_t)p[0] << 24 | (uint32_t)p[1] << 16
         | (uint32_t)p[2] << 8  | p[3];
}
```

**Why the cast matters.** In C an expression never computes with a `uint8_t`: `p[0]` is first promoted to `int`, which is signed and 32 bits on every machine here. Without the cast, `p[0] << 24` is computed as an `int`, and for a byte of `0x80` or more the result, $2^{31}$ or more, does not fit in an `int`. Shifting a signed value into a result it cannot hold is undefined behaviour in C: the compiler may assume it never happens, and the program may print the right number today and a wrong one after the next compiler upgrade. Compiled with `-fsanitize=undefined`, the uncast version reading `f8 8d 2e 00` stops with "left shift of 248 by 24 places cannot be represented in type 'int'". The cast makes the shift happen in `uint32_t`, where it is defined. The shifts by 16 and 8 cannot overflow an `int`, and `p[3]` needs no shift at all, but casting every term keeps the pattern easy to check.

The shifts cost nothing in practice. Apple clang 16 with `-O2` on an M-series Mac compiles `get4` to one 4-byte load and one `rev` instruction, which reverses the bytes. For a field of any width n the same idea is a loop, `u = u << 8 | p[i]`, as in `read_signed` above.

### Shifts and masks

Shifts move bits; a **mask** is a number whose 1 bits select the bits to keep, applied with AND. Together they take numbers apart and put them together:

| You want | C, for unsigned `x` | Example |
| --- | --- | --- |
| The low byte | `x & 0xff` | `0x002e8df8 & 0xff` = `0xf8` |
| Byte k, counting from the low end | `x >> (8 * k) & 0xff` | k = 2 gives `0x2e` |
| Bit k | `x >> k & 1` | the high bit of a varint byte: `b >> 7 & 1` |
| The low 7 bits | `x & 0x7f` | `0x81 & 0x7f` = 1 |
| Set bit k | `x \| (1u << k)` | |
| Clear bit k | `x & ~(1u << k)` | |

Writing a big-endian field is reading run backwards: shift each byte down to the bottom and keep it. Assigning to a `uint8_t` keeps only the low 8 bits, which acts as `& 0xff`.

```c
void put4(uint8_t *p, uint32_t v) {  /* write a big-endian 4-byte field */
    p[0] = v >> 24;
    p[1] = v >> 16;
    p[2] = v >> 8;
    p[3] = v;
}
```

### Is it a power of two?

A power of two has exactly one 1 bit: 4,096 is `0001 0000 0000 0000`, bit 12. Subtracting 1 borrows from that bit: it becomes 0, and every 0 below it becomes 1. So x and x − 1 have no 1 bit in common, and their AND is 0. If x has a second 1 higher up, the borrow never reaches it, it survives in x − 1, and the AND is not 0. Choose a value and press Play.

![The power-of-two test on 16 bits. For x = 4,096 the only 1 is bit 12; x − 1 = 4,095 has bits 0 to 11 set; their AND is 0, so 4,096 is a power of two. For x = 6,144, bits 12 and 11 are set; x − 1 = 6,143 keeps bit 12; the AND is 4,096, not 0, so 6,144 is not a power of two.](assets/pow2.svg)

> <a id="power-of-two"></a>
> **Power-of-two test:** an unsigned integer x is a power of two exactly when `x != 0 && (x & (x - 1)) == 0`. The `x != 0` is needed because 0 has no 1 bit, so its AND is 0 as well.

A SQLite reader uses it on the page size from offset 16: a value that is not a power of two from 512 to 65,536 means a damaged file or not a database. Clang compiles the test to one subtraction, one AND and two comparisons, with no loop and no branch.

### Cost

Sizes: a field of n bytes, with $n \le 8$ so that it fits in one 64-bit machine word. A shift, AND, OR or subtraction on one word counts as one step.

| Operation | Time | Space | Case |
| --- | --- | --- | --- |
| Read an n-byte field with shifts | O(n) | O(1) | exact |
| Write an n-byte field with shifts | O(n) | O(1) | exact |
| Sign-extend an n-byte value | O(1) | O(1) | exact |
| Power-of-two test | O(1) | O(1) | exact |
| Take out or set a bit or a byte with a shift and a mask | O(1) | O(1) | exact |
| Reverse the byte order of an n-byte word | O(n) | O(1) | exact |

Since $n \le 8$, every row is a handful of instructions, and compilers often merge a whole read into one load and one byte reversal. What costs time is getting the bytes from disk into memory; decoding them once they are there is never the slow part.

### Where it is used

- [The Database File](../building-sqlite-01-file-and-pages/index.md): reads the page size, the 2 bytes `10 00` at offset 16, and the 4-byte fields after it with shifts, because every integer in the header is [big-endian](#byte-order); turns a stored 1 into 65,536 because two bytes stop at [65,535](#field-range); and rejects a page size that fails the [power-of-two test](#power-of-two).
- [Varints and the Record Format](../building-sqlite-02-varints-and-records/index.md): a varint keeps 7 bits per byte, taken out with the [mask](#shifts-and-masks) `0x7f`, and uses the high bit to say whether another byte follows; record integers of 1, 2, 3, 4, 6 and 8 bytes are [two's complement](#twos-complement) and big-endian, so the 3- and 6-byte ones are [sign-extended](#sign-extension).
- [B-Tree Pages](../building-sqlite-03-b-tree-pages/index.md): the page header and the cell pointer array are 2- and 4-byte [big-endian](#byte-order) fields, and the start of the cell content area stores 65,536 as 0 because a [2-byte field](#field-range) cannot hold it.
- [Inserting into a Leaf Page](../building-sqlite-10-inserting-into-a-leaf/index.md): writes new cell pointers and header counts back as big-endian fields, with [shifts and masks](#shifts-and-masks).
- [The Rollback Journal](../building-sqlite-14-rollback-journal/index.md): the journal header and each page record carry 4-byte big-endian numbers, such as the page count, the page number and a checksum, read and written with [shifts](#reading-a-field-with-shifts).
- [The Write-Ahead Log](../building-sqlite-16-write-ahead-log/index.md): the header fields are big-endian, and the last bit of the magic number, `0x377f0682` or `0x377f0683`, says in which [byte order](#byte-order) the checksums were computed.
<!-- recovered:end -->

## Items to Recheck

- Written; the author has not reviewed this version yet. Status is draft.
- The `xxd` dump, the numbers 3,051,000 and 4,170,001,920, the UBSan message and the `ldr` + `rev` output were produced on macOS 26.4.1, arm64, with sqlite3 3.51.0 (Apple build) and Apple clang 16.0.0. A different sqlite3 writes a different version number at offset 96 and may differ at offset 20 (this build reserves 12 bytes per page).
- SQLite's 3-byte decode is described from memory of `vdbeaux.c` (a macro that multiplies the signed first byte by 65,536); check the current source before quoting it more exactly.
- "ZIP is little-endian" and "most network protocols are big-endian" are stated without a citation.
- The WAL magic number and checksum byte order, the rollback journal fields, and "start of the cell content area: 0 means 65,536" follow the SQLite file format document; check them against the lessons as they are written.
- The "Where it is used" bullets describe what each lesson is planned to do; recheck them once Lessons 2, 3, 10, 14 and 16 are written, and link to the exact sections then.

## Used in / Applications

- [The Database File](../building-sqlite-01-file-and-pages/index.md)
- [Varints and the Record Format](../building-sqlite-02-varints-and-records/index.md)
- [B-Tree Pages](../building-sqlite-03-b-tree-pages/index.md)
- [Inserting into a Leaf Page](../building-sqlite-10-inserting-into-a-leaf/index.md)
- [The Rollback Journal](../building-sqlite-14-rollback-journal/index.md)
- [The Write-Ahead Log](../building-sqlite-16-write-ahead-log/index.md)

## Topic

[Algorithms & Data Structures](../../topics/algorithms/index.md)
