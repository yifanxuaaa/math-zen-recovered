---
id: "note-variable-length-codes"
type: "note"
title: "Variable-Length Codes: Varints and UTF-8"
primary_topic: "foundations"
status: "planned"
origin: "new"
tags: []
---

# Variable-Length Codes: Varints and UTF-8

> Foundations, Algorithms corner. A placeholder: what the note will cover.

## Prerequisites

## Writing

<!-- recovered:start -->
### What it is

Codes that spend few bytes on small values: why a prefix-free code decodes without ambiguity, base-128 varints and SQLite's 9-byte variant, UTF-8 as the same idea, and why comparing UTF-8 bytes compares characters.

### Picture

Type a number and see its varint bytes with the continuation bits lit; Play decodes a stream of bytes from left to right. It moves only when you press Play.

### Cost

| Operation | Time | Space | Case |
| --- | --- | --- | --- |
| Encode or decode one value | O(1), at most 9 bytes | O(1) | worst |
| Decode k values in L bytes | O(L) | O(k) | exact |
| Compare two UTF-8 strings | O(shorter length) | O(1) | worst |

### Where it is used

- [Varints and the Record Format](../building-sqlite-02-varints-and-records/index.md)
- [B-Tree Pages](../building-sqlite-03-b-tree-pages/index.md)
- [Filtering and Counting](../building-sqlite-07-filtering-and-counting/index.md)
- [Looking Up Rows with an Index](../building-sqlite-08-index-lookup/index.md)
<!-- recovered:end -->

## Items to Recheck

- Placeholder. Notes in this corner have no proofs: pictures, animations and a complexity table (author, 23 November 2026).

## Topic

[Algorithms & Data Structures](../../topics/algorithms/index.md)
