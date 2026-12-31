---
type: reference
title: Kartei design system
description: The decisions of the Kartei style that neither Figma nor the token files carry — colour roles and their tokens, type roles, breakpoints, layout and elevation rules, illustration rules, component behaviour, and the open deviations in the Figma screens.
tags:
  [design, design-system, design-tokens, kartei, figma, colors, typography, layout, illustrations]
status: stable
last_reviewed: 2026-12-31
authoritative: true
---

# Kartei design system

This doc holds only what Figma and the code don't say: which colour does which job, which face sets which text, where a layout switches, and what the screens deliberately avoid. The only numbers here are rule thresholds (a minimum text size, a maximum column width, a contrast ratio); every other value lives in one of these sources and is not repeated:

| What                                                      | Source                                                                                                                                  |
| --------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| Colour, radius and shadow values                          | Kartei mode of the `Style` collection in the Figma file `ms4MqN4CJhsLTMTKqTSC8p`; in code `src/lib/styles/variables-kartei.css`         |
| Utility mapping and radius scale                          | `src/lib/styles/theme.css` ([Theme system](./theme-system.md))                                                                          |
| Font families and weights                                 | Figma `font/family/*`; in code `src/lib/styles/fonts/kartei.ts` ([Font system](./font-system.md))                                       |
| Sizes, spacing and measurements of screens and components | The Figma screens (pages 1–7) and the Components page. Measure there with the Figma MCP; a ticket spec quotes the node ID, not this doc |

## Overview

### Creative North Star: "Die Kartei im Lesesaal"

The Städte des Wissens are the Xenia research archive of 1996, reopened today. The design is stone-grey archive paper with index cards on it, graphite type, and one ink colour taken from the Siemens research labs: petrol. A second colour, coral, appears in a single role: the mark that says "Sie sind hier". The Stadtplan is still a real grid of districts set around a petrol centre. Every Viertel has a small line-drawn building on a pale petrol disc. A Rundgang is a row of those buildings you step along. The paper is warm, quiet and exact: hairline rules, precise mono labels, big serif numerals for years and sequences.

The map is the frame and the original Xenia text is the destination. Headings, large numerals and the source texts are set in book serifs. Interface words are set in a plain grotesque. Labels, counts and measurements are set in a monospace, like the stamps and shelf marks on archive cards. Density is low: generous margins, one main thing per view, and navigation that points the way without competing with the text.

The system is the shadcn/ui kit in its "Kartei" style mode, with Light and Dark themes, extended with the Xenia components (Viertel-Kachel, Rundgang-Karte, Thema-Karte, Weg components and the illustration set). Kartei is the default style of the Figma file: every page carries the Kartei mode of the `Style` collection. "Atelier" and "Xeniapolis" remain as alternative modes; in code they stay as tweakcn files in `design/`.

**Key Characteristics:**

- Warm stone-grey archive paper, graphite type and lines, petrol as the single strong colour.
- Display serif for headings and large numerals, text serif for original texts, grotesque for interface, mono for labels and numbers.
- Flat surfaces separated by hairlines and tints; the petrol Zentrum tile is the one inverted surface.
- Line-drawn buildings on pale petrol discs identify every Viertel, Thema and the Stadtplatz.
- Small, barely rounded controls.

## Colors

The Kartei names are the vocabulary of the rules below. Each names one token; its value is in Figma and `variables-kartei.css`, light in `:root`, dark in `.dark`.

| Kartei name    | Token                  | Role                                                                                                                                                                                                            |
| -------------- | ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Archivstein    | `background`           | page background, header and footer                                                                                                                                                                              |
| Karteikarte    | `card`, `popover`      | cards and raised surfaces, a half-step lighter than the page                                                                                                                                                    |
| Graphit        | `foreground`           | headings, body text, the wordmark, illustration line art                                                                                                                                                        |
| Bleigrau       | `muted-foreground`     | secondary text, captions, meta lines, the wordmark subtitle, a `pfeil` and the line of a `rahmen` and an `etikett` in the Kartei drawing of a Schaubild                                                         |
| Pappe          | `muted`                | the active nav item, the Rundgang illustration stage, the Weg-Leiste, open progress segments, the chosen drawing of a Schaubild, disabled fills                                                                 |
| Haarlinie      | `border`               | every border, divider and grid line                                                                                                                                                                             |
| Feldlinie      | `input`                | input borders, the line of a `form` in the Kartei drawing of a Schaubild                                                                                                                                        |
| Petrol         | `primary`, `ring`      | primary buttons, the Zentrum tile, completed progress, the current Blickpunkt, links, focus rings                                                                                                               |
| Petrolschleier | `secondary`            | illustration discs, the Stadtrundgänge band, the "Gangart wechseln" box, the current station stop, a visited Blickpunkt, the words of the Werk it leads to, the open Strang switcher, badges, secondary buttons |
| Tiefpetrol     | `secondary-foreground` | text and icons on Petrolschleier                                                                                                                                                                                |
| Koralle        | `signal`               | the "Sie sind hier" mark and the current place on a map or bar, nothing else                                                                                                                                    |
| Korallenhauch  | `accent`               | menu and list highlights                                                                                                                                                                                        |
| Koralle dunkel | `accent-foreground`    | text on Korallenhauch                                                                                                                                                                                           |
| Siegellack     | `destructive`          | errors and destructive actions only                                                                                                                                                                             |
| Schieferblau   | `chart-4`              | illustrations and the Kartei drawing of a Schaubild, never UI                                                                                                                                                   |
| Viertel-Reiter | `viertel-<slug>`       | one index-tab tint per Viertel. Reserved: no screen uses them yet                                                                                                                                               |

The eight `viertel-*` slugs: `annaeherung`, `maerkte`, `kontexte`, `inszenierung`, `zukunft`, `wertschoepfung`, `potenziale`, `fuehrung`.

In Dark the rules don't change; the names do: Lesesaal (`background`), Karteikarte Dark (`card`), Graphit Dark (`foreground`), Bleigrau Dark (`muted-foreground`), Petrol hell (`primary`, with near-black text), Petrolschleier Dark (`secondary`) with Tiefpetrol Dark (`secondary-foreground`), Haarlinie Dark (`border`).

### Illustration

Every drawing is built from seven colours, which the export maps to theme tokens: Petrolschleier (`secondary`), Graphit (`foreground`, line art), Karteikarte (`card`), Petrol (`primary`), Schieferblau (`chart-4`), Haarlinie (`border`) and white (`primary-foreground`). White is only used on Petrol.

### Colour rules

**The Petrol Rule.** Petrol marks what moves the visitor forward and the centre of the city: primary buttons ("Rundgang starten", "Kapitel 3 lesen"), the Zentrum, the current place on the Mini-Stadtplan (a Petrol Plan-Feld with white text), the current Blickpunkt, completed progress, links and focus. On the page of a Schaubild it also marks what the reader is at or has picked: the current tab of the group, the tags of the miniatures, the outlines of the Verweise and the picked one in their list, a word of the Lesekarte that is tied to a label, and its label while it is lit or chosen. It's never a section background.

**The Mist Rule.** Petrolschleier marks the guided way: illustration discs, the Stadtrundgänge band, the "Gangart wechseln" box, the current station, a visited Blickpunkt, the current chapter in the tree of the Leseseite, the footnote just jumped to, the words of the Werk a Blickpunkt leads to, the open Strang switcher, secondary buttons and badges. It's never used as a decorative background outside those roles.

**The Signal Rule.** Koralle appears once per view at most, and only as a mark for the current place. Never text, never a fill behind text, never a button: at 3.4:1 on Archivstein it fails text contrast.

**The Ink Rule.** Text and line art are Graphit. Grey text is Bleigrau, never lighter: it is the lightest grey that passes AA (5.6:1 on Archivstein, 6.2:1 on Karteikarte). On Petrolschleier, text is Tiefpetrol (8.6:1); on Petrol, text is white. Two exceptions, as drawn in Figma: the current Stopp on the Weg-Leiste sets its number in Petrol on its Petrolschleier fill, and a footnote just jumped to keeps the colours of its text (Components page, `37121:10692`: "Fläche statt Farbe der Schrift").

**The Token Rule.** Components use token utilities only (`bg-card`, `text-muted-foreground`), never palette or arbitrary colours; lint enforces it. A new token goes into `variables-kartei.css` for light and dark, gets a `--color-*` line in `theme.css`, and a row in the table above.

## Typography

**Character:** Instrument Serif (`font-heading`) is the large, condensed face of an archive's title page. Literata (`font-serif`) is the text face of a well-set research report. Schibsted Grotesk (`font-sans`) is the plain signage. DM Mono (`font-mono`) is the shelf mark and stamp on every card.

### Roles

Sizes per screen are in Figma; the roles decide which face a text gets.

- **Display, Headline, Heading, Title** (Instrument Serif 400): page titles, the statement heading of a Startseite section, section headings on inner pages, and the names on tiles, cards and list entries. The Stadtplatz and the subtitle under a page title are Italic.
- **Numerals** (Instrument Serif 400): sequence numbers and years shown large: Rundgang cards, Bibliothek lists, Chronik years, station lists, Dossier pages.
- **Quotes** (Literata, Italic): pull quotes, station and Rundgang quotes.
- **Lead** (Literata 400, 24px, line height 1.4, upright; Figma T06 `Typography / Lead`): the first paragraph of a reading page's body (`<Lead>` as a direct child of RichText; the style hooks on `*:data-[slot=lead]`, so a nested Lead keeps the 20px subtitle style). Outside the body, the subtitle under a page title stays Italic at 20px.
- **Text** (Literata 400): the original Xenia texts, and teasers, which may go down to 17px.
- **Body** (Schibsted Grotesk 400): introductions and interface prose.
- **UI** (Schibsted Grotesk 500): nav items, buttons, section labels and list item titles; meta lines in 400. The Themen-Weg sidebar lists chapters in SemiBold.
- **Label** (DM Mono 500, 12px, uppercase as typed): eyebrows such as "VIERTEL 03", "PROZESSANSATZ", "GANGART WECHSELN". Mono 400 carries mixed-case meta lines, counts and routes ("5 Stationen · 15 Min.", "Annäherung → Kontexte → Zukunft").
- **Wordmark**: the Marke, then "Xeniapolis" in Instrument Serif (28px) with the current Strang's tagline ("Städte des Wissens", "Atelier für Innovationen") in DM Mono (12px, Bleigrau) directly below; outside both Stränge there is no tagline. The Marke is Variante B "Grundriss" (Figma `Xeniapolis / Logo / Marke` 37035:8037, `src/components/ui/logo-marke.tsx`): token colours, so it follows Light and Dark. The Favicon (`src/app/icon.svg`, Figma `Xeniapolis / Logo / Favicon` 37035:8048) is always Light, with fixed hex colours, no ground line and heavier strokes (readable at 16px). The header is 80px tall (navbar 80px on mobile) to hold the two-line Wortmarke.

