---
id: "note-checksums"
type: "note"
title: "Checksums and Error Detection"
primary_topic: "memory-and-disk"
status: "planned"
origin: "new"
tags: []
---

# Checksums and Error Detection

> Memory and Disk, Algorithms corner. A placeholder: what the note will cover.

## Prerequisites

## Writing

<!-- recovered:start -->
### What it is

Catching torn or stale writes: sum, Fletcher and CRC checksums, the chance that a random corruption slips past a k-bit checksum (about 2^-k), and salts that tell old data from new. How they differ from a cryptographic hash.

### Picture

Play bit flips in a block and see which checksums notice; a stale log frame is turned away by its salt. It moves only when you press Play.

### Cost

| Operation | Time | Space | Case |
| --- | --- | --- | --- |
| Compute or check over n bytes | O(n) | O(1) | exact |

### Where it is used

- [The Rollback Journal](../building-sqlite-14-rollback-journal/index.md)
- [The Write-Ahead Log](../building-sqlite-16-write-ahead-log/index.md)
<!-- recovered:end -->

## Items to Recheck

- Placeholder. Notes in this corner have no proofs: pictures, animations and a complexity table (author, 23 November 2026).

## Topic

[Algorithms & Data Structures](../../topics/algorithms/index.md)
