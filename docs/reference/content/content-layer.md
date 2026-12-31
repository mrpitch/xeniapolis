---
type: reference
title: Content layer
description: Rules of the content layer and the reasons behind them; content types, IDs, URLs, references, order, Drafts, translations, bodies, Menus, the Sitemap and the content quality checks.
tags:
  [
    content,
    mdx,
    zod,
    validation,
    drafts,
    translations,
    content-check,
    eslint,
    cspell,
    lychee,
    sitemap,
    seo,
  ]
status: stable
last_reviewed: 2026-12-30
authoritative: true
---

# Content layer

The rules of the content layer and why they hold. For the API, read the code: `src/lib/content/index.ts` is the public entry, and `ContentGraph` in `src/lib/content/graph.ts` is the interface every page, Menu, metadata function and the sitemap read from. [ADR-0002](../../adr/adr-0002-own-content-loader-with-next-mdx.md) explains why this is our own code instead of a content framework; [ADR-0003](../../adr/adr-0003-urls-from-content-graph-rules.md) why URLs come from the graph.

## The content graph

- **One way to content.** Pages, layouts, Menus, metadata, `sitemap.xml` and `content:check` read content only through the graph. Routes and components call `contentGraph()`; tests and scripts call `buildContentGraph(contentDir, options)` on any directory, which is what lets a test load a fixture directory ([Testing conventions](../testing/testing-conventions.md)). The lint rules in [Content-graph boundaries](#content-graph-boundaries) enforce this.
- **Validate everything, then cut down.** Building loads and validates every document of every type, Drafts and translations included (frontmatter, references, order files, bodies), and only then leaves out what isn't visible and assigns numbers. A Draft is still a real file, so it must be valid.
- **One failure shape.** Every content problem throws `ContentValidationError` with `file` (path under the content directory), `field` (frontmatter key, dotted path, or a `meta.json`/Menu ID) and `reason`, because those three are what a fix needs. An authoring agent fixes its own mistake from the message alone.
- **Pure except the loader.** `loader.ts` does the only file system reads of content, and `content-dir.ts` checks the directory a build is [pointed at](#building-another-content-directory); every other module in `src/lib/content/` is pure, so it can be tested without a disk.
- **Derived, never written.** Numbers, URLs, `kind`, counts, reading times, Rundgang durations and related lists (a Viertel's Aufsätze, Kapitel, Stationen and the districts that link to it; a Werk's Aufsätze; a Kapitel's Themen-Ort) are computed from content. No frontmatter field, Menu label or component restates them.

## Building another content directory

`CONTENT_DIR` names the directory a build reads instead of `src/content`. Pages, MDX bodies and body images all come from it. Unset or empty, the build reads `src/content`.

```bash
pnpm build:fixture                      # CONTENT_DIR=e2e/__fixtures__/content pnpm build
CONTENT_DIR=content-local/content pnpm build    # unreleased texts, ignored by git
CONTENT_DIR=content-local/content pnpm dev
```

- **Fixtures.** `e2e/__fixtures__/content/` is a small complete Wissensstadt, four Werke, three of them with a single Teil, and a Werkgeschichte that leaves some of them out, with invented text. Specs that need text which stays the same run against it ([Testing conventions](../testing/testing-conventions.md#specs-for-the-fixture-build)).
- **Unreleased texts.** `content-local/` at the repo root is ignored by git, ESLint, Prettier and the Docker build. Any other ignored directory inside the repo builds too, but ESLint may lint it. A build writes only to ignored places: `.next/`, `out/` and `public/content/`.
- **Set it on the command, not in `.env`.** Next.js reads `.env` files, but the step before it, `content:images`, doesn't, so the images would come from `src/content`. `content:images` fails when an `.env` file sets it.
- **The path** is absolute or relative to the repo root. It has to be a directory inside the repo, because Turbopack resolves nothing outside it, and can't overlap `public/content/`, `out/` or `.next/`, which a build overwrites. `resolveContentDir` (`src/lib/content/content-dir.ts`) checks this; the graph, the `@/content` alias in `next.config.ts` and `content:images` all call it.
- **It can't be deployed.** Every page of such a build carries `<meta name="content-dir">`, and `pnpm export:content-check` stops the [deploy](../global/deploy-workflow.md#real-content-only) when it finds one.
- **`out/` holds one build at a time.** Run `pnpm build` again before anything that needs the real content.

### What a content directory needs

`pnpm content:check <directory>` finds invalid documents. The static export also fails for a dynamic route without a page, and some pages need certain documents, so a directory builds only with all of these:

| Needed                                                                 | Because                                                        |
| ---------------------------------------------------------------------- | -------------------------------------------------------------- |
| `site.json`                                                            | Site-wide facts ([below](#site-data-and-menus))                |
| `index.mdx`                                                            | The Landingpage at `/`                                         |
| `wissensstadt/index.mdx`                                               | The Startseite, the front page of the Wissensstadt             |
| `index.mdx` in every area folder except `leitthema/`                   | Pages link to these landing Seiten                             |
| `meta.json` in `stadt/`, `rundgaenge/`, each Kapitel and each Rundgang | Required order files ([Order and numbers](#order-and-numbers)) |
| The Zentrum                                                            | It has a route of its own                                      |
| A Viertel, a Kapitel set in the first Viertel, and an Abschnitt        | One route each; the Themen-Hub links to Kapitel 1              |
| The Leitthema                                                          | The Themen route, the Themen-Hub and every Kapitel page        |
| A Rundgang with a Station                                              | One route each                                                 |
| An Aufsatz, Dossier or Mosaik-Baustein                                 | They share one route                                           |
| A Dossier with a Dossier-Eintrag                                       | A route of its own, so a Dossier is needed in any case         |
| An Ereignis and a Person                                               | One route each                                                 |

None of them may be a Draft. Folder names of Viertel, Themen and Rundgänge have to be ones with an [illustration](#illustrations), so the fixtures reuse real folder names with invented titles. A Werk isn't needed: Werke and Teile are served by the catch-all route, which always has a page ([Strang](#strang)). `src/app/fixture-content.test.ts` checks the fixture directory against every dynamic route in `src/app/`, so a new dedicated route needs a fixture document too.

## Content types

A document's type is decided by where its file sits under `src/content`, not by a frontmatter field. Every type has `title`, `description`, an optional `shortTitle` and an optional `draft`, through one shared `PageDocument`. `BaseDocument` adds the `body` of an MDX file, which a Schaubild doesn't have. The overview of a Werk's Schaubilder is a `PageDocument` too and has no file at all: the graph derives it (`schaubild-uebersicht.ts`).

| Type            | Location                                                           | Frontmatter beyond the shared fields                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| --------------- | ------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Seite           | anywhere not listed below                                          | `tagline`, `heading`, `intro`, `zitat` (all optional — the Startseite's own, see below), `eintraege` (optional list of Chronik-Einträge `{ jahr, typ, meta, titel, text, dossierId? }`, the Chronik document's own), `bibliothekIds` (optional, up to three references to an Aufsatz, Dossier or Mosaik-Baustein, the Startseite's own), `fassungen` (optional, the Werkgeschichte's own, see below), `zurPerson` (optional `{ personId, text }`, the Einstieg's own, see below), `strangTexte` (the Landingpage's own, see below) |
| Viertel         | `wissensstadt/stadt/<slug>/` (slug is not `zentrum`)               | `leitsatz`, `steckbrief`, `untertitel` (optional), `hinweisId` (optional, any-type reference)                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| Zentrum         | `wissensstadt/stadt/zentrum/`                                      | `steckbrief` (optional)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| Aufsatz         | `wissensstadt/bibliothek/aufsaetze/<slug>/`                        | `viertelId` and `werkId` (references, at least one of them), `autor` (optional), `jahr` (optional), `stand` (optional), `originalUrl` (optional), `englischeFassungId` (optional reference to another Aufsatz)                                                                                                                                                                                                                                                                                                                     |
| Dossier         | `wissensstadt/bibliothek/dossiers/<slug>/`                         | `typ`, `zeitraum`, `zitate` (optional list of strings), `ereignisId` (optional reference), `viertelId` (optional reference), `originalUrl` (optional)                                                                                                                                                                                                                                                                                                                                                                              |
| Dossier-Eintrag | `wissensstadt/bibliothek/dossiers/<dossier>/<slug>/`               | `typ`, `quelle` (optional), `minuten` (optional)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| Mosaik-Baustein | `wissensstadt/bibliothek/mosaik-bausteine/<slug>/`                 | `abschnittIds` (non-empty list of Abschnitt references), `quelle`                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| Kapitel         | `wissensstadt/leitthema/<slug>/`                                   | `viertelId` (reference), `untertitel` (optional)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| Abschnitt       | `wissensstadt/leitthema/<kapitel>/<slug>/`                         | `leitsatz` (optional), `jahr` (optional)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| Rundgang        | `wissensstadt/rundgaenge/<slug>/`                                  | `leitsatz` (optional), `kennzeichen` (optional), `themaId` (optional reference)                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Station         | `wissensstadt/rundgaenge/<rundgang>/<slug>/`                       | `ortId` (optional reference to an Ort), `lage` (optional)                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| Thema           | `wissensstadt/themen/<slug>/` (Leitthema and Themen-Ort)           | `kapitelId` (optional reference), `leitsatz` (optional), `zitat` (optional, Leitthema's own), `weiterfuehrendIds` (optional list of references, Themen-Ort's own), `teaser` (optional, translatable)                                                                                                                                                                                                                                                                                                                               |
| Ereignis        | `wissensstadt/chronik/<slug>/`                                     | `jahr`, `typ`, `zeitraum`, `ort`, `veranstalter` (optional), `anlass` (optional), `themaId` (optional reference), `originalUrl` (optional)                                                                                                                                                                                                                                                                                                                                                                                         |
| Person          | `wissensstadt/mitwirkende/<slug>/`                                 | `gruppe` (`team` or `partner`), `aufgabe`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| Werk            | `atelier-fuer-innovationen/<slug>/` (slug is not `werkgeschichte`) | `zaehlung` (`arabisch` or `roemisch`), `untertitel`, `autor`, `entstehung`, `jahre`, `stand`                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| Teil            | `atelier-fuer-innovationen/<werk>/<slug>/`                         | `rolle` (`prolog`, `teil` or `anhang`), `zustand` (`vollstaendig`, `luecke` or `nicht-eingearbeitet`), `vermerk` (optional), `stand` (optional, the date of the text, as display text: "Frühjahr 1999")                                                                                                                                                                                                                                                                                                                            |
| Schaubild       | `atelier-fuer-innovationen/<werk>/<teil>/schaubilder/<slug>/`      | none: `scene.json` instead of an MDX file, see [Schaubilder](#schaubilder)                                                                                                                                                                                                                                                                                                                                                                                                                                                         |

- A Werk and a Teil ([ADR-0008](../../adr/adr-0008-werk-teil-and-werkgeschichte.md), issue #312) are checked in `werk.ts`. A Teil in the state `nicht-eingearbeitet` has to have the role `anhang`. A Teil needs a Werk around it, no MDX document below it and another slug than `schaubilder` (`(teil-slug)`), and a published Werk needs a published Teil. A `vollstaendig` Teil may contain marked gaps, and a Teil in the state `luecke` may have none: ADR-0008 records both and lets them differ.
- A Werk's `untertitel`, `autor`, `entstehung` and `stand` (issue #314) stand in the head of its page and are written as they read there. `entstehung` is a whole line ("Entstanden 2019 bis 2025"), because a Werk may name its first publication instead; `stand` is the date after "Stand:" and may carry a note ("1998, unvollendet"). A Teil's own `stand` is only needed where its text has another date than the Werk: its page shows the Werk's `stand` without one. A Teil's `vermerk` is a line under its title on that page, for what the state alone doesn't say ("Zehn von zwölf Kapiteln fehlen").
- A Werk's `jahre` (issue #313) is the years alone, as they read in its entry on the Einstieg ("2019 bis 2025", or `'1998'` in quotes, because YAML reads a bare year as a number).
- `zurPerson` (issue #313) is the Einstieg's own note on the author of the Werke: a `text` and `personId`, a reference to a Person, checked like any other. The Person's title stands in the kicker above the title and in the link below the note. Without `zurPerson` the page shows neither. The Einstieg's `intro` is its introduction. The list of Werke comes from `atelier-fuer-innovationen/meta.json`, never from the document.
- The document at `/` (`index.mdx`, issue #328) is the Landingpage. Its `title` is the heading and its `intro` the introduction; the body is never rendered. `strangTexte` holds, per Strang, the sentence and the label of its link: `{ wissensstadt: { text, link }, atelier-fuer-innovationen: { text, link } }`. A Strang with published content and without an entry fails the build (`landingpage.ts`); an entry for a Strang without published content is allowed and not shown. The name of a Strang is its tagline in `site.json`.
- `fassungen` (issue #321) is the Werkgeschichte's own list, one entry per version of a Werk: `{ werkId, datum, titel, text, woerter?, aktuell?, gliederung? }`. On any other Seite it fails the build (`werkgeschichte.ts`).
  - `datum` is as precise as it is known: `1993`, `2022-08` or `2015-09-05`. The page shows no more than that. `woerter` is left out when the length isn't known.
  - `werkId` is checked like any reference. Every Werk in the list needs exactly one entry with `aktuell: true`, the version published here.
  - `gliederung` is the outline of an earlier version, a list of `{ titel, unterpunkte? }`. The page shows it with a note that the text isn't published, so an entry with `aktuell: true` can't have one.
  - `graph.fassungen` sorts the list by date. The first entry of a Werk carries its anchor, the Werk's slug, and `graph.getWerkgeschichteUrl(werkId)` is the link to it, undefined for a Werk without an entry. The page of a Teil shows that link when its Werk has more than one entry. The Werkgeschichte's `tagline` and `intro` are its kicker and introduction.
- What a Teil's text says about itself is computed, never written: `wordCount` (the words a reader sees), `readingTimeMinutes`, `outline` (every H2 and H3 with its anchor, and `hasGap` when a gap is marked before the next one), `hasOpeningGap` (a gap is marked before the first of them, so no entry can carry it) and `gapCount`, the number of gaps. A gap is a `<Luecke />` mark or a missing picture (`<Abbildung />`). A Werk's `gapCount` is the sum of its published Teile's. The line of a Werk on the Einstieg adds one for every Teil in the state `luecke` that has no gap in its text (`umfang.ts`).
- `tagline`, `heading` and `intro` (issue #129, epic #128) are the Startseite's own Hero copy, and `zitat` its own testimonial, in the same shared Zitat shape the Leitthema uses (below) — reused, not redeclared. They're optional fields on `seiteFrontmatterSchema` rather than a schema of their own, since a document's type is decided by its path (not a frontmatter field) and every Seite already shares one schema; the schema can't single out the Startseite (ID `wissensstadt`) by its frontmatter alone, so any Seite could set them, but only the Startseite reads `heading`, `intro` and `zitat`; the Sitemap Seite's own layout (issue #136) reads `tagline` too, as its kicker. The Einstieg reads `intro` too, as its introduction, as the Werkgeschichte and the Landingpage do (above). A Seite without them still builds — except the Sitemap Seite's own `tagline`, which `content:check` and the build both require (graph.ts), since its Seitenkopf has no fallback for a missing kicker; the Startseite renders only the ones that are set, and no longer renders its MDX body.
- A Kapitel belongs to the Leitthema, not to the Viertel it is set in, so its files sit under `wissensstadt/leitthema/`.
- A Thema without `kapitelId` is the Leitthema; with one it is a Themen-Ort branching off that Kapitel.
- The Steckbrief is a nested object: `prozessansatz`, `bauform`, `prozessdokument`, and, on a Viertel only, an optional `imStadtzentrum` (the Xeniapolis source never states it, so a migrated Viertel omits it and the Steckbrief shows three Fakten; issue #239) — the Zentrum has no place within the Stadtzentrum to name, since it is the Stadtzentrum (issue #237). It is optional on the Zentrum, unlike on a Viertel, since the schema can't tell the one real Zentrum document from the many fixture Zentrum documents other components' tests load; it is not rendered on `/wissensstadt/stadt/zentrum` either way (`kartei-design-system.md`'s own "without Steckbrief" decision, epic #92).
- `Ort` (glossary) is the TypeScript alias for `Viertel | Zentrum`, the one place that union is named — `ortId` and every other spot the code needs either type write `Ort` instead of writing the union out again. Its `kind` field (`'viertel'` or `'zentrum'`, issue #140) is the discriminant that narrows it, set alongside `url` wherever a Viertel or the Zentrum is built (`viertel.ts`'s `orderViertel`/`resolveZentrum`) — a Zentrum's shape is otherwise a structural subset of a Viertel's, so a value comparison like an id check can't narrow it. `graph.getOrt(id)` resolves a Station's `ortId` or any other Ort reference to the Viertel or Zentrum it names, instead of a call site comparing the id against `zentrum?.id` by hand.
- A Rundgang's `themaId` (issue #116) names the Thema it tells, checked against the actual Thema like any other reference; a published Rundgang naming a missing or Draft Thema fails. `leitsatz` and `kennzeichen` are its own free-standing fields, not references. A Station's `lage` is the same: a free-standing field, passed through unchanged.
- A Thema's `leitsatz` (issue #124) is the same kind of free-standing field. Its `zitat` (Leitthema's own) holds a quote in the shared Zitat shape `{ text, quelle, zusatz? }` — `zusatz` is the speaker's role or the quote's origin — which the Startseite reuses (epic #128), so the shape lives in `schemas.ts` once instead of twice. `weiterfuehrendIds` (a Themen-Ort's own) is a list of references to Aufsätze, each checked the same way a single reference field is; a missing or Draft target fails the build the same way. Its resolution (`thema.ts`) takes the target Aufsatz's label and description, the URL from the graph — never restated in frontmatter. A Themen-Ort's Viertel and branch Kapitel (its number included) are never stored either: `graph.getKapitel(kapitelId)`, then `graph.getViertel` from that Kapitel's own `viertelId`, already derive both. `themaFrontmatterSchema`'s own `superRefine` holds each field to its role: a Themen-Ort setting `zitat`, or the Leitthema setting `weiterfuehrendIds`, fails. A Thema's `teaser` (issue #149) is an optional, translatable one-line lead, shown on its Thema-Kachel (Themen-Hub) and Thema-Karte (Startseite, Leitthema page); a Thema without one simply omits it wherever it would show.
- An Aufsatz belongs to a Viertel (`viertelId`), a Werk (`werkId`) or both ([ADR-0008](../../adr/adr-0008-werk-teil-and-werkgeschichte.md)); one with neither fails. `graph.getAufsaetzeByViertel` and `graph.getAufsaetzeByWerk` derive the related lists. Its `stand` is the date of the text as display text ("Rede vom 19. Oktober 1995"). The page of the Werk shows it, or `jahr` without one. `wordCount` is computed.
- An Aufsatz's `autor`, `jahr` and `originalUrl` (issue #190, ADR-0005) are its own optional, free-standing fields — the original text's author, year and source link. `englischeFassungId` optionally names this Aufsatz's English version, another Aufsatz, checked against the actual Aufsatz the same way `viertelId` is (`aufsatz.ts`).
- A Dossier (glossary, issue #190) is a curated collection of original-source entries gathered under one theme, not of Ereignisse: `typ` is its own open Badge label (Ausstellung, Leitbild, Presse, Präsentation, …) and `zeitraum` display text. `inhalt` is its published Dossier-Einträge, in their resolved order — never frontmatter (issue #230; Dossier-Eintrag, below). Its Umfang line — `umfang`, the entries counted by their own `typ` plus the total of their optional `minuten` as the Dauer — is computed in `dossier.ts` from that same `inhalt`, never written in frontmatter. `zitate` are plain strings, not the shared Zitat shape, since Figma shows no source for them. `ereignisId` and `viertelId` are its own optional references, each checked the same way `weiterfuehrendIds` checks each of its IDs; `originalUrl` is a free-standing field, the same shape as an Aufsatz's own. Its `number` (issue #184) is a position, never frontmatter, the same rule as every other numbered type below — the one difference being that its own order file is optional (Order and numbers, below).
- A Dossier-Eintrag (glossary, issue #230) is one Dossier's own original-source entry, with its own page: `typ` is its own open Badge label (Originalseite, Presseartikel, Bericht, Bildstrecke, …); `quelle` and `minuten` are its own optional, free-standing fields — the source link and the reading time the Umfang line above totals. It sits one folder level deeper than its Dossier, the same way a Station sits one level deeper than its Rundgang, and resolves to it the same way: by folder location, not by a frontmatter reference. Its `number` and URL (Order and numbers, URLs, below) are derived from the Dossier's own, optional order, the same optional-order rule the Dossier's own `number` follows — the large Dossiers (Medienspiegel, Telepolis; about 90 Einträge across all of them) set an order file, a small one may leave it out. A Draft Dossier publishing a Dossier-Eintrag fails the build the same way a Draft Rundgang publishing a Station does (Drafts, below).
- A Mosaik-Baustein (glossary, issue #190) is built from one or more Abschnitte, by `abschnittIds`: its label (e.g. "4_3", a Kapitel's number and its named Abschnitte's positions joined by "_") and `viertelId` come from its first named Abschnitt's own Kapitel and Viertel — derived in `mosaik-baustein.ts`, never written in frontmatter. The spec names no restriction to one Kapitel, so Abschnitte of more than one Kapitel still resolve, from the first. `quelle` is its own free-standing source label (e.g. "XENARIO 64/96").
- An Ereignis (glossary, issue #190) is a dated milestone with its own page; `jahr` is required, since the Chronik's merged timeline (below) sorts by it. `typ` (starting "Ausstellung"), `zeitraum` and `ort` are its Steckbrief's required facts; `veranstalter`, `anlass` and `originalUrl` are optional, free-standing fields; `themaId` is an optional reference to the Thema it belongs to, checked against the actual Thema the same way a Rundgang's `themaId` is.
- A Person (glossary) is someone who worked on the project, with their own page; the body is their biography. `gruppe` splits the Mitwirkende Seite's credits into the Team and the Partner, `aufgabe` is the task shown beside the name there, verbatim from the source. The Mitwirkende Seite lists every Person sorted by name (`sortPersonen`), never a list kept by hand. A Person is no Aufsatz: it has no Viertel and does not appear in the Bibliothek.
- `eintraege` (issue #190) is the Chronik Seite's own typed list of Chronik-Einträge (glossary) — a Projekt or Presse milestone's own type Badge (`typ`), meta line (`meta`), title (`titel`) and body (`text`), embedded rather than a document of its own, since it has no page. Its optional `dossierId` names the Dossier that tells it in full, checked against the actual Dossier the same way a reference field is (`chronik.ts`). `graph.chronikTimeline` merges every Ereignis and the Chronik Seite's own `eintraege` into one list, sorted by `jahr`, each item's own `jahr`, `typ`, `meta`, `title` and `text` (an Ereignis's `zeitraum` + `ort` becomes its `meta`, its `description` its `text`; issue #187) and an optional `action` — `{ kind: 'ereignis', href }` for every Ereignis, `{ kind: 'dossier', href }` for a Chronik-Eintrag whose `dossierId` resolves, absent otherwise. `action` carries no label: the component that renders the timeline picks the button text from `kind`, since the dictionary doesn't belong in the content layer.
- Aufsatz, Dossier and Mosaik-Baustein all resolve to `/wissensstadt/bibliothek/{slug}` (ADR-0007): their Bibliothek subfolder (`aufsaetze/`, `dossiers/`, `mosaik-bausteine/`) only disambiguates the type on disk, so two of them sharing a slug fails the build — checked once, across all three published lists together (`bibliothek.ts`).
- `bibliothekIds` (issue #192) is the Startseite's own "Aus der Bibliothek" section field: up to three references to an Aufsatz, Dossier or Mosaik-Baustein, in whatever order they're listed. Each is checked against every loaded Bibliothek document, Drafts included — a missing or Draft target fails the build — and resolved to its already-numbered `BibliothekEintrag` (`bibliothek.ts`'s `resolveStartBibliothekIds`), exposed as `Seite.bibliothek`, the same raw-ID/resolved split a Viertel's `hinweisId`/`hinweis` makes. Left unset or empty, the Startseite leaves the section out.
- Schemas live in `src/lib/content/schemas.ts`; types are inferred from them, with no code generation step. A key a schema doesn't know (e.g. a `number`) is dropped, so a number can never be typed into frontmatter.
- Frontmatter is parsed with the `yaml` package, not `gray-matter` 4, which is unmaintained.

## Schaubilder

A Schaubild (glossary, [ADR-0009](../../adr/adr-0009-schaubild-redrawn-in-kartei-look.md), issue #359) has a scene instead of an MDX file. Its folder lies in its Teil and holds a drawing as data, the scene:

```text
<teil>/schaubilder/<slug>/scene.json   the scene
<teil>/schaubilder/<slug>/*.webp       its pictures
<teil>/schaubilder/<slug>/group.json   optional: names the Schaubilder that lie in it
<teil>/schaubilder/<slug>/lesegang.json   optional: leads through it, see The Lesegang
```

- **The slug ties it to its Abbildung.** It is the caption as an anchor, by the rule for headings: "Abbildung 1 Der große Plan" is `abbildung-1-der-gro-e-plan`. Changing the caption means renaming the folder; until then the build fails.
- **Title, description and place come from the Abbildung** and are never written twice: the caption, the `alt` of its picture, and the nearest H2 or H3 above it (`stelle`), or the Teil itself without one. The caption and the description stay German in every locale; the address and `stelle` follow the translated Werk and Teil.
- **Schaubilder that belong together form a group** (issue #366): a deck and the slides embedded in it. The `group.json` of the deck names them in their order. One with an Abbildung, in any Teil of the Werk, is `{ "slug" }`. One without is `{ "slug", "title", "description" }` and has its folder beside the deck. It has no `abbildung`, `teilId` or `stelle`; `gruppeId` is the deck.
- **The `hash` ties a frame to its Schaubild.** The `frame` in the deck and the scene of the embedded slide carry the same one, so a slide embedded in several decks is one Schaubild. An embedded slide that has an Abbildung belongs to the group even if `group.json` doesn't name it.
- **`"draft": true` in the scene** makes it a [Draft](#drafts).
- **A scene keeps every shape and every word of the slide**, with one exception: what nobody sees in the original may be left out once the owner approves (ADR-0009). That is words in the colour of what lies under them, and a shape that is fully covered.
- **These fail**, naming the file: a scene that breaks the contract or names a missing picture, a scene with neither an Abbildung nor an entry in a group (`(abbildung)`), an entry without a scene or without a frame that has its hash, two scenes of a Werk with one hash (`(schaubild-hash)`), a group beside a Schaubild without an Abbildung, two Schaubilder of a Werk with one address, and a published Schaubild in a Draft.
- **A Werk with a Schaubild has an overview of them** (issue #373, `schaubild-uebersicht.ts`), a document of its own type, `schaubildUebersicht`, without a file: its texts come from the dictionary. A release graph has it only for a Werk with a released Schaubild. In `next dev` it is a Draft while all of them are.
- **A Verweis is a label two Schaubilder share** (issue #367, `schaubild-verweis.ts`), computed for the ones a graph shows, across all Werke, and never written by hand. Two labels are the same when their letters and digits are, whatever the case, blanks, hyphens and punctuation. Only labels of the sheet itself count, not those of an embedded slide. Left out are labels with fewer than five letters and digits, numbers (no word of three letters), dates and the names of months and days, addresses and the author's name and signature. `graph.getVerwandteSchaubilder(id)` returns the related Schaubilder with the shared labels and the nodes that carry them.
- **`<address>#verweis-<key>` opens a Schaubild at a label** (`src/lib/utils/verweis-anchor.ts`). An unknown key opens the whole sheet.
- `graph.schaubilder`, `graph.getSchaubilderByWerk(werkId)`, `graph.getSchaubilderByTeil(teilId)` and `graph.getSchaubild(id)` return them, `graph.getSchaubildGruppe(id)` the group of one with number and relation (`gruppe.ts`), `graph.getSchaubildUebersichtByWerk(werkId)` the overview. `abbildung.position` counts the `<Abbildung>` of the text from 0, which is how the page of the Teil finds the one to put the link on (`link-schaubilder.ts`), and `abbildung.bildUrl` is the address of its picture.

### The scene

The schema is `sceneSchema` in `src/lib/content/scene.ts`. It is strict: an unknown key fails. Lengths are pixels of the slide, type sizes points, colours `#rrggbb`.

| Key               | Meaning                                                                |
| ----------------- | ---------------------------------------------------------------------- |
| `draft`           | optional, `false` without it                                           |
| `hash`            | optional: the mark of the slide it was drawn from                      |
| `width`, `height` | the size of the sheet                                                  |
| `background`      | its colour                                                             |
| `nodes`           | a flat list in the order they are painted, the first one at the bottom |

Every node has an `id` that is unique in the scene, a `kind` and its box on the sheet: `x`, `y`, `width`, `height`. Optional are `rotation` (degrees, clockwise around the middle), `flipH`, `flipV`, `scale` (how much an embedded slide is made smaller; its texts and insets keep the size of their own slide) and `parent` (the ID of the frame it lies on, listed before it).

| `kind`      | Further keys                                                                                                                                                            |
| ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `shape`     | `shape` (PowerPoint's name of the form), `adjust` (its adjust values), `path`, `fill`, `fillOpacity`, `line`, `lineWidth`, `href`, `text`; all but `shape` are optional |
| `connector` | `line`, and optional `lineWidth`, `arrowStart`, `arrowEnd`                                                                                                              |
| `image`     | `src`, the name of a file beside the scene                                                                                                                              |
| `frame`     | an embedded slide: `slideWidth`, `slideHeight`, and optional `background`, `hash`                                                                                       |

A `text` has an `anchor` (`top`, `middle`, `bottom`), `paragraphs` of `{ align, runs }`, and optional `nowrap` and `insets` (left, top, right, bottom). A run is `{ text }` with optional `size` (18), `bold`, `italic`, `color` (black), `font` and `href`.

The `adjust` values are a list in PowerPoint's order, each one divided by 100000. A form the author drew by hand is a `custom` shape. It needs a `path`, and no other shape has one: the outline as the `d` of an SVG path with absolute commands, in the node's box before `scale` and flip (`width / scale` by `height / scale`).

One module draws a node in both drawings, `src/components/schaubild/scene-node.tsx`; the looks of the Kartei drawing are in the [Kartei design system](../design/kartei-design-system.md#page-of-a-schaubild). It knows the outlines in `shape-path.ts` and shows any other form as a faint dashed box, so the owner sees in the Draft what is missing. An `href` in a text is underlined but not yet a link.

### The Lesegang

A `lesegang.json` beside the scene is the Lesegang of the Schaubild (glossary, issue #368): how to read this picture, and its Blickpunkte in the order of the text. The schema is `lesegangSchema` in `src/lib/content/lesegang.ts`, and it is strict too.

```json
{
	"introduction": "Lesen Sie das Bild von unten links nach oben rechts.",
	"blickpunkte": [
		{
			"title": "Das Ziel der Bahnen",
			"lesehilfe": "Oben rechts liegt die Ziel-Arena, in der die AnBahnungen ankommen.",
			"opening": "Die AnBahnungen reichen von",
			"emphasised": [{ "kind": "querung" }, { "label": "Ziele" }],
			"framed": [{ "region": { "x": 860, "y": 0, "width": 420, "height": 245 } }]
		}
	]
}
```

The `introduction` says how to read this one picture: what it is made of and where to begin. It is written for the site, like the Lesehilfen. How the Lesegang works is the same everywhere, so the card adds that itself (`schaubild.lesegang.einleitung` in the dictionary). A Blickpunkt has these keys:

| Key          | Meaning                                                                                       |
| ------------ | --------------------------------------------------------------------------------------------- |
| `title`      | its heading, written for the site                                                             |
| `lesehilfe`  | what to see there, written for the site and never the author's text                           |
| `opening`    | the first words of the sentence of the Werk it starts at                                      |
| `drawn`      | optional selection: what is drawn; without it, everything                                     |
| `emphasised` | optional selection: what stands out while the rest steps back; without it, nothing steps back |
| `framed`     | optional selection: what the view frames; without it, the whole sheet                         |
| `mark`       | optional selection: its mark sits at the top left corner of this; without it, of `framed`     |

The stage hides what is not in `drawn` and keeps it in the drawing. What the stage does with the others is in the [Kartei design system](../design/kartei-design-system.md#page-of-a-schaubild) (issue #369).

A selection is a list of selectors and picks what any of them picks. A selector picks the nodes that meet all of its keys:

| Key       | Picks                                                                                           |
| --------- | ----------------------------------------------------------------------------------------------- |
| `label`   | a node with this label, or with one of a list: all its words, a line break written as a space   |
| `kind`    | a node of this kind, or of one of a list (`KarteiKind` in `src/lib/schaubild/kartei-kind.ts`)   |
| `region`  | a node whose middle lies in this part of the sheet: `x`, `y`, `width`, `height` in its pixels   |
| `without` | leaves out of these the ones that meet its own `label`, `kind` and `region`; never stands alone |

An embedded slide is one thing: a selector sees its frame (`"kind": "folie"`, or a region) and never a single node on it, and what lies on the slide comes with the frame.

**The sentences are never written in the file.** `cutQuotes` (`quotes.ts`) cuts them from the German body of the Teil the folder lies in: from the sentence an `opening` starts to the next opening, the last one to the end of its section. Headings, pictures, tables, formulas and footnotes are left out. A `<Luecke />` stays in as `GAP_MARK` (`src/lib/schaubild/gap-mark.ts`), and the card shows it as the short mark "[Lücke im Manuskript]", also where it stands on a line of its own. An `opening` can follow a gap at the start of a paragraph or after a whole sentence, not one inside a sentence.

**These fail**, naming the file and the key, such as `blickpunkte.3.framed.0` (Blickpunkte and selectors count from 0): an `opening` that starts no sentence of the Teil, starts several, or comes before the one of the last Blickpunkt; a selector that selects nothing, or one label or kind of its list that does; a `lesegang.json` without a scene beside it (`(lesegang)`).

`schaubild.lesegang` has the result: the `introduction` and the `blickpunkte` with titles and Lesehilfen, the sentences by paragraph (`saetze`), their place in the Werk (`stelle`), the IDs of the nodes in `drawn` and `emphasised`, and `framed` and `mark` as places on the sheet. The `lesegang.json` of Abbildung 5-3 with its eleven Blickpunkte is the worked example.

**The words of the texts that stand as labels in the picture are found, never written in the file** (issue #371, `tieLesegang` in `src/lib/schaubild/beschriftung.ts`), in the Lesehilfe and the sentences:

- A label answers to its whole text and to its first line, both also without a leading single letter ("W Weg-Ziel-Markierung"), without a last punctuation mark and with the hyphen at a line break closed ("Auf- Bruch" is "Auf-Bruch", "Beteiligungs- potenzial" is "Beteiligungspotenzial").
- Every word may have another German ending; one with fewer than six letters only gains one. Upper and lower case count, and so do whole words: "Narrative" is not in "Narrative-Karte". Of two labels at one place the longer one is taken.
- A number is only tied to a numbered circle (kind `marke`), and only in a list in brackets: "(13, 15, 17)", "(3-4, 7)", "(13; 15 und 17)", "(horizontal; 3-4, 7)", but not "(Abschnitt 3)". A range such as "(9-13)" is one word for all its circles.
- Names with fewer than four letters and digits, names without three letters in a row and the general words in `src/lib/schaubild/stop-words.ts`, one list for the whole site, tie nothing. A longer label with such a word in it does.
- The labels of an embedded slide are left out.

**The place of a Blickpunkt is its first sentence** (issue #372, `stelle.ts`). `stelle.url` is the address of the nearest H2 or H3 above it plus a text fragment of the `suchworte`, the words of the `opening`, `#der-platz:~:text=Unten%20links%20beginnt`, which the browser scrolls to and marks. A browser takes the first place on the page that has the words, in capitals or not and with an umlaut or without, so an `opening` that stands earlier in the text, in the title of the Teil or in any heading (the tree beside the text lists them all), gets more words of its sentence. The titles of the other Teile are not compared. It finds no words across a line break, a footnote number or a gap, so they end there. If the words left don't single out the sentence, the address has no text fragment and leads to the heading, and so does one to a translated Teil. Such a link needs a plain `<a>` (`SatzLink`), because `next/link` doesn't load the page.

## Document IDs

A document's ID is its path under `src/content` without extension or locale suffix. `index.mdx` stands for its folder: `src/content/impressum/index.mdx` is `impressum`, `src/content/wissensstadt/index.mdx` is `wissensstadt`, and an `index.mdx` at the top, the document at `/`, is `''`. A translation (`index.<locale>.mdx`) shares its German document's ID. IDs are unique across types because paths are, and an ID is also the document's folder, which is what relative body image paths resolve against.

Where each area of the Wissensstadt lives is written down once, in `AREA_IDS` (`src/lib/content/locations.ts`); the location rules, the area-based URL rules and the Sitemap are built from it. An area's folder is also the ID of its landing Seite, if it has one (`leitthema` doesn't). Code outside `src/lib/content/` never writes an area folder or the ID of a document of the Wissensstadt: it reads `graph.areaIds`, e.g. `graph.getSeite(graph.areaIds.stadt)`. Tests, fixtures, scripts and the route folders are exempt.

An area folder outside its Strang (`src/content/stadt/`, `src/content/atelier-fuer-innovationen/themen/`) fails the build, and the error names the folder and where it belongs. Without the check its documents would all turn into Seiten. The area names are therefore reserved directly inside the Atelier: no Werk can use one as its slug. So is `werkgeschichte`: that folder is the Werkgeschichte, a Seite with its own `fassungen`, and a `zaehlung` or a Teil in it fails the build.

## Strang

A document's top folder decides its Strang (glossary, [ADR-0007](../../adr/adr-0007-two-straenge-under-one-brand.md)):

| Folder under `src/content`      | Strang                   | Address                                           |
| ------------------------------- | ------------------------ | ------------------------------------------------- |
| `wissensstadt/`                 | Städte des Wissens       | `/wissensstadt` and everything below              |
| `atelier-fuer-innovationen/`    | Atelier für Innovationen | `/atelier-fuer-innovationen` and everything below |
| any other, such as `impressum/` | shared                   | its folder path, `/impressum`                     |

`graph.getStrang(id)` answers for a document of every type with the folder name or `'shared'`, and with `undefined` for an unknown or hidden ID. No frontmatter field names the Strang, and no component reads it off an ID or a URL. In `src/content` the `atelier-fuer-innovationen` folder holds the Einstieg and the released Werke; the fixtures have their own, invented ones.

**A Strang without published content appears nowhere** (`strang.ts`, issue #312). The Atelier has published content once one Werk is published; its Einstieg or the Werkgeschichte alone doesn't count. Until then its Seiten are treated as Drafts: no page, nothing in the Sitemap, but visible in `next dev`. A Menu entry naming one of its documents is left out instead of failing, so the Menus can be written before the first Werk is published. Because the static export fails for a dynamic route without a page, Werke, Teile, Schaubilder and their overviews have no dedicated route. `src/app/[[...slug]]/page.tsx` serves them.

## URLs

Each type has exactly one URL rule, in `src/lib/content/urls.ts` (ADR-0003; [ADR-0007](../../adr/adr-0007-two-straenge-under-one-brand.md) has the table):

- Seite, Viertel, Zentrum, Rundgang, Thema: the folder path (`''` is `/`, `wissensstadt/stadt/kontexte` is `/wissensstadt/stadt/kontexte`).
- Kapitel: its Viertel's URL plus `kapitel-{n}`. Abschnitt: its Kapitel's URL plus its position. Station: its Rundgang's URL plus its number. Dossier-Eintrag (issue #230): its Dossier's URL plus its own slug, or its number when it sets none — the same shape as a Station's URL off its Rundgang.
- Werk: the folder path. Teil: its Werk's URL plus its own folder slug, never its number.
- Schaubild (issue #359): its Werk's URL plus `schaubilder` and its own folder slug, without the Teil. The overview of a Werk's Schaubilder (issue #373): the same without the slug.
- Aufsatz, Dossier, Mosaik-Baustein (issue #190): the Bibliothek area's own URL plus the document's own folder slug — not its own Bibliothek subfolder (`aufsaetze/`, `dossiers/`, `mosaik-bausteine/`), which only disambiguates the type on disk.
- Ereignis (issue #190): the Chronik area's own URL plus its own folder slug, the same shape.
- Person: the Mitwirkende area's own URL plus its own folder slug, the same shape.

A URL is built from these rules and parsed in one place, `graph.resolveUrl`, which returns the document and its `kind`. A dedicated route asks `findDocument` with its type and its params, and gets the params from `routeSegments`; both add or drop the area's own address, so a route doesn't name it. Routes never parse IDs or URL segments themselves, and no code outside the graph writes an internal path by hand.

## References

A reference is a frontmatter field holding another document's ID (`viertelId`, `ortId`, `kapitelId`, `themaId`), or an ID prop of a body component (`<ViertelTeaser id>`, `<ViertelVerweis id>`). A reference field may be optional, like `ortId` or `themaId`: unset, it resolves to nothing; set, it is checked exactly like a required one. A Zod schema can't see other documents, so the schema checks only that the field is a string; one generic resolver (`resolveReference`) checks every same-type reference once all documents are loaded. A new reference field reuses it and needs no resolution code of its own. A Thema's `weiterfuehrendIds` (issue #124) is a list of references instead of one: each listed ID is checked against the Aufsätze by that same resolver, in a loop, so a missing or Draft target fails exactly like a single reference does.

A reference to a missing document fails naming the referring file, the field and the ID. References resolve against the full set, Drafts included, so a Draft may reference a Draft. For a published document referencing a Draft, see [Drafts](#drafts).

A reference may instead name a document of **any** type: a Menu entry's `id`, or a Viertel's optional `hinweisId` (issue #93), resolved to the target's Short title and URL for the Viertel page's Hinweis link. Both reuse a second generic resolver, `resolveAnyReference`, against the full set of known IDs and the visible ones' resolved shape — the same failure shape a same-type reference gives, naming the referring file, the field and the ID.

## Order and numbers

Order lives in one place per folder: a `meta.json` that is a bare JSON array of child IDs and nothing else, with full IDs (`eltern/erstes`, not `erstes`).

```json
["impressum", "datenschutz"]
```

- **Strict.** When a `meta.json` exists, every child appears exactly once. A duplicate, an unknown ID or an unlisted child fails, naming the `meta.json` and the ID, so order can't drift silently. One reconciliation function handles every order file.
- **Optional for Seiten.** A folder of Seiten without `meta.json` sorts by natural key: date (once a type has one), then title.
- **Required** for `wissensstadt/stadt/meta.json` (the Viertel), `wissensstadt/rundgaenge/meta.json` (the Rundgänge, issue #116), each Kapitel's `meta.json` (its Abschnitte), each Rundgang's `meta.json` (its Stationen, at least one), `atelier-fuer-innovationen/meta.json` (the Werke) as soon as there is a Werk, and each Werk's `meta.json` (its Teile, at least one). A Teil order that contradicts the roles fails: every `prolog` comes before the first `teil`, every `anhang` after the last.
- **Optional for Dossiers** (`wissensstadt/bibliothek/dossiers/meta.json`, issue #184): when editors set one, it reconciles strictly like every other order file above; without one, Dossiers keep the loader's own read order instead of failing the build. A small Dossier reads fine in the loader's read order, so an explicit order isn't load-bearing the way it is for the Viertel and this is one of the non-Seite folders whose order file isn't required (`loadOptionalOrder`, loader.ts). The large ones (Medienspiegel, Telepolis) set one, since their Einträge follow the source's own sequence.
- **Optional for Dossier-Einträge** (each Dossier's own `meta.json`, issue #230): the same optional fallback as the Dossiers' own, one level deeper — a Dossier without one keeps the loader's own read order for its Einträge.
- **Optional for Mosaik-Bausteine** (`wissensstadt/bibliothek/mosaik-bausteine/meta.json`, issue #185): the same optional fallback as the Dossiers' own.
- **Optional, falling back to natural order** for `wissensstadt/bibliothek/meta.json` (issue #182): the one order file across three types together — every Aufsatz, Dossier and Mosaik-Baustein ID, interleaved in the curated order the Bibliothek-Liste (`/wissensstadt/bibliothek`) shows them in. Without it, the fallback is natural order grouped by type: every Aufsatz, then every Dossier, then every Mosaik-Baustein, each in `loadDocuments`' own alphabetical-by-path order.

Numbers are positions, never frontmatter:

- **Viertel:** its 1-based position in `wissensstadt/stadt/meta.json`.
- **Rundgang:** its 1-based position in `wissensstadt/rundgaenge/meta.json` (issue #116); its previous/next neighbours and the Schauen Gangart (an Ort's first Rundgang with a Station there, graph.ts's `getSchauenRundgang`) follow the same order. `getSchauenGangart(ortId)` bundles that Station with its Rundgang, and `getLesenGangart(viertelId)` bundles a Viertel's Kapitel with the Leitthema (issue #248); both are `undefined` when the Ort has none.
- **Bibliothek-Liste row:** its 1-based position across `graph.bibliothekEintraege`, the Aufsätze, Dossiers and Mosaik-Bausteine together in `wissensstadt/bibliothek/meta.json` order (or the natural-order fallback above) — never a per-type number.
- **Kapitel:** its Viertel's number, so "Kapitel n = Viertel n" holds by construction. A second Kapitel set in the same Viertel fails.
- **Abschnitt:** `{kapitel}.{position}`, e.g. "4.3".
- **Station:** its position in the Rundgang, counted from 0 when the first Station stands at the Zentrum and from 1 otherwise. Its `lastNumber` is the last Station's own number ("Station n von N"), and `remainingMinutes` sums its own and every following Station's reading time — both derived the same way as the count and duration above, never written in frontmatter.
- **Dossier:** its 1-based position in `wissensstadt/bibliothek/dossiers/meta.json` when one exists, or in the loader's own read order otherwise (issue #184) — shown in a Dossier page's own eyebrow ("DOSSIER 01 · …") and its left rail's sibling list.
- **Dossier-Eintrag:** its 1-based position in its own Dossier's `meta.json` when one exists, or in the loader's own read order otherwise (issue #230) — the same optional-order rule as the Dossier's own, one level deeper, scoped to that one Dossier; its previous/next Ortsleiste neighbours walk this same, per-Dossier sequence (trail.ts), never crossing into another Dossier's.
- **Mosaik-Baustein:** its 1-based position in `wissensstadt/bibliothek/mosaik-bausteine/meta.json` when one exists, or in the loader's own read order otherwise (issue #185) — the same optional-order rule as the Dossier's own, shown in a Mosaik-Baustein page's own eyebrow ("MOSAIK-BAUSTEIN 09 · …") and its left rail's sibling list; its previous/next Ortsleiste neighbours also walk this order (trail.ts).

- **Teil:** its 1-based position among the Teile of its Werk with the role `teil`, written in the Werk's `zaehlung` ("2" or "II"). A Prolog and an Anhang have none.

Numbers are assigned after Drafts are left out, so a production graph has no gaps. A Draft earlier in an order shifts the numbers (and numbered URLs) of later documents between `next dev` and a production build; ADR-0003 accepts that numbered URLs depend on position.

## Navigation, breadcrumbs, previous/next

- The **Navigation** tree is the Seite folder hierarchy in `meta.json` order, rooted at the root Seite. Only Seiten are in it. The root Seite is the one at `/`, or, in a content tree without a published one, the one at `wissensstadt`, which then also holds the shared Seiten (issue #331). A tree with neither published fails to build; `next dev` accepts a Draft there.
- The **front page** of a Strang is the Seite its `frontPageId` in `site.json` names (Site data and Menus, below). `graph.getFrontPage(strang)` answers with it, or with the root Seite for a Strang without one and for `'shared'`.
- **Breadcrumbs** cover every type and start at the front page of the document's Strang; a shared document's start at the root Seite. Then come Seite ancestors, then type ancestors, the document last. A Kapitel is read inside its Viertel, an Abschnitt inside its Kapitel, a Station inside its Rundgang, a Dossier-Eintrag inside its Dossier (issue #230), a Teil and the overview of the Schaubilder inside their Werk, a Schaubild inside its Teil or, without an Abbildung, inside the Schaubild it lies in (Start › Stadt › Viertel › Kapitel › Abschnitt).
- **Previous/next** walks one sequence per type: Seiten their Navigation siblings of the same Strang, or the shared ones among themselves (a front page has no previous or next); Viertel their `wissensstadt/stadt/meta.json` number order; Rundgänge their `wissensstadt/rundgaenge/meta.json` order (issue #116); Kapitel in number order; Abschnitte in number order across Kapitel boundaries; Stationen within their own Rundgang; Dossier-Einträge within their own Dossier (issue #230), the same per-parent split as Stationen; Teile within their own Werk, from Prolog to Anhang, except a Teil in the state `nicht-eingearbeitet`, which has no neighbour and is nobody's; Themen in the Ortsleiste order (issue #124): the Leitthema, then every Themen-Ort by its own branch Kapitel's number, never wrapping around — not the order their files are read in, which `graph.themen` itself keeps, since that folder takes no `meta.json` (issue #82); Mosaik-Bausteine in their own `number` order (issue #185). The Zentrum, a Dossier, an Ereignis and every other type have none: a one-document "sequence" never has a previous or a next.
- A link's label is the target's Short title, else its title. The page's own `<h1>` is always the full title.

## Drafts

A Draft (`draft: true`, any type) is written and checked but not published.

- **Production** (`next build`, `content:check`): a Draft has no page, and is left out of lists, getters, counts, related lists, Navigation, breadcrumbs, previous/next, Menus, the Sitemap, `sitemap.xml` and localized documents. A Draft Seite's published children move up to its nearest visible ancestor instead of disappearing.
- **`next dev`**: a Draft renders like any document, so an author can preview it. The Sitemap stays published-only even here, except its root, which is a Draft when no published Seite can be the root.
- **Still validated**: a Draft's frontmatter, references, body, images, translations and its place in order files are checked in both modes.
- **No published path to a Draft**: in production, a published document, Menu entry, `<ViertelTeaser id>` or `<ViertelVerweis id>` that references a Draft fails, naming the referring file and the Draft's file. So does a published Abschnitt, Station, Dossier-Eintrag or Teil inside a Draft Kapitel, Rundgang, Dossier or Werk, since its URL hangs off that parent. The one exception is a Menu entry into a [Strang](#strang) without published content, which is left out.

`contentGraph()` sets development mode only for `NODE_ENV === 'development'`; every other caller gets the strict production behaviour.

## Translations

German is the default locale: no file suffix, no URL prefix ([ADR-0001](../../adr/adr-0001-unprefixed-default-locale-urls.md)). No other locale is configured or shipped; the plumbing is exercised by test fixtures with a test-only locale.

- A translation is a sibling `index.<locale>.mdx` of the German document, for any type.
- It holds only translatable fields: `title`, `shortTitle`, `description`, `slug`, the body, and on a Viertel `leitsatz`, `steckbrief` and `untertitel`, on a Kapitel `untertitel`, on an Abschnitt `leitsatz` and `jahr`, on a Thema `teaser` (issue #149), on a Werk `untertitel`, `entstehung`, `jahre` and `stand`, on a Teil `vermerk` (issue #314). Every other field (numbers, references, Draft state) is inherited from the German document, so it is never duplicated per language — a Viertel's `hinweisId` and its resolved `hinweis` stay German-only for the same reason, even though `untertitel` next to it is translatable. A non-translatable field in a translation fails, naming the file and field.
- An omitted translatable field falls back to the German value; a missing translation falls back to the whole German document under the locale's prefix.
- A localized URL is `/<locale>` plus the type's URL rule applied to translated slugs: a translated `slug` replaces the document's own last segment, an ancestor Seite's translated slug replaces its folder name, and a missing translation keeps the German segment.
- A translation file next to no document fails for a configured locale; one for an unconfigured locale is never read.
- Breadcrumbs, previous/next and related lists exist only in German. A localized page asks the getter with its locale for each document it shows.

## Bodies

- **Components, not imports.** Content MDX can't `import` or `export` (lint, below); it uses only the component set registered in `src/mdx-components.tsx`. This keeps content portable and lets the graph check every component's ID props like frontmatter references.
- **`<Lead>` marks the lead paragraph.** It is an MDX component, not a markdown convention, and the first block of a body (Figma T06). RichText renders it upright at 24px; see the Lead role in the [Kartei design system](../design/kartei-design-system.md).
- **`<Luecke />` marks a gap** in the manuscript of a Teil. On a line of its own it is a framed note ("Hier fehlt Text in der Vorlage."), in a paragraph, list item, heading or cell the short mark "[Lücke im Manuskript]". Each one is counted (`teil-text.ts`), and so is a missing picture (`<Abbildung />`).
- **Text components of a manuscript** (`src/components/teil/`). Their titles, captions and fraction parts are plain strings, so the build can count their words. Use single quotes around a string that holds `"`.
  - `<Kasten titel="…">`: a box. A Kasten in a Kasten has no second frame.
  - `<Matrix titel="…">`: a table, with its rows written as `<tr>`, `<td>` and `<th>`. Write `<th>` only where the source marks a header cell; that is why markdown tables, which always have a header row, are not used. When it is too wide it scrolls in its own frame. A screen reader names it by its title, or "Tabelle ohne Titel 1", "… 2" by its position (`numberMatrizen`). A Matrix whose cells hold only pictures becomes a Bildraster. A row or column in which no cell holds anything is not drawn (a source uses them as spacers), and a picture in a cell beside text gets the "Vergrößern" button.
  - `<Bildraster titel="…">`: pictures in two columns. It holds nothing but pictures.
  - `<Abbildung unterschrift="…" gross>`: a picture with a caption, written inside as `![alt](path)`. `gross` lets it grow from the width of the text (608px, 760px from `xl`) to 896px. It holds one picture and no text; with nothing inside, it says that the picture is missing in the source. Its "Vergrößern" button, which outside an Abbildung or a Bildraster only a picture in a table cell has, opens the picture at full screen, where a screen reader reads its `alt` as the description of the dialog, so `alt` says what the diagram shows.
  - `<Formel>`: a formula, one paragraph per line, with `<Bruch zaehler="…" nenner="…" />` for a fraction.
  - `<Uebersicht>`: the author's own overview, folded away. A Teil with several numbers them in their label (`numberUebersichten`).
  - `<Fussnote>…</Fussnote>`: a footnote of a Teil or an Aufsatz, written with its whole text where its number stands in the manuscript, right after the word: `Gary Hamel<Fussnote>Hamel, Gary: Das Ende des Managements.</Fussnote>`. It is one paragraph and may hold links and emphasis. Its number is its position in the text, never written. Its words count towards the length, but not to the heading it stands at. A caption or a title is a plain string and can't hold one: put it in the text or in a cell.
- **`<ViertelVerweis id="wissensstadt/stadt/…" />` links a district in a Teil to its Viertel** (issue #323), as in the city guide of Information 2015. Write it on a line of its own under the district's heading, and only for a confirmed match: nothing matches names by itself, and a district without one has no link. The page shows "Zum Viertel …" there. The way back is derived: `graph.getVerweiseByViertel(viertelId)` lists every such place, and the Viertel page links to the nearest H2 or H3 above it, in "Mehr aus dem Viertel". A missing document, a Draft in a published text, an `id` that is no plain string, a place before the first heading, the same Viertel twice under one heading and a use outside a Teil fail (`viertel-verweis.ts`).
- **Headings are anchors.** An Aufsatz's H2 and a Teil's H2 and H3 get an ID from `toc.ts`: a slug of the heading, with a counter for every further heading that has the same one. The page hands them out in render order (`headingAnchorComponents`, `mdx-components.tsx`). A literal `<h2>` or `<h3>` in a Teil or an Aufsatz would get no ID, so it fails.
- **Headings in the Atelier skip no level** (issue #329). The title of the page is its only H1, so a text starts with `##`, and `####` only stands below a `###`. Anything else fails (`validateAtelierText`), because a screen reader's list of headings would seem to lack a chapter. So does a picture without an `alt`. The same holds for an Aufsatz that names a Werk.
- **What the build can't see in a Teil or an Aufsatz fails:** a tag inside braces (`{<Luecke />}`), also in a prop, text inside a `<Luecke>` or a `<Bildraster>`, an `<Abbildung>` with content but no picture, with text or with several pictures, a `<Fussnote>` that is empty, on a line of its own, or inside a link, a picture or another `<Fussnote>`, and a literal `<table>`, which could be wider than the page.
- **A `<Fussnote>` outside a Teil or an Aufsatz fails**, because only their pages have a list of footnotes.
- **Links into the Atelier are checked** in every body: an address below `/atelier-fuer-innovationen` without a document, a Draft's address in a published text, or an anchor the page doesn't have fails, naming the file and the link. Inside the Atelier, relative links and `#anchor` links are checked too. A Teil has anchors for its H2 and H3, and the Werkgeschichte one per Werk it names. Once the page of a Werk or the Einstieg gets some, add them to `anchorsOf` (`graph.ts`). `links:check` doesn't look at anchors.
- **Components that point to content read the graph themselves** (`ViertelTeaser`, `ViertelVerweis`): a route can't know in advance which IDs a body references, so it can't hand them in.
- **An Aufsatz, a Teil and every text that links into the Atelier are parsed** with the MDX compiler's own parser (`body-tree.ts`), so invalid MDX in them already fails `content:check`.
- **A Teil's images** have to be written as `![alt](path)`. A reference (`![alt][id]`) or a literal `<img>` would be neither checked nor copied, so it fails.
- **Images sit next to their MDX file** and are referenced relatively with `![alt](path)`, because content can't know its page URL (a Kapitel's URL isn't its folder). A missing image fails, naming the file and path. The same image used by two documents is copied into each folder, never referenced across folders: a document stays self-contained, and the few duplicate bytes are accepted (Xeniapolis import: [written pages](../xeniapolis-written-pages.md), "Bilder-Richtlinie").
- **Images are copied, not served from `src`.** A static export has no server, so `pnpm content:images` (first step of `pnpm build`) copies published bodies' images to `public/content/`, which is generated and gitignored. It empties the folder first, so no image of an earlier build is published. A scene's pictures are copied with them, and each one that isn't an SVG gets a small version in `klein/` beside it, as large as it stands on a still picture (`src/lib/schaubild/standbild.ts`). The overview and the strip of a group show the small ones, the stage the full ones. A Draft's images are checked but not copied, except by `pnpm dev`, which passes `--drafts`.
- **Every route renders a body as `<Body components={bodyImageComponents(id)} />`**, which points relative `img` paths at their copied location. A body rendered without it has broken images. The pages of a Teil and an Aufsatz call the body as a function with the same components instead, because `numberedBody` reads the elements it returns: it numbers the footnotes, and the Matrizen without a title and the Übersichten. Images are plain `<img>`: their dimensions are unknown and the export is unoptimized anyway ([Static export](../react/static-export.md)).
- **Bodies are compiled modules.** `graph.getBody(id, locale)` imports the MDX through the `@/content` alias, the one place that import is allowed. Because it is bundler-resolved, fixture-based graph tests don't cover it; the static build does, and the specs for the [fixture build](#building-another-content-directory) check the result.

## Illustrations

Each Viertel, the Zentrum, each Thema and each Rundgang has an illustration, looked up by the place's own folder name (the last segment of its ID, whatever folder its area sits in) in `src/components/ui/illustration.tsx` (the same pattern as the [icon registry](../components/icon-registry.md)). Content never names an illustration file. Two of these places can't share a folder name, which `illustration.test.tsx` checks. The Landingpage's drawing of the four Werke belongs to no document, so it isn't in the registry. The registry covers only those four kinds, one illustration each: a Leitthema Abschnitt's or a Rundgang Station's own content image is not in scope here and follows the general body-image rule above (Bodies: "Images sit next to their MDX file") instead.

## Site data and Menus

- `src/content/site.json` holds the site-wide facts: `name`, `straenge`, `baseUrl`, `repository`, `copyright`. Header, footer and metadata read them from `graph.site`, except `straenge`, which header and footer read through `graph.getHeader` and `graph.strangMenus` (below). `baseUrl` is the production address; canonical links, Open Graph tags and `sitemap.xml` start with it. `repository` is the project's GitHub repository address, read by the Werkzeugleiste's and the footer's GitHub links.
- `straenge` holds, per Strang, its `tagline` and its `frontPageId`, the document ID of its front page (`""` is a document at `/`). An ID that names no Seite fails validation. So does a missing or Draft front page of a Strang with published content. A Strang without published content, such as an Atelier without a published Werk, can leave `frontPageId` out; the Wissensstadt can't.
- `graph.getHeader(documentId)` is what a page shows of its Strang: the Strang, its tagline, the logo's link and the header Menu, in `straenge` a link per Strang for the switcher, labelled with the tagline, and in `overviewUrl` the address of the Landingpage for the switcher's last entry. `SiteShell`, `SiteFooter` and `RundgangLeiste` read it with the ID of the page's document, the 404 page with `undefined`. A shared document and `undefined` have no Strang and no tagline: their Menu is `straenge`, and the logo links to the root Seite, which is the Landingpage. Without a document at `/` that is the front page of the Wissensstadt, and `overviewUrl` is undefined. `straenge` leaves out a Strang without published content; `next dev` lists it once it has a `frontPageId`. `src/app/(site)/layout.tsx` passes the Startseite's ID for every route in its group, so an Atelier route placed there would get the Wissensstadt's header.
- A Menu is one JSON file under `src/content/menus/` (`header-wissensstadt.json`, `header-atelier-fuer-innovationen.json` (from the first published Werk on), `footer-legal.json`): a flat, ordered list of entries. An entry is a content ID (`{ "id": "wissensstadt/idee" }`) or an external link with its own label (`{ "url": "…", "label": "…" }`).
- A content entry may name any type. Its label is never written in the Menu: it is the target's Short title, else its title, so renaming a document updates every Menu. An unknown ID fails, naming the Menu file and the ID.
- Each Strang has its own header Menu, `header-<strang>.json` with the Strang's folder name. A Strang without published content needs none. A missing Menu file is an empty Menu, not an error.
- The footer has no Menu of its own: `graph.strangMenus` gives it one column per Strang, the header Menu under the tagline, for the same Stränge as `straenge` in `graph.getHeader`. A Strang without a header Menu gets a link to its front page. A page missing from the header Menu is missing from the column too. The legal column is `footer-legal`.

## Sitemap and page metadata

- `graph.sitemap` is one published-only tree (only in `next dev` may its root be a Draft, when no published Seite can be the root): the Navigation tree of the published Seiten, with each type nested under its area's Seite (Zentrum and Viertel under Stadt, Aufsätze, Dossiers (each with their Dossier-Einträge, issue #230) and Mosaik-Bausteine under Bibliothek, Kapitel with their Abschnitte under Leitthema, Themen under Themen, Rundgänge with their Stationen under Rundgänge, Ereignisse under Chronik, Personen under Mitwirkende, Werke with their Teile, the Schaubilder of each (one without an Abbildung under the Schaubild it lies in) and the overview of the Schaubilder under the Einstieg), each in its own number or list order. An area without a published Seite attaches to the nearest published ancestor.
- `sitemap.xml` reads this tree whole. The Sitemap Seite's own layout (`SitemapHub`, rendering `SitemapList`) reads the same pages as `graph.sitemapGroups`: one group per Strang, then one for the shared pages, each page once with its subtree. The Seite at the top folder of a Strang stands first in its group, before its pages instead of above them. No Menu is involved, so a new document needs no Menu entry to appear. Most need one in a `meta.json` ([Order and numbers](#order-and-numbers)).
- Every page gets its canonical URL and Open Graph tags from one helper, `documentMetadata` in `src/lib/utils/document-metadata.ts`, never written per page. URLs become absolute through `metadataBase`, set from `site.baseUrl`.
- **`pnpm pages:check`** (part of `pnpm build`) checks the built `out/`: every page is in `sitemap.xml` and has a canonical link and `og:title`, `og:description`, `og:url` and `og:site_name` pointing at itself. A `sitemap.xml` without entries fails. It also fails when a built page, a link (the 404 page's included), a canonical link or a `sitemap.xml` entry sits at an old address: one whose first segment the host answers with a 301. The script runs the CloudFront Function's own rules (`URL_FUNCTION` in `cdk/lib/url-function.ts`), so a first segment added to its 301 redirects is checked too. Page routes arrive one content type at a time; this catches a new route that skips the sitemap or the metadata helper. `pnpm search:index`, `pnpm search:budget` and `pnpm search:check` follow it: see [Search index](../global/search-index.md).

## `content:check`

`pnpm content:check` (`scripts/content-check.mts`) builds the graph from `src/content` (or a directory given as its argument) with production visibility and exits non-zero on the first `ContentValidationError`, printing file, field and reason. `pnpm check` runs it, so does the pre-commit hook when content changes.

The script runs under plain Node, so it imports the graph by relative path and registers `scripts/ts-extension-loader.mjs`: Node's TypeScript support needs file extensions on relative imports, while the graph's files stay extensionless like the rest of the codebase. The hook has no effect on the site build.

## `import:xeniapolis` and `xeniapolis:check`

Two scripts carry the Xeniapolis import (epic #170) and its own source-text gate (epic #228). Both run under plain Node through `scripts/ts-extension-loader.mjs`, like `content:check`.

The transcribed MDX of the Xeniapolis source site and its inventory live in this repo, under `docs/reference/xeniapolis-source/` (issue #241), with the same subfolders as the site's own `src/content/docs/xeniapolis/`. The inventory is `docs/reference/xeniapolis-source/xeniapolis-source-map.json`. A mapping row's `sourceFile` is a path from the repo root into that folder.

- **`pnpm import:xeniapolis [<source-root>] [--out <dir>]`** (`scripts/import-xeniapolis.mts`) is a dry run: it reads the inventory and the transcribed MDX files and writes the mapping table `xeniapolis-import-mapping.json` (one row per source page: `status`, `sourceFile`, `target`, `viertel`) and `xeniapolis-import-report.md` into `--out` (default `docs/reference`). `<source-root>` is the directory the inventory's paths are relative to and defaults to the repo root. It writes no content. The run is deterministic: a second run writes the same bytes. It exits non-zero when a page stays `unmapped`, a source file is missing, or a target kind disagrees with the location rules.
- **`pnpm xeniapolis:check [content-dir] [mapping-file] [report-file] [source-root] [source-report-file]`** (`scripts/xeniapolis-gate.mts`) runs two gates over the same mapping table and content tree:
  - The **completion gate** (issue #179, rules in `scripts/xeniapolis-gate-rules.ts`) exits non-zero when a mapping row stays `unmapped` or `deferred`, a `deferred` or `excluded` row's target page exists in the content tree, or a `migrated` row's target still holds a `Platzhalter` in its body, a frontmatter field or an image's alt text (issue #239: Dossier and Mosaik-Baustein targets are in scope here too, like everywhere else in the gate). It also writes `docs/reference/xeniapolis-completion-report.md`, listing every page that leaves a required field empty or absent, still holds a `Platzhalter` field or body, has an image with an empty alt text (missing alt text), or has an image whose alt text is a `Platzhalter`. Only a `migrated` row's `Platzhalter` (body, field or alt text) fails the run; a missing field or missing alt text, and any line for a page no `migrated` row targets, stays informational.
  - The **source-text gate** (issue #229, rules in `scripts/xeniapolis-source-gate-rules.ts`) compares, sentence by sentence, each mapping row's source page against its already-written target's body — Dossier and Mosaik-Baustein included, like the completion gate. Text is normalized and navigation/menu lines (a pager like "Zurück / Nächste", a link-only menu row) are excluded first, so neither produces a false miss. A page's text is its body plus the strings of its frontmatter; a source line counts as carried when it stands on the page, headings, case, `[sic]` marks, footnote numerals and quotation marks aside. A row's `unclear` note excuses only the missing sentences it quotes, the ones a sibling target of the same source file (or a source page the note names) carries, and the ones whose lines are on those pages or in the note (issue #245). A page whose every missing sentence is excused is reported as an exception with its note as justification and does not fail the run; any other missing sentence is a finding and fails it. It always runs, writes `docs/reference/xeniapolis-source-gate-report.md`, and exits non-zero on any other finding (issue #239).
  - The **source folder checks** (issue #241) do fail the run: a row's `sourceFile` that does not exist, a file under `docs/reference/xeniapolis-source/` (the inventory aside) that no row names, and a row without `sourceFile` and without a `note`. Several rows may name one file: the four Medienspiegel overview pages, the Steckbrief source of the Zentrum and the Viertel, and Kapitel 2 with its Abschnitte each share one.

[Xeniapolis written pages](../xeniapolis-written-pages.md) tracks, per written page, which fields come from the source pages and which stay `Platzhalter`.

## `import:werke` and the wording check

The Werke and their related texts are prepared outside this repo and are unreleased. `pnpm import:werke <source-dir>` writes them as a content directory and compares the wording of what it wrote with the source. Both are git-ignored: nothing made from the material may be committed, and neither may its file list, titles or pictures.

```bash
pnpm import:werke <source-dir>                    # writes content-local/content and content-local/berichte
CONTENT_DIR=content-local/content pnpm build      # or pnpm dev
```

- **Source.** One folder per Werk with a `buch.json`, one folder per Teil with `index.mdx` and `teil.json`, the related texts in `begleittexte/`, and the tables of the pictures in `abbildungen/` (`scripts/import-werke-source.ts`).
- **Result.** A copy of `src/content` with the Werke in the Atelier, their Teile, and the related texts as Aufsätze. `--dir` names another ignored directory than `content-local`; the script writes into no directory git would pick up.
- **`<dir>/import.json`** holds what the material doesn't say: the order of the Werke, texts held back, titles decided later, passages and pictures left out, the Werke whose unconfirmed pictures may stand (`ImportConfig`, `scripts/import-werke-tree.ts`). It names unreleased texts, so it stays with them.
- **Privacy.** Each row of a `privat.csv` in the source has to be dealt with in `import.json`, or nothing is written. An address inside a picture needs no entry: a picture is taken only from the column of covered pictures, and never one still to be checked.
- **What the import changes.** It writes footnotes at their marks, tables as `<Matrix>` rows, pictures with their captions as `<Abbildung>` and old overviews as `<Uebersicht>`. It drops the mark of an empty footnote and raises a heading that would skip a level. `berichte/import.json` lists those two, the pictures left out, footnotes that nothing marks and the texts not written.
- **Wording check.** `berichte/wording-check.md` lists every changed, missing and added word of the titles, texts and footnotes, a passage left out and a moved footnote mark (`[Fn]`) included; dates written otherwise are listed beside them. Alt texts are not compared. Old spelling and slips pass, since both sides are compared as written. The report quotes the texts.

## Content-graph boundaries

`eslint.config.mjs` enforces "only `src/lib/content/` reads content" ([About the architecture](../../explanation/about-architecture.md)) under `src/`:

- `fs` and `node:fs` imports fail outside `src/lib/content/`.
- Imports of `@/content`, static or dynamic, fail outside `src/lib/content/`.
- A deep import into any `src/lib/<domain>/` folder (except `utils`, `styles`, `hooks`) fails: import the domain's entry, e.g. `@/lib/content`.
- A string or template literal that starts with an address below an area of the Wissensstadt (`/wissensstadt/stadt/…`, `/wissensstadt/chronik/…`), and any literal internal path in an `href`, fail outside `src/lib/content/`: links ask the graph. Next's generated route types (`PageProps<'/wissensstadt/stadt/[viertel]'>`) are exempt.
- `@/lib/content` imports `server-only`, so a Client Component that imports the graph fails `next build`.

Each restriction has its own rule name so an override for one can't switch off another (see the comment at the top of `eslint.config.mjs`). `eslint.config.test.ts` exercises each one through ESLint's API.

## MDX lint

`eslint.config.mjs` lints `.mdx` with [`eslint-plugin-mdx`](https://github.com/mdx-js/eslint-mdx)'s flat `native` rules plus code-block linting. Frontmatter parses as YAML because `package.json`'s `remarkConfig` lists `remark-frontmatter`, which `eslint-plugin-mdx` picks up automatically. Content MDX (`src/content/**/*.mdx` and `e2e/__fixtures__/content/**/*.mdx`) rejects `import` and `export`. `.mdx` is excluded from Prettier, whose MDX parser predates MDX 3.

## Spell check

`pnpm spellcheck` (part of `pnpm check`) runs cspell over `src/content/**/*.mdx` and `e2e/__fixtures__/content/**/*.mdx` with `@cspell/dict-de-de` and compound words allowed. `cspell.json` ignores frontmatter ID/slug values and JSX tags and props, and its word list holds the [glossary](../glossary.md) terms and the brand's proper nouns. Its `ignorePaths` leave out the Werke (`src/content/atelier-fuer-innovationen/<werk>/`), which are a manuscript in the author's own words and spelling. The Einstieg, the Werkgeschichte and the fixture Werke are checked.

## Pre-commit

`.lintstagedrc.mjs` runs ESLint and cspell on staged `.mdx`, and `content:check` once per commit when a staged file could change the graph: anything under `src/content/` or `src/lib/content/`, or any `meta.json`.

## Links

`pnpm links:check` runs [`lychee`](https://github.com/lycheeverse/lychee) over the built `out/`, so run it after `pnpm build`. `--offline` checks local links only, so an unrelated external site being down can't fail a PR. `--root-dir` resolves root-relative hrefs (e.g. `/wissensstadt/idee`) against the export's own files; lychee requires an absolute path for it.

CI and the Sandcastle sandbox (`sandbox.checkCommand` in `agents.yaml`) both run it, with the lychee version pinned in `scripts/install-lychee.sh`. Locally, install lychee with `brew install lychee`.
