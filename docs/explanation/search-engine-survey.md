---
type: explanation
title: Static-site search engines for a German site
description: Survey of client-side search engines (Pagefind, Lunr, Orama, MiniSearch, FlexSearch, Fuse.js, Elasticlunr, Stork, SQLite and DuckDB WASM, Fumadocs, Nextra) against the criteria of map #268, with measurements on the Xeniapolis content.
tags: [search, research, static-export, german]
status: draft
last_reviewed: 2026-12-20
---

# Static-site search engines for a German site

Research for #269 (map #268). Which engines can search 277 MDX files of German text from a static export with no server, and how do they compare? The ADR (#271) decides; this note only collects facts.

Sources: official docs, the engines' own repositories (cloned at the default branch on 2026-12-20), and npm. Version and date figures come from `npm view` and `gh api`. Measurements are mine and marked as such.

## Summary

| Engine | Index built | Browser downloads | German | Typo tolerance | Bundled UI | Maintained |
|---|---|---|---|---|---|---|
| Pagefind 1.6.0 | Build, from built HTML (or custom records via Node API) | Chunks, on demand | Snowball stemmer, diacritics folded | None found | Yes, ARIA components | Yes |
| Orama 3.1.18 | Build or runtime, from data | Whole index (sharding exists) | Snowball stemmer, diacritics folded | Yes, edit distance | No | Yes, but the team forked it |
| ZBSearch 4.0.4 (Orama fork) | As Orama | As Orama | As Orama (32 languages) | Yes | No | Yes, since 2026 |
| MiniSearch 7.2.0 | Build or runtime, from data | Whole index | Bring your own (`processTerm`) | Yes, fuzzy and prefix | No | Quiet (last release 2025-09) |
| FlexSearch 0.8.212 | Build or runtime, from data | Whole index (export in parts) | Preset: suffix stemmer, umlaut map | Phonetic encoder only | No | Yes |
| Lunr 2.3.9 | Build or runtime, from data | Whole index | Via `lunr-languages` (Snowball) | Fuzzy `~n` in query syntax | No | No (last release 2020) |
| Elasticlunr 0.9.5 | Build or runtime, from data | Whole index | English pipeline only | Fuzzy option | No | No (last commit 2019) |
| Fuse.js 7.5.0 | Runtime, no index | Whole documents | None, diacritics option | Yes, core feature | No | Yes |
| Stork 1.6.0 | Build, CLI | Whole index file | Not checked | Yes | Yes | No, wound down 2023 |
| SQLite WASM 3.55.0 | Build, `.sqlite` file | Whole file (no official range VFS) | `unicode61` folds diacritics, no German stemmer | `trigram` substring only | No | Yes |
| DuckDB-WASM 1.33.x | Build, `.duckdb` file | Whole file plus `fts` extension fetched on load | `german` stemmer, accents stripped | No | No | Yes |
| Fumadocs 17 | Build, ZBSearch static JSON | Whole index | No stemming unless you add one | As ZBSearch | Yes (own dialog) | Yes |
| Nextra 4.6.1 | Build, Pagefind over `.next` output | As Pagefind | As Pagefind | As Pagefind | Yes (own) | Last release 2025-12 |

Hosted services (Algolia, Typesense Cloud, Meilisearch Cloud) are excluded: the map rules out any server or hosted service.

## Measurements on the Xeniapolis content

Method: all 277 files in `src/content` (138,750 words after stripping frontmatter, imports and JSX; the issue counts about 147k), flattened to title and body. Pagefind got one HTML page per file with `<html lang="de">`. All others got the same text through each library's German setup where one exists. This is not the rendered site, so real page chrome and MDX components may shift sizes. Run on Node 26 with the versions listed above.

Index size, as shipped to the browser:

| Engine (German setup) | Raw | gzip | brotli |
|---|---|---|---|
| Pagefind | 452 KB index in 13 chunks (about 30-37 KB each) plus 465 KB fragments (277 files, about 1.7 KB each); already compressed by Pagefind | n/a | n/a |
| MiniSearch (fold, no stemmer) | 785 KB | 171 KB | 134 KB |
| Lunr + `lunr-languages` de | 1,391 KB | 325 KB | 251 KB |
| FlexSearch Document, `forward`, `lang/de` (exported) | 3,092 KB | 334 KB | 213 KB |
| Elasticlunr (default English pipeline) | 3,416 KB | 571 KB | 383 KB |
| Orama (German stemmer, JSON persist) | 4,979 KB | 1,196 KB | 608 KB |
| Orama (binary persist) | 7,370 KB | 1,423 KB | 647 KB |
| Fuse.js (no index; the documents themselves) | 1,055 KB | 346 KB | 234 KB |

