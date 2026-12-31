# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- People researching innovation, the knowledge society or the history of the 1990s digital society: academics, students, journalists.
- Practitioners of innovation and knowledge work looking for methods, for example the MOSAIK building blocks in the Viertel der Potenziale.
- Former Xenia participants and contemporaries revisiting the material.
- Curious first-time visitors with no background, who need a guided way in (the Rundgänge).

## Product Purpose

**Xeniapolis** is the umbrella brand over two Stränge, published as one site ([ADR-0007](docs/adr/adr-0007-two-straenge-under-one-brand.md)):

- **Städte des Wissens** (`/wissensstadt`) is a redesign of the existing site xeniapolis.de. It republishes **Xenia**, the Siemens AG research concept of the 1990s, "Städte des Wissens als Stätten der Begegnung", led by Dr. Helmut Volkmann, and makes the original material readable and findable again.
- **Atelier für Innovationen** (`/atelier-fuer-innovationen`) publishes the four Werke of Dr. Helmut Volkmann: VitaFutur, Xenia, Information 2015 and Die Gestalt-Balance.

The Landingpage at `/` introduces Xeniapolis and leads to each Strang that has published content, with equal weight. Impressum, Datenschutz and the Sitemap belong to neither Strang and keep their addresses at the root.

For the Städte des Wissens, success means a visitor can orient themselves in the concept, follow a guided path or go straight to a topic, and read the original texts.

## Positioning

The Städte des Wissens are laid out as a **Wissensstadt** the visitor walks through: one Zentrum, eight Viertel, Rundgänge, Themen, Bibliothek and Chronik. The city metaphor is the navigation itself, taken from the concept being published, not decoration on top of a document tree. The Atelier für Innovationen stands beside the city, with its own front page and header Menu.

## Capabilities and Constraints

- German only, for UI copy and content. Domain terms stay German and follow the project glossary (Zentrum, Viertel, Gestaltungsschwerpunkt, Stadtrundgang, MOSAIK, Medienspiegel and so on).
- The original Xenia texts are reproduced verbatim. Protected copy is never rewritten, summarised, split or merged.
- UI labels spell the Viertel "Potenziale". Original texts keep their own spelling.
- A Kapitel has one canonical home, read inside its Viertel: `/wissensstadt/stadt/<viertel>/kapitel-<n>/<m>` ([ADR-0007](docs/adr/adr-0007-two-straenge-under-one-brand.md)). Its files sit under the Leitthema, not under the Viertel; the Viertel page links to it and doesn't host a second copy.
- Static site (Next.js static export). No server features and no search backend.
- Full-text search over both Stränge, from a static index built with the site ([ADR-0006](docs/adr/adr-0006-search-with-pagefind-and-own-ui.md)).
- Returning readers continue where they left off. The reading state lives in the browser's local storage, with no accounts.
- Light and dark mode.
- Copyright in the original material: VIP Verbundforschung GmbH / Dr. Helmut Volkmann, Magnus Volkmann.

## Brand Commitments

- Xeniapolis is the visible name. The wordmark is "Xeniapolis" with the tagline of the Strang, "Xeniapolis · Städte des Wissens" in the Wissensstadt, with the Grundriss mark before it. Pages outside both Stränge, such as the Landingpage, show it without a tagline.
- Städte des Wissens and Atelier für Innovationen are the two Stränge under that name. Each Strang has its own front page, tagline and header Menu. Search, design system, footer and legal pages are shared.
- Readers are addressed formally, with "Sie".

## Evidence on Hand

- The original Xenia content, already migrated in the previous repository (`mrpitch/atelier-fuer-innovationen`, Xeniapolis section, including the Archiv with Medienspiegel and Präsentationen).
- Illustrations for the eight Viertel, the Zentrum (Stadtplatz) and three Themen, as components in the Figma file `ms4MqN4CJhsLTMTKqTSC8p`.
- No testimonials, quotes from users, visitor numbers or press claims beyond what the original Medienspiegel documents. Do not invent any.

## Product Principles

1. The original text is the product. Navigation and design serve reading it; nothing alters it. The one exception is the look of a Schaubild, which redraws a diagram of a Werk in the Kartei look. The redrawing keeps every shape, text and position, except words and fully covered shapes that cannot be seen in the original, and the original drawing is one switch away. The image in the Teil stays the author's ([ADR-0009](docs/adr/adr-0009-schaubild-redrawn-in-kartei-look.md)).
2. The city is the map. Every place in the Städte des Wissens has a location in the Wissensstadt, and the visitor can always tell where they are and how to get to the next place.
3. Several ways through one city: guided (Rundgang), by topic (Thema), by district (Viertel), or by archive (Bibliothek, Chronik). Switching between them must not lose the visitor's place.
4. Newcomers get a guided start. Returning readers get back to where they left off.

## Accessibility & Inclusion

WCAG 2.2 AA.
