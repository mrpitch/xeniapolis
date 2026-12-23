---
type: adr
title: 'ADR-0005: Bibliothek and Chronik URL rules'
description: Aufsatz, Dossier and Mosaik-Baustein resolve to /bibliothek/{slug}; Ereignis resolves to /chronik/{slug} — the three Bibliothek kinds read as one flat collection to a visitor, even though a separate subfolder per kind tells them apart on disk.
tags: [adr, content, routing, urls, bibliothek, chronik]
status: accepted
date: 2026-11-29
---

# ADR-0005: Bibliothek and Chronik URL rules

> The addresses below have changed: [ADR-0007](adr-0007-two-straenge-under-one-brand.md) puts them behind `/wissensstadt` and holds the current table. The rest of this decision stands.

## Context and Problem Statement

Issue #190 (epic #180, Bibliothek & Chronik) adds two new content kinds to the Bibliothek area — Dossier and Mosaik-Baustein — alongside the existing Aufsatz, plus a new Ereignis kind for the Chronik area. ADR-0003 gave Aufsatz the URL `/bibliothek/aufsaetze/{slug}`, its folder path. A visitor reads the Bibliothek as one collection of texts, not three separate ones, so Dossier and Mosaik-Baustein following the same `/bibliothek/aufsaetze/…`-style pattern — each under its own path segment — would read as three sibling collections instead of one, and would need their own hub routes (`/bibliothek/dossiers`, `/bibliothek/mosaik-bausteine`) the design doesn't call for. The loader still needs the three kinds filed separately on disk, since a document's type is decided by its folder location, not a frontmatter field.

## Decision

Aufsatz, Dossier and Mosaik-Baustein all resolve to `/bibliothek/{slug}`: the Bibliothek area's own URL plus the document's own folder slug, dropping its on-disk subfolder (`bibliothek/aufsaetze/`, `bibliothek/dossiers/`, `bibliothek/mosaik-bausteine/`), which exists only so the loader can tell the three kinds apart. Ereignis resolves to `/chronik/{slug}`, the same shape, under its own `chronik/` folder. Because all three Bibliothek kinds now share one flat URL namespace, two of them picking the same slug collides — checked once, across all three published lists together (`src/lib/content/bibliothek.ts`), and fails the build the same way any other content problem does (`ContentValidationError`).

Aufsatz's URL changes from `/bibliothek/aufsaetze/{slug}` (ADR-0003) to `/bibliothek/{slug}`; its location rule is unchanged (its files stay at `bibliothek/aufsaetze/<slug>/`), only its URL rule (`src/lib/content/urls.ts`'s `bibliothekUrl`, replacing `pathUrl` for this type).

## Consequences

- Good: The Bibliothek reads as one collection at `/bibliothek/{slug}`, matching how a visitor encounters it, while each kind still gets its own location rule and schema.
- Good: Adding a fourth Bibliothek kind later reuses `bibliothekUrl` and the shared slug check; no new URL rule or hub route to design.
- Bad: The old `/bibliothek/aufsaetze/{slug}` URLs and the `/bibliothek/aufsaetze` hub route are gone; every link to an Aufsatz and its dedicated route moved to the new URL.
- Bad: A slug is no longer unique within its own kind alone — it must be unique across Aufsatz, Dossier and Mosaik-Baustein together, which the author has to keep in mind when naming a new document's folder.

## Considered Options

- Keep each kind under its own path segment (`/bibliothek/aufsaetze/{slug}`, `/bibliothek/dossiers/{slug}`, `/bibliothek/mosaik-bausteine/{slug}`), matching the folder path exactly, the same rule Aufsatz already had. Rejected: three sibling collections instead of one flat Bibliothek, and a hub route per kind the design doesn't ask for.
- Make the folder path itself flat (`bibliothek/{slug}/`) and distinguish the three kinds by a frontmatter field. Rejected: a document's type is decided by its location, not a frontmatter field (content-layer.md); singling out one type by a field would be the one exception to that rule.
