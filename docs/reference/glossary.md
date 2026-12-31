---
type: reference
title: Glossary
description: Canonical definitions for domain terms — the shared vocabulary used by the codebase, docs, and AI agents.
tags: [glossary, domain, language]
status: stable
last_reviewed: 2026-12-31
authoritative: true
---

# Glossary

## Site structure

**Strang**
One of the two bodies of work under the Xeniapolis brand: Städte des Wissens (`/wissensstadt`) and Atelier für Innovationen (`/atelier-fuer-innovationen`). Each has its own front page, tagline and header Menu. A document's top folder decides its Strang; a document in neither is shared, such as the Impressum ([ADR-0007](../adr/adr-0007-two-straenge-under-one-brand.md)).
_Avoid_: Bereich, section, sub-site

**Landingpage**
The page at `/` that introduces Xeniapolis and leads to both Stränge. It belongs to neither.
_Avoid_: Startseite (for this page), home

**Startseite**
The front page of the Städte des Wissens (`/wissensstadt`). Not the Landingpage.
_Avoid_: Landingpage, homepage

**Einstieg**
The front page of the Atelier für Innovationen (`/atelier-fuer-innovationen`).
_Avoid_: Startseite, Landingpage (for this page)

**Navigation**
The hierarchy of content as it sits in the site: parents, children, siblings and their order. Sidebars, breadcrumbs and previous/next links are views of it; nobody writes it down separately.
_Avoid_: sitemap (for this meaning), menu

**Menu**
A hand-curated, ordered list of links, such as the header links of a Strang or the legal pages. It points at content or external addresses and takes titles and addresses from its targets instead of restating them.
_Avoid_: navigation, nav

**Werkzeugleiste**
The icon buttons in the header that call a site service — such as choosing the Darstellung — or leave the site for a service link, such as the GitHub link, rather than lead to content. Not a Menu, which points at content, and not Navigation.
_Avoid_: toolbar, actions

**Darstellung**
The colour variant a visitor chose for the site: Hell, Dunkel or System. The choice is remembered on the visitor's device.
_Avoid_: theme, mode, colour scheme

**Short title**
An optional shorter name a document carries for places where space is tight: Menus, breadcrumbs, previous/next links. The document owns it; links never rename their target.
_Avoid_: nav title, menu label

**Seite**
A plain page without a content type of its own, such as the Startseite, an area's landing page, Impressum or Datenschutz.
_Avoid_: page (for the Wissensstadt types), Artikel

**Draft**
A document that is written and checked but not yet published.
_Avoid_: Entwurf, unpublished, hidden

**Sitemap**
A generated page and `sitemap.xml` file that list every published document in Navigation order, derived from the content graph; the page groups them by Strang. Distinct from Navigation, which is the hierarchy itself.
_Avoid_: site map

## The Wissensstadt

**Viertel**
One of the eight districts of the Wissensstadt, each standing for a design focus. It has a fixed number (01–08), a name and an illustration.
_Avoid_: Stadtviertel, Stadtteil, district

**Hinweis**
A Viertel's optional link to one other document, of any type, resolved to that document's Short title and URL. Not every Viertel sets one.
_Avoid_: hint, tip, cross-reference

**Stadtplan**
The arrangement of the Zentrum and the eight Viertel on a 3×3 grid, the Zentrum in the middle. The Stadtplan, its small Mini-Stadtplan and the Weg-Leiste all draw it.
_Avoid_: map, city map

**Stadtplan-Hub**
The `/wissensstadt/stadt` page: the Stadtplan with its overview table, the landing page of the Stadt area. Not the Stadtplan itself (code: `StadtplanHub` vs `Stadtplan`).
_Avoid_: Stadtplan (for the page)