### Typography rules

**The Source Text Rule.** Original Xenia texts are always set in Literata at 18px or larger, in a column no wider than 608px, or 760px (about 83 characters a line) on the Leseseite of a Teil from `xl` on, and interface copy never is. A reader can tell at a glance what is source and what is site. Exceptions, as drawn in Figma for the Werke (Components page, section `37121:10446`): the cells of a Matrix, the title of a Matrix or a Bildraster, picture captions, the author's overview and the footnotes are source text in Schibsted Grotesk at 14px (a Kasten's title and an H4 on a Leseseite at 16px), and a Matrix, a Bildraster and a large Abbildung may be 896px wide.

**The Label Rule.** A heading gets at most one label row above it. Page titles carry an uppercase DM Mono eyebrow that names the place and its position ("VIERTEL 03", "RUNDGANG 02 · STATION 0–8 · CA. 20 MIN.", "LEITTHEMA · 8 KAPITEL IN 8 VIERTELN"); a Schibsted Grotesk badge may sit next to it. Section headings carry a Schibsted Grotesk 500 section label ("Der Stadtplan", "Wege durch dieses Viertel"). Cards may carry a mono meta line above their title.

**The Legend Rule.** DM Mono is for labels, counts, dates, durations and routes. It never carries prose or button labels. It stays at 12px on every breakpoint (11–13px for the K1–K8 chapter chips). Years and sequence numbers that are shown large are set in the display serif, not in mono.

**The Weight Rule.** Instrument Serif has weight 400 only. Hierarchy comes from size, never from `font-medium`, `font-semibold` or `font-bold` on `font-heading`.

## Layout

### Breakpoints

Every screen on the Figma pages 1–7 is drawn at 1440, 1024, 768 and 390px, with a `Breakpoint` variant on each component. The code switches at Tailwind's `sm` (640), `md` (768), `lg` (1024) and `xl` (1280), or at a container width. The table maps one to the other; a ticket spec names the row it relies on instead of restating "Desktop at 768".

| Component                         | 390             | 768                               | 1024                     | 1440          | Switch           |
| --------------------------------- | --------------- | --------------------------------- | ------------------------ | ------------- | ---------------- |
| Header, Footer, Ebenen-Leiste     | Mobile          | Mobile                            | Desktop                  | Desktop       | `lg`             |
| Ortsleiste                        | Mobile          | Mobile                            | Mobile                   | Desktop       | `xl`             |
| Bild-Hero                         | Mobile          | Mobile                            | Mobile                   | Desktop       | `xl`             |
| Home / Hero                       | Mobile          | Mobile                            | Desktop                  | Desktop       | `lg`             |
| Stadtplan                         | 1 column        | 3 × 3                             | 3 × 3                    | 3 × 3         | `sm`             |
| Steckbrief                        | Mobile          | Mobile                            | Desktop                  | Desktop       | `lg`             |
| Weg-Leiste                        | Mobile          | Desktop                           | Desktop                  | Desktop       | `@xl`, `@3xl`    |
| Gangart cards                     | stacked         | stacked                           | side by side             | side by side  | `lg`             |
| "Weiter im Stadtplan" Items       | stacked         | side by side                      | side by side             | side by side  | `sm`             |
| Reading layout                    | 1 column, Sheet | 1 column, Sheet                   | text + Randspalte, Sheet | three columns | `lg`, `xl`       |
| Kapitel-Hero                      | Mobile          | Desktop                           | Desktop                  | Desktop       | container, 512px |
| Thema-Karte, Typ Leitthema        | Mobile          | Mobile                            | Desktop                  | Desktop       | `lg`             |
| Thema-Karte, Typ Themen-Ort       | Mobile          | Desktop                           | Desktop                  | Desktop       | `md`             |
| Themen-Triptychon                 | stacked         | Leitthema full width, Orte 2 cols | 3 columns                | 3 columns     | `md`, `lg`       |
| Rundgang-Eintrag, Rundgang-Leiste | Mobile          | Mobile                            | Desktop                  | Desktop       | `lg`             |
| Stationsnavigation                | Mobile          | Mobile                            | Desktop                  | Desktop       | `lg`             |
| Stations-Bühne                    | Mobile          | Mobile                            | Mobile                   | Desktop       | `xl`             |
| Bibliothek / Listen-Eintrag       | Mobile          | Mobile                            | Desktop                  | Desktop       | `lg`             |
| Chronik / Zeitleisten-Eintrag     | Mobile          | Desktop                           | Desktop                  | Desktop       | `md`             |
| Mitwirkende / Eintrag             | stacked         | side by side                      | side by side             | side by side  | `md`             |
| Sitemap-Liste                     | 1 column        | 2 columns                         | 3 columns                | 3 columns     | `md`, `lg`       |
| Landingpage / Panorama            | stacked         | side by side                      | side by side             | side by side  | `md`             |
| Leseseite of a Teil               | 1 column, Sheet | 1 column, Sheet                   | Inhalts-Leiste + text    | the same      | `lg`             |
| Page of a Schaubild               | card below      | card below                        | card on the stage        | the same      | `lg`             |

