---
type: reference
title: Environment variables
description: Every environment variable, GitHub Actions variable and secret the CDK subproject, the Deploy and Destroy workflows and the local tooling read, with where each is set.
tags: [environment-variables, cdk, aws, github-actions, deploy, secrets]
status: stable
last_reviewed: 2026-12-20
authoritative: true
---

# Environment variables

The Next.js app reads no environment variables at runtime. The static export is built without secrets. Everything below belongs to the CDK subproject, the workflows or local tooling.

## CDK variables

`cdk/lib/config.ts` reads these through `loadConfig()` and throws `Missing env: <NAME>` for any that is unset or empty. Locally they come from the gitignored `cdk/.env.cdk` (copy `cdk/.env.cdk.example`). In CI they are GitHub Actions repository variables of the same name; `dotenv` does not override values already in the environment.

| Variable           | Required | Used for                                                          | Example                                       |
| ------------------ | -------- | ----------------------------------------------------------------- | --------------------------------------------- |
| `DOMAIN_NAME`      | yes      | Domain of the certificate, the distribution and the alias records | `atelier-fuer-innovationen.mrpitch.rocks`     |
| `HOSTED_ZONE_ID`   | yes      | Route53 hosted zone that holds the records                        | `Z101967436NINE8V1MY7N`                       |
| `HOSTED_ZONE_NAME` | yes      | Name of that zone                                                 | `mrpitch.rocks`                               |
| `AWS_REGION_CERT`  | yes      | Region of `XeniapolisCertStack`; CloudFront needs `us-east-1`     | `us-east-1`                                   |
| `AWS_REGION_MAIN`  | yes      | Region of `XeniapolisStack`; also the region the workflows use    | `eu-central-1`                                |
| `BUCKET_NAME`      | yes      | Name of the S3 bucket                                             | `atelier-fuer-innovationen`                   |
| `DEPLOY_ROLE_NAME` | yes      | Name of the IAM role the stack creates for GitHub Actions         | `xeniapolis-github-deploy`                    |
| `DEPLOY_REPO_REF`  | yes      | OIDC `sub` the role trusts, which fixes the ref a run must use    | `repo:mrpitch/xeniapolis:ref:refs/heads/main` |

`cdk/bin/cdk.ts` also reads `CDK_DEFAULT_ACCOUNT` for the stack account. The CDK CLI sets it from your credentials. Set it by hand only for `cdk bootstrap` and the first manual deploy.

## GitHub Actions variables

Repository variables, set with `gh variable set <NAME> --body "<value>"`. The `cdk` job of `deploy.yml` and the `destroy` job of `destroy-aws.yml` pass all eight CDK variables above to the CDK. Every job that assumes the role also reads `AWS_REGION_MAIN` as its region.

## GitHub Actions secret

| Secret                | Used by                                                         | Value                                                              |
| --------------------- | --------------------------------------------------------------- | ------------------------------------------------------------------ |
| `AWS_DEPLOY_ROLE_ARN` | `cdk`, `stack-outputs`, `publish` (deploy), `destroy` (destroy) | ARN of the role created by CDK, the stack's `DeployRoleArn` output |

Set it with `gh secret set AWS_DEPLOY_ROLE_ARN --body "<arn>"`. The workflows authenticate by OIDC (`id-token: write`) and `aws-actions/configure-aws-credentials` assumes this role. The repository holds no AWS access keys.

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

| Variable                   | Read by                               | Purpose                                                                                    |
| -------------------------- | ------------------------------------- | ------------------------------------------------------------------------------------------ |
| `SHADCNDESIGN_LICENSE_KEY` | `components.json`, in the root `.env` | Installs Pro Blocks ([shadcn setup](../components/shadcn-setup.md#license-key)).           |
| `FIGMA_TOKEN`              | `scripts/illustration-export.mts`     | Exports illustrations from Figma (`pnpm illustration:export`). Never needed at build time. |
| `CI`                       | `playwright.config.ts`                | Set by GitHub Actions; switches Playwright to its CI settings.                             |

## Notes

- `cdk/.env.cdk` and the root `.env` are gitignored. Never commit them.
- Changing `DEPLOY_REPO_REF` after the role exists needs a `cdk` deploy, run from a ref the old value still trusts.
- `AWS_REGION_CERT` must be `us-east-1`: CloudFront accepts only certificates from that region.

## See also

- [Deploy workflow](deploy-workflow.md)
- [How to deploy to AWS](../../how-to/how-to-deploy-to-aws.md)
- [How to destroy the AWS infrastructure](../../how-to/how-to-destroy-the-aws-infrastructure.md)
