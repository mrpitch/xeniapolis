import * as dotenv from 'dotenv'
import * as path from 'path'

// Locally the values come from the gitignored .env.cdk; in CI they are already in the
// environment as GitHub Actions repository variables, and dotenv does not override them.
dotenv.config({ path: path.join(__dirname, '../.env.cdk'), quiet: true })

// Every variable is required; the list lives in docs/reference/global/environment-variables.md.
function requireEnv(name: string): string {
	const value = process.env[name]
	if (!value) throw new Error(`Missing env: ${name} (see cdk/.env.cdk.example)`)
	return value
}

export function loadConfig() {
	return {
		domainName: requireEnv('DOMAIN_NAME'),
		certificateArn: requireEnv('CERTIFICATE_ARN'),
		hostedZoneId: requireEnv('HOSTED_ZONE_ID'),
		hostedZoneName: requireEnv('HOSTED_ZONE_NAME'),
		regionCert: requireEnv('AWS_REGION_CERT'),
		regionMain: requireEnv('AWS_REGION_MAIN'),
		bucketName: requireEnv('BUCKET_NAME'),
		githubDeployRoleName: requireEnv('DEPLOY_ROLE_NAME'),
		githubRepoRef: requireEnv('DEPLOY_REPO_REF'),
	}
}
