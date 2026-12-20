# Xeniapolis CDK

Hosting for `atelier-fuer-innovationen.mrpitch.rocks` as two stacks. An own pnpm package, independent of the Next.js app.

- `XeniapolisCertStack` (`us-east-1`): the existing ACM certificate, declared to match the live one (single domain, DNS validation, retained).
- `XeniapolisStack` (`eu-central-1`): S3 bucket, CloudFront distribution with the `RewriteSPAUrls` Function and Origin Access Control, an unattached response-headers policy, Route53 A and AAAA alias records, and the `xeniapolis-github-deploy` role. The GitHub OIDC provider is referenced by ARN, never declared.

The resources reproduce the live configuration, not the final target, so a later import succeeds. Do not "improve" the Function, the default root object or the error responses here before the import has run.

```bash
cd cdk
pnpm install
cp .env.cdk.example .env.cdk   # CI reads the same names from repository variables
pnpm test                      # Jest on the synthesized templates, no AWS credentials
pnpm typecheck
pnpm cdk synth
```

`.env.cdk.example` lists every variable. `AAAA` is the one record the live zone lacks; the others match what exists today.
