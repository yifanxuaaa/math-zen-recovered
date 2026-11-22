---
id: "note-variable-length-codes"
type: "note"
title: "Variable-Length Codes: Varints and UTF-8"
primary_topic: "foundations"
status: "draft"
origin: "new"
tags: []
---

# Variable-Length Codes: Varints and UTF-8

> Codes that spend few bytes on small values: how a reader finds where a value ends, base-128 varints, SQLite's 9-byte varint, and UTF-8, the same idea for characters.

## Prerequisites

- Some C: `uint8_t`, `uint64_t`, shifts and masks.
- [Numbers in Bytes](../numbers-in-bytes/index.md): hexadecimal, two's complement and byte order.

## Writing

<!-- recovered:start -->
### The idea

Most numbers a program stores are small. A table's row ids count 1, 2, 3 and on; a record is a few dozen bytes long; a row has a handful of columns. Kept in a fixed 8-byte field, such a number is mostly `00` bytes. A **variable-length code** spends few bytes on small values and more only on large ones.

![Five numbers, 1, 42, 300, 70,000 and 5,000,000, in fixed 8-byte fields and as varints. The fixed fields are mostly 00 bytes, 40 bytes in all; the varints take 1, 1, 2, 3 and 4 bytes, 11 in all.](assets/sizes.svg)

