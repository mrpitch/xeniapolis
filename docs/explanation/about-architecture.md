---
type: explanation
title: About the architecture
description: How a page gets from an MDX file to static HTML, how the two Stränge share one build, which ADR fixes each step, and how the design system is layered from tokens to project components.
tags: [architecture, concept, content, strang, static-export, design-system]
status: stable
last_reviewed: 2026-12-23
---

# About the architecture

How does a page of Xeniapolis get from a text file to the visitor, and where does each part of that path live?

The site is a Next.js static export with no CMS and no server. Content is files in the repository, MDX for the texts and JSON for the Schaubilder; the build turns them into HTML files. Four accepted ADRs fix the shape of that path.

## Two Stränge, one build

Xeniapolis is the umbrella over two Stränge ([ADR-0007](../adr/adr-0007-two-straenge-under-one-brand.md)). Städte des Wissens lives in `src/content/wissensstadt/` and is read at `/wissensstadt`. Atelier für Innovationen lives in `src/content/atelier-fuer-innovationen/` and is read at `/atelier-fuer-innovationen`. Every other document is shared, such as the Impressum at `/impressum`.

The top folder is the only thing that says which Strang a document belongs to, so the answer can't contradict the address. Pages ask the content graph for it and get the tagline, the logo's link and the header Menu that go with it. Everything else exists once: one repository, one export, one design system and one search index over both Stränge.

The address `/` belongs to neither Strang. It is the Landingpage, the document `src/content/index.mdx`, which leads to each Strang with published content. The host redirects the addresses from before the move, such as `/stadt/zentrum`, to the same path below `/wissensstadt`. That happens in a CloudFront Function, because a static export can't redirect by itself.

## From MDX to static HTML

```mermaid
flowchart LR
  mdx["MDX + frontmatter,<br/>JSON of the Schaubilder<br/>src/content"] --> loader["Loader<br/>Zod schema per content type"]
  meta["meta.json, Menus,<br/>site data"] --> loader
  loader --> graph["Content graph<br/>src/lib/content"]
  graph --> pages["Pages<br/>generateStaticParams"]
  graph --> chrome["Menus, breadcrumbs,<br/>previous/next"]
  graph --> seo["Metadata,<br/>sitemap.xml"]
  pages --> out["next build<br/>out/"]
  chrome --> out
  seo --> out
```

- The loader is our own code ([ADR-0002](../adr/adr-0002-own-content-loader-with-next-mdx.md)). Every cross-document rule (references, numbering, order, locale fallback) has to live in our code anyway, so a content framework would only add a second model of the same content. `@next/mdx` compiles the MDX bodies.
- The content graph is the one place pages, Menus, metadata and the sitemap read from. Each fact about a Viertel is written once and derived everywhere else, which is the failure of the old site this design answers: Viertel facts were written in six places there.
- URLs come from one rule per content type in the graph ([ADR-0003](../adr/adr-0003-urls-from-content-graph-rules.md)), not from file paths. A Kapitel belongs to the Leitthema but is read inside its Viertel, so its URL follows the reader's walk (`/wissensstadt/stadt/{viertel}/kapitel-{n}`), not the folder it is stored in (`wissensstadt/leitthema/`). ADR-0007 has the current table of rules.
- German pages have no URL prefix ([ADR-0001](../adr/adr-0001-unprefixed-default-locale-urls.md)). A static export can't detect a visitor's language, and German readers shouldn't carry `/de` for translations that don't exist yet.

Everything left of `out/` runs at build time. The browser gets HTML, CSS and the JavaScript of the few Client Components: theme switching, search and the reading state, for example. [Static export](../reference/react/static-export.md) lists what that rules out.

## The design system in layers

```mermaid
flowchart TB
  design["Figma file<br/>Kartei style mode"] --> tokens["Tokens<br/>variables-kartei.css, fonts/kartei.ts"]
  tokens --> theme["Tailwind theme<br/>theme.css"]
  theme --> ui["shadcn primitives (base-nova)<br/>components/ui"]
  theme --> blocks["Pro Blocks<br/>components/pro-blocks"]
  ui --> blocks
  ui --> project["Project components<br/>components/&lt;feature&gt;"]
  blocks --> project
```

Each layer only knows the one above it. A primitive reads `bg-primary`, not Petrol's value, so a token change in `variables-kartei.css` reaches every component without touching one. Primitives and blocks are installed by the shadcn CLI and then owned by the repository: the icon swap and the Kartei rules in [Kartei design system](../reference/design/kartei-design-system.md) apply to them like to any project component.

The style choice follows the [Kartei design system](../reference/design/kartei-design-system.md): `base-nova` installs 32px buttons and inputs and 24px small buttons, the control sizes the Kartei screens use. Its primitives come from Base UI, so composition goes through Base UI's `render` prop.

## Where to go next

- [Folder structure](../reference/global/folder-structure.md)
- [Theme system](../reference/design/theme-system.md)
- [shadcn setup](../reference/components/shadcn-setup.md)
