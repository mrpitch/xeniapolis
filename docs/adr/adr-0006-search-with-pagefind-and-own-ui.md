---
type: adr
title: 'ADR-0006: Search with Pagefind over the built HTML and our own UI'
description: Pagefind indexes the static export at build time and our own UI queries it through its JS API, because it is the only candidate whose payload grows with the matches, not the corpus.
tags: [adr, search, static-export, pagefind]
status: proposed
date: 2026-12-20
---

# ADR-0006: Search with Pagefind over the built HTML and our own UI

## Context and Problem Statement

The site is a static export (`output: 'export'`) with 276 pages and about 138,000 words of German text, going to S3 and CloudFront. There is no server, so search must run in the browser against a static index. The texts keep the original Xenia spelling (Thür, Theil), and search has to handle German well. Aufsätze are 69 percent of the words, and the corpus may grow to a multiple of today's size.

The engine survey (issue #269), the index-source research (issue #270) and a prototype of Pagefind and MiniSearch on the real content (issue #272) fed this decision, under map issue #268.

## Decision

Pagefind indexes the built HTML in `out/` at build time, and our own search UI queries it through Pagefind's JS API. We build the UI from the design system and ship no Pagefind UI bundle.

- **Index.** `pnpm search:index` runs `pagefind --site out` and is chained into `build` after `pages:check`. Settings live in `pagefind.yml`: German as the forced language and `exclude-selectors` for `header`, `footer` and `nav`. The previous/next and related-list blocks carry `data-pagefind-ignore`. `404.html`, `_not-found.html` and `/sitemap` stay out of the index. Hub list pages, Kapitel pages and the legal pages stay in. Pagefind is a pinned dev dependency.
- **Filters.** One index covers both Stränge ([ADR-0007](adr-0007-two-straenge-under-one-brand.md)). Strang and Werk are Pagefind filters, and their values are the Strang's tagline and the title of the Werk. A page outside the Stränge has neither. The Teil is metadata, because nothing filters by it. The only Teil of a Werk has none, so a hit in it shows no Teil label, as its reading page names no Teil. The header search sets no filter and shows on each result its Strang and, in the Atelier, its Werk and Teil. The search field in the tree of the Leseseite (issue #325) uses the same index with the Werk filter set.
- **Where a result opens.** A result links to the chapter with the strongest matches, or to the top of the page when the title or the text before the first heading matches best. A Teil is one long page ([ADR-0008](adr-0008-werk-teil-and-werkgeschichte.md)), and its top would leave the reader to look for the match.
- **UI.** Every search goes through one `search()` function, so a query-rewrite layer can slot in later. Placement and layout come from a Figma design ticket. Accessibility (dialog or combobox, focus, keyboard, live results count) is ours to build.
- **Dev mode.** `next dev` has no search. We test search against a build served by `scripts/serve-out.mts`, and the e2e suite does the same.
- **Hosting requirements.** The CSP needs `'wasm-unsafe-eval'` in `script-src`. Whether `worker-src 'self' blob:` is also needed gets checked when the UI is built, since the JS API may not use a worker. CloudFront must invalidate `pagefind/` on each deploy, because only chunk and fragment names carry hashes while `pagefind.js` and `pagefind-entry.json` keep fixed names under a long cache.

## Consequences

- Good: A query downloads only the index chunks it touches (13 chunks of 30-37 KB on this corpus; 103 KB after 14 queries in the prototype). The payload grows with the matches, not the corpus. MiniSearch, Orama and Fuse.js download everything first.
- Good: The API returns excerpts with highlighting and sub-results with anchors. We write no indexer.
- Good: Pagefind is owned by an organization, ships a release every few months and had about 12 human contributors in the last year.
- Good: A result carries its own filter values, so the UI shows Strang and Werk without a second copy in the metadata.
- Bad: Two Werke with the same title would share one filter value.
- Bad: Matching is literal with prefixes. There is no typo tolerance (`Wisensstadt` finds 2 pages), no compound splitting (`Gesellschaft` does not find `Wissensgesellschaft`), and an old spelling is found only when the visitor types it (`Thür` finds 1 page). A vocabulary file with query rewriting in our UI is the planned fix, as a follow-up after launch search, calibrated on real queries.
- Bad: No search in `next dev`.
- Bad: We build and own the UI and its accessibility.
- Bad: The index comes from rendered HTML, so markup changes can change what is indexed. The ignore attributes and `pagefind.yml` are the control.
- Bad: The hosting stack needs a CSP change and a cache invalidation, in the CDK project, not here.

## Considered Options

- MiniSearch: smallest index (134 KB brotli) and fuzzy matching, and a custom `processTerm` suits old spelling. It downloads the whole index before the first result, which grows linearly (about 540 KB at 4x, an extrapolation). It has no UI and no snippets without shipping the text, and it is a one-maintainer project with one commit in the last 12 months. Its fuzzy matching was noisy in the prototype (223 hits for `Tür`, 178 for `daß`).
- Orama or its fork ZBSearch: best typo and old-spelling recall, but the whole index is 608 KB brotli (about 2.4 MB at 4x), it has no UI, and the upstream-versus-fork choice is a risk.
- Fuse.js: no index, ships all text and scans it linearly, with no relevance ranking beyond fuzzy closeness. Fits small lists, not 138,000 words.
- Lunr, Elasticlunr, Stork: unmaintained.
- SQLite or DuckDB in WASM: no German stemmer in SQLite, and DuckDB-WASM weighs 36 MB with a third-party extension host.
- Hosted services (Algolia, Typesense Cloud, Meilisearch Cloud): ruled out by the no-server constraint.
- Custom Pagefind records from the content graph: needs an MDX strip step and loses heading anchors. Built HTML needs no extra code and already has the Steckbrief and Hero text the graph body lacks.
- Pagefind's own UI components: rejected in favour of a UI built from the design system and the Kartei tokens.
