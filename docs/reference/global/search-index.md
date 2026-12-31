---
type: reference
title: Search index
description: How pnpm build produces the German Pagefind index in out/, what it leaves out and why, the search:check and search:budget backstops, and how to try search on a served build because next dev has none.
tags: [search, pagefind, static-export, build]
status: stable
last_reviewed: 2026-12-24
authoritative: true
---

# Search index

`pnpm build` ends with a German [Pagefind](https://pagefind.app) index in `out/pagefind/`. The decision is [ADR-0006](../../adr/adr-0006-search-with-pagefind-and-own-ui.md). The Suche dialog and the search field of the Leseseite query it; the query-rewrite layer they use to work around Pagefind's literal matching is documented in [Search query-rewrite vocabulary](search-vocabulary.md).

## Build steps

The `build` script runs `pages:check`, then `search:index`, then `search:budget`, then `search:check`, then `export:flat-check`.

| Script               | Does                                                                                                   |
| -------------------- | ------------------------------------------------------------------------------------------------------ |
| `pnpm search:index`  | Runs the Pagefind CLI over `out/`, with the settings in `pagefind.yml`. Needs a finished `next build`. |
| `pnpm search:budget` | Sums the bytes under `out/pagefind/` and fails once the total passes a fixed limit (see below).        |
| `pnpm search:check`  | Reads the fragments in `out/pagefind/` and checks them against the built HTML (see below).             |

Pagefind is a pinned dev dependency (exact version in `package.json`). `search:index` takes no list of pages: it indexes every `.html` file in `out/`, so a new page is in the index on the next build.

## Settings

`pagefind.yml` sets three things:

- `site: out` is the directory to index.
- `force_language: de` indexes the whole site as German, whatever `lang` says.
- `exclude_selectors` lists `header`, `footer` and `nav`. Pagefind drops these by default; the list keeps the rule visible and survives a change of default.

## What stays out

| Content                                                                                                                                                                                                                                                                                                                       | How it stays out                                                                                                                     |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| Header, footer, every `nav`                                                                                                                                                                                                                                                                                                   | `exclude_selectors` in `pagefind.yml`.                                                                                               |
| Previous/next links (`PreviousNext`, the Ortsleiste neighbours and actions, the Gangart-Karte row, "Weiter im Stadtplan")                                                                                                                                                                                                     | `data-pagefind-ignore` on the block.                                                                                                 |
| Related lists ("Mehr aus dem Viertel", "Weiterführend", "Begleittexte")                                                                                                                                                                                                                                                       | `data-pagefind-ignore` on the block.                                                                                                 |
| The table of contents of a Werk (`WerkDetail`)                                                                                                                                                                                                                                                                                | `data-pagefind-ignore` on the block.                                                                                                 |
| The list of Werke and the note "Weitere Texte" on the Einstieg (`EinstiegDetail`)                                                                                                                                                                                                                                             | `data-pagefind-ignore` on each block: the Werke are found by their own pages.                                                        |
| The note on the state of a Teil's manuscript (`ZustandVermerk`)                                                                                                                                                                                                                                                               | `data-pagefind-ignore` on the note.                                                                                                  |
| The links to the Werkgeschichte on a Teil (`StandVermerk`) and in the head and at the end of a Werk (`WerkDetail`)                                                                                                                                                                                                            | `data-pagefind-ignore` on the link, at the end of a Werk on the section.                                                             |
| The link from a district in a Teil to its Viertel (`ViertelVerweis`)                                                                                                                                                                                                                                                          | `data-pagefind-ignore` on the link.                                                                                                  |
| The "Vergrößern" button of an Abbildung (`Vollbild`)                                                                                                                                                                                                                                                                          | `data-pagefind-ignore` on the button.                                                                                                |
| The "Zurück zum Text" links of the footnotes (`FussnoteZurueck`)                                                                                                                                                                                                                                                              | `data-pagefind-ignore` on the link.                                                                                                  |
| The number of a footnote in the text (`Fussnote`)                                                                                                                                                                                                                                                                             | `data-pagefind-ignore` on its `<sup>`, and CSS writes the digit (`FussnoteZiffer`): Pagefind would add it to the title of a heading. |
| "Schaubild öffnen" on an Abbildung, and on the page of a Schaubild (`SchaubildDetail`) the way back, the line of the group, the row of controls with the switches and the zoom buttons, the drawing with all marks on it, the legend, the plan, the Lesekarte, the card of the Verweise and the comparison with the Abbildung | `data-pagefind-ignore` on each: the page is found by its title.                                                                      |
| The way from a Werk to its Schaubilder (`WerkDetail`), and the title of the Werk and the list on their overview (`SchaubildUebersichtDetail`)                                                                                                                                                                                 | `data-pagefind-ignore` on each: the Schaubilder and the Werk are found by their own pages.                                           |
| `404.html` and `_not-found.html`                                                                                                                                                                                                                                                                                              | `data-pagefind-ignore` on `<main>` in `src/app/not-found.tsx`. Pagefind then drops the page entirely.                                |
| The Stand line of a Werk and a Teil (date and length), and the label of an author's overview                                                                                                                                                                                                                                  | `data-pagefind-ignore`: an excerpt would start with them (issue #337).                                                               |
| `/sitemap`                                                                                                                                                                                                                                                                                                                    | `data-pagefind-ignore` on the root of `SitemapHub`.                                                                                  |

Hub list pages, Kapitel pages and the legal pages carry no marker and stay in. Pagefind's `glob` option cannot exclude files, which is why the exclusions are markers in the markup.

A new block that repeats links or titles from other pages (a related list, a neighbour row) gets `data-pagefind-ignore=""` too, or it fills the results with duplicates.

## What a result knows about its page

| Key      | Kind     | Value                                                                                                        | Set by                           |
| -------- | -------- | ------------------------------------------------------------------------------------------------------------ | -------------------------------- |
| `strang` | filter   | the Strang's tagline; none on a shared page                                                                  | `pagefindOrigin`                 |
| `werk`   | filter   | the title of the Werk, on its own page, its Teile, its Schaubilder and their overview                        | `pagefindOrigin`                 |
| `teil`   | metadata | "Teil II", "Prolog" or "Anhang"; also on its Schaubilder with an Abbildung; none for the only Teil of a Werk | `pagefindOrigin`                 |
| `type`   | metadata | the content type, shown as the Badge                                                                         | `data-pagefind-meta` on `<main>` |
| `place`  | metadata | the title of the Viertel                                                                                     | `pagefindMeta` on `<main>`       |

`pagefindOrigin` (`src/components/search/pagefind-origin.ts`) returns the attributes. `SiteShell` puts them around every page and `StationDetail` on its own root, because a Station page has no `SiteShell`. A new route needs nothing as long as it renders one of the two.

Pagefind cuts an inline value such as `werk:Titel` at a comma when another key follows, so each value has its own attribute, and `data-pagefind-filter` names it: `werk[data-search-werk]`.

`search(query)` sets no filter, so it covers both Stränge; the Suche dialog calls it this way. `search(query, { werk })` finds only pages of one Werk, by its German title. The field in the tree of the Leseseite uses it (issue #325). A hit's `url` is the chapter with the highest sum of Pagefind's match scores, or the page when the title or the text before the first heading scores highest. Its excerpt comes from the same place.

Pagefind separates the cells of a table row at `<td>` but not at `<th>`. `Matrix` ends its header cells with a space, or the index would hold the header row as one word.

## The build check

`search:check` fails the build when:

- `404`, the not-found page or the sitemap is in the index;
- a built page is missing from the index;
- a page of a Strang has no `strang` filter;
- a page's header, footer or nav text (two words or more) appears in its indexed content more often than in the page's own text, which may repeat a title from the breadcrumb or a Menu;
- the index holds a URL that is not a built page.

`scripts/search-check.test.ts` covers each failure on small fixtures in `scripts/__fixtures__/search-check/`.

## The size budget

`search:budget` sums the bytes of every file under `out/pagefind/` (chunks, fragments, metadata and the Pagefind JS/CSS assets) and fails the build once that total passes a fixed limit, reporting both the total size and the chunk count (the `*.pf_index` files under `out/pagefind/index/`) so a regression can be traced to a cause: more chunks points at more or larger content, the same chunk count with a bigger total points at the fixed Pagefind assets (a version bump).

The limit, `DEFAULT_LIMIT_BYTES` in `scripts/search-budget-check.mts`, is fixed from a real measurement, not recomputed per build:

- Measured 2026-12-24 with all four Werke and the related texts in (312 pages, issue #330): 3,509,535 bytes total, 39 index chunks. Before the Werke it was 1,706,318 bytes (2026-12-20).
- The limit stays at 7 MiB (7,340,032 bytes), about 2.1x that measurement. The 4x headroom it was first set with was for the corpus to grow, and the Werke were that growth. What is left fails the build once the index passes 2.1x, more than a second body of text as large as all of today's would add.

Raising the limit is a deliberate change: measure the new built index (`du -sh out/pagefind` or sum `out/pagefind/**` with `find -printf '%s\n'`), update this section with the new measurement and date, and move `DEFAULT_LIMIT_BYTES` with the same reasoning.

`scripts/search-budget-check.test.ts` covers under, at and over the limit on fabricated fixture directories, passing a limit as the script's second CLI argument (`node search-budget-check.mts <outDir> <limitBytes>`) so the tests stay independent of the real measurement above.

## Try search on a served build

`next dev` has no index, because the index is built from the exported HTML. To try search:

```bash
pnpm build
pnpm serve:out
```

`serve:out` serves `out/` on port 3000 the way the host does, without its redirects from old addresses, with `/pagefind/pagefind.js` available to the page. The e2e suite works the same way.

To rebuild only the index after a build, run `pnpm search:index`.