Pagefind loads only the chunks a query touches plus the matched fragments. Everything else loads the whole index before the first result. Except for Pagefind, none of these indexes contains the page text, so a result view still needs titles or excerpts from somewhere. MiniSearch stored only titles here; Orama and Fuse held no stored text beyond the indexed fields.

Library weight (esbuild, minified, one entry importing the engine plus its German pieces):

| Engine | Minified | gzip |
|---|---|---|
| MiniSearch | 17.7 KB | 5.9 KB |
| Elasticlunr | 19.9 KB | 5.9 KB |
| Fuse.js | 26.5 KB | 9.6 KB |
| Lunr + de | 43.0 KB | 12.5 KB |
| Orama + German stemmer | 71.2 KB | 23.6 KB |
| FlexSearch + `lang/de` | 100.7 KB | 33.5 KB |
| Pagefind `pagefind.js` + WASM (de) | 47.2 KB + 58.1 KB | 13.3 KB + 58.2 KB (WASM ships compressed) |
| Pagefind component UI JS | 184 KB | 40.5 KB |
| SQLite WASM (`sqlite3.wasm`) | 909 KB | 415 KB |
| DuckDB-WASM (`duckdb-eh.wasm`) | 35.9 MB | 8.1 MB |

Query behaviour, hit counts (pages) with default or documented German settings. A 0 where a match is expected is a miss:

| Query | Pagefind | MiniSearch (prefix, fuzzy 0.2) | Lunr de | FlexSearch de | Orama de (tol. 0 / 1) |
|---|---|---|---|---|---|
| Wissensstadt | 92 | 95 | 91 | 95 | 92 / 95 |
| Gesellschaft | 69 | 69 | 69 | 69 | 69 / 69 |
| Wissensgesellschaft (compound) | 1 | 1 | 1 | 1 | 1 / 1 |
| Zäsur | 6 | 6 | 6 | 6 | 6 / 6 |
| Zaesur | 6 | 6 | 0 | 0 | 0 / 6 |
| Straße / Strasse | 18 / 18 | 18 / 18 | 16 / 16 | 41 / 41 | 18 / 18 |
| daß / dass | 53 / 53 | 168 / 168 | 0 / 0 | 0 / 0 | 52 / 52 |
| Wisensstadt (typo) | 2 | 93 | 0 | 95 | 0 / 92 |
| Thür (old spelling) | 1 | 3 | 0 | 0 | 0 / 12 |
| Theil (old spelling) | 12 | 17 | 0 | 0 | 0 / 28 |

Reading the table:

- No engine splits compounds. "Gesellschaft" does not find "Wissensgesellschaft" anywhere; the single hit is the page where the compound occurs as its own word. Prefix search (Pagefind, MiniSearch) finds compounds that start with the query ("Wissen" finds "Wissensstadt"), not compounds that end with it.
- Lunr and FlexSearch return 0 for `daß` and `dass`: both are in their German stop-word lists (Lunr de, FlexSearch `lang/de`), so the words are dropped. Searching for them is rarely useful, but it matters for exact-phrase work.
- The "hits" for the old spellings are mixed: fuzzy engines match `Thür` and `Theil`, but they also match unrelated words (Orama at tolerance 1: 28 for `Theil`, against 40 for `Teil` in Pagefind). Whether old spellings need a synonym list is for the ADR.
- Pagefind's "Wisensstadt: 2" is not the 92 pages for the correctly spelled word. It has no typo tolerance.
- MiniSearch hit counts here use a hand-written fold (ß to ss, umlauts stripped, NFD marks removed) and no stemmer.
- FlexSearch's `Straße: 41` and `Wisensstadt: 95` look like its default encoder collapsing repeated letters; I did not tune it.

## Per engine

### Pagefind

