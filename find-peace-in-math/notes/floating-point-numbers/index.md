---
id: "note-floating-point-numbers"
type: "note"
title: "Floating-Point Numbers"
primary_topic: "foundations"
status: "planned"
origin: "new"
tags: []
---

# Floating-Point Numbers

> Foundations, Algorithms corner. A placeholder: what the note will cover.

## Prerequisites

## Writing

<!-- recovered:start -->
### What it is

The IEEE 754 double: sign, exponent and fraction; which integers it holds exactly (up to 2^53); and how to compare an integer with a double without rounding.

### Picture

A number line on which the doubles thin out as numbers grow; the 8 bytes of one double, coloured by part. It moves only when you press Play.

### Cost

| Operation | Time | Space | Case |
| --- | --- | --- | --- |
| Decode 8 bytes | O(1) | O(1) | exact |
| Compare an integer with a double exactly | O(1) | O(1) | exact |

### Where it is used

- [Varints and the Record Format](../building-sqlite-02-varints-and-records/index.md)
- [Filtering and Counting](../building-sqlite-07-filtering-and-counting/index.md)
<!-- recovered:end -->

## Items to Recheck

- Placeholder. Notes in this corner have no proofs: pictures, animations and a complexity table (author, 23 November 2026).

## Topic

[Algorithms & Data Structures](../../topics/algorithms/index.md)
