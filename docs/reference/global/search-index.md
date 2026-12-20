---
type: reference
title: Search index
description: How pnpm build produces the German Pagefind index in out/, what it leaves out and why, the search:check backstop, and how to try search on a served build because next dev has none.
tags: [search, pagefind, static-export, build]
status: stable
last_reviewed: 2026-12-20
authoritative: true
---

# Search index

`pnpm build` ends with a German [Pagefind](https://pagefind.app) index in `out/pagefind/`. The decision is [ADR-0006](../../adr/adr-0006-search-with-pagefind-and-own-ui.md). The search UI that queries the index is a separate piece of work.

## Build steps

The `build` script runs `pages:check`, then `search:index`, then `search:check`, then `export:flat-check`.

| Script              | Does                                                                                                   |
| ------------------- | ------------------------------------------------------------------------------------------------------ |
| `pnpm search:index` | Runs the Pagefind CLI over `out/`, with the settings in `pagefind.yml`. Needs a finished `next build`. |
| `pnpm search:check` | Reads the fragments in `out/pagefind/` and checks them against the built HTML (see below).             |

Pagefind is a pinned dev dependency (exact version in `package.json`). `search:index` takes no list of pages: it indexes every `.html` file in `out/`, so a new page is in the index on the next build.

## Settings

`pagefind.yml` sets three things:

- `site: out` is the directory to index.
- `force_language: de` indexes the whole site as German, whatever `lang` says.
- `exclude_selectors` lists `header`, `footer` and `nav`. Pagefind drops these by default; the list keeps the rule visible and survives a change of default.

## What stays out

| Content                                                                                                                   | How it stays out                                                                                      |
| ------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| Header, footer, every `nav`                                                                                               | `exclude_selectors` in `pagefind.yml`.                                                                |
| Previous/next links (`PreviousNext`, the Ortsleiste neighbours and actions, the Gangart-Karte row, "Weiter im Stadtplan") | `data-pagefind-ignore` on the block.                                                                  |
| Related lists ("Mehr aus dem Viertel", "Weiterführend")                                                                   | `data-pagefind-ignore` on the block.                                                                  |
| `404.html` and `_not-found.html`                                                                                          | `data-pagefind-ignore` on `<main>` in `src/app/not-found.tsx`. Pagefind then drops the page entirely. |
| `/sitemap`                                                                                                                | `data-pagefind-ignore` on the root of `SitemapHub`.                                                   |

Hub list pages, Kapitel pages and the legal pages carry no marker and stay in. Pagefind's `glob` option cannot exclude files, which is why the exclusions are markers in the markup.

A new block that repeats links or titles from other pages (a related list, a neighbour row) gets `data-pagefind-ignore=""` too, or it fills the results with duplicates.

## The build check

`search:check` fails the build when:

- `404`, the not-found page or the sitemap is in the index;
- a built page is missing from the index;
- a page's header, footer or nav text (two words or more) appears in its indexed content;
- the index holds a URL that is not a built page.

`scripts/search-check.test.ts` covers each failure on small fixtures in `scripts/__fixtures__/search-check/`.

## Try search on a served build

`next dev` has no index, because the index is built from the exported HTML. To try search:

```bash
pnpm build
pnpm serve:out
```

`serve:out` serves `out/` on port 3000 the way the host does, with `/pagefind/pagefind.js` available to the page. The e2e suite works the same way.

To rebuild only the index after a build, run `pnpm search:index`.