**Leitsatz**
A one-sentence statement set apart from the body text. Three kinds share the field name `leitsatz`: a Viertel's motto, e.g. "Erweiterte, kontextuelle Orientierungen haben konsensstiftende Wirkung."; an Abschnitt's own optional pull-quote, which is not tied to the Viertel's motto; and a Thema's, set in italic display serif in its Bild-Hero. The Leitthema's `zitat` is a separate field: an attributed quote with its Quelle, not a Leitsatz.
_Avoid_: Zitat (for a Leitsatz), motto (for the Viertel's, use Leitsatz)

**Steckbrief**
The short profile of a Viertel or the Zentrum: its Prozessansatz, Bauform and Prozessdokument. A Viertel's Steckbrief additionally names its place in the Stadtzentrum; the Zentrum's doesn't, since it is the Stadtzentrum.
_Avoid_: Profil, fact sheet

**Zentrum**
The Stadtplatz at the heart of the Wissensstadt, surrounded by the eight Viertel. It isn't a Viertel.
_Avoid_: Stadtplatz (as an entity name), Station 0

**Ort**
A Viertel or the Zentrum together — wherever a Station can stand. Not to be confused with Themen-Ort, a Thema presented as a single place.
_Avoid_: place, location

**Rundgang**
A guided walk through the Wissensstadt: an ordered sequence of Stationen with an introduction.
_Avoid_: tour, Stadtrundgang

**Route**
The order in which a Rundgang visits its Stationen, shown as "Die Route" on the Rundgang-Übersicht, in the Weg-Leiste and on the Rundgänge-Hub. It is a view of the Rundgang's Stationen, not a thing of its own, and not another word for the Rundgang.
_Avoid_: Rundgang (for the sequence alone), path

**Station**
One place on a Rundgang, with the city guide's text for that place. It usually stands at an Ort; some stand at none. Its marker on the Route is a Routen-Stopp, a numbered UI element; the Station itself is never called a stop.
_Avoid_: stop, step

**Rundgänge-Hub**
The landing Seite of the Rundgänge area (`/wissensstadt/rundgaenge`): all Rundgänge in their order, each with its route, and a short explanation of how a Rundgang works. It is a Seite with its own layout.
_Avoid_: Rundgänge-Liste, Rundgang overview (that is a single Rundgang's page)

**Rundgang-Leiste**
The top bar of a Station page, in place of the site Header: the Rundgang's name, "Station n von N", remaining time, progress, and the links "Route" and "Rundgang beenden".
_Avoid_: Rundgang header, progress bar

**Stationsnavigation**
The bar at the foot of a Station page with the previous and next Station and the Stopps of the whole Rundgang. Not the Navigation, which is the hierarchy of content.
_Avoid_: Station pager, previous/next (for the Station links alone)

**Stations-Bühne**
The stage beside a Station's text: the Ort's name and number, its illustration, the Mini-Stadtplan with the Ort marked, the Gangart switch and the link to explore the Viertel freely. A Station without an Ort shows only the Station number and the Rundgang's illustration.
_Avoid_: Station header, Station sidebar

**Thema**
One of the three XENIA themes. The Leitthema is the one told as a walk through the Viertel; the other two are Themen-Orte.
_Avoid_: topic, Themenschwerpunkt

**Leitthema**
The Thema "Eine Welt für morgen", told in Kapitel, each set in one Viertel.
_Avoid_: Themen-Weg (as an entity name)

**Kapitel**
One chapter of the Leitthema, set in one Viertel and made up of Abschnitte.
_Avoid_: chapter

**Abschnitt**
One readable section of a Kapitel, numbered within it (e.g. 4.3).
_Avoid_: section, Seite

**Gangart**
One of the two ways to visit the same Ort, a Viertel or the Zentrum: Schauen, a Rundgang's guided walk, or Lesen, the Leitthema's Kapitel (for the Zentrum, its Einführung). The Gangart-Box and the Gangart-Karten link to the other Gangart; a Gangart itself carries no reading state; the reader's Lesezeichen in it does.
_Avoid_: mode, way

**Themen-Ort**
A Thema presented as a single place instead of a walk. It branches off from one Kapitel of the Leitthema.
_Avoid_: Abzweig, Themenseite

**Themen-Hub**
The `/wissensstadt/themen` page: the landing page of the Themen area, showing the Themen-Triptychon and the Rundgänge-Hinweis. Not the Thema pages it links to (code: `ThemenHub`).
_Avoid_: Themen-Übersicht (the Figma name), Themen-Liste

**Themen-Triptychon**
The Leitthema and the two Themen-Orte as three square-cornered tiles on one Karteikarte surface, on the Themen-Hub.
_Avoid_: Themen-Liste

**Thema-Kachel**
One tile of the Themen-Triptychon: label, illustration, title, optional Teaser, meta line and one button. Not the Thema-Karte.
_Avoid_: Karte (for the tile)

**Thema-Karte**
The bordered card with rounded corners that presents a Thema on the Startseite and the Thema pages. Not the Thema-Kachel.
_Avoid_: Kachel (for the card)

**Teaser**
A Thema's optional, translatable one-line lead, shown on its Thema-Kachel and Thema-Karte. Not the meta description (`description`) and not the hero quote (Leitsatz).
_Avoid_: Anreißer, Kurzbeschreibung

**Rundgänge-Hinweis**
The closing box of the Themen-Hub ("Lieber geführt als selbst gewählt?") with a button to the Rundgänge. Not a Hinweis, which is a Viertel's link field.
_Avoid_: Hinweis (for this box)

**Aufsatz**
A self-contained essay belonging to a Viertel or a Werk, at least one of them. It is always read in the Bibliothek ([ADR-0008](../adr/adr-0008-werk-teil-and-werkgeschichte.md)).
_Avoid_: article, Artikel, Text

## The Atelier

**Werk**
One of the books published in the Atelier für Innovationen, such as VitaFutur or Xenia, made up of one or more Teile ([ADR-0008](../adr/adr-0008-werk-teil-and-werkgeschichte.md)).
_Avoid_: Buch, Band, Publikation

**Teil**
One part of a Werk, read as a single page however long it is. Its chapters are headings on that page, not Kapitel, which belong to the Leitthema. A Teil has a role, a state and, in the role Teil, a number.
_Avoid_: Kapitel, Abschnitt, Band

**Viertel-Verweis**
The link from a district described in the text of a Teil to the Viertel it became, set by hand for confirmed matches only. The Viertel links back to the district's heading.
_Avoid_: Hinweis (a Viertel's own link to one other document), cross-reference

**Role (of a Teil)**
Where a Teil stands in its Werk: Prolog before the numbered series, Teil in it, Anhang after it. A Prolog and an Anhang have no number.
_Avoid_: type, kind

**State (of a Teil)**
What to know about the manuscript of a Teil as a whole: vollständig, Lücke (text is missing) or nicht eingearbeitet (belongs to the Werk, but was never worked into its series). A Teil has one state; single gaps are marked in its text as well. Not Draft: a Teil in any of these states can be published.
_Avoid_: status, Draft (for an incomplete manuscript), Stand (the date of a text)

**Numbering style**
How a Werk counts its Teile, following the manuscript: Arabic (1, 2, 3) or Roman (I, II, III). One Werk has one style.
_Avoid_: number format

**Schaubild**
A diagram of a Werk on a page of its own, drawn from its shapes so that a reader can zoom in and every label stays sharp ([ADR-0009](../adr/adr-0009-schaubild-redrawn-in-kartei-look.md)). Most belong to an Abbildung, the image with its caption in a Teil; one that has none belongs to the Schaubild it lies in. A Schaubild and those that lie in it form a group. "Folie" is the source slide a Schaubild was taken from, not a term of the site. A Werk with Schaubilder has an overview of them, a page that lists each with a still picture.
_Avoid_: Folie, Abbildung (for the page), Diagramm, Grafik

**Lesegang**
The guided reading of one Schaubild: an ordered sequence of Blickpunkte that follows the text of the Werk. Not every Schaubild has one. The reader can leave it for "Frei", the whole picture without a guide, and come back to the same Blickpunkt. Not a Rundgang, which leads through the Wissensstadt; a Schaubild never has a Rundgang.
_Avoid_: Rundgang, Route, tour

**Blickpunkt**
One part of a Schaubild that a Lesegang leads to, with its own number, a Lesehilfe and the sentences of the Werk that speak of it. Not a Station, which is a place on a Rundgang; a Schaubild never has a Station.
_Avoid_: Station, Stopp, step

**Lesehilfe**
The few sentences at a Blickpunkt that tell the reader where to look and what they see. It is written for the site and is never the author's text; the quoted sentences beside it are, verbatim.
_Avoid_: Erklärung, Zusammenfassung, caption

**Lesekarte**
The card on a Schaubild that holds what there is to read. In a Lesegang it shows the current Blickpunkt.
_Avoid_: Karteikarte, sidebar, panel

**Beschriftung**
The words on one form of a Schaubild. The Lesekarte ties a word of its text to the Beschriftung that says the same; one that stands on two Schaubilder is a Verweis.
_Avoid_: Label (in German copy)

**Verweis (between Schaubilder)**
A label that stands, letter for letter, on two Schaubilder and so connects them. It is found by comparing the letters and digits of the labels, never set by hand; case, blanks, hyphens and punctuation don't count, so "Welt-Sichten" and "Weltsichten" are one. Not a Viertel-Verweis, which is set by hand and leads from a Teil to a Viertel.
_Avoid_: Hinweis (a Viertel's link to one other document), cross-reference

**Werkgeschichte**
The one page that tells how all the Werke came to be, as a timeline of their published and earlier versions. It gives no text of an earlier version. Not the Chronik, which tells the history of the Wissensstadt project.
_Avoid_: Chronik (for the Werke), Versionsgeschichte, changelog

**Fassung**
One version of a Werk, an entry in the Werkgeschichte with a date as precise as it is known. The current one is the version published here. An earlier one is not a document, and its text is not published. One whose outline is shown is also called a Vorstufe.
_Avoid_: Version, Ausgabe, Stand (the date of a text)

## Bibliothek and Chronik

**Bibliothek**
The site's archive of self-contained texts: Aufsätze, Dossiers and Mosaik-Bausteine. They are read outside the guided Rundgang or the Leitthema walk. It belongs to the Wissensstadt and also holds the Aufsätze related to the Werke, but not the Werke themselves.
_Avoid_: library

**Dossier**
A curated collection of original-source entries gathered under one theme, with an Umfang line and a Dauer computed from them.
_Avoid_: file, folder, Akte

**Dossier-Eintrag**
One Dossier's own original-source entry, with its own page, body and source link.
_Avoid_: entry (for this), item

**Mosaik-Baustein**
A building block drawn from one or more Abschnitte of the Leitthema, labelled by its Kapitel's number and its Abschnitte's own positions (e.g. "4_3").
_Avoid_: module, Modul, Kachel (for this)

**Ereignis**
A dated milestone of the Chronik with its own page, placed on the Chronik's timeline by its year.
_Avoid_: event

**Person**
Someone who worked on the project, with their own page under Mitwirkende and a place in the credits as Team or Partner. Not an Aufsatz.
_Avoid_: Mitwirkender (for the document), Aufsatz (for a biography)

**Chronik-Eintrag**
One Projekt or Presse milestone of the Chronik Seite's own timeline: a type Badge, meta line, title and text, with no page of its own — unlike an Ereignis, it may point to the Dossier that tells it in full.
_Avoid_: entry, timeline item

## Reading state

**Gelesen**
A page the reader has opened on this device. Opening is the only test: no scrolling to the end. A Kapitel or Rundgang is gelesen when every page in it is; aktuell and offen are derived from the same record and never stored.
_Avoid_: besucht, gesehen

**Lesezeichen**
The place where a reader stopped in a Rundgang or Themen-Weg: its most recently opened Station or Kapitel. Set automatically; the reader never places one by hand.
_Avoid_: bookmark, Merkzettel

**Wiederkehr**
A reader who has stored progress on this device. T01 Wiederkehr is the Startseite for them; a reader without progress sees T01 Erstbesuch, which is also what the static page always contains.
_Avoid_: returning user, Stammleser
