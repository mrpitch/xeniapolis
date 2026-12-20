---
type: explanation
title: What xeniapolis can feed into a search index
description: Facts on the content graph and the built out/ directory as search index sources, with word counts per content type and candidate exclusions.
status: draft
last_reviewed: 2026-12-20
---

# What xeniapolis can feed into a search index

Issue: mrpitch/xeniapolis#270. Facts only, no engine choice. Measured on `origin/main` at d869c44 (v0.13.0) with `pnpm build`. Word counts are whitespace-split tokens.

Repo convention: no research-note folder exists; `docs/` is Diataxis (tutorials, how-to, reference, explanation, adr). This file sits in `docs/research/` on an unmerged branch.

## Where the index step would sit

- Build is `pnpm content:images && next build && pnpm pages:check` (`package.json` `build`). `content:images` builds the content graph and copies body images into `public/content/` (`scripts/content-images.mts`). `pages:check` reads `out/` after `next build` (`scripts/pages-check.mts`): every page is in `sitemap.xml`, has a canonical link and Open Graph tags.
- `pnpm dev` is `pnpm content:images && next dev`. There is no `out/` in dev.
- CI (`.github/workflows`): `pnpm check`, `pnpm build`, `lychee` via `pnpm links:check` (offline, reads `out/**/*.html`). The sandbox check (`agents.yaml` `sandbox.checkCommand`) is `pnpm check && pnpm build && pnpm links:check`.
- `output: 'export'` (`next.config.ts`): no server, no Route Handlers at runtime. `docs/reference/react/static-export.md` lists what that rules out.
- Two existing script patterns: a script before `next build` reading the graph (`content:images`), and a script after `next build` reading `out/` (`pages:check`). Both are `node scripts/*.mts` with `ts-extension-loader.mjs` for TS imports.
- No search code, UI or search dependency exists today (`package.json`, `src/`).

## Source A: the content graph

Facts from `docs/reference/content/content-layer.md`, `docs/explanation/about-architecture.md`, `src/lib/content/graph.ts`, `types.ts`.

- Entry points: `buildContentGraph(contentDir, { development })` (scripts, tests) or `contentGraph()` (routes). `src/lib/content/index` imports `server-only`; `scripts/content-images.mts` already imports it from Node, so a script can.
- Every type extends `BaseDocument`: `id`, `url`, `title`, `description`, `shortTitle?`, `body` (raw MDX string, frontmatter stripped), `draft`. `url` is derived (ADR-0003), never frontmatter.
- `body` is raw MDX: JSX tags (the only two registered body components are `Lead` and `ViertelTeaser`, `src/mdx-components.tsx`), markdown image syntax and `##` headings. Plain text needs a strip step. `toc.ts` already extracts H2s by regex (`^##[ \t]+(.+)$`) and slugs them to ids used in the Aufsatz rail.
- Derived fields available as metadata: `number`, `kind`, reading time (`reading-time.ts`, 200 wpm, from `body`), an Aufsatz's Viertel, an Abschnitt's Kapitel, breadcrumbs (`graph.getBreadcrumbs(id)`).
- Lists: `seiten`, `viertel`, `zentrum`, `aufsaetze`, `dossiers` + `getDossierEintraegeByDossier`, `mosaikBausteine`, `kapitel` + `getAbschnitteByKapitel`, `themen`, `rundgaenge` + `getStationenByRundgang`, `ereignisse`, `personen`. `graph.sitemap` is the tree of every published document; `flattenNavigation(graph.sitemap)` is the URL list `src/app/sitemap.ts` serves.
- A document's type is decided by its folder, not a frontmatter field (content-layer.md, "Content types").

### Prose frontmatter per type

Beyond the shared `title`, `description`, `shortTitle`. Source: content-layer.md type table, `src/lib/content/schemas.ts`.

| Type            | Extra prose frontmatter                                                                                            |
| --------------- | ------------------------------------------------------------------------------------------------------------------ |
| Seite           | `tagline`, `heading`, `intro`, `zitat` (Start only); `eintraege[]` `{jahr, typ, meta, titel, text}` (Chronik only) |
| Viertel         | `leitsatz`, `untertitel`, `steckbrief{prozessansatz, bauform, prozessdokument, imStadtzentrum?}`                   |
| Zentrum         | `steckbrief` (optional)                                                                                            |
| Aufsatz         | `autor`, `jahr`                                                                                                    |
| Dossier         | `typ`, `zeitraum`, `zitate[]`                                                                                      |
| Dossier-Eintrag | `typ`, `quelle`, `minuten`                                                                                         |
| Mosaik-Baustein | `quelle`                                                                                                           |
| Kapitel         | `untertitel`                                                                                                       |
| Abschnitt       | `leitsatz`, `jahr`                                                                                                 |
| Rundgang        | `leitsatz`, `kennzeichen`                                                                                          |
| Station         | `lage`                                                                                                             |
| Thema           | `leitsatz`, `zitat{text, quelle, zusatz}`, `teaser`                                                                |
| Ereignis        | `jahr`, `typ`, `zeitraum`, `ort`, `veranstalter`, `anlass`                                                         |
| Person          | `gruppe`, `aufgabe`                                                                                                |

