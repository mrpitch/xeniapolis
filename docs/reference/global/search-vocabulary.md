---
type: reference
title: Search query-rewrite vocabulary
description: How search() rewrites a typed query to its vocabulary variants before asking Pagefind, what the vocabulary file format is, and how to calibrate it from real misses.
tags: [search, pagefind, vocabulary, query-rewrite]
status: stable
last_reviewed: 2026-12-20
authoritative: true
---

# Search query-rewrite vocabulary

Pagefind matches literally, with prefixes ([ADR-0006](../../adr/adr-0006-search-with-pagefind-and-own-ui.md)): a query finds a word only when it is, or is a prefix of, a word actually in the index. The Xenia texts keep their original 1996 spelling verbatim (`PRODUCT.md`), and German builds long compounds on a root a visitor is more likely to type alone. `search()` (`src/lib/search/search.ts`) closes both gaps with a query-rewrite layer, before every query reaches Pagefind.

## How it works

`rewriteQuery` (`src/lib/search/rewrite-query.ts`) is a pure function: given the typed query, it returns that query plus one rewritten variant per word that has a known alternative, each variant substituting just that one word. `search()` runs every variant against Pagefind and merges the results, de-duplicated by hit id, the original query's hits first.

A word's alternatives come from two places:

- **The ASCII-umlaut/ß rule**, built into `rewrite-query.ts`: `ae`/`oe`/`ue`/`ss` become `ä`/`ö`/`ü`/`ß`, for a visitor typing without umlaut keys (`strasse` → `straße`). Pagefind's own `force_language: de` already folds these for matching in the current index — this rule is a second line of defence that does not depend on that folding staying in place, and still runs every time.
- **The vocabulary** (`src/lib/search/vocabulary.ts`), for what that rule cannot derive: old spelling that adds or changes a letter beyond ä/ö/ü/ß (`Tür` → `Thür`, `Teil` → `Theil`), known misspellings, and a fixed list of compounds built on a root (`Gesellschaft` → `Wissensgesellschaft`). The file documents its own group format in a header comment.

Typo tolerance for a misspelling the vocabulary doesn't list, and automatic compound splitting for a compound the vocabulary doesn't list, are both out of scope (issue #283) — only the fixed pairs in the vocabulary and the ASCII-umlaut/ß rule are rewritten.

## Calibrating the vocabulary

A query that still has no results after every rewritten variant is logged to the console with `console.log` in dev builds (`process.env.NODE_ENV === 'development'`) — never in production, where nobody is there to read it. Add a real, missed query as a new group to `vocabulary.ts`.

## Testing

`rewrite-query.test.ts` covers the variants the vocabulary and the ASCII-umlaut/ß rule produce, and an unknown word passing through unchanged. `search.test.ts` covers merging and de-duplication across rewritten queries, and the dev/production logging split, with Pagefind stubbed at the `search()` boundary. `e2e/search-vocabulary.spec.ts` checks the same rewrite against the real built index.
