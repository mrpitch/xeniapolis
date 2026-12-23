---
type: reference
title: Deploy workflow
description: The job graph of .github/workflows/deploy.yml, its triggers, the repository variables it reads, the cache and invalidation rules, and the flat-export check.
tags: [deploy, github-actions, aws, cloudfront, static-export]
status: stable
last_reviewed: 2026-12-23
authoritative: true
---

# Deploy workflow

`.github/workflows/deploy.yml` publishes the static export. It runs on a push to `main` and on manual dispatch with a `mode` of `next` (site only), `cdk` (stacks only) or `full` (both). It authenticates with OIDC through the `xeniapolis-github-deploy` role, never with static keys. Deploys queue behind each other and are never cancelled midway.

## Jobs

| Job             | Runs when                        | Does                                                                                                                                                                                  |
| --------------- | -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `changes`       | always                           | Sets `cdk` and `site`. A push diffs `github.event.before..sha`; a dispatch maps the mode.                                                                                             |
| `cdk`           | `cdk` is true                    | Runs the CDK tests, then `cdk deploy --all`.                                                                                                                                          |
| `build`         | `site` is true                   | `pnpm build` (which ends in `pages:check`, `search:index`, `search:budget`, `search:check` and `export:flat-check`), `pnpm export:content-check`, then uploads `out/` as an artifact. |
| `stack-outputs` | build passed, cdk passed/skipped | Reads `BucketName` and `DistributionId` from the `XeniapolisStack` outputs. Nothing is hardcoded.                                                                                     |
| `publish`       | after `stack-outputs`            | Syncs to S3 and invalidates CloudFront.                                                                                                                                               |
| `failure`       | any job failed                   | Files a GitHub issue linking to the run.                                                                                                                                              |

`site` is true when a push touches anything outside `cdk/`, `docs/`, `.github/`, `.epic-notes/` and root Markdown files. `cdk` is true when it touches `cdk/`. A push that touches neither deploys nothing.

## Repository variables and secret

The role to assume is the secret `AWS_DEPLOY_ROLE_ARN`. The repository variables are the names `cdk/lib/config.ts` reads: `DOMAIN_NAME`, `CERTIFICATE_ARN`, `HOSTED_ZONE_ID`, `HOSTED_ZONE_NAME`, `AWS_REGION_CERT`, `AWS_REGION_MAIN`, `BUCKET_NAME`, `DEPLOY_ROLE_NAME`, `DEPLOY_REPO_REF`. See `cdk/.env.cdk.example` and [Environment variables](environment-variables.md). The role trusts only `DEPLOY_REPO_REF`, so a manual run has to start from `main`.

## Caching and invalidation

- `_next/static/` is synced first with `public, max-age=31536000, immutable` and without `--delete`.
- Everything else is synced with `no-cache, must-revalidate` and `--delete`, excluding `_next/static/`. There is no `_optimized/` output, so no rule for it.
- Before the sync, `scripts/invalidation-paths.mts` compares the MD5 of each built HTML file with the bucket's ETag. A changed `foo.html` invalidates `/foo` and `/foo.html`; `index.html` invalidates `/` and `/index.html`. Above `INVALIDATION_PATH_THRESHOLD` paths (30) it invalidates `/*` instead. Every publish also invalidates `/pagefind/*`, because `pagefind.js` and `pagefind-entry.json` keep fixed names (ADR-0006); the folder is not counted against the threshold. The rules live in `scripts/deploy-rules.ts`.

## Flat export

The CloudFront Function serves clean URLs from flat files (`foo.html`). `pnpm export:flat-check` fails the build when `out/` holds a `foo/index.html`; only the root `index.html` may be called that.

## Real content only

A build with `CONTENT_DIR` set holds fixtures or unreleased texts ([Content layer](../content/content-layer.md#building-another-content-directory)). The root layout marks each of its pages with `<meta name="content-dir">`. `pnpm export:content-check` runs between the build and the upload and fails when a page has the mark, so `publish` never gets such an export. `scripts/export-content-check.test.ts` checks that the workflow keeps this order and that nothing else uploads an artifact.

## Redirects

The same Function (`cdk/lib/url-function.ts`) redirects old addresses, following the table in [ADR-0007](../../adr/adr-0007-two-straenge-under-one-brand.md). One exception to that table: a path with a dot counts as a file and is never redirected, even below an old address. `cdk/test/url-function.test.ts` holds the requests and their expected answers.

When one push changes both the Function and the pages, the stacks deploy first. An address that moved in that push can answer 404 until `publish` ends.

## Linting

The workflow is checked with `actionlint` (for example `docker run --rm -v "$PWD:/repo" -w /repo rhysd/actionlint`). Running it against production belongs to the cutover tickets.
