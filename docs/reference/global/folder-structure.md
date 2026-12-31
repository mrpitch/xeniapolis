---
type: reference
title: Folder structure
description: Where code lives under src/ (app, components, lib, content), which folder belongs to which Strang, how files are named, and when a concern in src/lib gets its own domain folder.
tags: [architecture, folder-structure, conventions, components, lib, content, strang]
status: stable
last_reviewed: 2026-12-23
authoritative: true
---

# Folder structure

```text
src/
├── mdx-components.tsx   the MDX component map and the per-document body image override
├── app/                 routes: layouts, pages, metadata, generateStaticParams
├── components/
│   ├── ui/              shadcn primitives and the registries keyed by name or ID (icons.tsx, illustration.tsx)
│   │   └── illustrations/  one generated module per drawing, plus IllustrationFrame
│   ├── pro-blocks/      shadcndesign Pro Blocks, one folder per block category
│   ├── utils/           providers without markup of their own (theme-provider.tsx)
│   └── <feature>/       project components by feature: layout/, viertel/, rundgang/ …
├── content/             MDX content (ADR-0002) and the JSON of the Schaubilder, one top folder per Strang (ADR-0007)
│   ├── index.mdx                   the Landingpage at /
│   ├── wissensstadt/               Städte des Wissens
│   ├── atelier-fuer-innovationen/  Atelier für Innovationen: the Einstieg and one folder per released Werk
│   ├── <seite>/                    shared Seiten: impressum/, datenschutz/, sitemap/
│   └── menus/, site.json           Menus and site data
└── lib/
    ├── styles/          globals.css, theme.css, variables-<theme>.css, pro-blocks.css, fonts/
    ├── utils/           pure functions, one per file
    ├── hooks/           React hooks
    └── <domain>/        a concern with internals of its own, such as content/ for the content graph
```

## Strang folders

A document's top folder under `src/content/` decides its Strang and the start of its address ([ADR-0007](../../adr/adr-0007-two-straenge-under-one-brand.md)).

| Folder in `src/content/`     | Strang                   | Address                      | Routes in `src/app/`                                                                            |
| ---------------------------- | ------------------------ | ---------------------------- | ----------------------------------------------------------------------------------------------- |
| `wissensstadt/`              | Städte des Wissens       | `/wissensstadt`              | `(site)/wissensstadt/`, the Station pages in `wissensstadt/`, and `[[...slug]]/` for the Seiten |
| `atelier-fuer-innovationen/` | Atelier für Innovationen | `/atelier-fuer-innovationen` | `[[...slug]]/` for every type: the export fails for a dedicated route without a page            |
| none, `index.mdx` itself     | shared                   | `/`                          | `[[...slug]]/`                                                                                  |
| any other folder             | shared                   | `/<folder>`                  | `[[...slug]]/`                                                                                  |