Reference-only fields (`viertelId`, `ortId`, `kapitelId`, `themaId`, `abschnittIds`, `weiterfuehrendIds`, `bibliothekIds`, `ereignisId`, `dossierId`) hold IDs, not text. `originalUrl` is a link.

### Words per type (production graph, Drafts excluded)

Body words after stripping JSX tags, image syntax and markdown punctuation. Description words are the sum of `description` over the type.

| Type            | Pages | Body words | Median |    Max |        Empty bodies | Description words |
| --------------- | ----: | ---------: | -----: | -----: | ------------------: | ----------------: |
| Seite           |    12 |      1,423 |     86 |    617 | 2 (`/`, `/sitemap`) |               109 |
| Viertel         |     8 |      2,432 |    301 |    487 |                   0 |                42 |
| Zentrum         |     1 |        350 |    350 |    350 |                   0 |                 9 |
| Aufsatz         |    27 |     95,035 |  3,202 | 14,046 |                   0 |               455 |
| Dossier         |     5 |        393 |     70 |    165 |                   0 |                89 |
| Dossier-Eintrag |    88 |     19,939 |     79 |  1,645 |                   0 |               735 |
| Mosaik-Baustein |    17 |        735 |     31 |    124 |                   0 |               119 |
| Kapitel         |     8 |          7 |      0 |      7 |                   7 |                98 |
| Abschnitt       |    64 |     12,711 |    176 |    550 |                   0 |               744 |
| Thema           |     3 |        503 |    165 |    223 |                   0 |                34 |
| Rundgang        |     3 |        512 |    203 |    291 |                   0 |                40 |
| Station         |    14 |      2,593 |     63 |  1,152 |                   0 |               101 |
| Ereignis        |     3 |        331 |     67 |    236 |                   0 |                28 |
| Person          |    23 |        721 |     27 |     96 |                   0 |               219 |
| Total           |   276 |    137,685 |        |        |                     |             2,822 |

- Chronik-Einträge embedded in the Chronik Seite's frontmatter: 7 items, 113 words (title + text); no page of their own.
- The Start Seite's body is empty; its text is frontmatter (`heading`, `intro`, `tagline`, `zitat`) plus resolved Bibliothek teasers.
- Aufsätze are 69 percent of all body words.
- Locales: none configured (`graph.locales` is `[]`), no `index.<locale>.mdx` files. A configured locale would add `/<locale>`-prefixed URLs and translated views via `getLocalizedDocuments(locale)`.

## Source B: built HTML in `out/`

Measured after `pnpm build`; `out/` is 223 MB.

- 278 `.html` files: 276 pages plus `404.html` and `_not-found.html` (both exempt in `pages:check` `EXEMPT_NAMES`). 276 equals the graph count and the `sitemap.xml` `<loc>` count.
- URL = path under `out/` without `.html`, `/index` dropped (`pages-check.mts` `urlForPage`). Files are `out/<url>.html`, for example `out/stadt/annaeherung.html`; only the root is `out/index.html`.
- Each page has `<html lang="de">`, a `<title>` (`Annäherung · Xeniapolis`), canonical link and Open Graph tags (enforced by `pages:check`), one `<main>`, one `<h1>`, two `<header>`, several `<nav>`, one `<footer>`. No `data-*` search attributes and no robots meta tag anywhere.
- Sample `/stadt/annaeherung`: 342 KB HTML, 686 text words, 632 inside `<main>`. Chrome outside `<main>` is about 54 words per page (header 10, footer 31, navs). Some `<h2>` are `sr-only`.
- `out/` also holds `.txt` RSC payloads per route (`__next._full.txt`, `annaeherung.txt`, ...), `_next/` assets, `content/` body images and `icon.svg`. None are pages.
- Built pages hold text the graph `body` does not: `Lead`/`ViertelTeaser` expansions, Steckbrief facts, Hero copy, derived lists (related Aufsätze, previous/next, "Inhalt des Dossiers"), hub tables.

### Words per URL group (built HTML)