The price is a new problem. With fixed fields a reader knows that the next number starts 8 bytes later; with variable ones it only learns where a value ends by reading it. This note shows how two codes solve that: the **varint**, which SQLite uses for row ids, record sizes and column types (every row of every table starts with two of them), and **UTF-8**, which stores text the same way. Bytes are written in [hexadecimal](../numbers-in-bytes/index.md#hex) throughout. The database lessons link here instead of explaining varints.

### Where does a value end?

Put several values in a row with nothing between them, and a reader needs a rule for where each one stops. There are three common answers: give every value the same width (simple, and wasteful); write each value's length in front of it (the length then needs a width of its own); or let the code itself say where it ends. The third is the one used here, and the property that makes it work has a name.

![Top: a code that is not prefix-free, A = 0, B = 1, C = 01. The bits 0 1 can be read as A then B, or as C. Bottom: a prefix-free code, A = 0, B = 10, C = 110, D = 111, drawn as a tree whose leaves are the letters. The bits 110 0 10 111 can only be read as C A B D.](assets/prefix.svg)

> <a id="prefix-free"></a>
> **Prefix-free code:** no code word is the beginning of another code word. A reader takes bits, or bytes, from the left until they form a code word, and cuts there; since no longer word starts the same way, that cut is the only possible one. So a row of code words decodes one way only, from left to right, without looking ahead.

The top of the picture shows what goes wrong without it: C = 01 begins with A = 0, so the bits `0 1` are A then B, or C, and nothing tells which. In the bottom half every letter is a leaf of the tree. Walking down from the top, one branch per bit, the reader reaches a letter and has to stop there, because nothing hangs below a leaf; then it starts again from the top. Huffman codes, used inside ZIP and JPEG files, are prefix-free codes of this kind, which is why the SQLite file format calls its varint "a static Huffman encoding".

Varints and UTF-8 are prefix-free codes over bytes. A varint is any number of bytes whose high bit is 1, then one byte whose high bit is 0: its last byte marks itself. A UTF-8 character's first byte says how many bytes the character has.

### Seven bits at a time

> <a id="varint"></a>
> **Varint:** a whole number is cut into groups of 7 bits, and each group goes into one byte. The byte's high bit says whether another byte of the same number follows (1) or this is the last (0). A number below $2^{7k}$ takes at most k bytes.

Take 300. In binary it is `100101100`, 9 bits, so it needs two groups of 7: the high group `0000010`, which is 2, and the low group `0101100`, which is 44 (2 × 128 + 44 = 300). The low 7 bits of a byte are `b & 0x7f` and its high bit is `b & 0x80`, the [masks](../numbers-in-bytes/index.md#shifts-and-masks) of the bytes note. The two groups can be written in either order, just as the bytes of a fixed field can (see [byte order](../numbers-in-bytes/index.md#byte-order)):

- **low group first**, as in Protocol Buffers, WebAssembly and DWARF debug data, where it is called **LEB128**, "little-endian base 128": 300 is `ac 02`;
- **high group first**, as SQLite does: 300 is `82 2c`.

Pick or type a number and press Step to write its bytes one at a time. The rust bit is the "more follows" flag; the green bits are the number. Switch the form to see the LEB128 order.

![300 as a SQLite varint. 300 is 10 0101100 in binary, two groups of 7. Byte 1 holds bits 13 to 7, 0000010, with its high bit 1 because another byte follows: 82. Byte 2 holds bits 6 to 0, 0101100, with its high bit 0 because it is the last: 2c. Two bytes instead of eight.](assets/varint.svg)

### SQLite's varint

> <a id="sqlite-varint"></a>
> **SQLite varint:** 1 to 9 bytes holding a 64-bit two's complement integer, high group first. Each of the first 8 bytes holds 7 bits, and its high bit is 1 when more bytes follow. A 9th byte, if the varint gets that far, holds a full 8 bits and always ends it. So 8 × 7 + 8 = 64 bits fit in 9 bytes.

The 9th byte is the one difference from plain varints. With 7 bits in every byte, 64 bits would need ⌈64/7⌉ = 10 bytes. But a SQLite varint is never longer than 9 bytes, so the 9th needs no flag, and its high bit can carry data. A 64-bit value in LEB128 has no such rule and may take 10 bytes.

How long a varint is depends only on how many bits the value needs. A value whose highest 1 bit is bit b − 1 needs b bits and takes ⌈b/7⌉ bytes, as long as b ≤ 56; anything longer takes 9:

| Bytes | Bits of the value | Largest value |
| --- | --- | --- |
| 1 | 7 | 127 |
| 2 | 14 | 16,383 |
| 3 | 21 | 2,097,151 |
| 4 | 28 | 268,435,455 |
| 5 | 35 | 34,359,738,367 |
| 6 | 42 | 4,398,046,511,103 |
| 7 | 49 | 562,949,953,421,311 |
| 8 | 56 | 72,057,594,037,927,935 |
| 9 | 64 | every 64-bit value |

**Negative numbers always take 9 bytes.** The varint holds the number as a 64-bit [two's complement](../numbers-in-bytes/index.md#twos-complement) integer, and a negative number has its top bit, bit 63, set, so all 64 bits count: −1 is `ff ff ff ff ff ff ff ff ff`. SQLite stores sizes and row ids in varints, which are rarely negative, so this costs little. Protocol Buffers' `int64` has the same habit (10 bytes for every negative number); its `sint64` type first maps 0, −1, 1, −2, … to 0, 1, 2, 3, … ("ZigZag" encoding), so that −1 takes one byte.

| Value | SQLite varint | LEB128 |
| --- | --- | --- |
| 0 | `00` | `00` |
| 127 | `7f` | `7f` |
| 128 | `81 00` | `80 01` |
| 300 | `82 2c` | `ac 02` |
| 16,383 | `ff 7f` | `ff 7f` |
| 16,384 | `81 80 00` | `80 80 01` |
| 1,000,000 | `bd 84 40` | `c0 84 3d` |
| 2⁵⁶ − 1 | `ff ff ff ff ff ff ff 7f` | `ff ff ff ff ff ff ff 7f` |
| −1 | `ff` × 9 | `ff` × 9, then `01` |

### A varint in a real file

Here is a one-row table made by `sqlite3`, with the row id 300 and some text:

```text title=Terminal
$ sqlite3 v.db "CREATE TABLE t(a); INSERT INTO t(rowid, a) VALUES (300, 'Zoë ✓ 🙂');"
$ xxd -g 1 -s 0x1fe0 -l 32 v.db
00001fe0: 00 00 0f 82 2c 02 27 5a 6f c3 ab 20 e2 9c 93 20  ....,.'Zo.. ...
00001ff0: f0 9f 99 82 00 00 00 00 00 00 00 00 00 00 00 00  ................
```

The table is page 2, which starts at offset 4,096, and its page header says the one cell starts 4,066 bytes in, at offset `0x1fe2`. The cell begins `0f`, a 1-byte varint: the record that follows is 15 bytes long. Next comes `82 2c`, the row id 300. The record itself starts with its header: `02`, the header's own size, and `27` = 39, the column's type, which means text of (39 − 13) / 2 = 13 bytes. Then come the 13 bytes of the text, in UTF-8 (below). The 12 zero bytes at the end are space this build of `sqlite3` reserves at the end of every page. Inserting the row id −1 instead gives the cell `03 ff ff ff ff ff ff ff ff ff 02 0f 78`: the same layout, with a 9-byte row id.

### Reading varints one after another

A cell and a record header are just varints back to back. The reader takes one byte at a time: high bit 1, keep the 7 bits and go on; high bit 0, or the 9th byte, the value is complete and the next byte starts a new one. Press Play to read the start of the cell above, or choose "Longer ones" to see a 3-byte and a 9-byte varint.

![The five bytes 0f 82 2c 02 27 at the start of the cell, read from left to right. 0f has its high bit 0, so it is a varint by itself: 15. 82 has its high bit 1, so the next byte belongs to it: 82 2c is 300. Then 02 is 2 and 27 is 39.](assets/stream.svg)

The cost of having no length field shows here as well: there is no way to jump to the fourth value without reading the three before it. Lesson 2 meets this when it looks for column j of a record.

### The code

Reading builds the value high group first: shift what you have left by 7 and OR in the next 7 bits. Writing collects the groups low group first, because that is how `& 0x7f` and `>> 7` take them off, then writes them out in reverse.

```c
/* Read the SQLite varint at p into *v; return its length, 1 to 9. */
int get_varint(const uint8_t *p, uint64_t *v) {
    uint64_t x = 0;
    for (int i = 0; i < 8; i++) {
        x = x << 7 | (p[i] & 0x7f);      /* 7 bits from each byte */
        if (p[i] < 0x80) {               /* high bit 0: the last byte */
            *v = x;
            return i + 1;
        }
    }
    *v = x << 8 | p[8];                  /* 9th byte: all 8 bits */
    return 9;
}

/* Write v as a SQLite varint at p; return its length, 1 to 9. */
int put_varint(uint8_t *p, uint64_t v) {
    if (v >> 56) {                       /* more than 56 bits: 9 bytes */
        p[8] = (uint8_t)v;
        v >>= 8;
        for (int i = 7; i >= 0; i--) {
            p[i] = (v & 0x7f) | 0x80;
            v >>= 7;
        }
        return 9;
    }
    uint8_t g[8];
    int n = 0;
    do {                                 /* 7-bit groups, low group first */
        g[n++] = v & 0x7f;
        v >>= 7;
    } while (v != 0);
    for (int i = 0; i < n; i++)          /* write them high group first */
        p[i] = g[n - 1 - i] | (i < n - 1 ? 0x80 : 0);
    return n;
}
```

A negative row id goes in and out through a cast: `put_varint(p, (uint64_t)rowid)`, and `(int64_t)v` after `get_varint`. Like SQLite's, `get_varint` trusts that the whole varint is there; on a page that may be damaged, check first that the 9 bytes after `p` are still inside the page.

SQLite's own `sqlite3GetVarint` and `sqlite3PutVarint`, in `src/util.c`, do the same with the loop unrolled and the 1- and 2-byte cases handled first, since nearly every varint in a file is that short. Run side by side on 2,000,000 values, including every power of two minus one, −1 to −6 and random values of every length, the two functions above give the same bytes and the same values as SQLite's.

### UTF-8: the same idea for characters

Unicode gives every character a number, its **code point**, from 0 to 1,114,111, written U+ and hexadecimal: Z is U+005A, ë is U+00EB, ✓ is U+2713 and 🙂 is U+1F642. Most text uses small code points, so four fixed bytes per character would be mostly zeros again. UTF-8 stores each code point in 1 to 4 bytes.

> <a id="utf8"></a>
> **UTF-8:** a code point below 128 is one byte, `0xxxxxxx`, the same byte as in ASCII. A larger one is a **lead byte** whose leading 1s count the bytes of the character, `110xxxxx` for 2, `1110xxxx` for 3, `11110xxx` for 4, then **continuation bytes** `10xxxxxx` with 6 bits each. The bits of the code point fill the x's from the left, high bits first.

| Code points | Bytes | Lead byte | Bits for the code point |
| --- | --- | --- | --- |
| U+0000 to U+007F | 1 | `0xxxxxxx` | 7 |
| U+0080 to U+07FF | 2 | `110xxxxx` | 5 + 6 = 11 |
| U+0800 to U+FFFF | 3 | `1110xxxx` | 4 + 6 + 6 = 16 |
| U+10000 to U+10FFFF | 4 | `11110xxx` | 3 + 6 + 6 + 6 = 21 |

Press Step to encode the text from the file above one character at a time, or type your own. Rust bits are the length marker of a lead byte, blue bits the `10` of a continuation byte, green bits the 1s of the code point.

![The text Zoë ✓ 🙂 in UTF-8, one row per byte: 7 characters, 13 bytes. Z, o and the spaces are one byte each. ë, U+00EB, is c3 ab: lead byte 110 then 5 bits, continuation byte 10 then 6 bits. ✓, U+2713, is e2 9c 93, with lead 1110. 🙂, U+1F642, is f0 9f 99 82, with lead 11110.](assets/utf8.svg)

Valid UTF-8 always uses the shortest form. So `c0` and `c1`, which could only start a 2-byte form of a code point below 128, never appear, and neither do `f5` to `ff`, which would go past U+10FFFF. The code points U+D800 to U+DFFF, which UTF-16 reserves for its own use, are not encoded either.

**It finds its own place.** A continuation byte is always `80` to `bf`, and a lead or ASCII byte never is. So a reader that lands on any byte, after a seek or in a damaged file, backs up over at most three continuation bytes and is at the start of a character; from there it reads correctly. A broken byte spoils one character, not the rest of the text. This is called **self-synchronizing**. Varints are not: the `2c` inside `82 2c` looks just like a 1-byte varint, 44, so a varint reader must start at a known boundary.

**Counting characters** means counting the bytes that are not continuation bytes, `(b & 0xc0) != 0x80`. In SQLite, `length('Zoë ✓ 🙂')` is 7, while the text is 13 bytes long.

### Byte order is character order

> <a id="utf8-order"></a>
> **UTF-8 sorts like its code points:** comparing two UTF-8 strings byte by byte, as `memcmp` does, puts them in the same order as comparing their code points one by one.

The reason is in the picture below. A larger code point needs at least as many bytes, and longer forms start with larger lead bytes: `00`–`7f`, then `c2`–`df`, `e0`–`ef`, `f0`–`f4`. Within one length the bits of the code point are laid out high bits first, like a [big-endian](../numbers-in-bytes/index.md#byte-order) number, so the bytes compare as the code points do.

![The four lengths of UTF-8 in code-point order. U+0000 to U+007F: 1 byte, first byte 00 to 7f. U+0080 to U+07FF: 2 bytes, first byte c2 to df. U+0800 to U+FFFF: 3 bytes, first byte e0 to ef. U+10000 to U+10FFFF: 4 bytes, first byte f0 to f4. Going down, both the code points and the first bytes grow.](assets/ranges.svg)

Press Step to compare two strings the way `memcmp` does, from the left until two bytes differ, and see that the code points give the same answer. Try each pair: a short form against a longer one, two 2-byte characters with the same lead byte, and plain ASCII against everything else.

![Comparing Zoë and Zo✓ byte by byte. Their bytes are 5a 6f c3 ab and 5a 6f e2 9c 93. The first two bytes are equal; the third differs, c3 against e2, so Zoë comes first. By code point: ë is U+00EB and ✓ is U+2713, the same answer.](assets/sorting.svg)

Databases rely on this. SQLite's default collation, `BINARY`, compares text with `memcmp`, and an index on a text column is kept in that order, so it is code-point order without decoding a single character. `sqlite3` sorts the five strings of the picture as `Zoz Zoé Zoë Zo✓ Zo🙂`, exactly as their code points do. Code-point order is not dictionary order, though: `Zoz` before `Zoé` is what code points say, not what a dictionary says. Dictionary order needs a collation that knows the language.

### Cost

Sizes: a stream of L bytes holding k varints; a UTF-8 text of L bytes. One shift, mask or comparison on a 64-bit word counts as one step.

| Operation | Time | Space | Case |
| --- | --- | --- | --- |
| Encode or decode one SQLite varint | O(1), at most 9 bytes | O(1) | worst |
| Encode or decode one 64-bit LEB128 varint | O(1), at most 10 bytes | O(1) | worst |
| Length of a value's varint, from its highest 1 bit | O(1) | O(1) | worst |
| Decode k varints in L bytes | O(L) | O(k) | exact |
| Find the i-th varint in a stream | O(bytes before it) | O(1) | exact |
| Encode or decode one UTF-8 character | O(1), at most 4 bytes | O(1) | worst |
| Count the characters in L bytes of UTF-8 | O(L) | O(1) | exact |
| Find the start of the character holding a given byte | O(1), at most 3 bytes back | O(1) | worst |
| Compare two UTF-8 strings | O(length of the shorter) | O(1) | worst |

The constant cases are a few instructions per byte, and most varints in a file are 1 or 2 bytes, which SQLite's code handles first. What costs is the lack of random access: the i-th varint or the i-th character can only be found by reading everything before it. Decoding is never the slow part of reading a database; getting the page from disk is.

### Where it is used

- [Varints and the Record Format](../building-sqlite-02-varints-and-records/index.md): reads the payload size and row id at the start of each cell, the record header's size and its serial types as [SQLite varints](#sqlite-varint), one after another as in [the stream picture](#reading-varints-one-after-another); text columns are [UTF-8](#utf8).
- [B-Tree Pages](../building-sqlite-03-b-tree-pages/index.md): a table leaf cell starts with two varints, the payload size and the row id, and an interior cell holds a 4-byte child page number then the key as a varint; walking the cells reads those varints [from left to right](#prefix-free).
- [Filtering and Counting](../building-sqlite-07-filtering-and-counting/index.md): compares text values in a `WHERE` byte by byte, as SQLite's `BINARY` collation does, which gives [code-point order](#utf8-order).
- [Looking Up Rows with an Index](../building-sqlite-08-index-lookup/index.md): index cells start with a [varint](#sqlite-varint) payload size, and the binary search over text keys compares UTF-8 bytes, which is [code-point order](#utf8-order).
<!-- recovered:end -->

## Items to Recheck

- Written; the author has not reviewed this version yet. Status is draft.
- The varint rules follow `sqlite3GetVarint` and `sqlite3PutVarint` in `src/util.c` (SQLite master, fetched 23 November 2026) and the "Varint" paragraph of the file format document. `get_varint` and `put_varint` here were compared with SQLite's two functions on 2,000,000 values (all 2^k − 1, −1 to −6, random values of every length) under `-fsanitize=undefined`: no difference.
- The `xxd` dump, the 9-byte cell for row id −1, the sort order `Zoz Zoé Zoë Zo✓ Zo🙂` and `length()` = 7 came from sqlite3 3.51.0 (Apple build) on macOS, arm64. Another build may not reserve 12 bytes per page, which moves the cell (offset `0x0fe2` in the page here).
- "LEB128 in Protocol Buffers, WebAssembly and DWARF", the ZigZag mapping of `sint64`, and "Huffman codes in ZIP and JPEG" are stated without a citation; the Protocol Buffers encoding guide (150 = `96 01`) and the WebAssembly and DWARF specifications are the sources to cite.
- "Dictionary order needs a collation that knows the language": SQLite's built-in `NOCASE` folds only ASCII letters; check before saying more.
- The "Where it is used" bullets describe what Lessons 2, 3, 7 and 8 plan to do. Lesson 2 is being written now: once it is, link each bullet to the exact section, and check that Lesson 2 links to `#prefix-free`, `#varint`, `#sqlite-varint`, `#utf8` and `#utf8-order` as planned.

## Used in / Applications

- [Varints and the Record Format](../building-sqlite-02-varints-and-records/index.md)
- [B-Tree Pages](../building-sqlite-03-b-tree-pages/index.md)
- [Filtering and Counting](../building-sqlite-07-filtering-and-counting/index.md)
- [Looking Up Rows with an Index](../building-sqlite-08-index-lookup/index.md)

## Topic

[Algorithms & Data Structures](../../topics/algorithms/index.md)
