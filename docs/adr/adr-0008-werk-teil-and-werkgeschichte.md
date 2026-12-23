---
type: adr
title: 'ADR-0008: Werk, Teil and Werkgeschichte as the content model of the Atelier'
description: A Werk is made of Teile and each Teil is one page, with a role, a state and a number in the Werk's style; one Werkgeschichte covers all Werke; an Aufsatz belongs to a Viertel or a Werk.
tags: [adr, content, atelier, werk, teil, werkgeschichte, aufsatz, bibliothek]
status: accepted
date: 2026-12-23
---

# ADR-0008: Werk, Teil and Werkgeschichte as the content model of the Atelier

## Context and Problem Statement

[ADR-0007](adr-0007-two-straenge-under-one-brand.md) gives the Atelier für Innovationen its Strang, its Einstieg and its URL rules. It names Werk, Teil and Werkgeschichte in the URL table without saying what they are. This ADR defines them (epic #297).

The Strang publishes four Werke by Helmut Volkmann: VitaFutur, Xenia, Information 2015 and Die Gestalt-Balance. They are books, not places in a city, so none of the Wissensstadt types fit. The manuscripts are also uneven. Xenia has a Prolog and stayed unfinished, Information 2015 counts its Teile in Roman numerals, Die Gestalt-Balance has a single Teil, a Teil of VitaFutur has no title, and several texts have gaps. The original texts stay verbatim ([PRODUCT.md](../../PRODUCT.md)), so the model has to describe these gaps instead of hiding them.

Most Werke also have shorter texts around them, such as talks and essays, and VitaFutur has earlier versions.

## Decision

**Three types, decided by location.** As for every other type, the place of the file decides what a document is.

| Type           | Location under `src/content`                | What it is                               |
| -------------- | ------------------------------------------- | ---------------------------------------- |
| Werk           | `atelier-fuer-innovationen/<werk>/`         | One book, with the overview of its Teile |
| Teil           | `atelier-fuer-innovationen/<werk>/<teil>/`  | One part of a Werk, with its text        |
| Werkgeschichte | `atelier-fuer-innovationen/werkgeschichte/` | One page on how all the Werke came to be |

The URL rules are in ADR-0007.

**A Teil is one page.** The whole text of a Teil is one document at one address, however long it is. Its chapters are headings in that text, reached by anchor. They are not documents and have no URL, number or type of their own. A Werk always has at least one Teil, and a Werk with a single Teil keeps the Werk page and the Teil page apart.

**A Teil has a role.** Its frontmatter names it. The role says where the Teil stands in the Werk.

| Role   | Meaning                        | Number |
| ------ | ------------------------------ | ------ |
| Prolog | stands before the first Teil   | no     |
| Teil   | belongs to the numbered series | yes    |
| Anhang | stands after the last Teil     | no     |

**A Teil has a state.** Its frontmatter names exactly one. The state is the most important thing to say about the Teil's manuscript as a whole, and the page tells the reader about every state except the first.

| State               | Meaning                                                                                 |
| ------------------- | --------------------------------------------------------------------------------------- |
| vollständig         | nothing to report                                                                       |
| Lücke               | the Teil has its title, but text is missing                                             |
| Titel fehlt         | the manuscript gives no title, whether or not text is missing too                       |
| nicht eingearbeitet | belongs to the Werk, but the author never worked it into the series; its role is Anhang |

A Teil without a title is shown as "Teil 4", derived from its number in the Werk's numbering style. Nobody invents a title for it.

Each single gap is also marked in the text, at the place where the manuscript breaks off, whatever the state is. Teil 4 of VitaFutur needs both: its state is Titel fehlt, and its text has three marked gaps. The number of gaps in a Werk is counted from these marks.

The state is not the Draft flag. A Teil in any state can be published.

**The numbering style is Arabic or Roman.** Teile are numbered 1, 2, 3 or I, II, III, as in the manuscript. The Werk's frontmatter sets the style once for all its Teile. The number itself is the position among the Teile with the role Teil, in the Werk's order file, and is never written in frontmatter. A Teil's URL uses its slug, so neither its number nor the style changes an address.

**`werkgeschichte` is a reserved slug.** A folder of that name directly in `atelier-fuer-innovationen/` is always the Werkgeschichte, never a Werk. ADR-0007 reserves the Wissensstadt's area names in the same place.

**There is one Werkgeschichte.** It covers all Werke in one timeline: the published version of each and the earlier versions behind it. The text of an earlier version is not published, and an earlier version is not a document.

**An Aufsatz belongs to a Viertel or to a Werk.** It names exactly one of the two; neither or both fails the build. Its location and address don't depend on which: every Aufsatz sits in `wissensstadt/bibliothek/aufsaetze/<slug>/` and is read at `/wissensstadt/bibliothek/{slug}`. The Bibliothek therefore also holds the Aufsätze related to the Werke, and the page of a Werk lists its own under the heading "Begleittexte".

## Consequences

- Good: A reader can search within a whole Teil in the browser, and a link to a chapter is an anchor on a page that exists anyway.
- Good: Every gap is marked the same way, and a reader can tell the mark from the original text.
- Good: Reordering Teile changes their numbers but breaks no link.
- Good: Aufsätze around a Werk need no new type, list or address. They use the Aufsatz page and the Bibliothek as they are.
- Bad: Pages get long. Some Teile have more than 18,000 words, about an hour and a half of reading, and need a table of contents that follows the reader.
- Bad: A chapter's anchor comes from its heading, and the second of two equal headings gets a counter. Correcting a heading breaks links to it, and no build rule or redirect catches that.
- Bad: `viertelId` stops being required on an Aufsatz. Code that takes an Aufsatz's Viertel for granted has to handle one without it.
- Bad: Missing text is recorded twice, as the state and as marks in the text, and the two can disagree.
- Bad: The number is a position, so it matches the manuscript only while every Teil before it is published. A Draft in the middle shifts the numbers after it.
- Bad: An Aufsatz about a Werk is read in the other Strang, as ADR-0007 already accepts.

## Considered Options

- One page per chapter, as an Abschnitt of the Leitthema has. Pages would be shorter, but the manuscripts number chapters twice, skip numbers and leave some without a title, so many addresses would have to be invented.
- One page per Werk. Xenia alone has about 149,000 words.
- Prolog and Anhang as types of their own. They differ from a Teil only in position and number, so each would repeat its schema, route and page.
- The number in the Teil's URL, as for a Station. A Prolog and an Anhang have none, and inserting a Teil would move the addresses after it.
- One Werkgeschichte per Werk. Only VitaFutur has earlier versions to tell, and the order in which the Werke followed each other would be lost.
- A new type for essays about a Werk, stored in the Atelier. It would keep the reader in the Strang, but it would be an Aufsatz under another name, and the Bibliothek would no longer list every essay.
