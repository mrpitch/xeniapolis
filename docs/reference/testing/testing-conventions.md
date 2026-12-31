---
type: reference
title: Testing conventions
description: Vitest setup, where test files and fixture content directories live, how content:check tests itself, and the e2e/ Playwright checks against the built export.
tags: [testing, vitest, fixtures, content, playwright, e2e]
status: stable
last_reviewed: 2026-12-30
authoritative: true
---

# Testing conventions

Vitest is the test runner (`pnpm test` → `vitest run`). `vitest.config.mts` at the repo root aliases `@` to `src`, matching the `@/*` path in `tsconfig.json`, so a test imports the same way application code does.

## Test file location

A test file sits next to the code it tests, named `<file>.test.ts` (`.test.tsx` for a component): `src/lib/content/graph.test.ts` tests `src/lib/content/graph.ts`, and `src/components/viertel/viertel-teaser-card.test.tsx` tests `viertel-teaser-card.tsx`. Each component gets its own test file, even when another component renders it. There is no separate `test/` or `__tests__/` tree.

**Exception: `cdk/`.** The CDK subproject is its own package and uses Jest, not Vitest. Its tests live in `cdk/test/` (the layout of the sibling project ms-kanzlei), and one file covers both stacks through the synthesized CloudFormation template. `url-function.test.ts` runs the CloudFront Function against a table of requests and expected answers. Root Vitest excludes `cdk/**`; run them with `pnpm test` inside `cdk/`.

**Exception: the checked-in Lesegänge.** `lesegang-abbildung-<number>.test.ts` in `src/lib/content/` and `frame-abbildung-5-3.test.ts` in `src/lib/picture-zoom/` test real content and carry the number of its Abbildung, not the name of a source file. They share `real-schaubild.ts`. A change to such a Lesegang or its scene can mean a change to its test.

## Fixture content directories

A test that exercises the content graph calls `buildContentGraph` on a real, small content directory on disk rather than mocking the file system — the graph's own contract is "able to load any content directory" ([Content layer](../content/content-layer.md)), so a fixture directory exercises exactly that contract.

Fixtures live in a `__fixtures__/` folder next to the test, one subfolder per scenario:

```text
src/lib/content/
├── graph.test.ts
└── __fixtures__/
    ├── valid/              # a small, valid content tree
    │   ├── site.json
    │   └── wissensstadt/
    │       ├── index.mdx
    │       └── kontakt/index.mdx
    └── invalid/             # one broken document, for the error-path test
        └── wissensstadt/kontakt/index.mdx
```

Keep a fixture tree minimal: enough documents to prove the rule under test, not a copy of the real content directory.

## Testing `content:check`

`content:check` is a script, not a module, so its test (`scripts/content-check.test.ts`) spawns it with `node:child_process` and asserts on the exit code: non-zero against the `invalid` fixture, zero against the `valid` fixture and zero against the real `src/content` directory. `execFileSync` throwing is treated as the non-zero case; not throwing is the zero case.

## Shared and isolated workers

`vitest.config.mts` splits the tests into two projects, and `pnpm test` runs both. The split follows from each file's imports, so there is no list to maintain:

| Project    | Files                                                            | Isolation                                                     |
| ---------- | ---------------------------------------------------------------- | ------------------------------------------------------------- |
| `shared`   | Tests in `src/components/` and `src/lib/` that don't import `vi` | Off: files share a worker, which loads React and Base UI once |
| `isolated` | Every other test                                                 | On: a mock or stubbed global would leak into the next file    |

Mock modules and stub globals only through `vi`. A test that sets `process.env` or a global by hand lands in `shared` and can break its neighbours. The shared tests have to pass in any order:

```bash
pnpm test --project shared --sequence.shuffle.files --sequence.shuffle.tests
```

## Tests that start a process

A `describe` whose tests start a process takes `{ timeout: PROCESS_TIMEOUT_MS }` from `scripts/process-timeout.ts`. Vitest's default of 5 s is too short on a loaded machine.

Every process start costs a second or more, so tests that only read a script's output share one run per distinct input, such as `sharedFixtureOutput()` in `scripts/import-xeniapolis.test.ts`. A test that checks a repeated run, unchanged files or an exit code starts its own.

## `e2e/`: Playwright against the built export

A behaviour that only exists in a real browser against the static export — first paint before any client script runs, no-JS fallbacks — isn't something Vitest's jsdom environment can exercise, so it gets a Playwright spec in the root `e2e/` folder instead, next to `playwright.config.ts`. `pnpm test:e2e` (`playwright test`) runs them; `playwright.config.ts`'s `webServer` starts `pnpm serve:out`, so `pnpm build` has to run first (`pnpm build && pnpm test:e2e`). A spec opens the Landingpage at `/` and the Startseite at `/wissensstadt`. Not part of `pnpm check`: it needs the built `out/` directory and a browser, neither available to every check run. CI's `Check and build` job (`.github/workflows/ci.yml`) installs Chromium and runs the specs after `pnpm build`, and a failing spec fails the job.

A locator that means one section of a page is scoped to that section, for example by its `data-slot`: labels such as "Rundgang starten" repeat across a page, and Playwright rejects a locator that matches several elements.

### Specs for the fixture build

Specs in `e2e/fixture-build/` run against an export of the fixture content directory, `e2e/__fixtures__/content/` ([Building another content directory](../content/content-layer.md#building-another-content-directory)). Put a spec there when it asserts on a page's text or structure that an edit to the real content would change, and add the fixture documents it needs.

```bash
pnpm build:fixture && pnpm test:e2e:fixture
```

`accessibility.spec.ts` scans the Landingpage, the Sitemap and every page of the Atelier with axe (`e2e/run-axe.ts`). It takes the pages from `sitemap.xml`, so a new fixture page is scanned without an entry. A dialog, sheet or popover needs a scan of its own in the spec that opens it. `no-javascript.spec.ts` reads the same pages with scripts switched off.

`playwright.fixture.config.ts` runs only this folder, and `playwright.config.ts` skips it, because both builds write to `out/` and each set of specs fails against the other's export. CI runs the specs for the real content first, then builds the fixtures and runs these.
