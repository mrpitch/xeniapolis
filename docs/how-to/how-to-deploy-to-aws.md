---
type: how-to
title: How to deploy to AWS
description: Set up the repository variables and the role secret once, then deploy the static export and the CDK stacks with the Deploy workflow, on a push to main or by hand in next, cdk or full mode.
tags: [deploy, aws, cdk, cloudfront, s3, github-actions, oidc]
status: stable
last_reviewed: 2026-12-23
---

# How to deploy to AWS

The site is an S3 bucket behind CloudFront. `.github/workflows/deploy.yml` publishes it and, when the CDK subproject changed, deploys the stacks. For the caching and invalidation rules see [Deploy workflow](../reference/global/deploy-workflow.md); for every variable see [Environment variables](../reference/global/environment-variables.md).

## Prerequisites

- An AWS account with access to `eu-central-1` and `us-east-1`, and the AWS CLI configured locally.
- The `gh` CLI, authenticated for `mrpitch/xeniapolis`.
- A GitHub OIDC provider for `token.actions.githubusercontent.com` in the account. The stack references it by ARN and never creates it.

## One-time setup

1. Create the local CDK config:

   ```bash
   cp cdk/.env.cdk.example cdk/.env.cdk
   ```

   The example holds placeholders. Replace each one with the live value; the real `cdk/.env.cdk` is gitignored and stays local.

2. Bootstrap CDK in both regions. The certificate stack lives in `us-east-1`, the rest in `eu-central-1`:

   ```bash
   cd cdk
   pnpm install
   CDK_DEFAULT_ACCOUNT=<account-id> pnpm cdk bootstrap aws://<account-id>/eu-central-1
   CDK_DEFAULT_ACCOUNT=<account-id> pnpm cdk bootstrap aws://<account-id>/us-east-1
   ```

3. Deploy both stacks by hand once, so the deploy role exists. The bucket, the distribution `E30I3F0BZELYRM`, the certificate and the A record already exist outside CDK, so a plain deploy fails on name and record conflicts. Do this step only after the live resources have been imported into the stacks, following the runbook in [#7](https://github.com/mrpitch/xeniapolis/issues/7). Until then `XeniapolisStack` and the deploy role do not exist, and the Deploy workflow cannot assume a role.

   ```bash
   CDK_DEFAULT_ACCOUNT=<account-id> pnpm cdk deploy --all
   ```

   Note the `DeployRoleArn` output of `XeniapolisStack`.

4. Set the secret and the variables in GitHub:

   ```bash
   gh secret set AWS_DEPLOY_ROLE_ARN --body "<DeployRoleArn>"
   while IFS='=' read -r name value; do
     [ -n "$name" ] && [ "${name#\#}" = "$name" ] && gh variable set "$name" --body "$value"
   done < cdk/.env.cdk
   ```

   The loop sets every variable in `cdk/.env.cdk`. The list is in [Environment variables](../reference/global/environment-variables.md#github-actions-variables).

## Deploy

### On a push to main

The `changes` job diffs the pushed commits and sets two flags:

- `cdk` is true when anything under `cdk/` changed.
- `site` is true when anything outside `cdk/`, `docs/`, `.github/`, `.epic-notes/` and root Markdown files changed.

A push that touches neither deploys nothing. A new branch or a force push has no usable base, so both flags are true.

### By hand

Open `Actions → Deploy → Run workflow` and pick a mode, or run:

```bash
gh workflow run deploy.yml --ref main -f mode=full
```

| Mode   | Deploys                              |
| ------ | ------------------------------------ |
| `next` | The static export only (the default) |
| `cdk`  | The CDK stacks only                  |
| `full` | Stacks first, then the export        |

Start the run from `main`. The deploy role trusts only `DEPLOY_REPO_REF`, so any other ref fails to assume it.

### Job graph

| Job             | Runs when                               | Does                                                       |
| --------------- | --------------------------------------- | ---------------------------------------------------------- |
| `changes`       | always                                  | Sets the `cdk` and `site` flags from the diff or the mode. |
| `cdk`           | `cdk` is true                           | Runs the CDK tests, then `cdk deploy --all`.               |
| `build`         | `site` is true                          | Runs `pnpm build`, uploads `out/`.                         |
| `stack-outputs` | `build` passed, `cdk` passed or skipped | Reads `BucketName` and `DistributionId` from the stack.    |
| `publish`       | after `stack-outputs`                   | Syncs to S3, invalidates CloudFront.                       |
| `failure`       | any job failed                          | Opens a GitHub issue that links the run.                   |

A mode of `cdk` runs no `build`, so `stack-outputs` and `publish` are skipped. Deploys queue behind each other and are never cancelled midway.

## Verify

1. Watch the run: `gh run watch`. Every job is green or skipped.
2. The `publish` log lists the paths it invalidated. An asset-only change still invalidates `/pagefind/*`.
3. Open `https://atelier-fuer-innovationen.mrpitch.rocks/` and one inner page without a trailing slash. `/` answers with the Landingpage itself, without a redirect, and both pages load.

## Troubleshooting

| Symptom                                                   | Cause and fix                                                                                                                                           |
| --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Missing env: <NAME>` in the `cdk` job                    | A repository variable is unset. Set it with `gh variable set` ([list](../reference/global/environment-variables.md)).                                   |
| `Not authorized to perform sts:AssumeRoleWithWebIdentity` | The run did not start from the ref in `DEPLOY_REPO_REF`, or `AWS_DEPLOY_ROLE_ARN` is wrong. Re-run from `main`.                                         |
| `EntityAlreadyExistsException` on the first deploy        | The role name is taken. Change `DEPLOY_ROLE_NAME` or remove the old role.                                                                               |
| The cert stack fails on the first deploy                  | `us-east-1` is not bootstrapped. Run the second `cdk bootstrap` above.                                                                                  |
| `stack-outputs` fails with a missing output               | `XeniapolisStack` has never deployed. Run the workflow in `cdk` or `full` mode.                                                                         |
| The `build` job fails in `export:content-check`           | The export was built with `CONTENT_DIR` set. Remove it from the workflow ([Deploy workflow](../reference/global/deploy-workflow.md#real-content-only)). |
| The `build` job fails in `export:flat-check`              | `out/` holds a `foo/index.html`. Only the root `index.html` may be called that ([Static export](../reference/react/static-export.md)).                  |
| Moved addresses answer 404 right after a deploy           | The stacks deploy before the pages, so the redirects point at pages that are not published yet. Wait for the `publish` job to end.                      |
| A new site is slow to appear after the first deploy       | CloudFront needs 5 to 15 minutes to propagate.                                                                                                          |

## See also

- [How to destroy the AWS infrastructure](how-to-destroy-the-aws-infrastructure.md)
- [Deploy workflow](../reference/global/deploy-workflow.md)
- [Environment variables](../reference/global/environment-variables.md)