- Index: built after `next build` by running the CLI over the exported HTML (`pagefind --site out`). It reads `lang` from `<html>` and indexes per language. A Node API (`addDirectory`, `addCustomRecord`) can add or replace records from non-HTML sources. [Multilingual](https://pagefind.app/docs/multilingual/), [Node API](https://pagefind.app/docs/node-api/).
- Download: index split into chunks; the docs claim a 10,000-page site searches with a total payload under 300 kB, usually near 100 kB. [Docs home](https://pagefind.app/docs/). My measurement matches the design: 13 index chunks of 30-37 KB.
- German: Snowball German stemmer (`"de" => Stemmer::create(Algorithm::German)` in `pagefind/src/fossick/mod.rs`); the language table lists German with UI translation and stemming. Diacritics are normalised by default (`exactDiacritics` turns that off, `ranking.diacriticSimilarity` re-boosts exact matches). Compound handling covers hyphen, dot and camelCase splitting only (`get_indexable_words` in `splitting.rs`), not German compounds.
- Ranking: documented knobs for term frequency, term saturation, page length and term similarity; per-element weights via `data-pagefind-weight`. Prefix matching by default. No typo-tolerance setting appears in the docs, and my test confirms no typo recovery.
- UI: default UI plus component UI (modal, input, results, filters). Docs state the components "follow best practices for WAI-ARIA components" and translate visible and assistive text. I did not audit them. [Search UI](https://pagefind.app/docs/search-ui/).
- Next integration: Nextra's own docs do exactly this (`"postbuild": "next-sitemap && pagefind --site .next/server/app --output-path public/_pagefind"`). For this repo the input is `out/`. Dev mode needs a built output; there is no dev-server index.
- Hosting: no server config needed; CSP needs `script-src 'wasm-unsafe-eval'` and, for the worker, `worker-src 'self' blob:`. [Hosting](https://pagefind.app/docs/hosting/).
- Health: 1.6.0 on 2026-11-01, last push 2026-12-16, 155 open issues, MIT.

### Orama

- Index: built from JSON records in JS, at build time or in the browser. `@orama/plugin-data-persistence` serialises to JSON, binary or dpack.
- Download: the whole serialised index. Sharded, lazily loaded databases exist in the ZBSearch fork's docs; not tested.
- German: `language: 'german'` selects a tokenizer with a letter class that includes `äöüß`, and `@orama/stemmers/german` supplies the Snowball stemmer (stemming is off by default). Diacritic folding runs after stemming and maps `ß` to `s`, not `ss` (`components/tokenizer/diacritics.ts`).
- Search: BM25, per-field boost, `tolerance` as edit distance (default 0 in `search-fulltext.ts`), facets, filters. My test: tolerance 1 fixes `Wisensstadt` and `Zaesur`, and also widens `Theil` to 28 hits.
- No bundled UI.
- Health: `oramasearch/orama` v3.1.18 (GitHub release 2025-12-19), last push 2026-10-18, 44 open issues, Apache-2.0 per npm. The ZBSearch README says it is a fork "maintained by the original Orama team" after the team left Orama. Treat upstream continuity as open.

### ZBSearch

- Fork of Orama (`micheleriva/zbsearch`, 4.0.4 on 2026-11-11, 12 open issues, 323 stars). README lists stemming and tokenization in 32 languages, typo tolerance, BM25, sharded lazily-loaded databases and streaming binary snapshots. Not measured here; its German behaviour presumably matches Orama's, which I did not verify.

### MiniSearch

- Index: JS, at build or runtime; `toJSON` / `loadJSON`. Auto-suggest, field boost, prefix search, fuzzy search (edit distance as a fraction of term length). [README](https://github.com/lucaong/minisearch).
- German: no stemming, no stop words by default. `processTerm` is the hook for folding, stemming or old-spelling normalisation, at index and query time.
- Download: whole index; 134 KB brotli on this corpus (the smallest of the data-driven engines), 17.7 KB library.
- No UI.
- Health: 7.2.0 on 2025-09-16, last push the same day, 17 open issues, MIT.

### FlexSearch

- Index: JS (Document index); `export` / `import` for persistence, worker indexes, IndexedDB adapter. [README](https://github.com/nextapps-de/flexsearch).
- German: `flexsearch/lang/de` preset: stop words, a suffix-stripping stemmer map and a `prepare` step mapping `ä ö ü ß` to `ae oe ue ss`. A query `Zaesur` therefore needs the same mapping in the index; my run returned 0, so the preset is not a drop-in fold.
- Fuzzy: phonetic and encoder-based only; no edit distance.
- Health: 0.8.212 on npm 2025-09-06, repo push 2026-06-28, a security fix on 2026-05-29, 48 open issues, Apache-2.0. Largest library of the set (33.5 KB gzip).

### Lunr and lunr-languages

- Index: `lunr(function(){...})` at build or runtime; JSON serialisation. Query syntax has wildcards and fuzzy terms.
- German: `lunr-languages` 1.24.0 (2026-11-01, MPL-1.1) adds the `de` trimmer, stop words and stemmer. Core Lunr is English-only.
- Download: whole index; 251 KB brotli.
- No UI. Lunr itself: 2.3.9 (2020-08-19), 129 open issues; unmaintained in practice.

### Elasticlunr

- Lunr fork; last commit 2019-10-10, npm 0.9.5 (2022), 77 open issues. English pipeline by default; a German setup is not documented in the repo, I did not build one. On the default pipeline `dass` returns 0 and `daß` 186. Weakest German result of the set.

### Fuse.js

- No index: it scans documents with the Bitap approximate matcher. Handles typos natively. Ships the document texts to the browser (234 KB brotli for this corpus), then searches linearly: 25-45 ms per query on my machine with `ignoreLocation` set, constructor about 1 s. No stemming. `ignoreDiacritics` option exists in 7.x.
- Health: 7.5.0 (2026-07-13), push 2026-12-15, 10 open issues, Apache-2.0. Active, but a fuzzy matcher rather than a full-text engine.

### Stork

- README banner: "I'm winding down my work with Stork" (Discussion 360). Last release v1.6.0 on 2023-01-12, last commit 2023-07-01, 47 open issues. Treat as unmaintained. German not checked.

### SQLite WASM

- A build-time `.sqlite` with an FTS5 table. FTS5 tokenizers: `unicode61` (default; `remove_diacritics` 0/1/2), `ascii`, `porter` (English only) and `trigram` (substring match; queries under 3 characters match nothing). [fts5.html](https://sqlite.org/fts5.html). So there is no German stemmer; diacritic folding comes from `unicode61`. The shipped `sqlite3.wasm` (3.55.0) contains the FTS5 tokenizer names.
- Download: WASM 415 KB gzip plus the whole database file; the official wrapper documents OPFS and in-memory use, with no HTTP range VFS. OPFS needs `Cross-Origin-Opener-Policy: same-origin` and `Cross-Origin-Embedder-Policy: require-corp` on the page. [sqlite-wasm README](https://github.com/sqlite/sqlite-wasm).
- Health: 3.55.0-build1 on 2026-12-09, 2 open issues.

### DuckDB-WASM

- `fts` extension: `create_fts_index(stemmer := 'german', strip_accents := 1, stopwords := ...)`; BM25 (`k` 1.2, `b` 0.75); index lives in a schema; not updated automatically. [FTS docs](https://duckdb.org/docs/2.0/core_extensions/full_text_search.html).
- Wasm: `fts` is on the list of supported extensions; most extensions are fetched on `LOAD` from `extensions.duckdb.org`, pre-compressed with Brotli. That is a third-party host at runtime, which conflicts with a self-contained S3/CloudFront site unless the extension is mirrored. [WASM extensions](https://duckdb.org/docs/2.0/clients/wasm/extensions.html).
- Weight: `duckdb-eh.wasm` is 35.9 MB (8.1 MB gzip) before any data. Disproportionate for 277 pages.
- Health: 1.33.1-dev57.0 on 2026-12-14, 232 open issues.

### Fumadocs and Nextra

- Fumadocs 17 `fumadocs-core` depends on `zbsearch ^4.0.4`. Static export uses `staticGET` to emit one JSON index; the client (`useStaticSearch`) downloads it all, and the docs warn it "can be expensive" on large sites and recommend Orama Cloud or Algolia. Default tokenizer is `multilingual` (Unicode segmentation), with no stemming or stop words; a stemmer is added by passing `tokenizer` to both server and client. [Built-in search](https://github.com/fuma-nama/fumadocs/blob/dev/apps/docs/content/docs/headless/search/orama.mdx). Fumadocs also offers FlexSearch and hosted back ends.
- Nextra 4 uses Pagefind: its docs say it "integrates with Pagefind" and set `data-pagefind-body` on `<main>`; its own site runs `pagefind` in `postbuild`.

## Not checked

- Pagefind and others on the rendered Xeniapolis HTML (this run used flattened text).
- ZBSearch behaviour and size, which I inferred only from its README.
- Stork German support; Elasticlunr German pipeline.
- Accessibility of any bundled UI beyond the vendors' own claims.
- Index growth if the corpus expands; the `src/content` files are the only input.

## Shortlist for the ADR

1. **Pagefind.** The only engine that loads the index in chunks (30-37 KB each here), with a German stemmer, diacritic folding, a ready ARIA UI, a post-build step that fits `output: 'export'`, active upkeep and production use by Nextra. Gaps: no typo tolerance, no compound decomposition, prefix-only matching, dev mode needs a build.
2. **Orama or its fork ZBSearch, German stemmer, tolerance 1.** Best typo and old-spelling recall in my test, no UI to build against, but the whole index is 600 KB brotli (1.2 MB gzip). Upstream-versus-fork choice is itself a risk.
3. **MiniSearch with a custom `processTerm`.** Smallest library (5.9 KB gzip) and index (134 KB brotli); fuzzy and prefix built in; the hook is the natural place for old-spelling normalisation. German stemming must be added; no UI; quiet repository.

Not recommended: Lunr, Elasticlunr, Stork (unmaintained); DuckDB-WASM (36 MB, third-party extension host); SQLite WASM (no German stemmer, COOP/COEP headers); Fuse.js (ships all text, linear scan).
