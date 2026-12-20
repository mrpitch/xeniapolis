---
type: how-to
title: How to run the production cutover
description: Import the live bucket and distribution into CDK, converge the distribution and publish the new site's first build, then retire the old repository's deploy job. Run once, with a human present.
tags: [cdk, cloudfront, s3, cutover, aws, deploy]
status: draft
last_reviewed: 2026-12-20
---

# How to run the production cutover

Run this once for `atelier-fuer-innovationen.mrpitch.rocks`, with a human at the keyboard. Every command below touches live AWS. The CDK stack has two phases ([cdk/README.md](../../cdk/README.md)): `import` reproduces the live configuration, `converged` (the default) is the target. Converge and publish belong together. Converging alone 404s the old site's folder-style pages. Publishing alone 404s the new site's flat files.

Prerequisites: AWS credentials for account `890179951921` with CDK bootstrap in `eu-central-1` and `us-east-1`; `cdk/.env.cdk` filled from `cdk/.env.cdk.example`; this branch merged to `main`, because the deploy role trusts only `main`.

## Steps

1. Take stock before touching anything. Record the live distribution config (`aws cloudfront get-distribution-config --id E30I3F0BZELYRM > before.json`), the response of `curl -sI https://atelier-fuer-innovationen.mrpitch.rocks/` and a nested page of the old site.
2. Import, in the import phase:

   ```bash
   cd cdk
   pnpm cdk import -c phase=import XeniapolisCertStack
   pnpm cdk import -c phase=import XeniapolisStack
   ```

   Answer the prompts with the live IDs: bucket `atelier-fuer-innovationen`, distribution `E30I3F0BZELYRM`. Resources the old setup never had (the deploy role, the AAAA record, the response-headers policy) cannot be imported; if `cdk import` refuses a template that contains them, import the live ones first with `--resource-mapping` and create the rest in step 4.

3. Check for drift: `pnpm cdk diff -c phase=import`. It must show nothing unintended, no Route53 or certificate changes. Open the site; it must be unchanged. Stop here on any surprise.
4. Build the new site on `main` (`pnpm build`) and keep `out/` ready. Then converge, immediately followed by the publish:

   ```bash
   cd cdk && pnpm cdk diff && pnpm cdk deploy --all
   cd .. && aws s3 sync out s3://atelier-fuer-innovationen --delete --exclude "_next/static/*" --cache-control "no-cache, must-revalidate"
   aws s3 sync out/_next/static s3://atelier-fuer-innovationen/_next/static --cache-control "public, max-age=31536000, immutable"
   aws cloudfront create-invalidation --distribution-id E30I3F0BZELYRM --paths "/*"
   ```

   Sync `_next/static` first if the old site's assets must stay reachable until the HTML flips.

5. Disable the old repository's static-key deploy job, so two pipelines never write to this bucket. Revoke its access key afterwards.

## Verify

```bash
for p in / /<a-nested-page-without-.html> /no-such-page; do curl -sI "https://atelier-fuer-innovationen.mrpitch.rocks$p" | head -n 20; done
```

- `/` and the nested page answer 200 with HTML.
- The unknown path answers 404 with the 404 page body.
- Headers carry `strict-transport-security`, `content-security-policy`, `x-content-type-options`, `x-frame-options`, `referrer-policy` and `permissions-policy`.
- The deploy role exists (`aws iam get-role --role-name xeniapolis-github-deploy`) and a run of the Deploy workflow from `main` assumes it. Ticket #8 verifies the pipeline end to end.

## Troubleshooting

- **`cdk diff` after import shows changes:** the stack's import phase no longer matches the live resource. Fix the code in `cdk/lib/cdk-stack.ts`, not the live resource.
- **Old pages 404 after converge:** the publish step did not run or the invalidation is pending.
- **Roll back:** `pnpm cdk deploy --all -c phase=import`, then re-sync the old site's build.
