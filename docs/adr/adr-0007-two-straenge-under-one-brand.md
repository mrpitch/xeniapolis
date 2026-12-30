---
type: adr
title: 'ADR-0007: Two Stränge under one brand, each with its own URL prefix'
description: Xeniapolis holds two Stränge, /wissensstadt and /atelier-fuer-innovationen; a document's top folder decides its Strang, and old paths redirect in one hop.
tags: [adr, content, routing, urls, redirects, branding]
status: accepted
date: 2026-12-23
---

# ADR-0007: Two Stränge under one brand, each with its own URL prefix

## Context and Problem Statement

The site publishes one body of work, the Städte des Wissens, and gives it the whole address space: its Startseite is `/`, its areas sit at the root, and the site has one tagline and one header Menu. A second body of work, the Werke of the Atelier für Innovationen, is joining it (issue #297). It needs its own front page and Menu, while search, design system, footer and legal pages stay shared.

The new addresses break published links, so all of them change in one release (issue #296). The domain stays `atelier-fuer-innovationen.mrpitch.rocks`. A move to `xeniapolis.mrpitch.rocks` (issue #262) is a later decision of its own.

## Decision

**Two Stränge, one app.** Xeniapolis is the umbrella brand. Below it are two Stränge, built from one repository into one static export.

| Level                    | Address                      | Front page  |
| ------------------------ | ---------------------------- | ----------- |
| Xeniapolis               | `/`                          | Landingpage |
| Städte des Wissens       | `/wissensstadt`              | Startseite  |
| Atelier für Innovationen | `/atelier-fuer-innovationen` | Einstieg    |

**The top folder decides the Strang.** A document under `src/content/wissensstadt/` or `src/content/atelier-fuer-innovationen/` belongs to that Strang. Every other document is shared: the Landingpage, Impressum, Datenschutz and the Sitemap. The content graph answers which Strang a document belongs to. No frontmatter field names it, and no component reads it off a path. Tagline, front page and header Menu are configured per Strang.

**URL rules.** The principle of [ADR-0003](adr-0003-urls-from-content-graph-rules.md) stays: one rule per content type, in the content graph. This table replaces the ones in ADR-0003 and [ADR-0005](adr-0005-bibliothek-chronik-url-rules.md).

| Type                              | URL                                                         |
| --------------------------------- | ----------------------------------------------------------- |
| Viertel                           | `/wissensstadt/stadt/{viertel}`                             |
| Zentrum                           | `/wissensstadt/stadt/zentrum`                               |
| Kapitel                           | `/wissensstadt/stadt/{viertel}/kapitel-{n}`                 |
| Abschnitt                         | `/wissensstadt/stadt/{viertel}/kapitel-{n}/{m}`             |
| Rundgang                          | `/wissensstadt/rundgaenge/{rundgang}`                       |
| Station                           | `/wissensstadt/rundgaenge/{rundgang}/{n}`                   |
| Thema, Themen-Ort                 | `/wissensstadt/themen/{thema}`                              |
| Aufsatz, Dossier, Mosaik-Baustein | `/wissensstadt/bibliothek/{slug}`                           |
| Dossier-Eintrag                   | `/wissensstadt/bibliothek/{dossier}/{n}`                    |
| Ereignis                          | `/wissensstadt/chronik/{slug}`                              |
| Person                            | `/wissensstadt/mitwirkende/{slug}`                          |
| Werk                              | `/atelier-fuer-innovationen/{werk}`                         |
| Teil                              | `/atelier-fuer-innovationen/{werk}/{teil}`                  |
| Schaubild                         | `/atelier-fuer-innovationen/{werk}/schaubilder/{schaubild}` |
| Overview of a Werk's Schaubilder  | `/atelier-fuer-innovationen/{werk}/schaubilder`             |
| Werkgeschichte                    | `/atelier-fuer-innovationen/werkgeschichte`                 |
| Seite                             | its folder path                                             |

`werkgeschichte` is reserved and can't be the slug of a Werk. Neither can the names of the Wissensstadt's area folders (`stadt`, `leitthema`, `themen`, `rundgaenge`, `bibliothek`, `chronik`, `mitwirkende`): the build rejects such a folder directly in `atelier-fuer-innovationen/`. `schaubilder` can't be the slug of a Teil. A locale prefix ([ADR-0001](adr-0001-unprefixed-default-locale-urls.md)) comes before the Strang.

**Redirects.** One CloudFront Function answers with the final address, so an old link needs one hop. If the domain moves later, the same Function decides host and path together, which keeps it at one hop.

| Request                                                                                 | Answer                                      |
| --------------------------------------------------------------------------------------- | ------------------------------------------- |
| first segment `stadt`, `rundgaenge`, `themen`, `bibliothek`, `chronik` or `mitwirkende` | 301 to the same path behind `/wissensstadt` |
| `/wissenstadt` (one s) and everything below                                             | 301 to the same path under `/wissensstadt`  |

`/` answered 302 to `/wissensstadt` until the Landingpage was built (issue #328). It was a 302 because browsers and search engines keep a 301 and would have skipped the Landingpage.

## Consequences

- Good: Each Strang has its own front page, tagline and Menu, and an address shows which one a page belongs to.
- Good: One export means one Pagefind index ([ADR-0006](adr-0006-search-with-pagefind-and-own-ui.md)), so search covers both Stränge without a second index.
- Good: Every old path maps to its new one by adding a prefix. The Function needs no list of pages.
- Bad: Every published address except the legal pages and the Sitemap changes, and the 301s have to stay for good.
- Bad: "stadt" repeats in `/wissensstadt/stadt/…`, and the addresses get longer.
- Bad: Document IDs contain the new folder. Reference fields, order files, Menus and root links in MDX all have to be rewritten once.
- Bad: The reading state is keyed by document ID, and the IDs change. Entries are kept by rewriting the stored IDs once.
- Bad: A text about a Werk sits in the Bibliothek, so a reader who follows it from the Atelier changes Strang, with a different header and Menu.

## Considered Options

- Keep the Wissensstadt at the root and add only `/atelier-fuer-innovationen`. No old link breaks, but `/` can't introduce both Stränge, and one would look like a part of the other.
- Two apps, one per Strang. They could be released separately, but search would need two indexes merged in the browser, and header, footer and design system would have to be shared as packages.
- Drop "stadt" from the path (`/wissensstadt/zentrum`). Shorter, but the Stadtplan-Hub at `/stadt` would need a new address, Viertel would share a level with Themen and Chronik, and the redirects would need more than a prefix.
- Add the prefix in the URL rules only and leave the folders where they are. No document ID changes, but the Strang would need a second source of truth, and a Seite's URL would stop being its folder path.
- A frontmatter field for the Strang. Rejected for the reason in ADR-0005: location decides what a document is.
- Redirect pages in the export instead of the Function. A static page can't answer with a 301, and the export would need one page per old address.
