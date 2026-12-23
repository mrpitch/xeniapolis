# Xeniapolis CDK

Hosting for `atelier-fuer-innovationen.mrpitch.rocks` as two stacks. An own pnpm package, independent of the Next.js app.

- `XeniapolisCertStack` (`us-east-1`): the existing ACM certificate, declared to match the live one (single domain, DNS validation, retained).
- `XeniapolisStack` (`eu-central-1`): S3 bucket, CloudFront distribution with the `RewriteSPAUrls` Function and Origin Access Control, a response-headers policy (attached in the converged phase only), a Route53 AAAA alias record (the live A record stays outside the stack), and the `xeniapolis-github-deploy` role. The GitHub OIDC provider is referenced by ARN, never declared.

The stack has two phases, picked with the CDK context `phase`:

- `-c phase=import` reproduces the live configuration (old Function, no default root object, no error responses, no response-headers policy attached), so `cdk import` and the `cdk diff` after it show no drift.
- `converged`, the default, is the target: Function with the redirects of [ADR-0007](../docs/adr/adr-0007-two-straenge-under-one-brand.md) and flat-file URLs (`lib/url-function.ts`), default root object `index.html`, 403 and 404 mapped to `/404.html` with status 404, response-headers policy attached. CI always deploys this phase.

The production cutover runs both in order: [How to run the production cutover](../docs/how-to/how-to-run-the-production-cutover.md).

```bash
cd cdk
pnpm install
cp .env.cdk.example .env.cdk   # CI reads the same names from repository variables
pnpm test                      # Jest on the templates and the Function, no AWS credentials
pnpm typecheck
pnpm cdk synth
```

`.env.cdk.example` lists every variable. `AAAA` is the one record the live zone lacks; the others match what exists today.
