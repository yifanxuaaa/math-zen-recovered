---
id: "note-parsing-expressions"
type: "note"
title: "Parsing and Evaluating Expressions"
primary_topic: "parsing"
status: "planned"
origin: "new"
tags: []
---

# Parsing and Evaluating Expressions

> Parsing, Algorithms corner. A placeholder: what the note will cover.

## Prerequisites

## Writing

<!-- recovered:start -->
### What it is

From text to a tree and back to work: a tokenizer as a finite automaton, a grammar, recursive descent with operator precedence, and evaluating or compiling the tree by a post-order walk.

### Picture

Play the tokens of `a + 2 * b > 3 AND c` building a tree, then a post-order walk that evaluates it, or writes out instructions. It moves only when you press Play.

### Cost

| Operation | Time | Space | Case |
| --- | --- | --- | --- |
| Tokenize n characters | O(n) | O(n) | worst |
| Parse t tokens by recursive descent | O(t) | O(t) tree, O(d) stack for depth d | worst |
| Evaluate or compile the tree | O(t) | O(d) | worst |

### Where it is used

- [Tokenizing and Parsing](../building-sqlite-06-tokenizing-and-parsing/index.md)
- [Filtering and Counting](../building-sqlite-07-filtering-and-counting/index.md)
- [Compiling Queries to Bytecode](../building-sqlite-17-compiling-to-bytecode/index.md)
<!-- recovered:end -->

## Items to Recheck

- Placeholder. Notes in this corner have no proofs: pictures, animations and a complexity table (author, 23 November 2026).

## Topic

[Algorithms & Data Structures](../../topics/algorithms/index.md)