The Ortsleiste and the Bild-Hero switch at `xl` because their desktop rows don't fit 1024: long neighbour names ("Besuch in der Umgebung →") clip beside the breadcrumb, and the hero's text column would be too narrow for its title (issue #110). The Rundgang-Eintrag route wraps onto a second row when its column is narrower than the route. The Stationsnavigation's Mobile variant drops the stop illustrations from its two buttons; at 390 they don't fit beside each other.

### Layout rules

- **A frame is a layout reference only when its content fits it.** A responsive frame whose children are wider than its body, or are clipped by it, is a resized copy of the 1440 frame, not a design for that width. Use the breakpoint table, and correct the frame. The same holds one level down: text clipped by its own card, column or row is a drawing error, not a truncation rule. [How to check Figma against the design specs](../../how-to/how-to-check-figma-against-the-design-specs.md) finds both.
- **Content width:** every page's content, Ortsleiste included, is at most 1280px wide and centred, the width the Header and Footer share (`Container`, `max-w-7xl`); `SiteShell` caps it. Page sections (`PageSection`) and the Place bar pad their sides 24px from `md` (20px below), so content starts where the Header's text does (x=104 at 1440; Figma draws 96). The Werk page is the exception: its side margin is 48px at `lg` (see "Werk" below). Full-width bands (Start's hero and Rundgänge section, the Stadtplan table section) and the Place bar's and Bild-Hero's bottom edges still run edge to edge, through `full-bleed.ts`. A Rundgang station page has no Header, but the Footer, and its content is capped the same way (see "Rundgang station pages"). The page of a Schaubild may be 1440px wide and has no Footer (see "Page of a Schaubild").
- **Section heads wrap.** A section's heading row (heading on the left, a count or link on the right, "25 Aufsätze · 17 Mosaik-Bausteine →") wraps the right-hand part under the heading when both don't fit.
- **Spacing** is on Tailwind's 4px scale. A measured one-off that isn't on it gets an `eslint-disable` comment that states the measurement and its Figma source.
- **Page hero (Bild-Hero):** below `xl` the illustration comes first, then the text. The title hyphenates, so a one-word title breaks at a syllable ("Futur-systeme"). It ends in a 12px `secondary` edge, edge to edge.
- **Place bar:** Viertel, Rundgang and Thema pages and every Übersicht, Inhaltsseite and Chronik page have an Ortsleiste under the header: the breadcrumb on the left, the neighbouring places on the right, named after them ("← 02 Märkte", "04 Inszenierung →"). The legal pages (Impressum, Datenschutz) use the Ortsleiste's actions variant: the right side holds the other footer-legal pages as link actions instead of a neighbour pair, and no actions row when none remain. The Place bar ends in a 4px `secondary` line, edge to edge, in place of a Haarlinie. Kapitel and Abschnitt pages use the Ebenen-Leiste instead: the current place with "Sie sind hier", the breadcrumb, and a progress count ("KAPITEL 4 · 3 VON 8").
- **Stadtplan:** a 3 × 3 grid of square-cornered tiles sharing Haarlinie borders. The eight Viertel run clockwise from top left, with the Zentrum in the middle. On mobile the tiles stack in one column in the desktop reading order (01, 02, 03, 08, Zentrum, 04, 07, 06, 05).
- **Themen-Hub** (`/wissensstadt/themen`, Figma "Themen-Übersicht"): the Ortsleiste (Place bar), a Seitenkopf (eyebrow, title, introduction) and the Themen-Triptychon, closed by the Rundgänge-Hinweis. The Triptychon is a Stadtplan-style grid of square-cornered Thema-Kachel tiles sharing Haarlinie borders on one Karteikarte surface: three in a row at `lg` and `xl`; at `md` the Leitthema tile spans the full row with its Illustration beside its text, the two Themen-Orte in a row below it; below `md` all three stack. The Rundgänge-Hinweis stacks below `sm`.
- **Legal pages and Sitemap** (Impressum, Datenschutz, `/sitemap`; Figma page 6): a Seitenkopf in Section Title XL ("Rechtliches" kicker for the legal pages, the Seite's `tagline` for the Sitemap; the title as h1) over the page body. A legal page opens with the Ortsleiste actions variant (Place bar) and carries the MDX body as Fließtext. The Sitemap opens with the Ortsleiste actions variant too (Impressum and Datenschutz) and carries the Sitemap-Liste: three columns from `lg` (see Breakpoints), one group per Strang with published pages under its tagline, then Service for the shared pages. The Städte des Wissens span two columns with their list split across both, and the third stacks the Atelier and Service. Below `lg` the Städte des Wissens are one column and the others stack beside it at `md`, below it under `md`. The page at the top folder of a Strang, today its front page, is its first entry. Every entry is a bulleted link labelled with its title, no path.
- **Reading pages (Kapitel, Abschnitt):** at `xl` three columns: the Themen-Weg sidebar, the text column and a right column with the "Gangart wechseln" box and "Im Viertel außerdem". At `lg` the sidebar becomes the Themen-Weg button, because three columns would leave the text too narrow (the Text Leads Rule). Below `lg` the right-column content follows the text.
- **Rundgang station pages:** no Header (the Rundgang-Leiste takes its place), but the Footer, below the frame. Rundgang-Leiste, Stations-Bühne with the text, and Stationsnavigation form one frame at most 1280px wide and centred (`max-w-7xl`), like every other page. From `xl` the frame is exactly one viewport tall (`h-dvh`): the Stations-Bühne and the text column scroll inside it, so a long text never pushes the illustration or the Stationsnavigation out of view. Below `xl` the page scrolls as a whole, and the illustration stage and the text stack. The bottom bar keeps only the previous and next buttons, without their stop illustrations.
- **Inhaltsseite** (Dossier, Mosaik-Baustein, Aufsatz, Ereignis pages): three columns aligned with the header and the Ortsleiste. The left column is always navigation, in one of two forms: the sections of the page as jump links ("Inhalt") on long texts, or the siblings of a collection entry with the current one active ("Alle Dossiers · 4"). The right column holds links to related places as outline list items under a section label ("Zum Dossier"). The content column opens with the Seitenkopf and then carries only the blocks the page needs: Steckbrief, Fließtext, Fußnotenliste, Inhaltsliste.
- **Seitenkopf (Übersicht, Inhaltsseite, Chronik):** the uppercase mono eyebrow in Petrol, the page title, then a Schibsted Grotesk introduction on an Übersicht or the Chronik, or an Italic subtitle and an optional mono meta line on an Inhaltsseite.
- **Übersicht** (`/wissensstadt/bibliothek`, filtered with `?typ=`): the Seitenkopf, a filter row with tabs and search, then the Bibliothek entries across the full content column.
- **Chronik** (`/wissensstadt/chronik`): the Seitenkopf, the Zeitleiste of milestones (year, line with dot, entry), then the Arbeitsschwerpunkte list.
- **Landingpage** (`/`, Figma page "0 · Landing page" `37181:57418`, frames at 1440, 1024, 768 and 390 in Hell and Dunkel; issue #328): no Ortsleiste, the site name and a centred introduction in a 608px column, then the Panorama. The drawings are 240px, 300px from `lg` and 360px from `xl`. `panorama-weg.tsx` measures the shared ground line from these sizes, so change them together. The introduction in the real content doesn't name the two Stränge as Figma's does, because only the Wissensstadt is published; the owner's text replaces it (issue #330).
- **Einstieg** (`/atelier-fuer-innovationen`, Figma page 8, section "1 · Einstieg" `37140:19427`, frames at 1440, 768 and 390, 1440 and 390 also in Dunkel; issue #313): an Ortsleiste with the Einstieg alone, a head in a 608px column, then one Werk-Zeile (`37140:19915`) per Werk across the full content width, and the notes "Zur Person" and "Weitere Texte" side by side from `md` on. "Weitere Texte" (issue #322) leads to the Aufsätze in the Bibliothek and is left out while no Aufsatz belongs to a Werk. A Werk-Zeile is one row from `xl` on. Below, subtitle, meta line and button stack under the title, at 1024 too, which Figma doesn't draw: the subtitle would have about 250px beside a 420px title. Only the first Werk has a filled button. "Inhalt ansehen" leads to the page of the Werk; a Werk with one Teil has "Lesen", which opens its text, as on its own page. The title always leads to the page of the Werk.
- **Werk** (`/atelier-fuer-innovationen/<werk>`, Figma page 8, section "2 · Werk" `37140:22682`, frames at 1440, 1024, 768 and 390; issue #314): an Ortsleiste that starts at the Einstieg ("Atelier für Innovationen › VitaFutur"), a head in a 608px column, its subtitle in Schibsted Grotesk 18px as Figma draws it instead of the Italic one, then the table of contents at 896px, one Teil-Zeile (`37123:12712`) per Teil. The side margin is 48px at `lg`, as Figma draws 1024. At `md` (Figma draws 40) and from `xl` it is the 24px of the Content width rule. The length stands under the title below `lg` and in its own column from `lg` on. Every Anhang sits in a second list. The subchapters start hidden; the frames draw one Teil open to show the state. A Werk with one Teil starts with them shown. While they are hidden, a chapter carries the "Lücke" mark of its subchapters. A gap before the first chapter has no entry to stand at, so "Lücke" stands as a line under the title, below a Vermerk. Below its contents, "Begleittexte" (`37140:23984`, issue #322) lists the Aufsätze related to the Werk as cards, two in a row from `md` on, or is left out. At the end of the page, "Zur Werkgeschichte" (`37140:24409`) leads to the Werk's place in the Werkgeschichte.
- **Werkgeschichte** (`/atelier-fuer-innovationen/werkgeschichte`, Figma page 8, section "5 · Werkgeschichte" `37143:26697`, frames at 1440, 1024, 768 and 390 in Hell and Dunkel; issue #321): the Ortsleiste, a head in a 608px column, then one timeline over the versions of every Werk, 880px wide. An entry is the Chronik's Zeitleisten-Eintrag in its `werkgeschichte` variant: the text is Schibsted Grotesk, because the editors wrote it, and the year is Graphit. Only the current version has a Badge, "Aktueller Stand", and a link. An earlier version with an outline has the Vorstufen-Steckbrief (`37135:11859`) below its text. Its outline starts hidden; the frames draw one open to show the state.
- **Mitwirkende** (`/wissensstadt/mitwirkende`, Figma page 5, section D `37023:14694`, frames at 1440, 1024, 768 and 390): the film credits of the project. An Ortsleiste ("Projekt › Mitwirkende"), a Seitenkopf (eyebrow "STAND 1996", title, one introduction line), then two blocks, "Das Team" and "Mit Partnern", each under a centred mono label on a Haarlinie. A credit is a row of two equal columns sharing a baseline: the task on the left, right-aligned in DM Mono 12px Bleigrau, and the name on the right as a link in Instrument Serif at heading-sm size (24px, 20px on mobile). The task is a mono meta line, not prose (the Legend Rule), and stays the verbatim source text. Below `md` the row stacks and centres, name above task. The rows are the Personen documents (`wissensstadt/mitwirkende/<slug>/`, `gruppe` team or partner), sorted by name; no list is kept by hand. The name links to the Person's own page, `/wissensstadt/mitwirkende/<slug>`.
- **Leseseite of a Teil** (Figma page 8, section `37129:8266`; issues #318, #319, #320): from `lg` the Inhalts-Leiste stands left of the text. It holds the Werk selector, the search field, "Zur Werkseite" and the tree of the Teile. It sticks below the top edge and ends at the bottom of the screen; only the tree scrolls, and its lower edge fades out. In the tree the title of a Teil is the link and the chevron only opens it. The tree shows the H2 of an opened Teil and the H3 below the current H2. The current chapter is the last heading that has passed the upper quarter of the screen, a line that moves down near the end of the page so that short last chapters get their turn; a chapter just jumped to wins until the reader scrolls away from it. Titles wrap and are never cut off. A Werk with one Teil shows its chapters alone. The selector leads to the first Teil of the other Werk. The Ortsleiste starts at the Einstieg and names a Teil by its number ("Teil II", "Prolog"), an Anhang by its Short title, a single Teil "Lesen". Below `lg` a bar sticks to the top edge instead: the button "Inhalt", the H2 the reader is at on one line, and arrows to the H2 before and after it, also in the neighbouring Teil. An H3 counts as its H2, and a Teil without an H2 is one step. At either end of the Werk the place of the arrow stays empty. "Inhalt" opens the selector, the search field and the tree on a sheet from the lower edge, with targets 44px high; it closes when the reader opens a chapter or a Teil. A heading jumped to stops a little below the top edge, below `lg` below the bar: its scroll margin sets this, and the current chapter reads it from there. Back returns to the scroll position the reader jumped from, also when the address names a chapter. In the text a heading that opens it has no space of its own above it, and an H2 after an Übersicht stands as far below it; an H4 is Schibsted Grotesk Medium. Under the title stand the Stand (the Werk's, if the Teil has none of its own), the length and the reading time, and the link to the Werkgeschichte for a Werk with more than one Fassung. Above them a dashed Vermerk says that a Teil is not worked in, with a link to its Werk, or that text is missing without a mark in the text; a marked gap is told at its place only. The previous and next Teil stand in the Ortsleiste and, under "Weiterlesen", as cards at the end of the text; a Teil that is not worked in has neither. A heading with only a number ("4.1") reads "4.1 Ohne Titel" in the tree, the sticky bar, the table of contents of the Werk page, the search results and "Mehr aus dem Viertel". In the text it stays as the manuscript has it. The search field (issue #325) finds only pages of the current Werk. From 2 letters on, the hits take the place of the tree: the Teil in DM Mono, its title, the best matching chapter with an excerpt at 17px, then the other matching chapters by title alone, five of them; a longer rest folds away under "N weitere Überschriften" (issue #337, Figma draws no hits). Each hit is a link in the tab order. Escape or "Suche leeren" empties the field and brings the tree back as it was; in the sheet, only a second Escape closes the sheet.
- **Search** (Figma page 7 `37087:10392`, spec frame `37096:11631`, frames at 1440, 1024, 768 and 390 in Hell and Dunkel; decision in [ADR-0006](../../adr/adr-0006-search-with-pagefind-and-own-ui.md)): a modal dialog that holds a combobox, opened from the Suche icon button, the first item of the Werkzeugleiste in both Header variants. It has no route of its own. The spec frame holds the focus, keyboard, live-region and state rules; the frames hold the measurements. Result excerpts are source text, so they follow the Source Text Rule at its 17px teaser minimum; hit words are SemiBold in Graphit, with no extra highlight colour. The mono line beside the type Badge says where the page belongs: Strang, then the Viertel, or the Werk and the Teil ("Atelier für Innovationen · {Werk} · Teil II", issue #324). It wraps and is never cut off.

**The Text Leads Rule.** On a reading page the text column is the widest thing on screen. When navigation competes with it, collapse the navigation.

## Elevation & Depth

Flat paper. Surfaces and controls sit at rest with no shadow (`--shadow-opacity: 0` in Kartei). Depth comes from Haarlinie hairlines, the half-step between Archivstein and Karteikarte, Petrolschleier bands and the inverted Zentrum tile.

**The Paper Rule.** Anything that's part of the page is flat: cards, tiles, buttons, inputs. Only something that floats above the page may cast a shadow: menus, popovers, select lists and the active tab trigger. A border and a shadow never appear on the same element.

The theme maps no shadow tokens, so `shadow-*` utilities carry Tailwind's defaults. The base-nova primitives follow the Paper Rule (popover, select and dropdown menu `shadow-md`, the active tab `shadow-sm`), and the sheet has no shadow, as in the Kartei kit. Dialog and sheet both darken the page with `bg-scrim`.

## Shapes

| Element                                                                                                                 | Utility              |
| ----------------------------------------------------------------------------------------------------------------------- | -------------------- |
| The marks on a Schaubild and the tied words of its Lesekarte                                                            | `rounded-xs`         |
| Small buttons, tab triggers, menu items, the tags of the miniatures on a Schaubild                                      | `rounded-sm`         |
| Buttons, inputs, selects, list items, nav items, a card that lies on the stage of a Schaubild (legend, plan, Lesekarte) | `rounded-lg`         |
| Cards, dialogs, the Gangart box                                                                                         | `rounded-xl`         |
| Badges                                                                                                                  | `rounded-4xl` (pill) |
| Stadtplan tiles, Rundgang cards, Thema-Kachel, the tabs of a group of Schaubilder                                       | `rounded-none`       |

Stadtplan tiles, Rundgang cards and the Thema-Kachel are square-cornered so their grid reads as one continuous surface rather than a set of cards.

The Landingpage (issue #297, variant "Panorama") stands the Stadtplatz and the four Werke (`Illustration / Atelier / Vier Werke`) on one ground line joined by a dashed path. Stacked, each drawing stays with its own Strang's text, and a short dashed path stands between them. Both Strang links are secondary buttons, so neither Strang leads. A Strang without published content is left out, and with it the path. The four Werke are the second drawing that belongs to no place: the Landingpage imports it directly (`src/components/landingpage/strang-teaser.tsx`) instead of looking it up.

**Illustrations** each sit on a full circle of Petrolschleier with a thin horizon line and a flat shadow at its base. The Figma page `Illustrationen` holds the catalogue and the reasoning.

### Shape rules

**The One Object Rule.** Each Viertel, Thema and the Stadtplatz is one object that could stand in a city, chosen because it tells the place's focus at a glance. Viertel are objects seen from the front, the Zentrum is the only piece of architecture, Themen are abstract sculptures, Rundgänge are floor plans seen from above. One place, one object, one statement.

**The One Line Rule.** Contours are one weight of Graphit, 2px with round caps and joins (3–4px only for load-bearing parts). No gradients, no cast shadows, no hatching. A drawing that no longer reads as a silhouette at 64px has too much detail.

**The Key Part Rule.** Surfaces are mostly Karteikarte. Petrol paints the one part that carries the statement (the signpost arrow, the globe, the tree trunk). Schieferblau is the second accent; outside the illustrations only the Kartei drawing of a Schaubild has it. Koralle never appears in an illustration.

**The Dashed Way Rule.** Movement is a dashed line (4px dash, 6px gap): a path, a flight line, an orbit, a Rundgang route. A filled dot marks a start or a position.

## Components

What a component looks like is in Figma. This section holds when to use which variant, and behaviour Figma doesn't draw.

### Buttons

Quiet signage, never louder than the heading they serve.

- **Primary:** for the action that moves the visitor forward ("Rundgang starten", "Kapitel 3 lesen").
- **Secondary:** for a step that leads somewhere else in the city.
- **Outline / Ghost / Link:** ghost for in-page jumps ("Wege durch dieses Viertel ↓"), link for small text links. An arrow (→, ↓, ←) marks movement.
- **Hover / Focus:** not designed yet. Focus is the `ring` (Petrol).

### Inputs

The border of an input or a select is Feldlinie at full strength. It keeps the 3:1 that WCAG 2.2 AA asks for the boundary of a control: 3.4:1 on Archivstein and 3.8:1 on Karteikarte, in Dark 3.6:1 and 3.3:1. The outline button is quieter, because its label already marks it as a control: Haarlinie in Light, Feldlinie at half strength in Dark. The Werk selector (issue #318) is the first control with this border. Error states are not designed yet.

### Navigation

- **Stränge:** the header Menu and the tagline follow the current Strang (issue #297; drawn on the Figma Components page, section "Header und Umschalter" `37181:59625`; the Landingpage is on the page "Landing page"). Legal pages, Sitemap, 404 and the Landingpage are outside both: their Menu lists the two Stränge, the logo links to the Landingpage, and the switcher stays beside the logo, with no Strang checked. "Ihre Wege" belongs to the Wissensstadt only.
- **Switcher:** a button of its own beside the logo, so the logo stays a link. It is named "Strang wechseln", announces whether its menu is open, and is Petrolschleier while it is (`src/components/layout/strang-switch.tsx`). The menu links to the front page of each Strang with published content and checks the current one; its last entry ("Xeniapolis-Übersicht") leads to the Landingpage and is never checked. Arrow keys move through it, and Escape closes it and returns focus to the button. The menu lines up with the start of the button from `lg` and with its end below.
- **Desktop header:** the header Menu of the Strang. In the Wissensstadt it has six areas: Stadtplan, Rundgänge, Themen, Bibliothek, Chronik, Mitwirkende. The current area sits on a Pappe pill; the Startseite has none. A vertical Separator then the Werkzeugleiste close the row (Figma Header 36577:16643).
- **Werkzeugleiste:** two ghost icon buttons for services that don't lead to content: the Darstellung control (sun icon) and the GitHub link. Figma `Xenia / Site / Werkzeugleiste` 36953:10402; its `Show GitHub` property hides the GitHub button. The Darstellung control opens a Dropdown of Hell, Dunkel and System with a check on the active choice (`Xenia / Site / Darstellung-Dropdown` 36953:10397, `Aktiv` variants). Light only: the icon is drawn as the sun and Dark has no frames.
- **Mobile header:** below `lg` a menu button opens a panel under the navbar with the header Menu stacked full-width, the current area on the same Pappe pill. Escape closes it and returns focus to the button. The navbar holds the compact Wortmarke (so that the Atelier tagline fits beside the switcher at 390), the switcher, the Werkzeugleiste and the menu button (Figma Header (Mobile) 36622:8752). At 390 the Werkzeugleiste has no GitHub button (`Show GitHub` off): the GitHub link moves to the top of the open panel, which is drawn only in Figma 36622:10621, not in a screen. From 428px the code shows the GitHub button in the navbar again.
- **Footer:** one on every page, with a column per Strang and one for the legal pages (Rechtliches). A Strang's column has its tagline as the heading and lists its header Menu; a Strang without published content has none. From `lg` the logo and the columns share one row in equal parts, below that everything is stacked and centred. Every link is a Button link instance, without its side padding, the GitHub text link beside the copyright line (below it under `lg`; Figma Footer 36622:8814). Kontakt is not in the header or the footer.

### Icons

Icons are Hugeicons in both Figma and code ([Icon registry](../components/icon-registry.md)). In the app file, every `IconPlaceholder` and `Lucide Icon` instance on the Components page, the numbered pages 1–7, Flow, Redesign Updates and Redesign Spike is a `HugeIcon` instance from the kit library, so no Lucide icon is left there. Figma names are the Hugeicons names in kebab-case:

| Registry key   | Hugeicons (code)    | Figma component                   |
| -------------- | ------------------- | --------------------------------- |
| `arrowRight`   | `ArrowRight02Icon`  | `HugeIcon / arrow-right-02`       |
| `arrowExpand`  | `ArrowExpandIcon`   | `HugeIcon / arrow-expand`         |
| `arrowShrink`  | `ArrowShrink02Icon` | not in Figma                      |
| `arrowUp`      | `ArrowUp02Icon`     | `HugeIcon / arrow-up-02`          |
| `chevronDown`  | `ArrowDown01Icon`   | `HugeIcon / arrow-down-01-round`  |
| `chevronLeft`  | `ArrowLeft01Icon`   | `HugeIcon / arrow-left-01-round`  |
| `chevronRight` | `ArrowRight01Icon`  | `HugeIcon / arrow-right-01-round` |
| `menu`         | `Menu01Icon`        | `HugeIcon / menu-01`              |
| `menuLeft`     | `Menu02Icon`        | `HugeIcon / menu-02`              |
| `minusSign`    | `MinusSignIcon`     | `HugeIcon / minus-sign`           |
| `plusSign`     | `PlusSignIcon`      | `HugeIcon / plus-sign`            |
| `x`            | `Cancel01Icon`      | `HugeIcon / cancel-01`            |

Differences to the code:

- Stroke weight. Figma keeps the kit's weights (1.5, 1.25 for the breadcrumb separator); `<Icon>` draws every icon at `strokeWidth` 2.
- The kit's `-round` suffix names the same glyph as the code's `01` variant (`arrow-right-01-round` has the path of `ArrowRight01Icon`).
- Icons outside the registry stay in Figma where a kit component uses them (`arrow-up-right-01` on the Startseite cards, `unfold-more-round`, `more-horizontal-circle-01`). Code has no such icons yet; add one to the registry when a component needs it.
- `arrowDown`, `arrowLeft`, `moon` and `computer` are in the registry but not drawn in any screen yet. `sun` (`HugeIcon / sun-02`), `github` (`HugeIcon / github`) and `check` (`HugeIcon / tick-02`) are drawn in the Werkzeugleiste and the Darstellung-Dropdown on the Components page, not in a screen.
- The Cover (brand-mode previews), Style Guide and Utility Components pages were left as they are and still hold Lucide.
- The kit's `icon-library/*` variables in the `Style` collection still select Lucide in the Kartei mode. The app file overrides this per instance; a new `IconPlaceholder` from the kit shows Lucide until the variables are flipped and the library republished.

### Vollbild of an Abbildung

Figma `37123:12787`, the screens in section `37143:32318` (issue #317, `src/components/teil/vollbild.tsx`). The Desktop variant starts at `lg`.

- It opens with the whole picture ("Eingepasst"), never larger than the picture is. The percentages are of the picture's own size and end at 400 %.
- The buttons, `+` and `-` go through fixed steps and leave out one that would hardly change the size. A pinch stops anywhere. On a touchpad it works in browsers that report it as a wheel with Ctrl, which Safari doesn't.
- A drag or an arrow key moves an enlarged picture, up to its edge. An arrow key moves the view: → shows more of the right side.
- A zoom button at the end of its range is dimmed, which Figma doesn't draw, and keeps the focus.
- Below a window height of about 320px the screen scrolls, so the picture keeps its room.
- Zooming has no animation. The screen fades in only with `motion-safe:`.
- Escape or the close button leads back to the "Vergrößern" button that opened it.

### Page of a Schaubild

Not drawn in Figma (issues #359 and #360, `src/components/schaubild/`). An Abbildung with a Schaubild has a second control beside "Vergrößern", a link that looks the same: "Schaubild öffnen".

- The page is exactly one viewport tall and doesn't scroll: Header, the line of its group if it has one, the way back, the title, then the stage. The way back leads to the section of the Werk. It has no Footer (`SiteShell`, `layout="buehne"`), and its content may be 1440px wide instead of 1280px.
- The drawing is one SVG that fits the stage without a script. Its description is the `alt` of the Abbildung.
- The wheel and a pinch zoom around the pointer, and a drag moves the sheet up to its edge. So does an arrow key once the stage or a zoom button has the focus (left and right only with Shift while a Lesegang leads, not in "Frei"); `+` and `-` zoom.
- The zoom buttons are those of the Vollbild (`src/components/ui/zoom-leiste.tsx`) with a third one, "Einpassen", because the way back to the whole sheet can be many steps long. They stand in the row of the title: laid over the stage, they would hide a corner of the sheet for good.
- The percentages are of the slide's own size. The range ends where the smallest label is 12px large, at 400 % or more.
- A label whose largest words would be under 6.5px on the screen is left out until the reader zooms in; its shape stays (`src/components/schaubild/type-size.ts`). Without JavaScript every label is drawn and there are no buttons.
- In a window too low for a stage of 192px the page scrolls. Below `lg` it also does where the stage and the open card need more height than there is, see below.
- A tap does what the pointer does elsewhere: on a word it lights the label and brings it into view, on a label it marks the word and scrolls the card to it, on an outlined Verweis it says where that leads and marks its word. A second tap ends it, or leads to the next label where the word names several, as "(9-13)" does. A label whose word stands only in the folded sentences marks the button that unfolds them. A finger that touches a word or a label lights nothing before the tap (`use-pointing.ts`), and it drags the sheet from 10px on, a mouse from 4px.
- A label that a tap brought into view stays there when the stage changes its size, until the reader moves the sheet.
- A switch beside the zoom buttons, "Kartei" and "Original", changes between the two drawings of [ADR-0009](../../adr/adr-0009-schaubild-redrawn-in-kartei-look.md) (issue #361). Kartei comes first. Without JavaScript it is the only one.
- The original shows the author's colours and typefaces in the light and the dark Darstellung alike. The Kartei drawing follows the Darstellung through the tokens (issue #375), with two exceptions. A filter darkens a picture in Dark, or its white ground would glare. The shaded part of a form, such as the side of a cube, is a translucent black in both, so it barely shows in Dark.

The Kartei drawing is a picture, not interface, so the Petrol Rule, the Mist Rule and the Source Text Rule don't bind it: its colours tell the author's kinds of shapes apart, and its lettering keeps to the forms. Each node has a kind, taken from its own form, colour, size and words (`src/lib/schaubild/kartei-kind.ts`), and each kind has a look (`kartei-look.ts`):

| Kind      | In the original                             | Look                                                 |
| --------- | ------------------------------------------- | ---------------------------------------------------- |
| `bahn`    | a yellow form along the grid, without words | Petrolschleier                                       |
| `querung` | a yellow road slanted across the grid       | Petrol                                               |
| `halt`    | a stop on the way, by its name              | Karteikarte with a Graphit line, Instrument Serif    |
| `feld`    | a large pale area                           | Karteikarte with a Haarlinie                         |
| `etikett` | a small pale label                          | Karteikarte with a Bleigrau line                     |
| `marke`   | a circle with a number or a letter          | Karteikarte with a Graphit line, DM Mono             |
| `akzent`  | a blue form                                 | Schieferblau; white words, near-black in Dark        |
| `kuerzel` | a green tag with a code of two characters   | Graphit with light words, dark in Dark; DM Mono      |
| `zaehler` | a white counter                             | Karteikarte with a thin Graphit line, DM Mono        |
| `pfeil`   | an arrow without words                      | Bleigrau                                             |
| `begriff` | a box in a loud colour with a term          | Karteikarte with a strong Graphit line               |
| `rahmen`  | a hollow frame                              | Haarlinie with a Bleigrau line                       |
| `linie`   | a connector, or an outline without a fill   | a Graphit line; words have a halo of the page colour |
| `text`    | words without a ground or an outline        | Graphit with a halo of the page colour               |
| `dunkel`  | a black form                                | Graphit with light words, dark in Dark               |
| `form`    | any other form                              | Pappe with a Feldlinie                               |
| `folie`   | an embedded slide with a background         | Karteikarte with a Haarlinie                         |
| `bild`    | a picture                                   | grey, darkened to 75 % in Dark                       |

- A kind without a line of its own gets a Karteikarte line where the original has one, as wide as the author's, or a blue form on a blue ground would be gone.
- Boxes of different kinds differ in fill or line in both Darstellungen. Three groups share their colours: `halt`, `begriff`, `marke` and `zaehler` differ in form, typeface or line width, `dunkel` and `kuerzel` in size and typeface, `feld` and `folie` only in line width. A frame always has its line, because in Dark Haarlinie and Petrolschleier are almost the same; so are Pappe and Karteikarte, so a `form` has another line than an `etikett`. `schaubild-darstellung.spec.ts` measures one box of each colouring and the contrast of the words on their own form, because axe can't see the ground of words on an SVG form.
- Schibsted Grotesk and DM Mono run wider than Calibri, so they are set smaller than the author's type (`kartei-look.ts`). Words without a ground that lie on a black form are light, or they would have its colour. The words of an arrow keep to its shaft (`shape-path.ts`). Words that still don't fit the outline of their form get smaller in steps, and blank lines the author typed go before the words get much smaller (`fit-words.ts`). This needs JavaScript.
- In the dev build a Draft has "Abbildung daneben zeigen": the image of its Abbildung beside the stage, with zoom buttons of its own, for the check before the release. A Schaubild without an Abbildung has no such view.

Below `lg` the page is arranged for a phone (issue #374). There is no design for it; the parts are those of the wide page:

- The card lies along the bottom edge, and the stage above it has nothing of the page's controls on it. The two share the height that the controls leave, whatever the text of the card, so the picture keeps its size from one Blickpunkt to the next. The stage is never lower than 192px, and the open card never lower than 176px, or 240px with a chosen label; where that is too much for the window the page scrolls. Folded, the card is one line and the stage gets the rest. The card of the Verweise takes the same place.
- At 390px the controls are two lines: the switches with the legend, then the zoom buttons, "Verweise (N)" and the plan. A narrower window wraps them into more. Below `md` "Einpassen" is an icon and the percentage is for a screen reader only.
- "Legende" opens a line of signs below the controls that scrolls sideways. With a sign picked the button is filled; only its accessible name has the sign.
- The plan is as high as a button and always there, also with the whole sheet in view.
- The strip of the Lesegang is one line that scrolls sideways to the current Blickpunkt. While a label is chosen, the band with its Blickpunkte takes the place of the strip. The row with "Sätze des Werks" scrolls with the text.
- A tab of a group is 240px wide, and folded its title takes one line.

A legend (issue #362, `legende.tsx`) lies over the top left corner of a wide stage and explains the signs of the Kartei drawing:

- It lists the kinds that occur in the scene, each with its sign (`kartei-zeichen.tsx`, drawn with the look of the kind, so the exemptions of the drawing hold for the signs too) its name (`schaubild.zeichen.*` in the dictionary) and what it means (`schaubild.zeichen.*.bedeutung`), which the line of a narrow window leaves out. A new kind needs a sign, a name, a meaning and a place in the order (`kartei-kind.ts`).
- Picking a sign fades every node of another kind. Picking it again releases it, and so does a step in the Lesegang. A miniature comes forward with everything that lies on it. The tags of the miniatures never fade, and one with the keyboard focus stands above the legend.
- It starts folded, because open it hides a part of the sheet. Folded, its button names the picked sign: "Legende: Halt". It ends before the middle of the stage, so the middle of the fitted sheet stays free; a list longer than the stage scrolls.
- It stands beside the zoom area in the DOM, not in it: in the area, the wheel and the arrow keys would move the sheet.
- The original drawing has no legend, because the signs show the colours of the Kartei. A pick doesn't fade it, and is back with the Kartei drawing. Without JavaScript there is no legend.

A plan of the whole sheet (issue #363, `blatt-plan.tsx`) lies in the bottom right corner of a wide stage while the reader is zoomed in:

- A Graphit frame marks the part in view and follows every zoom and move. At a deep zoom the frame stays 10px large, so it can still be seen.
- With the whole sheet in view the plan is gone, because it would show the same picture again.
- The sheet stops at its edge, so once its own bottom right corner is in view the plan moves to the top right corner of the stage. Otherwise it would hide that corner at every zoom.
- Only a label or a Blickpunkt the reader is led to takes the sheet past its edge, see below.
- It ends after the middle of the stage and the legend before it, so the two never meet.
- It is a still picture from the same module as the stage, in the look the switch has picked, without what is too small to see on it (`still-scene.ts`). A pick in the legend doesn't change it.
- It lies in the zoom area, so the wheel and a drag work there as on the rest of the stage. A tag below it takes no click. A screen reader passes over it.

The Lesekarte (issue #368, `lesekarte.tsx`) leads through the Lesegang, on a page whose Schaubild has one:

- From `lg` it lies over the bottom left corner of the stage, at most 608px wide and three fifths of the stage high. Like the legend it ends before the middle, so it never meets the plan, and the open legend ends above it. In a narrower window it stands below the stage.
- It opens with the introduction. Each Blickpunkt has its title, the Lesehilfe in Schibsted Grotesk under the label "Lesehilfe dieser Website", and behind "Sätze des Werks" the author's sentences in Literata, at most 608px wide also where the card is wider, with each gap marked "[Lücke im Manuskript]". Open sentences stay open at the next Blickpunkt.
- Beside "Sätze des Werks" a link, "Im Werk: „…“" with the title of the section, leads to the sentence the Blickpunkt opens with (issue #372). The Teil marks its opening words in Petrolschleier, where the browser supports text fragments; any other stays at the section.
- The strip has the introduction and one numbered button per Blickpunkt: the current one Petrol, a visited one Petrolschleier.
- The left and the right arrow key step wherever the focus is, so with Shift they move the sheet. A control that uses these keys itself, a field and an open dialog keep them. Below `lg` they move the sheet while the card of the Verweise stands in the place of this one.
- A Blickpunkt shows the part it frames, or the whole sheet, clear of the card, the legend and the plan: beside the card or above it, whichever shows it larger (`framePart` in `move-picture.ts`). The whole sheet gets smaller for that than "Eingepasst", which the introduction has. The view is framed anew when the card changes its size. The current one, picked again, leads back to its part.
- The view glides there in 450ms, and stops for a wheel, a drag or a key. With reduced motion it cuts, as it does on arrival by an address and in a window of another size.
- The address has the Blickpunkt: `#blickpunkt-3`. It adds no entry to the history.
- A chevron folds the card down to one line with the number, the title and the way on.
- All Blickpunkte are in the page as headings and a list. Those not in view are there for a screen reader only, with their sentences; the one in view has its sentences in the page once "Sätze des Werks" is open; without JavaScript they all show, and the buttons don't.

On the drawing, a Blickpunkt (issue #369, `blickpunkt-marken.tsx`) shows what the card speaks of, in both drawings:

- A 2px Petrol frame with a ring in the page colour surrounds the part 4px away from it, or the whole sheet. On its corner stands the number of the Blickpunkt, 28px in white on Petrol, and the card has the same one (`blickpunkt-nummer.tsx`). A Blickpunkt that frames the whole sheet has its number at its mark too.
- The next Blickpunkt has its number at its mark, in Petrol on Karteikarte with a Petrol line. It is a button that leads there. While its mark is out of view, it waits at the edge of the stage on that side, clear of the cards.
- What the Blickpunkt does not speak of fades to 15 %, like the other kinds for a pick in the legend. In a close-up, from 1.5 times the scale at which the whole sheet would fit beside the card, it has no words. What the Lesegang doesn't draw yet is hidden, with its tag and its outline.
- A sign picked in the legend or a picked Verweis goes before the Blickpunkt: the whole drawing is there for it until the next step. The frame stays.
- The plan has the framed part filled with Petrol at 40 %.

The words of the card and the labels in the picture belong together (issue #371):

- A word of the current Blickpunkt that stands as a label in the picture is Petrol with a dotted line below it, in the Lesehilfe and in the sentences. What counts as the same word is in the [content layer](../content/content-layer.md#the-lesegang). The introduction explains the line, if the Lesegang has such a word.
- Under the pointer or with the focus, a word lights its label (`beschriftung-marken.tsx`): a 4px Petrol line with a ring in the page colour and a Petrol tint, on every node that carries it. A lit label has its words at every zoom, and it is neither faded nor hidden. The other way round, a label under the pointer fills its word in the card with Petrol.
- A chosen word moves the view to its label, as a picked Verweis does: at 12px or more and covered by nothing. A label that stands on the sheet twice comes into view at its first place. Until the next step or until it is chosen again the label stays lit, and the whole drawing is there for it.
- A label that the Lesegang names can be chosen in the picture too. Its button can't be seen until the pointer or the focus is on it, measures at least 24px, and is missing where a card leaves less than that of it. While the Verweise are outlined, a label that is one of them belongs to its outline, which marks the word too.
- For a chosen label, a band below the head of the card says at which Blickpunkte the text names it (`fundstellen.tsx`), with a button to each and "Auswahl aufheben". It is there on a folded card too. A button leads to the Blickpunkt, unfolds the card and opens the sentences if the Lesehilfe doesn't have the word.
- The address has the label beside the Blickpunkt: `#blickpunkt-3&beschriftung-agora`, or alone at the introduction. It adds no entry to the history.
- When a label with the focus leaves the stage, the stage takes the focus (`use-kept-focus.ts`), so the keys still move and zoom the sheet.
- Below `lg` a chosen label puts the card of the Lesegang in the place of the Verweise until it is released. A label and a Verweis are never picked together.

A switch before the drawings, "Lesegang" and "Frei" (issue #370, `lesegang-switch.tsx`), lets the reader explore on their own, on a page whose Schaubild has a Lesegang:

- "Frei" fits the whole sheet and takes the frame, the numbers, the fading and the Lesekarte away. The left and the right arrow key move the sheet then, as on a Schaubild without a Lesegang. The legend, the Verweise and the tags stay.
- "Lesegang" leads back to the Blickpunkt the reader left. The address keeps it in "Frei", so a reload opens the Lesegang there, and an address that names another Blickpunkt ends "Frei".
- The labels that the Lesegang names can be chosen in "Frei" too. A chosen one ends it, by a click or by the address, because the Lesekarte says where the text names it.
- The switch releases a sign picked in the legend, a picked Verweis and a chosen label.

The line of a group (issue #366, `gruppen-leiste.tsx`) stands above the way back, on a page whose Schaubild belongs to one:

- One tab per Schaubild with its number, its title and how it relates to the one in view: "liegt in diesem Schaubild", "enthält dieses Schaubild", "liegt im selben Schaubild", and how many labels both share: "3 Verweise". The current one is filled with Petrol and says "Sie sind hier". A line too long for the window scrolls sideways and starts at the current tab.
- "Bilder" unfolds the line into a strip with a still picture above each title. From `lg` a tab is 176 to 240px wide, and folded, a title takes two lines at most.
- On the drawing, each miniature that is a Schaubild of its own has a Petrol tag with its number and an arrow, 48 × 28px at every zoom, above the corner of the miniature. A tag that would cover another one or the picked Verweis moves down past it, or up where there is no room below; with no room either way it stays and covers it (`place-tags.ts`). They need JavaScript; the tabs don't.
- A Schaubild without an Abbildung leads back to the Schaubild it lies in, not to the Werk.
- A link to another Schaubild of the Werk takes along where the reader leaves the Lesegang (issue #370, `schaubild-link.tsx`): `?von=der-plan&von-blickpunkt=3`. There, the tab of the Schaubild of origin, the way back to it and its link in the list of the Verweise lead to that Blickpunkt. A Schaubild of origin without a tab here gets a link of its own below the way back (`herkunft-link.tsx`): "Zurück zu Blickpunkt 3 in „…“". A Schaubild without a Blickpunkt in view hands the origin on to the next one, and the link names it, so the reader sees where it leads.

The Verweise (issue #367) are the labels that stand on another Schaubild too:

- A switch before the drawings, "Verweise (N)", outlines them and opens their card. It starts off, and a Schaubild without a Verweis has none. It needs JavaScript; the counts in the tabs don't.
- An outline (`verweis-marken.tsx`) is a 2px Petrol line with a 2px ring in the page colour, because it can lie on a Petrol road. The picked label has a 4px line and a Petrol tint, on every node that carries it. The outlines are buttons of at least 24px over the drawing, in both drawings. A press picks a label, a second one releases it, and a drag that starts on one moves the sheet.
- A picked label comes into view at 12px or more, or as large as the whole label fits, unless the stage already shows it so. If the sheet has a label twice, the one picked on the stage comes into view, and a press on the other one moves the view there.
- The address has the picked label, beside the Blickpunkt if there is one: `#verweis-agora`, `#blickpunkt-3&verweis-agora`. So it can be shared, and Back from another Schaubild restores it. A pick adds no entry to the history.
- It arrives covered by nothing. It keeps 8px from the legend, the plan and the card of a Lesegang (`showPart` in `move-picture.ts`), and the tags of the miniatures step past it. For a label in a corner of the sheet, the sheet moves past its edge, by no more than that takes, and can stay there until the whole sheet is in view again. A label that fits nowhere at 12px gets smaller. Only an open legend on a very low stage can leave no room at all, and then the label comes to the middle.
- Their card, the part of the Lesekarte for the Verweise (`verweis-karte.tsx`), stands to the right of the stage, 320px wide, and below `lg` under it. It never covers the sheet, and a long list scrolls in it. Its head says where the picked label stands as well and stays in sight; each link arrives on the other Schaubild at that label. Below it are the related Schaubilder with the shared labels, which are buttons too; the picked one is filled with Petrol, like its outline.
- Where there is a Lesegang, its card stays on the stage beside this one; below `lg` it gives way to this one until the switch is off or a label of the Lesegang is chosen. A step to a Blickpunkt releases the picked label and keeps the outlines.

### Overview of the Schaubilder of a Werk

Not drawn in Figma (issue #373, `src/components/schaubild/schaubild-uebersicht-detail.tsx`).

- The Ortsleiste, a head in a 608px column with the title of the Werk as its eyebrow, then one list item (`Item`, `outline`) per Schaubild: a still picture above the title. One in a row, two from `sm`, three from `lg`.
- The still picture is drawn by the same module as the page of the Schaubild, in a 16:9 box. It leaves out what would be smaller than 2px and words whose type would be under 5px in the Kartei faces, before they are fitted to their form (`still-scene.ts`). Its pictures are small versions (`src/lib/schaubild/standbild.ts`), also in the strip of a group.
- The page of the Werk leads there with "Alle N Schaubilder ansehen". The entry stands above the table of contents, and from `xl` in the margin beside it, so that the table keeps its 896px.

### Footnotes of a Teil and of an Aufsatz

Figma `37121:10533` (number), `37121:10534` (popover) and `37121:10692` (list entry); the open popover on a page is `37145:29438` (issue #316, `fussnote-ziffer.tsx` and `fussnoten-liste.tsx` in `src/components/teil/`).

- From `lg` the number opens the footnote in a popover, 320px wide, that starts under it. Below `lg`, and without JavaScript at any width, the number is a link to the list.
- The list "Fußnoten" stands between the text and "Weiterlesen" at every width, as Figma draws it at 1440 too. Each entry has a link "Zurück zum Text". The list is no chapter, so the tree and the sticky bar leave it out.
- The entry or the number just jumped to has a Petrolschleier background. On the number it is only as large as the digit (Figma: 24 × 24px), because in running text the square would cover the letters next to it. The square of 24px takes the click and the focus ring.
- The popover fades in only with `motion-safe:`.

### Atelier pages without JavaScript

Text, table of contents, footnotes and pictures work without a script (issue #329). The variant `noscript:` (`@media (scripting: none)`) makes the difference, so nothing moves when the page loads.

- A control that needs a script is gone: the switches of the outlines and the tree, the Werk selector and "Vergrößern". The search field stays, with a note.
- What a switch hides shows instead: the subchapters on the Werk page and the outline of an earlier Fassung.
- Below `lg` "Inhalt" in the sticky bar is a link to the Werk page, which has the whole table of contents.
- A Matrix takes the keyboard focus, so it can be scrolled.

### Viertel-Kachel

- The Zentrum tile is the same shape, inverted to Petrol with white type.
- Names follow the glossary: "Märkte & Kooperation", "Potenziale".

## Do's and Don'ts

### Do

- **Do** set every original Xenia text in Literata at 18px or larger, in a column no wider than 608px (760px on the Leseseite of a Teil from `xl` on).
- **Do** use Petrol for what moves the visitor forward and Petrolschleier for the guided way. Nothing else gets those colours.
- **Do** give every Viertel, Thema and the Stadtplatz its line-drawn building on a Petrolschleier disc. Reuse the existing illustration components rather than drawing new ones.
- **Do** bind every colour to the Style and Mode variables, so every style mode and Light and Dark all work.
- **Do** name places by their glossary names ("das Viertel der Kontexte"), and use numbers only where the sequence matters.

### Don't

- **Don't** stack more than one label row above a heading.
- **Don't** use DM Mono for prose or button labels.
- **Don't** add shadows to cards, tiles or anything that sits on the page.
- **Don't** use Koralle for text, fills or buttons, or more than once per view.
- **Don't** use Schieferblau outside the illustrations and the Kartei drawing of a Schaubild.
- **Don't** use a one-sided bar or border to highlight a quote or note. Use italics, a tint or a full border.
- **Don't** number things that aren't a sequence, such as nav items.

## Open deviations

Places where the screens break their own system. They are recorded here, not adopted as rules:

- The published kit library (`4EJ76bQptCoMzeCin5ZeOM`) had `font/family/serif` and `font/family/heading` set to Newsreader in the Kartei mode. The kit's `Style` collection now says Literata and Instrument Serif, but the library has to be republished and the app file updated before its pages render them. Then re-check title sizes and line heights against Instrument Serif, which is narrower than Newsreader.
- On mobile, the Station and Abschnitt titles are set in Schibsted Grotesk ExtraBold instead of the display serif.
- On mobile, the pull quotes on the Startseite and Thema-Seite are set in Schibsted Grotesk 500, which breaks the Source Text Rule.
- The Thema-Karte uses a raw 12px corner radius instead of `rounded-xl`.
- The Thema-Karte's label ("Themen-Ort · Viertel 05 · zweigt bei Kapitel 5 ab") is set in DM Mono 500 in mixed case, where the Label style is uppercase as typed (see Typography). It is therefore a plain `<p>`, not a `MonoLabel`, which would force it to uppercase.
- The `input` variable in Figma is lighter than Feldlinie in the code (1.5:1 on Archivstein, 1.8:1 in Dark), so the Werk selector is drawn with a border below 3:1 (see Inputs). Take over the values of `variables-kartei.css` in Figma.
- Sheets and drawers have no shadow in the kit (`shadow/overlay` is zero). A proposal of `0 8px 24px` in Graphit at 12% is not in the Kartei theme; it stays provisional.
- Reading state is decided (issue #64, epic #188): a page counts as gelesen once opened, stored per page in the browser; "Rundgang neu beginnen" is built (issue #200): it resets the Rundgang at once, with no confirmation, and shows whenever a Lesezeichen exists. T01 Wiederkehr and the Lesezeichen are built (issue #202): the Wiederkehr now shows in the Startseite's hero and the header's "Ihre Wege" menu (issue #218), read from stored visits after hydration — see the Startseite bullet below for its own accepted deviation. The Stopp, Routen-Stopp, Weg-Leiste (Rundgang mode) and Fortschritt now read the stored visits (issue #196, `station-stopp.tsx`'s `stationNavStatus(es)`/`gelesenStationCount`): "gelesen" (not Figma's own internal `gesehen` variant name — the glossary avoids it), "aktuell" for the Station whose page it is, "offen" otherwise. The Mini-Stadtplan's Plan-Feld and the Themen-Weg's Weg-Linie now read the stored visits too (issue #197, `viertelStatus`/`kapitelStatus`): "gelesen", "aktuell" for the current place (Plan-Feld only; a Weg-Linie has no current state), "offen" otherwise. The server-rendered markup still can't know a visitor's own stored visits (a static export's own Server Components run once, at build time), so it renders the Erstbesuch default (every Stopp "offen" but the current one; every Plan-Feld "offen" but the current one; every Weg-Linie "offen") until the client reads `localStorage` after hydration.
- The Plan-Feld's "gelesen" fill breaks the Token Rule's Schieferblau don't (`chart-4`, "illustrations only, never UI"): Figma's own "besucht" variant (component set 36585:8629) binds it there, not to a role this doc would otherwise sanction for UI. The code follows Figma over the don't-rule (issue #197). That fill also sits at the same lightness as "aktuell"'s Petrol in both themes (`variables-kartei.css`: `chart-4` and `primary` share an OKLCH L within 0.01), a hue-only difference a reader who can't tell Petrol from Schieferblau apart wouldn't see — "gelesen" also gets a Haarlinie border, not in Figma, so the two stay distinct by shape, not colour alone. The Weg-Linie's own "gelesen" variant (Figma 36531:11523) is also a colour swap only (Petrol vs. Pappe); the code widens it too for the same reason, rather than leaving it colour-only.
- The review screenshots `plan-feld-kontexte-{390,768,1024,1440}-{light,dark}.png` (kept local in the git-ignored `review-evidence/`, no longer in the repo) have only two distinct images per theme (390 matches 1024, 768 matches 1440 byte-for-byte), captured independently and reproduced on a second pass: the Mini-Stadtplan and its Plan-Felder have no responsive class at all (`mini-stadtplan.tsx`, `plan-feld.tsx`), so the 26px tiles never change shape or colour by viewport; the only thing that could still vary the rendered bytes is sub-pixel anti-aliasing from the tile's vertical offset in the page. Checked via `getBoundingClientRect()` on `/wissensstadt/stadt/kontexte`: the offset's fractional pixel is `.5` at both 390 and 1024, and `0` at both 768 and 1440 (390→y=380.5, 1024→y=1930.5, 768→y=2390, 1440→y=1565), which is exactly the pairing in the files. Not a scripting bug or mislabeled evidence — four genuinely independent captures of a viewport-independent component landing on two sub-pixel buckets.
- The Zentrum page (`/wissensstadt/stadt/zentrum`) has no Figma frame. Epic #92 specs it as the Viertel composition (T02) without Steckbrief and Aufsätze; the code follows that.
- The Weg-Leiste switches by container width, not viewport (issue #112, `@container`): its Info block moves beside the Stopps from `@3xl` (768px of its own width), and the Stopps stay in one un-wrapped row from `@xl` (576px). The Breakpoints table's "Desktop" column would suggest `md` (issue #98). Figma T02@768 (36626:9182) draws Info and the nine Stopps side by side in a 688px-wide frame (a 40px page margin); the page sections around the Weg-Leiste in code give it only 576px at 768 (`PageSection`'s `md:px-24`), not enough room for both side by side without wrapping the Stopps. So Info stacks above them below `@3xl`, which lands at about 1024 in the page. The container thresholds are chosen to match the viewports (768, 1024) the old `md`/`lg` switches had.
- The Thema pages (review #127, T09a `36603:12965`, T09b `36603:14391`) differ from Figma in four accepted ways. (1) The Ortsleiste on the Leitthema puts "←" before the first Themen-Ort, which Figma leaves bare; on a Themen-Ort page the neighbour that is a Themen-Ort shows its `shortTitle` ("Netzwerk" for "Netzwerk der Innovatoren"), not the full title, so the row fits at 390 and 768. (2) At 390 and 768 the Ortsleiste neighbours stay in one row, where Figma T09b stacks them. (3) In the Themen-Weg list the K label and "Lesen" are centred on the row, where Figma top-aligns them; the rows wrap to three lines on mobile. (4) The Themen-Ort eyebrow badge ("zweigt bei Kapitel 5 ab") wraps below the label at 390, where Figma wraps the label beside it. The Zitat attribution ("Xenia · Präsentation zum Thema …"), the chapter titles, the Abschnitt counts and the Themen-Ort bodies in Figma are real Xenia texts; the code shows placeholders until the content epic lands. Dark mode has no Figma reference; it was checked for contrast and overflow only.
- The desktop header's current area (issue #81) has no dedicated active state in Figma: the screens draw it as the NavigationMenu item's `State=Hover` variant, the same Pappe pill a pointer hover shows. The code gives the current entry a real active state (`aria-current="page"`, `data-active`), which happens to render identically to Hover since both map to `bg-muted`.
- The Startseite (review #133, T01 Erstbesuch `36579:8617`, `36623:17167`, `36623:16230`, `36623:17862`) differs from Figma in three accepted ways. (1) The Rundgänge band is tinted Pappe, where Figma draws a Mint band (decided in issue #131 for contrast with the cards). (2) The Zentrum tile reads "Zentrum" with no description, and the Märkte tile reads "Märkte & Kooperation" (Figma: "Der Stadtplatz" with a sentence, "Märkte"); the tiles show the page titles from the content graph (ADR-0003, issue #113). (3) The Rundgang route reads the full chain of Orte, where Figma abbreviates it to three. The empty Hero and testimonial and the Rundgang teasers are content gaps (#153); the layout deviations at 1024 and 768 are #154. Figma has no dark frames, so dark mode is judged against the light export's structure only. Aus der Bibliothek is not built and not reviewed.
- The Startseite's T01 Wiederkehr (issue #202, Figma `36579:10749`, `36623:19852`, `36623:18845`, `36623:20617`) has no "Willkommen zurück" band since issue #218. At 1440×784 that band was about 370px tall, pushed the hero below the fold and repeated the Rundgänge section. The hero's primary button resumes the Lesezeichen the reader opened last ("Fortsetzen" for a Rundgang, "Weiterlesen" for the Themen-Weg), with a Progress line and one caption line under it. "Weitere Wege", with a count Badge, opens the other Lesezeichen in a popover, and the header's "Ihre Wege" opens all of them on every page of the Wissensstadt. Both stay out of the page until the reader has a Lesezeichen. The Lesezeichen text names the Kapitel ("Kapitel 3 von 8"), not an Abschnitt, because `themenWegLesezeichen` resolves to a Kapitel. The Figma frames show this state: `Xenia / Home / Hero` has a `Zustand=Wiederkehr` variant, the header sets carry an "Ihre Wege" Boolean (component `Xenia / Site / Ihre Wege`), and `Xenia / Site / Wege-Popover` with its `Wege-Zeile` rows sits on the Components page; the frames "Ihre Wege geöffnet" and "Menü offen" at the bottom of page 1 show the open states. The Figma Progress has five steps (0 to 100% in quarters), where the code draws any value. The `Xenia / Lesezeichen` component stays in Figma although lesezeichen.tsx is now unused.
- Branding edges (issue #218), also in Figma through a `Kante` Boolean on the header sets and the edges on Bild-Hero, Ortsleiste, Ebenen-Leiste and Footer: the Startseite's hero and the "Alle Viertel im Überblick" section on `/wissensstadt/stadt` are `secondary` bands; every Bild-Hero ends in a 12px `secondary` edge; the header carries a 4px `secondary` line, which a page with a Place bar hides because the Place bar draws that line under itself; the Separator above the footer's copyright line is 4px `secondary`. All run edge to edge. Dark mode uses the same `secondary` token.
- The legal pages and the Sitemap (review #137, Impressum `36617:15040`, Datenschutz `36617:15354`, Sitemap `36617:15595`) differ from Figma in three accepted ways. (1) The Ortsleiste has no "Kontakt ›" parent; no Kontakt page exists and no Kontakt link may remain. (2) Datenschutz has the "Lesezeichen auf diesem Gerät" section, as built in issue #203: reading state is stored per page in the browser (issue #64, see above). (3) Figma still groups the Sitemap into Entdecken, Lesen, Projekt and Service; the code groups it by Strang (issue #327) and keeps Service for the shared pages. Figma has no dark frames of these pages, so dark was checked for contrast and layout only. The defects found are #156 (Sitemap Ortsleiste), #157 (Sitemap columns), #158 (legal body copy and measure) and #159 (footer).
- The Bibliothek-Liste (`/wissensstadt/bibliothek`, epic #180 issue #182, T·A `36757:11679`) differs from Figma in two accepted ways, both out of scope for the epic (no Figma-complete design, search returns with a site-wide search): (1) it has no "In der Bibliothek suchen …" search field; (2) its tabs are "Alle | Aufsätze | Dossiers | Mosaik-Bausteine", without the "Literatur" tab Figma shows, since no Literatur content type or page exists.
- The Bibliothek-Liste and the Aufsatz page name the Werk an Aufsatz belongs to (issue #322), which Figma doesn't draw. In the list it is a text link below the Umfang line. On the Aufsatz page it is a card in the right column below the Viertel, and it stands in the eyebrow when there is no Viertel. The reading time of a Begleittext rounds up like every other one, where Figma rounds down (1.495 Wörter, 7 Min.).
- The Mitwirkende page (issue #221, Figma page 5 section D `37023:14694`) differs from Figma in two accepted ways. (1) The footer component in the Figma library still reads "Menschen"; only the four Mitwirkende frames override the link text to "Mitwirkende", so the other frames show the old label until the component is renamed. (2) Figma has no dark frames, so dark was checked for contrast and layout only.
- The text components of a Werk (issue #315) differ from Figma in two ways. A Matrix scrolls once its longest words no longer fit, where Figma fixes the column widths. The short form below a formula ("abgekürzt …") is Graphit like the rest, not Bleigrau.
- The links between a district in a Teil and its Viertel (issue #323) aren't drawn in Figma. In the text it is the text link with an arrow of the Atelier pages ("Zum Viertel …", Schibsted Grotesk) under the district's heading, so the heading stays source text. On the Viertel page the district is the last kind of row in "Mehr aus dem Viertel", with the Badge "Werk", the heading as its title and "Information 2015 · Teil II" below it.
- The Leseseite (issue #318, Figma `37129:8266`) differs from Figma in five ways. From `xl` the text column is 760px wide (Figma 608px), so that less of the page beside it stays empty. Below `xl` it keeps 608px: the column at `lg` leaves 640px, and a wider text would wrap anew there and lose the reader's place. Figma draws the search field (#325) only empty, so the hits below it, their number and the clear button are our own; text typed below `lg` is 16px (Figma 14px), because iOS zooms the page into a smaller field. The sticky bar (#319) pads its sides 24px at 768, by the Content width rule (Figma 40px). The sheet is 90% of the screen high, 87.5% from `md`: the heights Figma draws (760 of 844px, 900 of 1024px), but they also fit a phone held sideways. Figma greys a Teil without a title in the tree; every Teil has a title ([ADR-0008](../../adr/adr-0008-werk-teil-and-werkgeschichte.md)), so none is grey and no page has Figma's note "Titel fehlt" (`37129:15990`).
- The headers (issue #326) differ from Figma in four ways. (1) Icon buttons are 32px with a 16px icon, as everywhere in the code (Figma 36px and 20px). (2) From `lg` to `xl` the header row has smaller gaps and 6px beside each link (Figma 8px): Figma draws five areas for the Wissensstadt, and with Mitwirkende and "Ihre Wege" the row would not fit at 1024. (3) From 428px the mobile header keeps the GitHub button, which Figma hides at 768 too. (4) Below about 360px the tagline wraps, so that nothing leaves the window.
- The Werk page (issue #321) links to the Werkgeschichte at its end for every Werk with an entry there. Figma draws that section only for VitaFutur, the one Werk with several versions. The link in the head and the line with the years do follow Figma and need several versions.
- The Werkgeschichte (issue #321) keeps the sizes the Zeitleisten-Eintrag has in the Chronik: a 1px line (Figma 2px), text at 16px (15px) and a title at 24px, 20px on mobile (26px), the year at 36px (40px) and the dot 8px from the top (16px).
