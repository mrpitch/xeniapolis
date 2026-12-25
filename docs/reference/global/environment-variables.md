---
type: reference
title: Environment variables
description: Every environment variable, GitHub Actions variable and secret the build, the CDK subproject, the Deploy and Destroy workflows and the local tooling read, with where each is set.
tags: [environment-variables, cdk, aws, github-actions, deploy, secrets]
status: stable
last_reviewed: 2026-12-23
authoritative: true
---

# Environment variables

The Next.js app reads no environment variables at runtime, and one while it builds: `CONTENT_DIR`. Everything else below belongs to the CDK subproject, the workflows or local tooling.

## Build variables

| Variable      | Required | Used for                                                                                                                                                                                                             | Example                    |
| ------------- | -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------- |
| `CONTENT_DIR` | no       | Content directory the build reads instead of `src/content` ([Content layer](../content/content-layer.md#building-another-content-directory)). Set it on the command, not in `.env`. The deploy refuses such a build. | `e2e/__fixtures__/content` |

## CDK variables

`cdk/lib/config.ts` reads these through `loadConfig()` and throws `Missing env: <NAME>` for any that is unset or empty. Locally they come from the gitignored `cdk/.env.cdk` (copy `cdk/.env.cdk.example`). In CI they are GitHub Actions repository variables of the same name; `dotenv` does not override values already in the environment.

| Variable           | Required | Used for                                                                                                                                                                   | Example                                                                               |
| ------------------ | -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| `DOMAIN_NAME`      | yes      | Domain of the certificate, the distribution and the alias records                                                                                                          | `atelier-fuer-innovationen.mrpitch.rocks`                                             |
| `CERTIFICATE_ARN`  | yes      | ARN of the live ACM certificate in `us-east-1`, referenced by the stacks                                                                                                   | `arn:aws:acm:us-east-1:123456789012:certificate/00000000-0000-0000-0000-000000000000` |
| `HOSTED_ZONE_ID`   | yes      | Route53 hosted zone that holds the records                                                                                                                                 | `Z0123456789EXAMPLE`                                                                  |
| `HOSTED_ZONE_NAME` | yes      | Name of that zone                                                                                                                                                          | `mrpitch.rocks`                                                                       |
| `AWS_REGION_CERT`  | yes      | Region of `XeniapolisCertStack`; CloudFront needs `us-east-1`                                                                                                              | `us-east-1`                                                                           |
| `AWS_REGION_MAIN`  | yes      | Region of `XeniapolisStack`; also the region the workflows use                                                                                                             | `eu-central-1`                                                                        |
| `BUCKET_NAME`      | yes      | Name of the S3 bucket                                                                                                                                                      | `atelier-fuer-innovationen`                                                           |
| `DEPLOY_ROLE_NAME` | yes      | Name of the IAM role the stack creates for GitHub Actions                                                                                                                  | `xeniapolis-github-deploy`                                                            |
| `DEPLOY_REPO_REF`  | yes      | OIDC `sub` the role trusts, in the immutable form with owner and repo IDs (`gh api repos/mrpitch/xeniapolis/actions/oidc/customization/sub`). Fixes the ref a run must use | `repo:<owner>@<owner-id>/<repo>@<repo-id>:ref:refs/heads/main`                        |

`cdk/bin/cdk.ts` also reads `CDK_DEFAULT_ACCOUNT` for the stack account. The CDK CLI takes it from your credentials; `cdk bootstrap` and the first manual deploy pass it explicitly ([How to deploy to AWS](../../how-to/how-to-deploy-to-aws.md#one-time-setup)).

## GitHub Actions variables

Repository variables. The `cdk` job of `deploy.yml` and the `destroy` job of `destroy-aws.yml` pass all nine CDK variables above to the CDK. Every job that assumes the role also reads `AWS_REGION_MAIN` as its region.

## GitHub Actions secret

| Secret                | Used by                                                         | Value                                                              |
| --------------------- | --------------------------------------------------------------- | ------------------------------------------------------------------ |
| `AWS_DEPLOY_ROLE_ARN` | `cdk`, `stack-outputs`, `publish` (deploy), `destroy` (destroy) | ARN of the role created by CDK, the stack's `DeployRoleArn` output |

The workflows authenticate by OIDC (`id-token: write`) and `aws-actions/configure-aws-credentials` assumes this role.

## Workflow variables

| Name                          | Where               | Value | Meaning                                                                     |
| ----------------------------- | ------------------- | ----- | --------------------------------------------------------------------------- |
| `INVALIDATION_PATH_THRESHOLD` | `deploy.yml` `env`  | `30`  | Above this many changed HTML paths one `/*` invalidation replaces the list. |
| `HUSKY`                       | all workflows `env` | `0`   | Makes the `prepare` script skip the Git hook install on the runner.         |

## Workflow inputs

| Workflow                   | Input     | Values                          |
| -------------------------- | --------- | ------------------------------- |
| Deploy                     | `mode`    | `next` (default), `cdk`, `full` |
| Destroy AWS Infrastructure | `confirm` | Exactly `DESTROY`, required     |

## Local tooling

| Variable                   | Read by                               | Purpose                                                                          |
| -------------------------- | ------------------------------------- | -------------------------------------------------------------------------------- |
| `SHADCNDESIGN_LICENSE_KEY` | `components.json`, in the root `.env` | Installs Pro Blocks ([shadcn setup](../components/shadcn-setup.md#license-key)). |
| `FIGMA_TOKEN`              | `scripts/illustration-export.mts`     | Exports illustrations from Figma (`pnpm illustration:export`).                   |
| `CI`                       | `playwright.config.ts`                | Set by GitHub Actions; switches Playwright to its CI settings.                   |

## Notes

- `cdk/.env.cdk` and the root `.env` are gitignored.
- `AWS_REGION_CERT` is `us-east-1`, the only region whose certificates CloudFront accepts.
- `DEPLOY_REPO_REF` is the OIDC `sub` claim the role trusts.

## See also

- [Deploy workflow](deploy-workflow.md)
- [How to deploy to AWS](../../how-to/how-to-deploy-to-aws.md)
- [How to destroy the AWS infrastructure](../../how-to/how-to-destroy-the-aws-infrastructure.md)