- `src/app/(site)/layout.tsx` gives every route in the group the header of the Wissensstadt, so only routes of that Strang go there. A Station page has the Rundgang-Leiste instead of the header and sits outside the group.
- The areas of the Wissensstadt (`stadt/`, `leitthema/`, `themen/`, `rundgaenge/`, `bibliothek/`, `chronik/`, `mitwirkende/`) sit inside `wissensstadt/`. The build rejects them at the top of `src/content/`. What goes in each: [Content layer](../content/content-layer.md#content-types).

## Content directories outside src

| Path                        | Contents                                                                              |
| --------------------------- | ------------------------------------------------------------------------------------- |
| `e2e/__fixtures__/content/` | A small Wissensstadt and four Werke with invented text, built by `pnpm build:fixture` |
| `content-local/`            | Unreleased texts for a local build, gitignored                                        |

A build reads them through `CONTENT_DIR`: [Content layer](../content/content-layer.md#building-another-content-directory).

## cdk/

`cdk/` holds the AWS CDK app that defines the hosting (issue #4). It is a separate pnpm package with its own `package.json`, lockfile and `pnpm-workspace.yaml`, independent of the Next.js app's dependency tree. The root ESLint config, `tsconfig.json` and `vitest.config.mts` exclude it, so `pnpm check` does not cover it. One file is shared: `scripts/pages-check.mts` imports `cdk/lib/url-function.ts` for the redirect rules, so that file must stay free of imports. Its own `pnpm typecheck` and `pnpm test` run in the `cdk` job of the CI workflow. See `cdk/README.md`.

| Path                   | Contents                                                                                                   |
| ---------------------- | ---------------------------------------------------------------------------------------------------------- |
| `cdk/bin/cdk.ts`       | App entry point, instantiates both stacks                                                                  |
| `cdk/lib/`             | `cert-stack.ts`, `cdk-stack.ts` (the main stack), `url-function.ts` (the CloudFront Function), `config.ts` |
| `cdk/test/`            | Jest tests against the synthesized templates and the CloudFront Function                                   |
| `cdk/.env.cdk.example` | Every environment variable; the real `.env.cdk` is gitignored                                              |

## Files

| Rule                 | Detail                                                                                            |
| -------------------- | ------------------------------------------------------------------------------------------------- |
| File names           | kebab-case: `viertel-tile.tsx`, `use-media-query.ts`, `slugify.ts`                                |
| One concern per file | A component file holds one component plus its private helpers. A `utils/` file holds one function |

## src/components

| Folder              | Contents                                                                                                                              | Written by                                                                       |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| `ui/`               | shadcn primitives, `icons.tsx`, `illustration.tsx`, and the project's own presentational primitives (`GangartKarte`, `ViertelKachel`) | `shadcn add`, then adapted; the project's own primitives by hand                 |
| `ui/illustrations/` | One generated module per drawing plus its test, `illustration-frame.tsx`, the shared test helper `expect-token-coloured-svg.ts`       | `pnpm illustration:export`; by hand only `illustration-frame.tsx` and the helper |
| `pro-blocks/`       | Pro Blocks (`shadcn.proBlocksDir` in `agents.yaml`)                                                                                   | `shadcn add @shadcndesign/<block>`, then adapted the same way                    |
| `utils/`            | Client providers and wrappers                                                                                                         | the project                                                                      |
| `<feature>/`        | Project components, named after the glossary term they show                                                                           | the project                                                                      |

Feature folders use the domain language of [the glossary](../glossary.md): `viertel/`, `rundgang/`, `thema/`, `layout/` for header, footer and Menus, plus the page-level layout components (`PageSection`, `SectionTitle`) every other feature composes its own sections from — not `ui/`, since `SectionTitle` builds on a Pro Block (`Tagline`), and `ui-layer-imports` keeps a shadcn primitive from depending on one.

## src/lib: type-based or domain-based

`src/lib/` mixes two kinds of folder on purpose:

- Type-based folders hold thin, stateless, single-file concerns.
- Domain-based folders hold a concern with internal complexity.

A concern gets a domain folder once it needs at least two of these:

- its own adapter or adapters
- its own test files
- several collaborating internal files

| Type-based folder | Contents                                                                             |
| ----------------- | ------------------------------------------------------------------------------------ |
| `styles/`         | CSS, theme variables and font definitions: [Theme system](../design/theme-system.md) |
| `utils/`          | Pure functions                                                                       |
| `hooks/`          | React hooks (`aliases.hooks` in `components.json` points here)                       |

A hook built on modules of one feature stays in that feature's folder, because `src/lib/` doesn't import from `src/components/`: `components/search/use-search.ts`.

| Domain folder    | What it owns                                                                                                                                                                                                                                                |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `content/`       | The content layer of epic #23: loader, frontmatter schemas per content type, the content graph                                                                                                                                                              |
| `reading-place/` | Where the reader jumped from on a page, kept in the history entry for Back (issue #319), and the jumps to a chapter or a footnote that the router would not make                                                                                            |
| `picture-zoom/`  | Zooming and moving a picture at full screen or the drawing of a Schaubild: the arithmetic, and the hook with keys, wheel and pointers (issues #317, #360)                                                                                                   |
| `schaubild/`     | What a node of a Schaubild is in the Kartei drawing: its kind and its words, for the drawing and for the selectors of a Lesegang, the mark of a gap in its quotes, and the words of its texts that stand as labels in the picture (issues #361, #368, #371) |
| `dictionary/`    | The German UI dictionary (issue #26): lookup by key, interpolation                                                                                                                                                                                          |

A domain folder has an `index.ts` as its public API. Consumers import from `@/lib/<domain>`, never from a file inside it. One exception: `next.config.ts` imports `src/lib/content/content-dir.ts` directly, because the entry imports `server-only`. Lint enforces this for every folder in `src/lib/` except the type-based `utils/`, `styles/` and `hooks/`, static and dynamic imports alike (`restrictions/lib-domain-deep-imports`, `restrictions/lib-domain-deep-dynamic-imports`).

`src/lib/utils/` holds one pure function per file, named after it (`format-two-digits.ts` exports `formatTwoDigits`); lint rejects a second export (`restrictions/multiple-exports-syntax`). `src/lib/utils/cn.ts` re-exports `cn` from the `cn` package for registry items that import it through `aliases.utils`.
