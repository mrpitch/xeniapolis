---
type: how-to
title: How to run the production cutover
description: Import the live bucket and distribution into CDK, converge the distribution and publish the new site's first build, then retire the old repository's deploy job. Run once, with a human present.
tags: [cdk, cloudfront, s3, cutover, aws, deploy]
status: draft
last_reviewed: 2026-12-23
---

# How to run the production cutover

Run this once for `atelier-fuer-innovationen.mrpitch.rocks`, with a human at the keyboard. Every command below touches live AWS. The CDK stack has two phases ([cdk/README.md](../../cdk/README.md)): `import` reproduces the live configuration, `converged` (the default) is the target. Converge and publish run back to back (why: [cdk/README.md](../../cdk/README.md)).

Prerequisites: AWS credentials for the production account with CDK bootstrap in `eu-central-1` and `us-east-1`; `cdk/.env.cdk` filled from `cdk/.env.cdk.example`; this branch merged to `main` first, because the deploy role trusts only `main`.

## Steps

1. Take stock before touching anything. Record the live distribution config (`aws cloudfront get-distribution-config --id E30I3F0BZELYRM > before.json`), the response of `curl -sI https://atelier-fuer-innovationen.mrpitch.rocks/` and a nested page of the old site.
2. Import, in the import phase:

   ```bash
   cd cdk
   pnpm cdk import -c phase=import XeniapolisCertStack
   pnpm cdk import -c phase=import XeniapolisStack
   ```

   Answer the prompts with the live IDs: bucket `atelier-fuer-innovationen`, distribution `E30I3F0BZELYRM`. Also map the live Function `RewriteSPAUrls`, Origin Access Control `E3P78CGNTZTXYG`, bucket policy and Route53 A record, or the template creates duplicates and churns DNS. Resources that do not exist yet (the deploy role, the AAAA record, the response-headers policy) cannot be imported; if `cdk import` refuses a template that contains them, import in two rounds with `--resource-mapping` and create the rest in step 4.

   Open question for the human: the ticket lists the account's GitHub OIDC provider as an import target, but the stack only references it by ARN (`fromOpenIdConnectProviderArn`). Decide before step 2 whether to keep the reference (then nothing to import) or declare and import it.

3. Check for drift: `pnpm cdk diff -c phase=import`. It must show nothing unintended, no Route53 or certificate changes. Open the site; it must be unchanged. Stop here on any surprise.
4. Build the new site on `main` without `CONTENT_DIR`, check the export, and keep `out/` ready:

   ```bash
   pnpm build && pnpm export:content-check
   ```

   The check fails when `out/` holds fixtures or unreleased texts ([deploy-workflow](../reference/global/deploy-workflow.md#real-content-only)). Stop if it does, and build again without `CONTENT_DIR`. Then converge, immediately followed by the publish. The publish repeats the check, and uploads nothing if it fails:

   ```bash
   cd cdk && pnpm cdk diff -c phase=converged && pnpm cdk deploy --all -c phase=converged
   cd .. && pnpm export:content-check &&
     aws s3 sync out/_next/static s3://atelier-fuer-innovationen/_next/static --cache-control "public, max-age=31536000, immutable" &&
     aws s3 sync out s3://atelier-fuer-innovationen --delete --exclude "_next/static/*" --cache-control "no-cache, must-revalidate" &&
     aws cloudfront create-invalidation --distribution-id E30I3F0BZELYRM --paths "/*"
   ```

   These are the same rules as the Deploy workflow ([deploy-workflow](../reference/global/deploy-workflow.md#caching-and-invalidation)). Old folder-style pages 404 between the deploy and the HTML sync; run the three commands without pausing.

5. In the old repository, disable the static-key deploy job (disable its workflow in the Actions tab, or delete the AWS key secrets), so two pipelines never write to this bucket. Check that its workflow shows as disabled.

## Verify

```bash
for p in / /<a-nested-page> /no-such-page; do curl -sI "https://atelier-fuer-innovationen.mrpitch.rocks$p" | head -n 20; done
```

- `/` and the nested page answer 200 with HTML.
- The unknown path answers 404 with the 404 page body.
- Headers carry `strict-transport-security`, `content-security-policy`, `x-content-type-options`, `x-frame-options`, `referrer-policy` and `permissions-policy`.
- The deploy role exists (`aws iam get-role --role-name xeniapolis-github-deploy`) and a manual run of the Deploy workflow (mode `next`) from `main` assumes it through the OIDC provider.

## Troubleshooting

- **`cdk diff` after import shows changes:** the stack's import phase no longer matches the live resource. Fix the code in `cdk/lib/cdk-stack.ts`, not the live resource.
- **Old pages 404 after converge:** the publish step did not run or the invalidation is pending.
- **Roll back:** `pnpm cdk deploy --all -c phase=import`, then re-sync the old site's build. Browsers that already received one of the new 301 redirects (old addresses to `/wissensstadt/…`) remember it and keep following it without asking the server. If the old site has no page at the target, those visitors get a 404 until they clear their browser cache.
