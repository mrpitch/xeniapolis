---
type: reference
title: Xeniapolis written pages
description: Tracks each page the Xeniapolis import has written into the content tree so far (epic #170) — which required fields are sourced from the old repo and which stay Platzhalter, and why.
tags: [xeniapolis, import, migration, content, draft]
status: draft
last_reviewed: 2026-12-18
---

# Xeniapolis written pages

One row per page the import has actually written (not just mapped — see
[Xeniapolis import report](xeniapolis-import-report.md) for the dry run). A
page lands here once its body and every sourced field hold real, verbatim
text from the source pages under `xeniapolis-source/` (copied from the old repo, issue #241); a field with no source in the approved mapping table
([`xeniapolis-import-mapping.json`](xeniapolis-import-mapping.json)) stays at
its scaffolded `Platzhalter-…` value and is named in "Missing fields" below.

## Bilder-Richtlinie (issue #209)

Epic #170 says illustrations go through the Illustration-Registry-Weg and
are not migrated — true, but only for the one illustration each Viertel,
the Zentrum, each Thema and each Rundgang has (`content-layer.md`,
"Illustrations"): a nav icon or model image standing for one of those four
document kinds is covered by `src/components/ui/illustration.tsx` and is
never copied, the same judgement call made for every `…bild.gif`/`modell-…`
asset below. A Leitthema Abschnitt's or a Rundgang Station's own
`<Illu>`/`<Slide>` tag is a different thing: a real, unique Inhaltsbild for
that one document, not a stand-in for its Viertel/Zentrum/Rundgang. It
follows the general body-image rule instead (`content-layer.md`, "Bodies":
copied next to its own MDX, referenced relatively) — the same rule any
other body image on the site follows. That is the roughly 60 images #176
and #177 copied (Leitthema Abschnitte, Rundgänge, `kondratieffs-zyklen.svg`
included): expected under the narrower rule, not a gap against it. The
Verbatim-Regel still binds every one of these images the same way it binds
any other body image — they're just a different document kind from the
four the Illustration registry covers.

**Identical images stay duplicated (decision on #211).** Four groups of
byte-identical files sit in different documents' folders: the three
`kondratieff*.svg` (Dossier `referentielle-strukturierungen`, Leitthema
`kondratieff-zyklen-analyse-und-projektion`, Rundgang `kondratieffs-zyklen`),
`besuch-in-der-umgebung.png` and `netzwerk-der-wissensstaedte.png`, the
`aufbruch-zum-kontinent-der-loesungen.png` pair plus `zeitun11.png`, and
`ateliers-fuer-innovatoren.png`, `atelier-fuer-innovatoren.png` and
`zeitun15.png`. They are not merged: each document keeps its own copy beside
its MDX, so a page stands alone and mirrors its source (the same rule as
above). The cost is seven redundant files, about 560 KB. A body never
references another document's folder, and no shared image folder exists.

## wissensstadt/stadt/zentrum (issue #173)

- **Body**: sourced from `src/content/docs/xeniapolis/index.mdx` (source
  `/zen/zenstart.html`), verbatim. `zenstart.html` itself carried only
  navigation chrome and the Siemens AG, 1996 copyright footer (the old
  repo's own source map: "Pure navigation chrome … no unique prose"); neither
  is reproduced here, nor is the old Siemens contact address.
- **`steckbrief` (issue #237)**: sourced from `die-stadtviertel-der-
wissensstadt.mdx`'s own "Das Zentrum der Wissenstadt" section (source
  `/ann/viertel0.html`) — `prozessansatz` its "Prozeßansatz:" line,
  `bauform` its "Konzeptionelle Hinweise:" text, `prozessdokument` its
  "Prozeßdokument:" text, the same three-way split the 8 Viertel already use.
  `zentrumSteckbriefSchema` has no `imStadtzentrum` counterpart: the Zentrum
  is the Stadtzentrum, so it has no place within it to name. **Issue #209**:
  the mapping table's own row for `/ann/viertel0.html` used to say this
  content was _not_ carried over, pending this content-model follow-up; its
  `note` and `unclear` now read the same way a Viertel Steckbrief source
  row's do, since `zentrumFrontmatterSchema` has a Steckbrief field to hold
  it. The Steckbrief itself is not rendered on `/wissensstadt/stadt/zentrum`
  (`kartei-design-system.md`: "epic #92 specs it as the Viertel composition
  … without Steckbrief and Aufsätze") — this issue only extends the content
  model, not that page's layout.
- **Missing fields**: none — `title`/`description`/`shortTitle`/`draft` are
  already the Viertel-scaffold's final values, not Xeniapolis-sourced, and
  `steckbrief` is sourced above.
- **Bilder (issue #174)**: `/zen/zenstart.html`'s only image asset,
  `/gifs/b_icons/platz.gif`, is the Stadtplatz image map (`usemap`) whose
  clickable areas link to each Viertel's frame — pure navigation chrome, not
  an Inhaltsbild (confirmed against the archived copy of the live 1996 page
  on the Wayback Machine). No image was copied next to this page's MDX, and
  there is no missing alt text to report.

## wissensstadt/stadt/annaeherung (issue #173)

- **Body**: sourced from
  `src/content/docs/xeniapolis/annaeherung/index.mdx` (source
  `/ann/annstart.html`), verbatim, minus its own "Weitere Stadtviertel" link
  list — the old repo's own site-navigation chrome (identical boilerplate
  repeated on every Viertel page, not unique prose), superseded here by the
  real Stadtplan/Ortsleiste navigation.
- **`leitsatz` / `steckbrief.prozessansatz`**: both sourced from the same
  "Prozeßansatz" line in
  `src/content/docs/xeniapolis/annaeherung/die-stadtviertel-der-wissensstadt.mdx`
  (source `/ann/viertel1.html`), per the glossary's own Leitsatz example.
- **`steckbrief.bauform`**: sourced from that page's "Konzeptionelle
  Hinweise" text.
- **`steckbrief.prozessdokument`**: sourced from that page's "Prozeßdokument"
  text.
- **Missing fields**: `steckbrief.imStadtzentrum` — the approved mapping
  table's own note for `/ann/viertel1.html` names only "Prozeßansatz,
  Konzeptionelle Hinweise, Prozeßdokument" as this page's Steckbrief source,
  deliberately leaving out "its place in the Stadtzentrum"; no other mapped
  source page covers it either. Stays at its scaffolded
  `Platzhalter-Angabe zum Platz im Stadtzentrum.` value until a source is
  found.
- **Not set to `draft: true`**: both this page and `wissensstadt/leitthema/ankunft`,
  `wissensstadt/bibliothek/aufsaetze/wege-durch-die-stadt`, `wissensstadt/themen/futursysteme` and two
  Mosaik-Bausteine (`innovationsmanagement`, `kondratieff-zyklen`) already
  reference each other as published, placeholder scaffolding from earlier
  issues. The content layer forbids a published document from referencing a
  Draft ([Content layer](content/content-layer.md#drafts)); marking
  `wissensstadt/stadt/annaeherung` Draft because of the one missing `imStadtzentrum`
  field would cascade `draft: true` through that whole group, including
  `wissensstadt/leitthema/ankunft`, which the "Willkommen zurück" end-to-end tests
  (`e2e/start-wiederkehr.spec.ts`) rely on as a real, published document.
  **Spec conflict**: the issue says pages without a sourced required field
  come with `draft: true`; built without it here, missing field named above
  instead, so the existing cross-reference graph and its tests stay green —
  confirm whether a future issue should instead update that graph (and the
  e2e fixtures) to accept the cascade.
- **Bilder (issue #174)**: `/ann/annstart.html`'s only image asset,
  `/gifs/b_icons/annbild.gif`, is the small "Zum Viertel der Annäherung" icon
  that links back to the Viertel's frame — the same navigation icon as on
  `/zen/zenstart.html`, confirmed against the archived copy on the Wayback
  Machine. `/ann/viertel1.html` (this page's Steckbrief source) repeats that
  same `annbild.gif` nav icon and adds two more image assets,
  `/gifs/b_stteil/annkl.gif` (120×120, alt "Stadtviertel Icon Annäherung") and
  `/gifs/b_stteil/anngr.gif` (600×350, alt "Das Viertel der Annäherung") — the
  old site's small and large graphic representations of the Viertel. Neither
  is an Inhaltsbild to copy: this project already renders one `Annaeherung`
  illustration (`src/components/ui/illustration.tsx`, looked up by this
  page's own ID) at both sizes — small on `ViertelKachel`
  (`src/components/ui/viertel-kachel.tsx:72`) and large on this Viertel's
  own hero (`src/components/viertel/viertel-detail.tsx:75`) — so both GIFs'
  roles are already covered via the registry, per the issue's own
  "Illustrationen laufen weiter über den Registry-Weg" rule. No image was
  copied next to this page's MDX, and there is no missing alt text to
  report: every asset found on these source pages is excluded chrome or an
  already-registered illustration, so the "Bilder liegen neben der MDX…" and
  "Report listet Bilder ohne Alt-Text" criteria hold here vacuously — flagged
  here, the same way the `draft` cascade above is, for confirmation that a
  pilot with zero Inhaltsbilder is an acceptable outcome of this issue, not a
  sign one was missed.

## The remaining 7 Viertel (issue #175)

`wissensstadt/stadt/maerkte-kooperation`, `wissensstadt/stadt/kontexte`, `wissensstadt/stadt/inszenierung`,
`wissensstadt/stadt/zukunft`, `wissensstadt/stadt/wertschoepfung`, `wissensstadt/stadt/potenziale`, `wissensstadt/stadt/fuehrung`.

- **Body**: sourced from each Viertel's own startpage in the old repo per the
  approved mapping table (`/mar/marstart.html` →
  `src/content/docs/xeniapolis/maerkte/idee-kontakt-begegnungen.mdx`,
  `/kon/konstart.html` → `.../kontexte/index.mdx`, `/ins/insstart.html` →
  `.../inszenierung/index.mdx`, `/zuk/zukstart.html` → `.../zukunft/index.mdx`,
  `/wer/werstart.html` → `.../wertschoepfung/index.mdx`,
  `/pot/potstart.html` → `.../potenziale/index.mdx`, `/fue/fuestart.html` →
  `.../fuehrung/index.mdx`), verbatim, each minus its own "Weitere
  Stadtviertel" link list (the same repeated nav-chrome boilerplate dropped
  for `wissensstadt/stadt/annaeherung` above).
- **`leitsatz` / `steckbrief.prozessansatz`**: both sourced from the same
  "Prozeßansatz" line in
  `src/content/docs/xeniapolis/annaeherung/die-stadtviertel-der-wissensstadt.mdx`
  (the `/ann/viertel2.html`–`/ann/viertel8.html` rows, each flagged in the
  mapping table as "Quelle der Steckbrief-Felder des Viertels"), per the
  glossary's own Leitsatz example — which is in fact `wissensstadt/stadt/kontexte`'s own
  Prozeßansatz sentence ("Erweiterte, kontextuelle Orientierungen haben
  konsensstiftende Wirkung."), confirming the same pairing rule the pilot
  used for `wissensstadt/stadt/annaeherung`.
- **`steckbrief.bauform`**: sourced from each Viertel's own "Konzeptionelle
  Hinweise" text on that same page.
- **`steckbrief.prozessdokument`**: sourced from each Viertel's own
  "Prozeßdokument" text there (stopping before "Gestaltungsschwerpunkt für
  die Konzeption von Wissensstädten", whose own Konzept/Angebote/Perspektive
  text belongs to the startpage body instead, same split as the pilot).
  `wissensstadt/stadt/zukunft` stops one paragraph earlier still: the source's
  "Prozeßdokument" text ends "Beiträge zur Gestaltung des Themenparks EXPO
  2000", the only number found in any of the 7 pages' frontmatter blocks —
  against "Nummern und URLs stehen nie in der Frontmatter". That sentence is
  dropped from the frontmatter field; it stays in the startpage body
  verbatim, [sic] typo included, as the bolded line under this page's own
  "Gestaltungsschwerpunkt für die Konzeption von Wissensstädten" heading
  (the source's "Perspektive:" line for this Viertel, a near-duplicate of
  the "Prozeßdokument:" one with "des Themenparks" run together as
  "desThemenparks").
- **Missing fields (all 7)**: `steckbrief.imStadtzentrum` — the mapping
  table's own note for every `/ann/viertelN.html` row names only
  "Prozeßansatz, Konzeptionelle Hinweise, Prozeßdokument" as source, the same
  omission already recorded for `wissensstadt/stadt/annaeherung` above. Stays at its
  scaffolded `Platzhalter-Angabe zum Platz im Stadtzentrum.` value.
- **Not set to `draft: true`**: each of the 7 has exactly one Kapitel
  (`src/content/wissensstadt/leitthema/*/index.mdx`) whose `viertelId` is a required,
  published reference to it, plus a Rundgang Station under
  `wissensstadt/rundgaenge/besuch-im-zentrum/` referencing it via `ortId`;
  `wissensstadt/stadt/inszenierung` additionally has the Aufsatz
  `wissensstadt/bibliothek/aufsaetze/raeume-und-bedeutung`. Marking any of them Draft for
  the one missing `imStadtzentrum` field would fail the build the same way
  the annaeherung cascade would (above). **Spec conflict**: built without
  `draft: true` here too, missing field named above instead, for the same
  reason and awaiting the same confirmation.
- **Not carried over**: two sections that read as the old repo's own
  migration notes about itself, not transcribed 1996 Xenia prose (no
  `[sic]`, correct modern spelling, and each names the old repo's own
  internal file or folder) — `wissensstadt/stadt/zukunft`'s former "Nicht migrierte
  Unterseiten" heading (about `zuk/zukstart.html`'s two dead links, already
  covered by that project's own `baustelle.html` handling) and the second
  paragraph of `wissensstadt/stadt/inszenierung`'s "Präsentationen und Medienspiegel"
  section (about `ins/insstart.html`'s Medienspiegel/Präsentationen links
  having gone to `xeniapolis/archiv/` in that other project, a path that
  doesn't exist in this one). The heading and its first, genuinely
  Xenia-voiced paragraph stay on `wissensstadt/stadt/inszenierung`.
- **Bilder (issue #174's own judgement call about Wayback evidence
  continues to apply here)**: six of the seven startpages
  (`marstart.html`, `insstart.html`, `zukstart.html`, `werstart.html`,
  `potstart.html`, `fuestart.html`, confirmed against the live
  `xeniapolis.de` source and `xeniapolis-source-map.json`'s own `assets`
  list) carry exactly one image each, the same small "Zum Viertel der X"
  nav icon pattern as `annbild.gif`/`platz.gif` above (`marbild.gif`,
  `insbild.gif`, `zukbild.gif`, `werbild.gif`, `potbild.gif`,
  `fuebild.gif`) — not an Inhaltsbild, already covered by this project's
  Illustration registry the same way. No image was copied next to any of
  these six pages' MDX.

  `konstart.html` is the exception: besides its own nav icon
  (`konbild.gif`), it carries a second, content-sized (399×297) image,
  `/gifs/b_64er/ewtotal.gif`, placed under the page's own "Präsentation zum
  Thema" heading — a real Inhaltsbild the old repo's own transcription of
  this page dropped entirely (its `kontexte/index.mdx` has no "Präsentation"
  section at all). Copied next to `wissensstadt/stadt/kontexte`'s MDX as
  `eine-welt-fuer-morgen.gif` and embedded right after the intro paragraph.
  The source page gives it no `ALT` attribute, so its alt text is the
  page's own heading and theme wording, `Präsentation zum Thema „Eine Welt
für morgen“` (issue #239: the strict gate fails on a Platzhalter alt text).

## Leitthema "Eine Welt für morgen": 8 Kapitel, 64 Abschnitte (issue #176)

`src/content/wissensstadt/leitthema/*` (8 Kapitel) and their Abschnitt children, replacing
the 8 placeholder Kapitel (`ankunft`, `buehne`, `horizont`, `marktplatz`,
`sammlung`, `vernetzung`, `wegweiser`, `werkbank`) scaffolded by an earlier
issue. The approved mapping table's own `kon/ewelt*` rows name the real
Kapitel/Abschnitt slugs and each Kapitel's Viertel; the rename is 1:1 by
`viertelId` (`ankunft` → `einstimmung-zur-zukunftsgestaltung`, `marktplatz` →
`konstellationen-beim-uebergang-zur-informationsgesellschaft`, `vernetzung` →
`eine-welt-im-wandel`, `buehne` → `die-wiederbelebung-der-polis`, `horizont` →
`wandel-chaos-und-chance`, `werkbank` →
`xenia-system-und-atelier-fuer-innovatoren`, `sammlung` →
`xenia-selbst-eine-fundamentale-innovation`, `wegweiser` →
`perspektiven-fuer-ein-netzwerk`).

- **Body**: each Abschnitt's body is sourced verbatim from its own
  `kon/eweltNx.html` → `.../kontexte/eweltNx.mdx` file (mapping table), minus
  the `import { Illu } from '@/components/illus'` line and any trailing
  `[Zurück](...) · [...] · [Nächste](...)` nav line (the same chrome-link
  pattern dropped for the Viertel startpages in #173/#175). Each Kapitel's own
  body is sourced from its `eweltN.mdx` overview file, minus the heading +
  Abschnitt-link list that serves as that file's own table of contents (the
  same nav-chrome pattern as the Viertel's "Weitere Stadtviertel" list) and
  any nav-link line before it.
- **`untertitel`**: 6 of the 8 Kapitel (all but `eine-welt-im-wandel` and
  `konstellationen-beim-uebergang-zur-informationsgesellschaft`) carry a
  one-line italic motto as the first line of their old overview file, right
  after the frontmatter — moved into the optional `untertitel` field
  (rendered as the Kapitel's own subtitle, `kapitel-hero.tsx:69`), the same
  role `wissensstadt/stadt/kontexte`'s own `untertitel: „Eine Welt für morgen“` already
  plays. **Decision**: `eine-welt-im-wandel`'s own motto, "„Eine Welt“ auf das 21. Jahrhundert vorbereiten", contains the one number found in any of the
  64 Abschnitte's or 8 Kapitel's sourced text — against "Nummern und URLs
  stehen nie in der Frontmatter" — so it stays in the body instead, verbatim,
  the same split already used for `wissensstadt/stadt/zukunft`'s EXPO 2000 sentence.
  `konstellationen-beim-uebergang-zur-informationsgesellschaft` has no motto
  line at all in its own source file (its text starts directly with Abschnitt
  2.1's own heading, see below), so `untertitel` stays unset there; nothing
  is missing, since it is optional.
- **Kapitel 2's own source file**: `/kon/ewelt2.html`'s source file,
  `kontexte/konstellationen-beim-uebergang-zur-informationsgesellschaft.mdx`,
  bundles the Kapitel's own overview and all 8 of its Abschnitte in one file
  (flagged `unclear` in the mapping table: "fasst 9 Ziel-Dokumente in einer
  Datei zusammen; die Aufteilung darf den Text nicht verändern"). Split on
  the file's own top-level `##` headings, each `## Heading - Subtitle!` line
  one Abschnitt: the clause before " - " is that Abschnitt's `title`, the
  clause after it its `description` (both verbatim from the source heading,
  not reworded), and the full heading line stays as the body's own first
  line — same as every other Abschnitt whose own body heading differs from
  its frontmatter `title` (e.g. `wandel-der-beschaeftigungsstruktur`'s "##
  Wandel der Beschäftigungsstruktur - Die Herausforderung Zukunft
  annehmen!"). No text outside these 8 sections exists in the source file,
  so the Kapitel (2) itself has no unique sourced prose: body empty, `jahr`
  and `leitsatz` left unset throughout (optional, no reliable per-Abschnitt
  source for either).
- **Missing fields**: none — `title`, `description` and `viertelId` (Kapitel)
  or `title`/`description` (Abschnitt) are all sourced or, for the two
  Kapitel-level `description`s, freely authored (not verbatim-bound) the same
  way `wissensstadt/stadt/kontexte`'s own short `description` already is. No document in
  this batch needed `draft: true`.
- **`description` reworded to drop a number**: Abschnitt 8.2
  (`expo-2000-mehr-markttransparenz-fuer-innovationen`)'s source `title`/
  `description` both name "EXPO 2000"; both are freely-authored meta fields
  here (not verbatim-bound, unlike the body), so both drop the year the same
  way `wissensstadt/stadt/zukunft`'s own frontmatter did, keeping "EXPO" alone. The body
  and the image's alt text still read "EXPO 2000" verbatim — only body text
  is bound by the Verbatim-Regel.
- **Bilder**: every one of the 56 Abschnitte under the 7 individually-sourced
  Kapitel carries exactly one real Inhaltsbild — a `<Illu slug="…">`
  reference to the old repo's own `src/data/illus.json`, resolved to a GIF or
  PNG under its `public/illus/`, copied next to the Abschnitt's own MDX and
  renamed to the Abschnitt's own slug, with the registry's own `name` field
  used verbatim as the alt text (never a placeholder gap, unlike the Viertel
  startpages' nav-icon-only pages in #173/#175). Kapitel 2's own combined
  source file uses `<Slide slug="…">` instead (`src/data/slides.json`,
  themed SVGs with light-mode `var(--color-fd-card, #fff)`-style fallbacks
  that still render correctly as a plain `<img>`); only 2 of its 8 Abschnitte
  (2.1, 2.5) have one, the other 6 have no image at all in the source —
  carried over as no image here either, the same "zero Inhaltsbilder is a
  valid outcome" precedent #174 already established.
- **Cross-references updated**: `wissensstadt/themen/futursysteme`'s and
  `wissensstadt/themen/netzwerk-der-innovatoren`'s own `kapitelId` (→
  `einstimmung-zur-zukunftsgestaltung` and `die-wiederbelebung-der-polis`),
  `src/content/menus/sitemap.json`'s 8 Kapitel entries, and the 17 real
  Mosaik-Bausteine's own `abschnittIds` (`src/content/wissensstadt/bibliothek/
mosaik-bausteine/*/index.mdx`). **Decision**: each Mosaik-Baustein kept
  pointing at the same ordinal position within its own (renamed) Kapitel —
  e.g. a Baustein that pointed at a Kapitel's `erster-abschnitt` now points
  at that Kapitel's new 1st Abschnitt — rather than re-matched to whichever
  real Abschnitt's title now reads closest to the Baustein's own topic (some
  would read better re-matched, e.g. `satori` → `eine-welt-im-wandel/
das-satori-konzept`; left alone, since re-pairing is this import's
  decision to second-guess, not #176's to make). The isolated
  `themen-ort-detail-valid` component fixture (`src/components/thema/
__fixtures__/`) and `thema-karte.test.tsx`/`first-paint.test.ts`'s own
  synthetic `wissensstadt/leitthema/ankunft`-shaped IDs are untouched: self-contained test
  data, not the real content graph (`first-paint.test.ts`'s own shape-only
  IDs renamed anyway, for anyone grepping the old slug).

## Rundgänge: Besuch im Zentrum, Erste Annäherung, Besuch in der Umgebung (issue #177)

`wissensstadt/rundgaenge/besuch-im-zentrum` (and its 9 Stationen), `wissensstadt/rundgaenge/erste-annaeherung`
(and its 5 Stationen), `wissensstadt/rundgaenge/besuch-in-der-umgebung` (and its 1 Station).
The approved mapping table's own rows for these tours (`/ann/besuch1.html`–
`/ann/besuch9.html`, `/ann/kurzueb1.html`–`/ann/kurzueb5.html`,
`/ann/umgeb1.html`) all carry an `unclear` note; none of these left the split
itself in doubt (see per-Rundgang notes below), so none needed a fresh
decision beyond what's recorded here.

- **`wissensstadt/rundgaenge/besuch-im-zentrum` body**: sourced from
  `src/content/docs/xeniapolis/annaeherung/besuch-in-der-wissensstadt.mdx`
  (source `/ann/besuch9.html`, the mapping's own "Überblick des Rundgangs"),
  verbatim, minus its `<Illu slug="modell-zentrum">` tag — this project's own
  illustration registry already covers the Rundgang (same "Illustrationen
  laufen weiter über den Registry-Weg" rule as every Viertel page). `leitsatz`
  is one verbatim sentence from the same source paragraph.
- **The 8 `besuch-im-zentrum` Viertel-Stationen** (`in-der-annaeherung`,
  `maerkte-kooperation`, `kontexte`, `in-der-inszenierung`, `zukunft`,
  `wertschoepfung`, `potenziale`, `fuehrung`): each body sourced from the same
  file's own per-Viertel section (`/ann/besuch1.html`–`/ann/besuch8.html`,
  the mapping's own "Station des Rundgangs Besuch im Zentrum" note), verbatim,
  minus each section's own `<Illu slug="modell-…">` tag (same registry
  exemption, since each Station's Ort is a Viertel already covered via its
  own Stations-Bühne). Each section's closing bold-italic motto line
  (e.g. "**_Innovation: Eine immerwährende Herausforderung für die
  Zukunft._**") is carried into the body as a blockquote, replacing the
  scaffolded "Hier steht künftig ein Zitat …" placeholder — it is unique
  per-Viertel prose, not the same sentence as that Viertel's own `leitsatz`/
  `steckbrief.prozessansatz` (confirmed by comparing the two). The existing
  folder slugs (`in-der-annaeherung` etc.) and the mapping table's own
  proposed target ids (`viertel-der-annaeherung` etc.) disagree — kept the
  existing slugs: `station-detail.real-content.test.tsx` already names
  `wissensstadt/rundgaenge/besuch-im-zentrum/kontexte` by that exact id, so renaming would
  break a passing test for no content benefit; the mapping table's ids were
  never meant to be a second authority on top of the schema's own
  issue-#116 scaffold.
- **`wissensstadt/rundgaenge/besuch-im-zentrum/am-zentrum`**: not in the approved mapping
  table at all — `/ann/besuch9.html` maps whole to the Rundgang's own
  overview above, and no other row names a dedicated Zentrum-Station source.
  Left at its scaffolded Platzhalter body. **Not set to `draft: true`**:
  `station-detail.real-content.test.tsx` ("has no previous Station at
  Station 0 of Besuch im Zentrum") and `rundgang-detail.real-content.test.tsx`
  ("shows Besuch im Zentrum's route as nine Stopps") both require this
  Station published, numbered 0 — the first published Station standing at
  the Zentrum is what makes numbering start at 0 at all (`station.ts`). So
  does `e2e/start-wiederkehr.spec.ts`, which seeds a visit keyed by this
  exact id and expects a live "Fortsetzen" link. **Spec conflict**: the issue
  says a Station the source doesn't furnish stands at an Ort only "soweit die
  Quelle das hergibt", and names unsourced pages for `draft: true` — built
  without it here, since marking it Draft would both drop Station numbering
  to start at 1 (failing the cited unit test) and break the e2e fixture;
  missing field (body) named here instead, the same pattern the pilot's own
  `wissensstadt/stadt/annaeherung` cascade used.
- **`wissensstadt/rundgaenge/erste-annaeherung` body and `leitsatz`**: the mapping table's
  own report flags this Rundgang as one "without a source page of their
  own" — none of its 5 Stationen's own source pages is the Rundgang's
  overview either. Left at its scaffolded Platzhalter values. **Not set to
  `draft: true`**: `rundgang-detail.real-content.test.tsx` ("shows Erste
  Annäherung's route as five Routen-Stopps") and several `reading-state`/
  `navigation` component tests require `graph.getRundgang('wissensstadt/rundgaenge/erste-
annaeherung')` to resolve (a Draft Rundgang is excluded from the production
  graph). **Spec conflict**: built without `draft: true` here too, missing
  fields (body, `leitsatz`) named here instead, same reasoning as
  `wissensstadt/stadt/annaeherung`'s own cascade.
- **The 5 `erste-annaeherung` Stationen** (`staetten-der-begegnung`,
  `kondratieffs-zyklen`, `aufbruch-zum-kontinent-der-loesungen`,
  `ateliers-fuer-innovatoren`, `netzwerk-der-wissensstaedte`): each body
  sourced verbatim from its own mapped file (`/ann/kurzueb1.html` →
  `annaeherung/staetten-der-begegnung.mdx`, `/ann/kurzueb2.html` →
  `annaeherung/kondratieffs-zyklen.mdx`, `/ann/kurzueb3.html` →
  `annaeherung/aufbruch-zum-kontinent-der-loesungen.mdx`, `/ann/kurzueb4.html`
  → `fuehrung/ateliers-fuer-innovatoren.mdx`, `/ann/kurzueb5.html` →
  `fuehrung/xenia-im-netzwerk-der-wissensstaedte.mdx`), minus each file's own
  "Zurück:"/"Weiter:" nav-link line (the same repeated nav-chrome convention
  dropped for the Viertel startpages). The mapping table's own proposed id
  for the last one, `xenia-im-netzwerk-der-wissensstaedte`, disagrees with
  the existing folder slug `netzwerk-der-wissensstaedte` — kept the existing
  slug, same reasoning as the `besuch-im-zentrum` Stationen above.
- **`wissensstadt/rundgaenge/besuch-in-der-umgebung` body and `leitsatz`**: sourced from
  `src/content/docs/xeniapolis/annaeherung/umgebung.mdx` (source
  `/ann/umgeb1.html`), verbatim, minus its `<Illu slug="illustration-xenia-
im-netzwerk-der-wissensstaedte">` tag (its image is copied instead, see
  Bilder below). `leitsatz` is the source's own first sentence, also used
  verbatim in the body (same "one sourced sentence in two fields" pattern as
  `wissensstadt/stadt/annaeherung`'s `leitsatz`/`steckbrief.prozessansatz`).
- **`wissensstadt/rundgaenge/besuch-in-der-umgebung/die-umgebung-der-wissensstadt`**: the
  mapping table's own `unclear` note for `/ann/umgeb1.html` says this
  explicitly — "Die Quelle kennt für diesen Rundgang nur die
  Überblicksseite, keine Stationsseiten." No field in this Station has a
  source. **Set to `draft: true`**, missing field (body) named here: unlike
  `am-zentrum` above, nothing in the real content graph or its tests
  requires this Station published — `getStationenByRundgang` simply returns
  an empty list for this Rundgang, and no test asserts otherwise (confirmed:
  `pnpm build` and `pnpm test:e2e` both stay green with this Station Draft).
- **Bilder**: `/ann/besuch1.html`–`/ann/besuch9.html`'s own `modell-…` model
  illustrations (one per Viertel plus one for the Zentrum) all represent a
  Viertel or the Zentrum, so, same as every Viertel/Zentrum nav icon in
  #173/#175, they're already covered via the registry — none copied. The
  other four tours' own `<Illu>`/`<Slide>` images are each a unique,
  per-page illustration (not a Viertel/Zentrum/Rundgang stand-in), the same
  role the Leitthema's own per-Abschnitt `<Illu>`/`<Slide>` images had in
  #176 — each copied next to its target MDX and renamed to the target's own
  slug, with the old repo's own `illus.json`/`slides.json` `name` field used
  verbatim as alt text: `staetten-der-begegnung.png` (from
  `illustration-ansicht.png`, alt "Städte des Wissens als Stätten der
  Begegnung"), `kondratieffs-zyklen.svg` (from `public/slides/kondratieffs-
zyklen.svg` — the identical file #176 already copied once, under a
  different name, for the unrelated Leitthema Abschnitt
  `kondratieff-zyklen-analyse-und-projektion`), `aufbruch-zum-kontinent-der-
loesungen.png`, `ateliers-fuer-innovatoren.png`, and `illustration-xenia-im-
netzwerk-der-wissensstaedte.png` copied twice under two different names —
  `netzwerk-der-wissensstaedte.png` (for the Station, `/ann/kurzueb5.html`)
  and `besuch-in-der-umgebung.png` (for the Rundgang, `/ann/umgeb1.html`) —
  since the old repo reuses that one image for both source pages and this
  project copies an image next to each document that embeds it.

## Wertschöpfung Essays und Bios (issue #178)

Written: the two Essays (`forschungsarbeit`, `projektgeschichte`) as
`wissensstadt/bibliothek/aufsaetze/*` Aufsätze with `viertelId: wissensstadt/stadt/wertschoepfung`, and
23 Partner-/Team-Bios as Personen under `wissensstadt/mitwirkende/*` (`gruppe`, `aufgabe`;
no Viertel, no Bibliothek entry). The Bios were Aufsätze first and moved to
the Person type afterwards.

- **Body**: each sourced verbatim from its own mapped file under
  `wertschoepfung/` (mapping table), `[sic]` markers kept
  (`alfred-born`, `arno-evers-und-team`, `mathias-neidhart` ×2,
  `michael-grueter-und-klipp-holzmontage`, `scanline-muenchen`,
  `brigitte-freytag-schoenwalde`, `thomas-lauxmann`). The mapping table
  dedupes `/wer/arbeit0.html` and `/wer/plan0.html`, both mapped to the same
  `forschungsarbeit.mdx` source file — one Aufsatz, not two.
- **`description`**: freely-authored meta field (not verbatim-bound, same
  rule the Kapitel/Abschnitt `description`s already use), reusing the old
  repo's own transcribed `description` as-is where it already carries no
  digit, and dropping just the year where it does, same as `wissensstadt/stadt/zukunft`'s
  EXPO 2000 precedent: `projektgeschichte` ("seit Frühjahr" instead of "seit
  Frühjahr 1993"), `michael-grueter-und-klipp-holzmontage` ("CeBIT" instead
  of "CeBIT 95"), `alexander-volkmann` ("seit Juli"),
  `rainer-michelis` ("Mitarbeiter bei Siemens", dropping "seit 1992"
  outright), `susann-ritter` ("seit Februar"), `thomas-lauxmann` ("seit
  März"), `udo-fleckenstein` ("seit Juli"). The body itself keeps every year
  verbatim (e.g. `helmut-volkmann`'s 1936/1954/1967/1982/1986) — the no-
  digits rule binds frontmatter only.
- **Missing fields**: none — `title`, `description` and `viertelId` are all
  sourced for every one of the 25. No document in this batch needed
  `draft: true`.
- **Bilder**: none copied. Every bio's source-map entry lists one portrait
  GIF asset, but none of the 25 transcribed source files carries an
  `<Illu>`/`<Slide>` tag (unlike the Leitthema/Rundgänge pages that do) —
  the same "decorative, not an Inhaltsbild" signal #174's Viertel icon/
  banner pairs gave, so these portraits stay uncopied, consistent with that
  precedent.
- **Not written here**: `/wer/idee0.html` (`die-idee.mdx`, "Zur Entstehung
  der Idee der Wissensstadt") — the mapping table's own `excluded` status,
  the issue says so explicitly. `/wer/werist0.html` (`mitwirkende.mdx`) also
  stayed untouched here: its mapping target is `seite`/`wissensstadt/mitwirkende`, not an
  Aufsatz, and this issue scopes this batch to Aufsätze only — written
  instead as part of "Zentrum und Wer ist Xenia" below (issue #237).

## Aktualität der Quelltexte (issue #241)

Die Dateien unter `xeniapolis-source/` wurden am 2026-12-18 byte-identisch aus dem alten Repo kopiert. Stichprobe gegen die Live-Seiten auf xeniapolis.de, je drei Seiten je Gruppe, Wörter der Live-Seite ohne Treffer im Quelltext:

- Aufsätze (`aufstz05`, `aufstz21`, `aufstze5`), Medienspiegel (`meilen0`, `radio0`, `zeitun0`), CeBIT (`cebit1`, `cebit5`), MOSAIK (`msk02`, `msk14`, `inh0`): keine Abweichung im Text. Es fehlen nur Seitenrahmen (Navigation, Rubrik-Kopf) und die als einzelne Buchstaben gesetzten Initialen.
- Telepolis (`mr2`, `mr13`, `schwer6`) und Zentrum (`zenstart`): keine Abweichung im Text; es fehlt nur die Navigationsleiste.
- Themenstartseiten (`annstart`, `konstart`, `werstart`): **Abweichung.** Die Live-Seiten tragen deutlich mehr Fließtext als `annaeherung/index.mdx`, `kontexte/index.mdx` und `wertschoepfung/index.mdx`. Die alten Startseiten sind gekürzte oder neu geschriebene Übersichten, keine Abschrift. Die vollständigen Texte klärt #238.
- Abgleich der Themenstartseiten und Viertel-Steckbriefe mit den Live-Seiten (#243), am 2026-12-18 Wort für Wort gegen xeniapolis.de:
  - **Ergänzt**, Live-Text wortgetreu als `index.live.txt` neben der Kopie: `kon/konstart` (`kontexte/`), `pot/potstart` (`potenziale/`), `zuk/zukstart` (`zukunft/`), `ins/insstart` (`inszenierung/`), `ann/annstart` (`annaeherung/`), `wer/werstart` (`wertschoepfung/`).
  - **Identisch**: `mar/marstart` (`maerkte/idee-kontakt-begegnungen.mdx`), `fue/fuestart` (`fuehrung/index.mdx`, dort stehen zusätzlich die `[sic]`-Marker), `ann/viertel0`–`viertel9` (`annaeherung/die-stadtviertel-der-wissensstadt.mdx`). Prozeßansatz, Konsequenzen, Ausrüstung und die übrigen Abschnitte der Steckbriefe stehen in der Kopie; es fehlen nur die Navigationszeilen.
  - Die `.live.txt`-Datei braucht keine eigene Mapping-Zeile: Sie gilt als benannt, wenn die Zeile ihre `.mdx`-Datei nennt (`liveCompanion` in `scripts/xeniapolis-source-gate-rules.ts`). Der Quelltext-Abgleich liest Kopie und Live-Text zusammen, bis #238 die Lücken schließt.
  - Weggelassen: Navigationsleiste am Seitenende. Gesperrt gesetzte Überschriften und Initialen stehen als normales Wort. Tippfehler der Live-Seite tragen `[sic]`.
- `aufstz12` hat live nur Titel, Autor und den Hinweis "under construction"; die Kopie entspricht dem.
- `maerkte/kontakt-und-begegnung.mdx` des alten Repos hat keine Quellseite: Es beschreibt die nie gebauten Angebote, auf die `/baustelle.html` verwies. Es wird nicht kopiert und hat keine Zeile.

## Themenstartseiten und Viertel-Steckbriefe vervollständigt (issue #238)

Schließt die von #241/#243 offen gelassenen Lücken der 8 Viertel-Startseiten (`wissensstadt/stadt/annaeherung`, `wissensstadt/stadt/maerkte-kooperation`, `wissensstadt/stadt/kontexte`, `wissensstadt/stadt/inszenierung`, `wissensstadt/stadt/zukunft`, `wissensstadt/stadt/wertschoepfung`, `wissensstadt/stadt/potenziale`, `wissensstadt/stadt/fuehrung`) und der Stadt-Übersicht (`wissensstadt/stadt`, Quelle `/ann/viertel9.html`).

- **`wissensstadt/stadt` (Übersicht)**: Body war Platzhalter, jetzt die beiden Absätze aus `die-stadtviertel-der-wissensstadt.mdx`s "Die Stadtviertel der Wissensstadt im Überblick" (vor der ersten `##`-Zwischenüberschrift), `[sic]` auf `Wissenstätten` wie bereits bei `wissensstadt/stadt/zentrum` (#237) für denselben Tippfehler.
- **`wissensstadt/stadt/annaeherung`**: live-eigener Eröffnungssatz "Informationsgesellschaft ist mehr als Indurstriegesellschaft [sic] plus Informationstechnik!" ergänzt; `die-stadtviertel-der-wissensstadt.mdx`s Konzept-/Angebote-Sätze ("Prozeßmethodik …", "Ausrüstung und Equipment …") unter "## Ansatz" ergänzt, der `<include>`-Verweis der Kopie wird damit erstmals ausgeschrieben.
- **`wissensstadt/stadt/maerkte-kooperation`**: hatte gar keinen "## Ansatz"/"## Gestaltungsschwerpunkt"-Abschnitt (die eigene Startseiten-Kopie `idee-kontakt-begegnungen.mdx` kennt kein `<include>` dorthin, die Steckbrief-Zeile `/ann/viertel2.html` schon) — jetzt ergänzt mit Ansatz, den beiden "Konsequenzen"-Absätzen und der Perspektive, ohne den erfundenen `<include>`-Verweissatz der anderen 7 Seiten (den gibt es in dieser Kopie nicht).
- **`wissensstadt/stadt/kontexte`**: drei Absätze der Live-Einleitung ergänzt ("Diesem Thema …", "Zunächst ist der Weg …", "In Xenia …"); neuer Abschnitt "## Präsentation zum Thema" mit dem bereits vorhandenen `eine-welt-fuer-morgen.gif` (jetzt dorthin verschoben, wo es laut #173/#175 "eigentlich" hingehört) und dem Präsentations-Titelblock; die Kurzformel "Nichts bewirkt mehr als menschliche Begegnung! …" und ein neuer Abschnitt "## Zum Geleit" mit dem Vorwort-Fließtext; der fehlende zweite Konzept-Absatz ("Ziel ist nicht die Universalstadt …") unter "## Ansatz" ergänzt. **Abweichende Reihenfolge**: anders als bei den übrigen 6 Startseiten (eigener Live-Abschnitt nach "Ansatz"/"Gestaltungsschwerpunkt") stehen "Präsentation zum Thema" und "Zum Geleit" hier davor — das ist die Reihenfolge der Live-Seite selbst (`index.live.txt`), nicht geändert.
- **`wissensstadt/stadt/zukunft`**: fehlenden zweiten Konzept-Absatz ("Zu jedem Problemlösungsgeschäft …") unter "## Ansatz" ergänzt.
- **`wissensstadt/stadt/wertschoepfung`**: die beiden fehlenden Konzept-Absätze ("Gestaltungsaufgaben, die auch …", "Geschäfte: … Marktarenen: …") unter "## Ansatz" ergänzt.
- **`wissensstadt/stadt/potenziale`**: neuer Abschnitt "## Quellen und Literaturverzeichnis" mit dem Live-Absatz über die MOSAIK-Literatursammlung.
- **`wissensstadt/stadt/inszenierung`**, **`wissensstadt/stadt/fuehrung`**: bereits vollständig (Ansatz/Gestaltungsschwerpunkt deckten die Kopie schon ab) — kein Body-Änderung.
- **`steckbrief.imStadtzentrum`** ist auf allen 8 Vierteln entfernt (Schema: optional; #239): keine Quelle nennt es (keine Mapping-Zeile, auch nicht #173/#175 oder diese Ticket-Gruppe), und der scharfe Gate lässt kein Platzhalter-Feld in einem migrierten Ziel zu.
- **Nicht übernommen (Navigation und Verweise auf nie gefüllte Baustelle-Seiten, nicht in den Textkörper, Mapping-Zeilen tragen das als `unclear`)**: der "Weitere Stadtviertel"-Baustein (alle 7 betroffenen Kopien außer `mar`) mit seinem Einleitungssatz; `kon/konstart`s Live-"Gliederung" (Linkliste zu den 8 Leitthema-Kapiteln); `ins/insstart`s Live-Rubriken Medienspiegel/Präsentationen (Meilensteine, Zeitungsberichte, Fernsehen und Radio, Internet, CeBIT, Telepolis); `wer/werstart`s Live-Projektfragen ("Wie entstand Xenia?" u. a.); `pot/potstart`s Live-MOSAIK-Modulliste und "Inhaltverzeichnis"; `zuk/zukstart`s Live-Verweis auf "Das XENIA-System"/"Der Arbeitsprozeß" (laut der Kopie selbst nie gefüllte Baustelle-Seiten). Jede dieser Zeilen trägt jetzt eine eigene `unclear`-Begründung (`STARTSEITE_UNCLEAR` in `scripts/import-xeniapolis-mapping.ts`), damit der Quelltext-Abgleich sie unter "Ausnahmen" statt "Treffer" führt.
- **`ann/annstart`'s Spec-Konflikt**: die Live-Fassung trägt denselben großen "Was ist Xenia"/"Was bietet Xenia"-Textblock wie `/zen/zenstart.html` (dort bereits migriert, #237) nahezu wortgleich. Eine zweite Kopie auf `wissensstadt/stadt/annaeherung` würde den Inhalt nur duplizieren; nicht übernommen, in der Mapping-Zeile als `unclear` benannt. Nur der eine, auf dieser Seite einmalige Eröffnungssatz wurde übernommen (oben).
- **`mar/marstart`'s Satztrenner-Artefakt**: die ergänzte Perspektive-Zeile trägt im Quelltext kein eigenes Satzzeichen und verschmilzt mit der folgenden Linkliste "Kontakte und Begegnung" zu einem Lauftext-Satz, den der naive Satztrenner nicht wortgleich wiederfindet — als `unclear` benannt, die Wörter selbst stehen unverändert im Zieltext.
- **`wissensstadt/stadt/wertschoepfung`'s Satztrenner-Artefakt** (dieselbe Quelle wie die Steckbrief-Zeile `/ann/viertel6.html`): "Transfergeschäft" und das folgende "Marktarenen:" tragen im Quelltext kein Satzzeichen dazwischen und verschmelzen im naiven Satztrenner zu einem Lauftext-Satz, den der Quelltext so nicht noch einmal bildet — wie bei `mar/marstart` als `unclear` benannt (`WER_STECKBRIEF_MERGE_UNCLEAR` in `scripts/import-xeniapolis-mapping.ts`), die Wörter selbst stehen unverändert im Zieltext.
- **Verify**: `pnpm check && pnpm build && pnpm links:check`; `pnpm xeniapolis:check` meldet für die ganze Gruppe 0 Treffer (nur noch Ausnahmen).

## Aufsätze A (issue #231)

Geschrieben: die 12 Aufsätze `wissensstadt/bibliothek/aufsaetze/staedte-erleben-und-wissen-gewinnen`,
`…/impressionen-zum-leitbild-staedte-des-wissens-als-staetten-der-begegnung`,
`…/ueber-datenautobahnen-spricht-man-nicht-man-benutzt-sie`,
`…/wandel-der-innovationskultur-mit-der-stadt-des-wissens-als-staette-der-begegnung`,
`…/staedte-des-wissens-metropolen-der-informationsgesellschaft`,
`…/zukunft-und-kulturelles-gedaechtnis-staedte-des-wissens-als-staetten-der-begegnung`,
`…/der-grosse-basar`, `…/die-stadt-des-wissens-als-staette-der-begegnung`,
`…/die-wiederbelebung-der-polis-mit-den-staedten-des-wissens-als-staetten-der-begegnung`,
`…/die-polis-als-leitbild-fuer-den-wandel-der-innovationskultur`,
`…/technologiemanagement-in-der-informationsindustrie` and
`…/wieviel-umweltschutz-braucht-die-wirtschaft` (`/ins/aufstz01`–`06`, `08`–`11`, `13`, `14`),
plus the Dossier `wissensstadt/bibliothek/dossiers/praesentationen` (`/ins/aufstz0`, the
Veröffentlichungsübersicht).

- **Body (the 12 Aufsätze)**: each sourced verbatim from its own
  `xeniapolis-source/archiv/aufsaetze/*.mdx` file (mapping table), `viertelId:
wissensstadt/stadt/inszenierung`. None of the twelve carries an image, a nav-chrome link
  line or a `[sic]` marker in this source folder, so no line was dropped or
  flagged beyond the copy itself.
- **`aufstz07`**: no mapping row and no source file under
  `xeniapolis-source/archiv/aufsaetze/` or in `xeniapolis-source-map.json` —
  a gap in the old site's own numbering (`aufstz07`, `16` and `22` are all
  absent there), not a migration gap. Nothing to write.
- **`aufstz12`**: `#232`'s own page (`wissensstadt/bibliothek/aufsaetze/aufbruch-zum-kontinent-der-loesungen`),
  not written here.
- **`wissensstadt/bibliothek/dossiers/praesentationen`**: the mapping row's own `unclear`
  note says a Dossier lists entries without its own body text, and that the
  full texts of its cited works may neither be merged nor shortened into it —
  exactly the shape `dossierFrontmatterSchema`'s `inhalt` already has
  (`nummer`/`titel`/`typ`/`quelle`, no reference field at all, issue #190).
  Every one of the 27 works `aufstz0.html` lists (23 Veröffentlichungen, 4
  Unveröffentlichte Manuskripte) became one `inhalt` entry, `titel`/`quelle`
  verbatim from the source list, `typ` "Aufsatz" (22), "Dokument" (the
  zfe-aktuell Beilage, matching the same work's own `typ` on the
  `xenia-auf-der-cebit-95` Dossier) or "Manuskript" (the 4 unveröffentlichte).
  The body carries the source's own intro sentence and its "Anm."
  footnote about the (Volkmann …) codes' own duplicate assignment, both
  verbatim; `[sic]` kept on the two Manuskript entries the source already
  marks. **Not linked**: no `inhalt` entry and no body sentence links to a
  real page — the schema's own entries carry no reference field, no existing
  Dossier body links to one either, and most of the 27 works (15, 17-21,
  23-26, both unnumbered Aufsätze, `cities-of-knowledge`) aren't written yet,
  so a link would dangle. `#230`'s own "Dossier-Eintrag als eigene Seite"
  (`feat/230-dossier-eintrag-seite`, unmerged) would let a Dossier's entries
  resolve to real child pages instead — not used here, since it isn't on this
  branch and has no real content of its own yet either.
- **Missing fields**: none — `title`, `description` and `viertelId`
  (Aufsätze) or `title`, `description`, `typ`, `zeitraum`, `inhalt`
  (the Dossier) are all sourced. No document in this batch needed
  `draft: true`.
- **Bilder**: none — no `<Illu>`/`<Slide>`/`<img>` tag anywhere in this
  batch's source files.

## Aufsätze B (issue #232)

Written: 13 Aufsätze under `wissensstadt/bibliothek/aufsaetze`: `aufbruch-zum-kontinent-
der-loesungen` (`/ins/aufstz12`), `die-wiederbelebung-der-polis-unternehmen-
buerger-und-kommunen-im-gemeinsamen-diskurs` (`/ins/aufstz15`), `die-zukunft-
unternehmen` (`/ins/aufstz17`), `verantwortung-im-umgang-mit-technologie`
(`/ins/aufstz18`), `gefragt-sind-visionen-keine-ideologien` (`/ins/aufstz19`),
`vom-nutzen-der-zukunftsforschung` (`/ins/aufstz20`), `mehr-als-
informationsgesellschaft` (`/ins/aufstz21`), `die-gastgeschenke`
(`/ins/aufstz23`), `information-als-wertschoepfungs-gestaltungs-und-
operationsfaktor` (`/ins/aufstz25`), `chancen-denken-lernen`
(`/ins/aufstz26`), `der-strategische-abakus` (`/ins/aufstzb1`), `der-
informationsmarkt` (`/ins/aufstzb2`) and `cities-of-knowledge`
(`/ins/aufstze5`), all `viertelId: wissensstadt/stadt/inszenierung`. All 13 are new
entries in `wissensstadt/bibliothek/meta.json`, appended after the Aufsätze A batch.

- **Body**: each sourced verbatim from its own
  `xeniapolis-source/archiv/aufsaetze/*.mdx` file (mapping table). None of
  the 13 carries an image or an internal link in this source folder.
- **`aufstz12`, `aufstz20`, `aufstz21`**: all three source files hold only a
  short lead line, the author credit and "... under construction.", matching
  what #241's sample check found live for `aufstz12` and `aufstz21`
  (`xeniapolis-written-pages.md`, "Aktualität der Quelltexte") — not a gap,
  the stub itself is the page's complete, verified text.
- **`aufstz15` and `aufstz24` are duplicates**: byte-identical body (844
  lines each, confirmed by diff — same sentence count), only the frontmatter
  `title`/`description` differ: `aufstz15` is the published anthology
  version (Leitschuh-Fecht/Burmeister 1994), `aufstz24` its own unpublished
  manuscript. The Dossier `wissensstadt/bibliothek/dossiers/praesentationen` already
  lists both as separate works (Nr. 10 and 26, the same duplicate
  "(Volkmann 1994 e)" citation code its own Anm. documents) — but one
  word-for-word identical body is one Aufsatz, not two. `aufstz24`'s mapping
  row (`import-xeniapolis-mapping.ts`) targets `aufstz15`'s own page instead
  of writing a second copy, the same "link instead of duplicate" judgement
  call Telepolis '95 (#234) made for its own three repeated pages.
- **`cities-of-knowledge` is the English original of `aufstz05`**
  (`staedte-des-wissens-metropolen-der-informationsgesellschaft`, written by
  Aufsätze A): its own description already says so ("die deutsche Fassung
  steht unter 'Städte des Wissens'"), and `aufsatz.ts`'s `englischeFassungId`
  field (issue #190, ADR-0005) exists exactly for this pairing. Set on
  `staedte-des-wissens-metropolen-der-informationsgesellschaft`'s frontmatter
  (editing a page written by #231, not this batch's own), pointing at
  `wissensstadt/bibliothek/aufsaetze/cities-of-knowledge`.
- **`cities-of-knowledge` is in English**: `cspell.json`'s own "Content is
  German only" policy predates this Aufsatz; an `overrides` entry switches
  its dictionary to `en,de` (English prose, German frontmatter and
  bibliography) instead of exempting the whole file or silently rewriting
  it.
- **Missing fields**: none — `title`, `description` and `viertelId` are all
  sourced for every one of the 13. No document in this batch needed
  `draft: true`.
- **Bilder**: none — no `<Illu>`/`<Slide>`/`<img>` tag anywhere in this
  batch's source files.
- **cspell**: ~190 words added (`cspell.json`), the same "typos and
  old-style spelling the source carries without a `[sic]` mark of its own"
  rule CeBIT '95 (#235) already used — including words split by the source's
  own line-wrap hyphenation (e.g. `Computertech`/`nologien`) and by a
  bold-initial acronym spelled out in the running text (SATORI: `**S**tart,
**A**nalyse, **T**ranszendenz, **O**ptionen, **R**esultierende,
**I**nnovationen`), neither marked `[sic]` in the source.

## MOSAIK (issue #236)

Written: the 17 Mosaik-Bausteine's own body (replacing their scaffolded
Platzhalter), plus two new Seiten under `wissensstadt/bibliothek/`, `mosaik-register`
(source `/pot/inh0.html`) and `mosaik-literatur` (source `/pot/lit0.html`).
`import-xeniapolis-mapping.ts`'s MOSAIK rows (17 `mosaikBaustein` rows plus
`inh0`/`lit0`) move from `deferred` to `migrated`; `pnpm import:xeniapolis`
regenerated the committed mapping table and report, `pnpm xeniapolis:check`
regenerated both gate reports.

- **Body (the 17 Bausteine)**: each sourced verbatim from its own
  `xeniapolis-source/potenziale/mosaik/msk-NN.mdx` file (mapping table),
  `[sic]` markers kept (`msk-01`'s `komperative`, `msk-02`'s `Kondrtieff`,
  `msk-10`'s `weiterverwendbarte`, `msk-16`'s `XENARIO 54/96` and its closing
  motto, `msk-17`'s `handel` and `füe`). `msk-03`, `msk-05` and `msk-11`
  (Technologien, Lebensqualität, Gruppe) carry no `## Bausteinsammlung` at
  all in the source — each was, in the original, only a heading plus the old
  site's own `baustell.gif` under-construction icon — so their body is that
  one explanatory sentence, verbatim from the source file, not a scaffolded
  Platzhalter.
- **Frontmatter unchanged**: `title`, `description`, `abschnittIds` and
  `quelle` on all 17 were already set by the pre-existing scaffold (predating
  #170, `xeniapolis-gate-rules.ts`'s own comment) and the issue only asks for
  the body; none of the four needed a source-driven change.
- **`msk-02` → `kondratieff-zyklen`**: the mapping's own slug rule
  (`slugify(afterColon(title))` on "Kondratieff's Zyklen") computes
  `kondratieffs-zyklen`, one letter off the scaffold's actual folder,
  `kondratieff-zyklen`. Kept the existing folder (`MOSAIK_BAUSTEIN_SLUGS` in
  `import-xeniapolis-mapping.ts`), the same reasoning
  `KURZUEBERBLICK_STATION_SLUGS` already uses for `erste-annaeherung`'s own
  Stationen.
- **`wissensstadt/bibliothek/mosaik-register` body**: sourced verbatim from
  `potenziale/mosaik/register.mdx`. Its 28 entries are markdown links; the
  source's own hrefs are the pre-#170 staging paths
  (`/docs/xeniapolis/…`, the old `src/content/docs/xeniapolis/` tree), each
  resolved here to its real, current route (an Aufsatz/Dossier/Mosaik-
  Baustein's own `/wissensstadt/bibliothek/{slug}`, a Kapitel's own
  `/wissensstadt/stadt/{viertel}/kapitel-{n}`, …), confirmed against the committed mapping
  table and the actual built `out/` tree, `pnpm links:check` green. Two
  entries without a 1:1 new-tree target: `**stadtviertel:** Besuch in den
Stadtvierteln der Wissensstadt` (the source file this entry names,
  `annaeherung/die-stadtviertel-der-wissensstadt.mdx`, is the Steckbrief
  source for the Zentrum and all 8 Viertel, no single page of its own) now
  points at `/wissensstadt/stadt`, the Stadtplan-Hub that actually lists every Stadtviertel;
  `**partner:** Xenia-Partner im Netzwerk für Innovatoren` points at
  `/wissensstadt/chronik/erlangen-1997` (the mapping table's own `/fue/netzw0.html` row),
  not the similarly-named Thema `wissensstadt/themen/netzwerk-der-innovatoren` — a
  different document the register never names.
- **`wissensstadt/bibliothek/mosaik-literatur` body**: sourced verbatim from
  `potenziale/mosaik/literatur.mdx`, a plain Literaturverzeichnis with no
  links or images; `[sic]` markers kept (`Müchen`, `Farnkfurt`, `Archtektur`).
- **Nested `[sic]` inside a link's own label broke two shared helpers**: the
  Register's own `XENIA-System uznd [sic] Atelier für Innovatoren` link is
  the first body in the whole import to put a bracketed aside inside a link
  label. `stripMarkdown` (`xeniapolis-source-gate-rules.ts`) and `words()`
  (`xeniapolis-content.test.ts`) both stripped markdown links with
  `\[([^\]]*)\]\([^)]*\)`, which stops at the first `]` — the inner one — so
  neither function recognized this as one link; both left the raw markdown,
  href included, in the compared text, which doesn't match the source's
  text at that point (a different route now, same link). Fixed both patterns
  to allow one level of nested `[…]`, the general case, not a special case
  for this one page.
- **Missing fields**: none — all 17 Bausteine already had every required
  field; the two new Seiten need only `title`/`description`, both sourced.
- **Report false positive**: `msk-03`/`msk-05`/`msk-11`'s own verbatim
  sentence contains "Platzhaltersymbol" (the old site's own name for its
  `baustell.gif` icon) — a real word, not a scaffolded value, but
  `xeniapolis-gate-rules.ts`'s own `Platzhalter`-substring heuristic can't
  tell the difference, so `technologien`, `lebensqualitaet` and `gruppe`
  still list a Platzhalter field in `xeniapolis-completion-report.md`. Not a
  migration gap.
- **Bilder**: none — no `<Illu>`/`<Slide>`/`<img>` tag anywhere in the 19
  source files of this batch.

## Medienspiegel: Zeitungsartikel im Dossier „Xenia im Spiegel der Presse“ (issue #233)

26 Dossier-Einträge unter `wissensstadt/bibliothek/dossiers/xenia-im-spiegel-der-presse/`, in der Reihenfolge der Quelle: `meilen0` (Meilensteine), `zeitun0` (Übersicht der Zeitungen) und 22 Zeitungsartikel `zeitun01`–`zeitun25` (`zeitun07a` statt `zeitun07`, `zeitun14`/`16`/`17` sind nie eigene Seiten gewesen), dann `radio0` (Radio und Fernsehen) und `web0` (Internet) — die Reihenfolge, in der `medienspiegel.mdx` seine eigenen vier Abschnitte selbst anordnet, die Zeitungsartikel darin aufsteigend nach ihrer alten Nummer. Ersetzt die 5 erfundenen `presseNN`-Gerüst-Einträge des Dossiers (#230) vollständig; auch die beiden Platzhalter `zeitun09`/`zeitun11`, die #230 versehentlich unter dem Dossier „Xenia auf der CeBIT ’95“ angelegt hatte, sind von dort entfernt und hier neu geschrieben — die Mapping-Tabelle zielt für beide eindeutig auf dieses Dossier, nicht auf CeBIT.

- **Body**: jeder Zeitungsartikel wortgetreu aus seiner eigenen Datei unter `xeniapolis-source/archiv/zeitungen/`; `meilen0`/`zeitun0`/`radio0`/`web0` je ein eigener Abschnitt derselben Datei `xeniapolis-source/archiv/medienspiegel.mdx` (als `unclear` in der Mapping-Tabelle geführt: eine Datei, vier Ziel-Dokumente, die Aufteilung ändert den Text nicht). `zeitun0`s eigene Linkliste bleibt wortgetreu einschließlich Reihenfolge und `[sic]`-Marken; nur die Linkziele sind auf die neuen, internen Dossier-Eintrag-Seiten umgeschrieben (zeigten vorher auf den alten, hier nicht existierenden Pfad `/docs/xeniapolis/archiv/zeitungen/…`). Die drei unverlinkten Nennungen in derselben Liste (Von Pierer/DIE WELT, „Dialog intern“, Siemens-Zeitschrift-Interview) bleiben unverlinkter Text, wie im Original. `web0`s externe Links (alte, heute tote `http://…`-Adressen Dritter) bleiben unverändert; „interne Links lösen auf“ bindet nur eigene Seiten.
- **Zwei widersprüchliche Schreibweisen, je ihrer eigenen Quelle treu**: `zeitun02`s eigene Datei schreibt den Titel „Das letzte Experiment“ (korrekt), `zeitun0`s Linkliste nennt dieselbe Seite „Das letze [sic] Experiment“ (Tippfehler, bereits mit `[sic]` markiert) — beide Textstellen stehen wortgetreu zu ihrer je eigenen Quelldatei, nicht aufeinander abgeglichen. Ebenso `zeitun21` (eigene Datei: „Mit Blauklötzen aus der Krise“) gegen `zeitun0`s Liste („Mit Bauklötzen aus der Krise“) und `zeitun24` (eigene Datei: 1.11.1996) gegen `zeitun0`s Liste (11.11.96) — keine der vier Fundstellen trägt ein `[sic]`, also wird keine „korrigiert“.
- **Missing fields**: none — `title`, `description`, `typ` sind gesetzt; `quelle` (die alte URL) und `minuten` (Lesezeit, aus der Wortzahl) sind optional und bei allen 26 gesetzt.
- **Bilder**: 4 der 22 Zeitungsartikel (`zeitun11`, `zeitun15`, `zeitun18` mit zwei, `zeitun21`) binden in ihrer Quelldatei ein eigenes, einmaliges `<Illu slug="…">`-Inhaltsbild ein (Presse-/Modellfotos, kein Viertel-/Zentrum-/Rundgang-Navigationssymbol) — nach der allgemeinen Bilder-Regel (oben, "Bilder-Richtlinie") sind das echte Inhaltsbilder, zu kopieren wie jedes andere Body-Bild. `zeitun11` (`illustration-aufbruch-zum-kontinent-der-loesungen`) und `zeitun15` (`illustration-ateliers-fuer-innovatoren`) reuse a registry slug this repo already migrated for a Rundgang-Station (`wissensstadt/rundgaenge/erste-annaeherung/aufbruch-zum-kontinent-der-loesungen`, `wissensstadt/rundgaenge/erste-annaeherung/ateliers-fuer-innovatoren`, #177) — their already-committed PNGs are copied again here under each new document's own name (`zeitun11.png`, `zeitun15.png`), same precedent as the double copy of `illustration-xenia-im-netzwerk-der-wissensstaedte` in #177, alt text taken verbatim from the existing copy ("Aufbruch zum Kontinent der Lösungen", "Ateliers für Innovatoren"). `zeitun18`'s two images (`presse-spiegel-20-1996-modell`, `presse-spiegel-20-1996-atelier`) and `zeitun21`'s one (`presse-muenchner-merkur-volkmann-modell`) use their own registry slugs that aren't migrated anywhere else in this repo; anders als der Text (#241, byte-identisch in dieses Repo kopiert) liegen weder die alte Illustrations-Registry (`src/data/illus.json`) noch ihre Bilddateien in dieser Sandbox vor für diese drei Bilder; auch die Komponente `@/components/illus`, die die Quelldatei importiert, existiert in diesem Repo nicht. Tag und Import-Zeile sind darum für `zeitun18`/`zeitun21` ersatzlos entfernt, nicht geraten; deren Mapping-Zeilen tragen das als `unclear`. Keine der 26 Seiten hat dadurch eine fehlende oder Platzhalter-Alt-Text-Lücke: `zeitun11`/`zeitun15` haben ihr Inhaltsbild, die übrigen binden keines ein (dieselbe "null Inhaltsbilder ist ein gültiges Ergebnis"-Lage wie bei den Viertel-Startseiten in #173/#175, hier aber aus einem Sandbox-Ressourcen-Grund statt aus fehlendem Quellbild).
- **Reihenfolge**: `wissensstadt/bibliothek/dossiers/xenia-im-spiegel-der-presse/meta.json` legt die 26 fest (ohne die Datei würde die alphabetische Lese-Reihenfolge `meilen0`, `radio0`, `web0`, `zeitun0…` ergeben, nicht die Quellenreihenfolge).
- **Spec conflict**: `content-layer.md`s "Derived, never written" gilt für Frontmatter-Felder, Menu-Labels und Komponenten (Zahlen, URLs, Zählwerte), nicht für wortgetreuen Body-Fließtext; es gibt in der Komponenten-Registry (`src/mdx-components.tsx`) keine Graph-fähige Link-Komponente für interne Querverweise in Prosa, nur `ViertelTeaser` und die Bild-Auflösung. `zeitun0`s 22 umgeschriebene Linkziele (oben) sind darum literale `/wissensstadt/bibliothek/xenia-im-spiegel-der-presse/<Position>`-Pfade, nicht graph-abgeleitet — bei einer künftigen Umordnung von `meta.json` würde keiner dieser Links brechen (jede Zahl 1–26 bleibt gültig), aber einzelne könnten auf den falschen Artikel zeigen, ungeprüft von Lint/Test/`links:check`. Eine eigene Link-Komponente dafür zu bauen, geht über den Auftrag von #233 (reine Inhaltsübernahme) hinaus; nicht gebaut.
- **Dossier-Text**: `index.mdx`s eigener Absatz nannte „ein Interview mit der Projektleitung“ (das erfundene `presse05`-Gerüst) und ist auf die reale Zusammensetzung angepasst; `zeitraum` von `1991–1996` auf `1991–1997` erweitert (die `web0`-Quelle nennt eine Internet-Veranstaltung vom Juni 1997).

## Zentrum und Wer ist Xenia (issue #237)

The Zentrum's own `steckbrief` field (source `/ann/viertel0.html`), see the
"wissensstadt/stadt/zentrum" section above, and `src/content/wissensstadt/mitwirkende/index.mdx`'s
body (source `/wer/werist0.html`).

- **Body**: `wissensstadt/mitwirkende/index.mdx`'s body is now the source's own opening
  paragraph (Helmut Volkmann's one-man start, the Werkstudenten, Frau
  Freytag-Schönwalde's documentation work, Thomas Lauxmann joining since
  summer 1995) and its closing sentence about Freunde und Förderer in der
  Siemens-Abteilung, both verbatim, `[sic]` kept (`gewesem`). The source's own
  "## Mitwirkende" and "## Partner" link lists in between are not
  transcribed: every list line is nothing but a markdown link to an old
  `/docs/xeniapolis/wertschoepfung/…` path, which the source-text gate's own
  navigation-line rule already treats as chrome, not a sentence — the real
  list the Mitwirkende Seite shows is generated from the Personen documents
  instead (`mitwirkende-detail.tsx`, issue #221), never duplicated by hand.
- **Not rendered**: the Mitwirkende Seite's own layout
  (`src/app/[[...slug]]/page.tsx`) is one of the dedicated-layout Seiten that
  never renders its MDX body (`MitwirkendeDetail` shows only `intro` and the
  generated Personen list) — the same "written, not rendered" situation the
  Zentrum's new `steckbrief` field is in, not a gap specific to this page.
- **Content model**: `zentrumSteckbriefSchema` (`src/lib/content/schemas.ts`)
  — the same three fields a Viertel's Steckbrief has, minus
  `imStadtzentrum`. Optional on `zentrumFrontmatterSchema`, since the schema
  can't tell the one real Zentrum document from the many fixture Zentrum
  documents other components' tests load alongside their own content.
- **Missing fields**: none for either target.
- **Bilder**: none on either source page — `/ann/viertel0.html`'s only asset
  is the Zentrum's own nav icon (`icon-zentrum`, already covered by the
  Illustration registry, the same exemption every other Viertel/Zentrum nav
  icon in #173/#175 gets); `/wer/werist0.html` carries no image at all.

## Telepolis '95: 57 Dossier-Einträge (issue #234)

57 Dossier-Einträge under `wissensstadt/bibliothek/dossiers/xenia-in-telepolis-95/`, every
`telepol/*.htm` page the mapping table's own `TELEPOLIS_SLUGS` names, slugs
already scaffolded by issue #230, plus the Dossier's own `index.mdx` body
(source `/ins/telepol0.html`). Replaces the 5 invented `telep01`–`telep05`
Gerüst-Einträge #230 scaffolded before the real source pages were known.

- **Body**: each of the 57 sourced verbatim from its own file under
  `xeniapolis-source/archiv/telepolis/` (mapping table), `[sic]` markers kept.
  Three source pages — `leitbild.htm`, `skizze.htm`, `netzwerk.htm` — are not
  written here: their text is the same as the same-named Station of the
  Rundgang "Erste Annäherung" (`aufbruch-zum-kontinent-der-loesungen`,
  `kondratieffs-zyklen`, `netzwerk-der-wissensstaedte`, #177) — differing only
  in `[sic]` marks, footnote numbers and "XENIA" capitalization already
  cleaned up when #177 wrote that Station, confirmed by reading both texts
  side by side rather than sentence-for-sentence identity; their mapping rows
  point at that Station instead of a fourth copy (`TELEPOLIS_LINKED`).
- **The Dossier's own body**: `/ins/telepol0.html`'s own transcribed source
  file reads as the old repo's own migration note about its archive
  (Rechtschreib-/`[sic]`-Konvention, nicht übernommene Seiten, fehlende
  Bilder) — not 1996 Xenia prose, the same "not carried over" category
  #175/#233's own self-referential migration notes are in. The Dossier's
  `index.mdx` states the same facts in its own words instead of transcribing
  it; `xeniapolis-content.test.ts`'s own word-order check excludes this
  target for the same reason `wissensstadt/chronik/erlangen-1997`/`wissensstadt/mitwirkende` already
  are.
- **Missing fields**: none — `title`, `typ`, `quelle`, `minuten` are sourced
  or freely authored (not verbatim-bound) for all 57.
- **Bilder**: two pages reuse an already-migrated registry asset as a plain
  body image, the same "copy again under the new name" precedent as #177/
  #233 — `atelier-fuer-innovatoren` (`illustration-ateliers-fuer-innovatoren`,
  the Rundgang Station's own PNG) and `referentielle-strukturierungen`
  (`kondratieffs-zyklen`, the Rundgang Station's own SVG). Every other
  `<Illu>`/`<Slide>` tag names a telepolis-only registry slug; as with
  #233's `zeitun18`/`zeitun21`, neither the old illustration registry nor its
  binary assets are mounted in this sandbox, so those 37 pages' tag and
  import line are dropped without a substitute image, each row's `unclear`
  (`TELEPOLIS_ILLU_DROPPED`) absorbing the resulting source-gate gap. Four
  pages (`1.htm`, `2.htm`, `mr3.htm`, `mr12.htm`) instead carry their own
  "Bild … ist auf xeniapolis.de nicht abrufbar" note in the source — old-repo
  self-reference, not Xenia prose, dropped the same way the Dossier's own
  body drops its migration commentary (`TELEPOLIS_BILD_FEHLT`); the Dossier's
  `index.mdx` already names all four missing assets
  (`wissenbi/bild01.gif`, `wissenbi/bild02.gif`, `mrbilder/alt.gif`,
  `mrbilder/bartels.gif`). No page in this batch has a missing-alt-text gap:
  every embedded image carries real alt text, every dropped one carries none
  to begin with. One page, `koo.htm`, carries a second self-referential
  sentence of its own, beyond its dropped `<Illu>` tag — the source notes
  that it shows the same image as the Stadtviertel der Kontexte page, again
  the old site's own migration commentary, not 1996 Xenia prose, dropped the
  same way; its row's `unclear` combines both explanations
  (`TELEPOLIS_KOOPERATION_UNCLEAR`).
- **`atelier-fuer-innovatoren`'s own source file carries a byte-corrupted
  quotation mark**: a pair of C1 control bytes (U+0084/U+0093, confirmed with
  `od -c`) sit around "Wissensarchitekturen" — mojibake from the old site's
  own Windows-1252 quotation marks, not characters the Verbatim-Regel can
  preserve. The written page keeps the plain word, no quotes; excluded from
  `xeniapolis-content.test.ts`'s own word-order check (`WORD_ORDER_EXEMPT`),
  since that check has no decoration rule for control characters.
- **cspell**: the `quelle` field reuses the old URL's path basename, the
  same convention `xeniapolis-im-spiegel-der-presse`/MOSAIK already use
  (`cspell.json`'s own "cebit"/"telep"/"zeitun" comment) — the first group
  whose basenames are letters-only old-site abbreviations rather than
  digit-bearing slugs, so each one (`innovato`, `schwerpu`, `xeniaueb`,
  `xenia`, `wissensa`, `wissenss`, `publikat`, `kulturen`, `atelier`, `buch`)
  needed its own dictionary entry.

## CeBIT '95: 5 Dossier-Einträge (issue #235)

5 Dossier-Einträge under `wissensstadt/bibliothek/dossiers/xenia-auf-der-cebit-95/`, one
per `/ins/cebit0.html`–`/ins/cebit5.html` except `cebit4` (excluded, see below): `cebit0` (Überblick), `cebit1`
(Die Ausstellung), `cebit2` (Impressionen von der Messe), `cebit3` (Stimmen
zu Xenia), `cebit5` (Rückblick
auf die Ausstellung). Replaces the 5 invented `cebitN` Gerüst-Einträge #230
scaffolded (`cebit0`, `cebit1`, `cebit2`, `cebit4`, `cebit5`); `cebit3` never
had one, so this is the first row to name it. `CEBIT_SLUGS` in
`import-xeniapolis-mapping.ts` names the five source pages.

- **Body**: each sourced verbatim from its own file under
  `xeniapolis-source/archiv/cebit/` (`cebit0` from `cebit-95.mdx` itself),
  `[sic]` markers kept (`cebit0`'s `symboliiserte`, `Atmosphähre`; `cebit5`'s
  table, `verfübar`, `immatrielle`, two year ranges).
- **`cebit0`'s own two link lists**: `/ins/cebit0.html` closes with two
  Linklisten (Überschrift + Markdown-Link + Kurzbeschreibung je Zeile) to
  the other five pages of this group — reine Navigation to sibling pages,
  the same "Weitere Stadtviertel" nav-chrome pattern dropped for the Viertel
  startpages in #173/#175, not carried into the body.
- **`cebit2`'s two dropped captions**: `/ins/cebit2.html` notes twice, in
  italics, that a particular photo "ist in der Quelle nicht mehr abrufbar" —
  an old-repo migration note about its own archive, not 1996 Xenia prose,
  the same category as Telepolis's own `TELEPOLIS_BILD_FEHLT` notes (#234),
  dropped the same way.
- **`cebit4` is excluded** (issue #246): `/ins/cebit4.html` ("Das Goldene
  Buch der Stadt Xenia") is, in the source, nothing but seven `<Illu>` images
  with no text of its own. The Bilder-Richtlinie drops them, so the Eintrag
  showed an empty page; its folder is removed and the mapping row is
  `excluded` with that reason. Write it again once the images are migrated.
- **Missing fields**: none — `title`, `typ`, `quelle` are sourced or freely
  authored (not verbatim-bound) for all five; `minuten` is set for each.
- **Bilder**: every one of the six source pages binds its own Inhaltsbild(er) via
  `<Illu>`; none of their `cebit95-*` registry slugs is migrated anywhere
  else in this repo, and (the same sandbox limitation as Telepolis's
  `TELEPOLIS_ILLU_DROPPED` and Medienspiegel's `ZEITUNGEN_ILLU_DROPPED`,
  #233/#234) neither the old illustration registry nor its binary assets are
  mounted here — import line and every tag dropped without a substitute,
  `CEBIT_ILLU_UNCLEAR` absorbing the resulting source-gate gap on all six
  rows. No page has a missing-alt-text gap: no image is embedded anywhere in
  this batch, dropped or otherwise.
- **cspell**: this group's body text (verbatim, PRODUCT.md) carries several
  typos and old-style spellings without a `[sic]` mark of their own — not
  corrected, added to `cspell.json`'s dictionary instead, the same
  "preserve, don't invent `[sic]`, add to the dictionary instead" choice
  Telepolis's `authorisierte`/`Guangzhon` already made (#234).

## Gestrichene Abschnitte und doppelte Bilder geprüft (issue #211)

Follow-up from the #170 epic review (PR #208), filed against `wissensstadt/stadt/inszenierung`,
`wissensstadt/stadt/zukunft` (#173/#175) and the duplicate `kondratieffs-zyklen.svg`/
`aufbruch-zum-kontinent-der-loesungen.png`/`netzwerk-der-wissensstaedte.png`
images #176/#177 already carried at that point. No body text or image changed
on this branch; this section records the confirmation.

- **Gestrichene Abschnitte gegen die Quelle geprüft**: both sections #175
  dropped as old-repo migration notes — `wissensstadt/stadt/inszenierung`'s second
  "Präsentationen und Medienspiegel" paragraph (the `ins/insstart.html`-named
  note about content "in `xeniapolis/archiv/` migriert") and `wissensstadt/stadt/zukunft`'s
  former "Nicht migrierte Unterseiten" heading (the `zuk/zukstart.html`-named
  note about two `baustelle.html` links) — are confirmed against
  `xeniapolis-source/{inszenierung,zukunft}/index.live.txt` (#241/#243, not
  yet captured when #175 made that call): neither dropped sentence appears in
  the live text at all, and the live text's own extra rubrics (Medienspiegel/
  Präsentationen teasers; the "Das XENIA-System"/"Der Arbeitsprozeß" teasers)
  are themselves navigation, not body prose (#238's own "Nicht übernommen"
  list). Both pages' `/ins/insstart.html`/`/zuk/zukstart.html` mapping rows
  now name every excluded sentence verbatim (`NOT_CARRIED` in
  `import-xeniapolis-mapping.ts`, issue #245), and `pnpm xeniapolis:check`'s
  source-text gate reports both as `Ausnahme`, not `Treffer` — 0 Treffer
  overall.
- **Doppelte Bilder bleiben je Dokument eine eigene Kopie**: at the time of
  #211, three images were each a byte-identical duplicate under two
  filenames — the old site's own asset reused across an unrelated Leitthema
  Abschnitt (#176) and Rundgang Station (#177), or across two Rundgang
  documents (#177): `kondratieffs-zyklen.svg`/`kondratieff-zyklen-analyse-
und-projektion.svg`, the two `aufbruch-zum-kontinent-der-loesungen.png`
  (Rundgang and Leitthema Abschnitt), and `besuch-in-der-umgebung.png`/
  `netzwerk-der-wissensstaedte.png`. A literal merge (one physical file, the
  other document's `![alt](…)` reaching across into its folder) was tried and
  reverted: it contradicts the "same image, two documents" convention this
  import had already settled three times by the time #211 was reviewed —
  copy the image again under the new document's own name rather than
  cross-reference another document's folder, explicitly to avoid one
  document's content breaking another's image (`xeniapolis-written-pages.md`,
  #177 above: "same precedent as the double copy…"; #233/#234 repeat it).
  That precedent is also what `content-layer.md`'s "Bodies" rule states as
  the general case ("Images sit next to their MDX file… because content
  can't know its page URL"). These three pairs are the same situation
  #177/#233/#234 already decided, just not yet carrying their own explanatory
  note at the Rundgang-Station end; both documents in each pair keep their
  own physical copy, unchanged, consistent with that precedent. **Spec
  conflict**: #211's own text says to merge ("Zusammenführen") the duplicate;
  built here as "confirmed intentional, keep both copies" instead, since the
  codebase's own repeated precedent for this exact situation argues against
  introducing the one cross-folder-reference case the rest of the import
  doesn't have — confirm whether a future issue should instead extend the
  Illustration registry (`src/components/ui/illustration.tsx`) to cover
  reused Inhaltsbilder generally, which would let every one of these pairs
  (including #233's/#234's) resolve to one file without either doubling the
  binary or coupling two content folders.
- **Verify**: `pnpm check && pnpm build && pnpm links:check` all green.

## Platzhalter-Bodies aus bereits migrierten Quellen (Nacharbeit zu #170)

Vier Seiten behielten ihren Platzhalter-Body, obwohl die Quelle schon im Repo liegt: das Mapping führt je Quelle nur ein Ziel. Die Texte stehen jetzt zusätzlich hier, wörtlich und mit der Rechtschreibung der Vorlage. Die Mapping-Zeilen bleiben unverändert.

- **`wissensstadt/chronik/cebit-95`**: die drei Absätze aus `archiv/cebit-95.mdx` (`/ins/cebit0.html`), ohne die beiden Linklisten, `[sic]` wie in der Quelle. Derselbe Text steht im Dossier-Eintrag `cebit0`. `originalUrl` ergänzt.
- **`wissensstadt/chronik/telepolis-95`**: der erste Satz aus `archiv/telepolis/index.mdx` (`/ins/telepol0.html`). Der Rest der Quelldatei ist die Migrationsnotiz des alten Repos und bleibt draußen (siehe Dossier #234). `originalUrl` ergänzt.
- **`wissensstadt/rundgaenge`**: die drei Einleitungsabsätze des Abschnitts „Stadtrundgänge durch Xenia" aus `annaeherung/index.live.txt` (`/ann/annstart.html`), `[sic]` bei „Stadtvietel" und „Wissenstätten" (wie bei `wissensstadt/stadt/zentrum`, #237). Die vier Teaser darunter sind Navigation und entfallen, die Seite listet die Rundgänge selbst.
- **`wissensstadt/rundgaenge/erste-annaeherung`**: der Teaser-Satz derselben Seite zu `/ann/kurzueb1.html`. Die Quelle kennt für diesen Rundgang keine eigene Übersichtsseite.
- **`wissensstadt/themen/eine-welt-fuer-morgen`**: Body, `leitsatz` und `zitat` aus `/kon/konstart.html` (`kontexte/index.live.txt`, Abschnitt „XENIA-Thema: Eine Welt für morgen"; derselbe Text steht auf `wissensstadt/stadt/kontexte`). `leitsatz` ist die erste Zeile des Abschnitts. `zitat.text` ist das Motto „Nichts bewirkt mehr als menschliche Begegnung!" der Kontexte-Startseite. Die Quelle nennt keinen Urheber, `zitat.quelle` benennt darum die Seite. Maintainer-Entscheidung.
- **`wissensstadt/themen/netzwerk-der-innovatoren`**: Body die fünf Absätze des Abschnitts „Netzwerk der Innovatoren" aus `/fue/fuestart.html` (ohne den Verweissatz „Mehr dazu …"), `leitsatz` die Unterzeile der Seite. Derselbe Text steht auf `wissensstadt/stadt/fuehrung`. Dass die Unterzeile der Leitsatz des Themas ist, ist eine Lesart (Maintainer-Entscheidung).
- **`wissensstadt/themen/futursysteme`**: `leitsatz` ist der Satz, den die Quelle selbst „Leitgedanke" nennt. Body: die zwei Absätze ab „Zukunftsaufgaben …" und der Abschnitt „Das Futursystem Xenia" aus `/zuk/zukstart.html` (ohne den Satz zum XENIA-System). Derselbe Text steht auf `wissensstadt/stadt/zukunft`.
- **`wissensstadt/rundgaenge/besuch-im-zentrum/am-zentrum`**: `<Lead>` ist der erste Absatz des Stadtführer-Textes „Ein Besuch im Zentrum der Wissensstadt" (`/ann/besuch9.html`), das Zitat der Schluss „Wir beenden unseren kleinen Rundgang …". Der volle Text steht weiterhin im Rundgang.
- **`wissensstadt` (Startseite)**: Platzhalter-Satz entfernt, Body bleibt leer. Die alte Seite hat keinen Startseiten-Text (Mapping: `chrome`). Das Startbild `startbild.svg` ist ein graues Rechteck und trägt weiter einen Platzhalter-Alt-Text, bis ein echtes Bild vorliegt.

## Scaffold-Seiten ohne Quelle entfernt (Nacharbeit zu #170)

Vier Seiten stammen aus dem Gerüst vor dem Import, hatten keine Mapping-Zeile und keine Entsprechung auf xeniapolis.de (geprüft gegen die Frame-Seiten, `/ins/aufstz0.html`, `/pot/inh0.html` und die Wayback-CDX-Liste). Sie sind entfernt, ihre Verweise ebenso (Maintainer-Entscheidung). Die älteren Abschnitte oben nennen sie noch als damaligen Stand.

- `wissensstadt/bibliothek/aufsaetze/raeume-und-bedeutung` und `wissensstadt/bibliothek/aufsaetze/wege-durch-die-stadt`: kein alter Aufsatz trägt diesen Titel. Verweise aus `bibliothekIds` der Startseite, `wissensstadt/bibliothek/meta.json` und `weiterfuehrendIds` von `wissensstadt/themen/futursysteme` entfernt.
- `wissensstadt/bibliothek/mosaik-bausteine/sammlung-baustein`: das Original hat 17 Mosaik-Bausteine (`/pot/msk01.html` bis `msk17.html`), `msk18.html` liefert 404. Aus beiden `meta.json` entfernt.
- `wissensstadt/chronik/gruendung-der-wissensstadt`: keine Quelle, `jahr: 1920` ohne Beleg.

**Erledigt (Maintainer-Entscheidung).** Die letzten drei Platzhalter sind entschieden und kein offener Punkt mehr:

- `wissensstadt/bibliothek`: der Platzhalter-Body bleibt. Die Übersicht hat keine Entsprechung auf der alten Seite, und ein leerer Body bricht den Build (`Invalid reference` beim Prerender von `/wissensstadt/bibliothek`).
- `wissensstadt/rundgaenge/besuch-in-der-umgebung/die-umgebung-der-wissensstadt`: bleibt `draft` ohne Body. Die alte Seite kennt nur die Überblicksseite `/ann/umgeb1.html`, die im Rundgang steht, und ein Rundgang braucht mindestens eine Station (`station-order`).
- `wissensstadt` (Startseite): Alt-Text von `startbild.svg` ist „Xeniapolis - Städte des Wissens als Stätten der Begegnung".

`pnpm xeniapolis:check` listet `wissensstadt/bibliothek` und die Station weiter unter „Pages with missing content", der Bericht ist nur informativ.
