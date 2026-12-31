---
type: adr
title: 'ADR-0009: A Schaubild opens in the Kartei look, with the original drawing one switch away'
description: A Schaubild redraws a diagram of a Werk in the Kartei look and shows that drawing first; shapes, texts and positions stay the author's, and so does the image in the Teil.
tags: [adr, design, atelier, schaubild, abbildung, kartei, original]
status: accepted
date: 2026-12-30
---

# ADR-0009: A Schaubild opens in the Kartei look, with the original drawing one switch away

## Context and Problem Statement

The Werke of the Atelier für Innovationen carry dense diagrams, most of them made as PowerPoint slides. A Teil shows each one as an image in an Abbildung, where most of the lettering is too small to read. Epic #356 gives such a diagram a page of its own, the [Schaubild](../reference/glossary.md#the-atelier), and draws it there from the shapes and texts of the slide.

Drawing from shapes means choosing how they look. The site can use the author's colours and fonts, or its own Kartei look. [PRODUCT.md](../../PRODUCT.md) says that nothing alters the original, and a diagram in other colours and fonts could be read as an alteration. This ADR says why the Kartei drawing is allowed, what it must keep, and which drawing a reader sees first.

## Decision

**A Schaubild has two drawings.** The Kartei drawing uses the site's colours and fonts. The original drawing uses the author's. It is not the image in the Teil: both drawings come from the same shapes, and one switch on the page changes between them.

**The Kartei drawing is the default.** The owner decided this on 2026-12-30. A reader who opens a Schaubild sees the Kartei drawing first and can switch to the original.

**The redrawing keeps every shape, text and position.** Apart from the two exceptions below, it adds, drops, moves and rewords nothing. The page may hide small lettering until the reader zooms in, or fade what a Blickpunkt does not speak of, but the drawing still contains it. Only the look changes: colours, line styles, fonts, and the size of the lettering where a font needs it to fit its shape. Where the author's colours tell kinds of shapes apart, the Kartei drawing gives each kind a look of its own.

**One exception: what nobody can see in the original.** Some slides hold words in the colour of what lies under them, such as black on the black sheet. Others hold a shape that another one covers completely, such as the ellipse "Grand Design" in Abbildung 3-10 and 4-8. The Kartei drawing could show them, and that would add something the author left unseen. The owner decided on 2026-12-31 that such words and such a shape may be left out of the scene, and so of both drawings. A scene may also keep them. The owner approves each one in the check before release, and the commit names it (issue #380).

**A second exception: blank lines in a crowded label.** The author pushed some words into place with blank lines. Where the words don't fit their form in the Kartei typefaces, the Kartei drawing drops these lines before it makes the words much smaller, so the words can move inside their form. No word is lost, and the original drawing keeps the lines. Issue #385 holds what is left to solve about such labels.

**The image in the Teil stays the author's.** The Abbildung and its Vollbild are unchanged. The Schaubild is an addition to them, never a replacement.

**The owner checks each Schaubild before release.** They compare it with the original once. An Abbildung whose drawing loses or distorts something stays an image and gets no Schaubild. A Schaubild without an Abbildung is not released in that case.

## Consequences

- Good: A Schaubild looks like the rest of the site, and the Kartei drawing can follow the dark Darstellung.
- Good: Every Schaubild can show the original drawing, and where it belongs to an Abbildung, the Teil shows the author's image.
- Bad: The first thing a reader sees on the page is not what the author drew. The switch has to be easy to find.
- Bad: The author's exact colours are lost in the Kartei drawing. A colour that carried a meaning nobody noticed is only in the original.
- Bad: Every kind of shape needs a look in the Kartei drawing, and both drawings have to be maintained.
- Bad: The check against the original is done by hand, for every Schaubild.

## Considered Options

- The original drawing as default and the Kartei drawing as the option. This was the fallback if the owner had refused the redrawing as default, and it was not chosen. It is closest to the author, but the page opens in colours and fonts foreign to the site. Changing to it later means changing which drawing opens first, because both exist anyway.
- Only the original drawing. It needs no exception in PRODUCT.md, but has no version in the look of the site.
- Only the Kartei drawing. It needs no switch, but a reader could not check the redrawing on the page.
- Only the image, larger. Nothing is redrawn, but the lettering blurs when enlarged and no label can be linked to the text.