| Group                                                                                  | Pages | `<main>` words | Whole-page words |
| -------------------------------------------------------------------------------------- | ----: | -------------: | ---------------: |
| `/`                                                                                    |     1 |            384 |              438 |
| `/stadt`                                                                               |     1 |            382 |              437 |
| `/stadt/<viertel>` (8 Viertel + Zentrum)                                               |     9 |          5,208 |            5,696 |
| `/stadt/<viertel>/kapitel-n`                                                           |     8 |          2,055 |            2,513 |
| `/stadt/<viertel>/kapitel-n/<pos>` (Abschnitt)                                         |    64 |         27,570 |           31,239 |
| `/rundgaenge`                                                                          |     1 |            513 |              568 |
| `/rundgaenge/<r>`                                                                      |     3 |          1,030 |            1,198 |
| `/rundgaenge/<r>/<n>` (Station)                                                        |    14 |          4,109 |            4,164 |
| `/bibliothek` and below (Aufsatz, Dossier, Mosaik-Baustein, Dossier-Eintrag, 2 Seiten) |   140 |        130,439 |          138,569 |
| `/chronik` (list + 3 Ereignis)                                                         |     4 |            599 |              827 |
| `/themen` (list + 3 Themen)                                                            |     4 |            959 |            1,180 |
| `/mitwirkende` (list + 23 Personen)                                                    |    24 |          1,393 |            2,724 |
| `/sitemap`                                                                             |     1 |          1,167 |            1,221 |
| `/datenschutz`                                                                         |     1 |             61 |              115 |
| `/impressum`                                                                           |     1 |             53 |              107 |
| Total                                                                                  |   276 |        175,922 |          190,996 |

`<main>` words exceed graph body words (137,685) by about 38,000 because built pages repeat frontmatter and derived text. Shortest `<main>` text: `/mitwirkende/carolin-lasse`, 22 words.

## Graph versus `out/` as the source

Facts, not a recommendation.

| Aspect                                                | Content graph                                     | Built HTML in `out/`                                                      |
| ----------------------------------------------------- | ------------------------------------------------- | ------------------------------------------------------------------------- |
| Needs `next build` first                              | No (`content:images` already runs it standalone)  | Yes                                                                       |
| URL                                                   | `doc.url`, derived and authoritative              | derive from path (`urlForPage`)                                           |
| Title, description                                    | `title`, `description`, `shortTitle`              | `<title>` carries a "· Xeniapolis" suffix; description in meta/Open Graph |
| Body                                                  | raw MDX; JSX and markdown to strip                | rendered text; includes site chrome (about 54 words per page)             |
| Type                                                  | `kind` per document                               | not marked; infer from URL                                                |
| Section anchors                                       | `toc.ts`, Aufsatz only                            | heading ids in HTML                                                       |
| Derived text (Steckbrief, lists, teasers, Start Hero) | partly frontmatter, partly computed in components | present as rendered                                                       |
| Drafts                                                | excluded in production graph                      | no page built                                                             |
| Dev mode                                              | works (`development: true` includes Drafts)       | not available                                                             |

## Candidate exclusions, with the fact each rests on

- `404.html`, `_not-found.html`: already exempt in `pages:check`.
- Drafts: `draft: true`; the production graph exposes none. One Draft exists: `src/content/rundgaenge/besuch-in-der-umgebung/die-umgebung-der-wissensstadt/index.mdx`. No `out/` page; in `next dev` it renders.
- Pages with no own prose, only derived listings: `/sitemap` (1,167 main words, all titles and links of other pages, empty body), `/` (empty body, text from frontmatter and teasers), the 8 Kapitel pages (7 body words in total), list hubs `/bibliothek`, `/stadt`, `/rundgaenge`, `/themen`, `/chronik`, `/mitwirkende`. Their words duplicate titles and descriptions of other pages.
- Legal pages `/datenschutz` (61 words) and `/impressum` (53 words) are in the sitemap and carry text.
- `.txt` RSC payloads, `_next/`, `content/` images, `icon.svg`: not pages.
- Site chrome repeats on every page, about 54 words outside `<main>`.
- No noindex or robots flag exists, so nothing in content marks a page out today.
- Original texts stay verbatim, old spelling and `[sic]` included (`PRODUCT.md`), so indexed text has non-modern spellings.

## Per-page record the graph can supply

`url`, `kind`, `title`, `shortTitle`, `description`, plain `body`, H2 headings, breadcrumb trail, the type-specific text fields above, `number`, reading time, Viertel of an Aufsatz or Kapitel. `graph.sitemap` enumerates every published page across all 14 kinds; its URL set equals what is built (276).

## Dev mode

- `contentGraph()` sets `development = process.env.NODE_ENV === 'development'` (`graph.ts` near line 784); in dev it rebuilds on each call, otherwise it memoises. Drafts are included in dev.
- `pnpm dev` runs `content:images`, then `next dev`; nothing produces an index.
- A script calling `buildContentGraph(contentDir, { development: true })` works without Next, like `content:images`.
- Dev has no `out/`. `serve:out` (`scripts/serve-out.mts`) serves a finished build only.

## Not checked

- Heading ids for non-Aufsatz types.
- Word counts use a crude MDX strip; JSX attribute text is excluded and rendered expansions are not in the graph numbers.
- Search UI placement (`src/app/layout.tsx`, menus in `src/content/menus`).
- Build or index-step timing.
