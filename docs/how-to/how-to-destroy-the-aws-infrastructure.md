---
type: how-to
title: How to destroy the AWS infrastructure
description: Tear down XeniapolisStack and XeniapolisCertStack with the Destroy AWS Infrastructure workflow, its DESTROY confirmation guard, and the resources that survive and need manual cleanup.
tags: [aws, cdk, github-actions, teardown, destroy]
status: stable
last_reviewed: 2026-12-20
---

# How to destroy the AWS infrastructure

`.github/workflows/destroy-aws.yml` removes both CDK stacks. It cannot be undone: the site goes offline and its DNS records disappear. Never run it to test it.

## Prerequisites

- Write access to `mrpitch/xeniapolis`, to dispatch a workflow.
- The `AWS_DEPLOY_ROLE_ARN` secret and the repository variables from [How to deploy to AWS](how-to-deploy-to-aws.md#one-time-setup). The workflow reads the same ones.
- Start the run from `main`. The role trusts only `DEPLOY_REPO_REF`.

## Steps

1. Open `Actions → Destroy AWS Infrastructure → Run workflow`, or run:

   ```bash
   gh workflow run destroy-aws.yml --ref main -f confirm=DESTROY
   ```

2. In the `confirm` input, type `DESTROY`. The input is required.

3. The single `destroy` job then:
   1. Compares the input to `DESTROY` in the shell, case-sensitively. Any other value fails the job here, before checkout, so nothing is touched.
   2. Checks out the repository and sets up pnpm and Node.
   3. Assumes the deploy role through OIDC.
   4. Installs the CDK subproject.
   5. Runs `pnpm cdk destroy XeniapolisStack XeniapolisCertStack --force` in `cdk/`.

The guard is a shell comparison on purpose. A GitHub Actions `==` expression ignores case and would accept `destroy`. Runs queue in the `destroy-aws` concurrency group and are never cancelled midway.

## What is removed and what stays

| Stack                 | Region         | Removed                                                                                      |
| --------------------- | -------------- | -------------------------------------------------------------------------------------------- |
| `XeniapolisStack`     | `eu-central-1` | CloudFront distribution, Route53 A and AAAA records, the deploy role; the bucket is retained |
| `XeniapolisCertStack` | `us-east-1`    | Nothing: the certificate is retained                                                         |

The S3 bucket and the ACM certificate have a `RETAIN` removal policy. They survive the stack deletion and keep costing or blocking the names until you delete them by hand. The run deletes the deploy role it assumed. The next deploy has to start from a manual `cdk deploy`.

## Verify

1. The run is green: `gh run list --workflow destroy-aws.yml --limit 1`.
2. In the AWS console, `XeniapolisStack` and `XeniapolisCertStack` are gone from CloudFormation.
3. The CloudFront distribution and the Route53 records for `DOMAIN_NAME` no longer exist.
4. The retained bucket (`BUCKET_NAME`) and the certificate in `us-east-1` are still there.

## Troubleshooting

| Symptom                                                        | Cause and fix                                                                                     |
| -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| "Confirmation must be exactly DESTROY. Nothing was destroyed." | The input differed in case or had a space. Dispatch again with `DESTROY`.                         |
| `Not authorized to perform sts:AssumeRoleWithWebIdentity`      | The run did not start from the ref in `DEPLOY_REPO_REF`, or the role is already gone. Use `main`. |
| `Missing env: <NAME>`                                          | A repository variable is unset ([list](../reference/global/environment-variables.md)).            |
| `AccessDenied` while deleting a resource                       | The deploy role lacks the permission. Delete the resource in the console, then dispatch again.    |

## See also

- [How to deploy to AWS](how-to-deploy-to-aws.md): rebuild the infrastructure afterwards
- [Environment variables](../reference/global/environment-variables.md)
