import * as cdk from 'aws-cdk-lib'
import * as acm from 'aws-cdk-lib/aws-certificatemanager'
import * as cloudfront from 'aws-cdk-lib/aws-cloudfront'
import * as origins from 'aws-cdk-lib/aws-cloudfront-origins'
import * as iam from 'aws-cdk-lib/aws-iam'
import * as route53 from 'aws-cdk-lib/aws-route53'
import * as route53Targets from 'aws-cdk-lib/aws-route53-targets'
import * as s3 from 'aws-cdk-lib/aws-s3'
import { Construct } from 'constructs'

export interface XeniapolisStackProps extends cdk.StackProps {
	// ARN of the live us-east-1 certificate. Referenced directly: a cross-region reference
	// would put a not-yet-existing custom resource in the distribution and block the import.
	certificateArn: string
	domainName: string
	hostedZoneId: string
	hostedZoneName: string
	bucketName: string
	githubDeployRoleName: string
	githubRepoRef: string
	regionCert: string
	regionMain: string
	// 'import' reproduces the live configuration so `cdk import` sees no drift.
	// 'converged' (the default) is the target: flat-file Function, index.html root,
	// 404 page and the response-headers policy attached.
	phase?: StackPhase
}

export type StackPhase = 'import' | 'converged'

// The live CloudFront Function, character for character. The import phase must stay
// identical to it.
const LIVE_REWRITE_FUNCTION = `function handler(event) {
    var request = event.request;
    var uri = request.uri;
    //check if search api is requested
   if (uri.startsWith("/api/search")) {
        request.uri = uri
    }
    // Check whether the URI is missing a file name.
    else if (uri.endsWith('/')) {
        request.uri += 'index.html';
    } 
    // Check whether the URI is missing a file extension.
    else if (!uri.includes('.')) {
        request.uri += '/index.html';
    }

    return request;
}`

// The target Function: the export is flat (`foo.html`, never `foo/index.html`), so
// `/` serves index.html and every extension-less path gets `.html`. A trailing slash
// is dropped first. Paths with a dot (assets, sitemap.xml) pass through.
const FLAT_REWRITE_FUNCTION = `function handler(event) {
    var request = event.request;
    var uri = request.uri;
    if (uri === '/') {
        request.uri = '/index.html';
    } else if (uri.endsWith('/')) {
        request.uri = uri.slice(0, -1) + '.html';
    } else if (!uri.includes('.')) {
        request.uri = uri + '.html';
    }
    return request;
}`

// Origin ID of the live distribution. CDK would generate its own, which the import
// would then report as drift.
const LIVE_ORIGIN_ID = 'atelier-fuer-innovationen.s3-website.eu-central-1.amazonaws.com'

// Default CDK bootstrap qualifier
const BOOTSTRAP_QUALIFIER = 'hnb659fds'

export class XeniapolisStack extends cdk.Stack {
	constructor(scope: Construct, id: string, props: XeniapolisStackProps) {
		super(scope, id, props)

		// Live bucket: all public access blocked, SSE-S3 with bucket key, no versioning,
		// no SSL-enforcing statement, never auto-deleted.
		const bucket = new s3.Bucket(this, 'SiteBucket', {
			bucketName: props.bucketName,
			blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
			encryption: s3.BucketEncryption.S3_MANAGED,
			bucketKeyEnabled: true,
			removalPolicy: cdk.RemovalPolicy.RETAIN,
		})

		const converged = (props.phase ?? 'converged') === 'converged'

		const urlRewriteFunction = new cloudfront.Function(this, 'UrlRewriteFunction', {
			functionName: 'RewriteSPAUrls',
			code: cloudfront.FunctionCode.fromInline(
				converged ? FLAT_REWRITE_FUNCTION : LIVE_REWRITE_FUNCTION,
			),
			runtime: cloudfront.FunctionRuntime.JS_2_0,
		})

		// The live distribution has no response-headers policy: only the converged phase
		// attaches it.
		const contentSecurityPolicy = [
			"default-src 'self'",
			"base-uri 'self'",
			"object-src 'none'",
			"frame-ancestors 'none'",
			"form-action 'self'",
			"img-src 'self' data:",
			"font-src 'self' data:",
			"style-src 'self' 'unsafe-inline'",
			// 'wasm-unsafe-eval': Pagefind compiles its WebAssembly search module (ADR-0006).
			// worker-src stays unset: the search UI (issue #281) confirmed Pagefind's
			// own worker is a same-origin script (`new Worker('pagefind-worker.js')`,
			// no `Blob`/`blob:`), so script-src's fallback already covers it — see
			// `out/pagefind/pagefind.js` after `pnpm search:index`.
			"script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'",
			"connect-src 'self'",
			'upgrade-insecure-requests',
		].join('; ')

		const securityHeadersPolicy = new cloudfront.ResponseHeadersPolicy(
			this,
			'SecurityHeadersPolicy',
			{
				securityHeadersBehavior: {
					contentSecurityPolicy: { contentSecurityPolicy, override: true },
					strictTransportSecurity: {
						accessControlMaxAge: cdk.Duration.seconds(63072000),
						includeSubdomains: true,
						preload: true,
						override: true,
					},
					contentTypeOptions: { override: true },
					referrerPolicy: {
						referrerPolicy: cloudfront.HeadersReferrerPolicy.STRICT_ORIGIN_WHEN_CROSS_ORIGIN,
						override: true,
					},
					frameOptions: { frameOption: cloudfront.HeadersFrameOption.DENY, override: true },
				},
				customHeadersBehavior: {
					customHeaders: [
						{
							header: 'Permissions-Policy',
							value:
								'accelerometer=(), camera=(), geolocation=(), gyroscope=(), magnetometer=(), microphone=(), payment=(), usb=()',
							override: true,
						},
					],
				},
			},
		)

		// Live Origin Access Control E3P78CGNTZTXYG: sigv4, always, s3.
		const originAccessControl = new cloudfront.S3OriginAccessControl(this, 'OriginAccessControl', {
			originAccessControlName: 'atelier-fuer-innovationen.s3.eu-central-1.amazonaws.com',
			signing: cloudfront.Signing.SIGV4_ALWAYS,
		})

		const distribution = new cloudfront.Distribution(this, 'Distribution', {
			defaultBehavior: {
				origin: origins.S3BucketOrigin.withOriginAccessControl(bucket, { originAccessControl }),
				viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
				allowedMethods: cloudfront.AllowedMethods.ALLOW_ALL,
				cachePolicy: cloudfront.CachePolicy.CACHING_OPTIMIZED,
				originRequestPolicy: cloudfront.OriginRequestPolicy.CORS_S3_ORIGIN,
				responseHeadersPolicy: converged ? securityHeadersPolicy : undefined,
				functionAssociations: [
					{
						function: urlRewriteFunction,
						eventType: cloudfront.FunctionEventType.VIEWER_REQUEST,
					},
				],
			},
			domainNames: [props.domainName],
			certificate: acm.Certificate.fromCertificateArn(this, 'Certificate', props.certificateArn),
			defaultRootObject: converged ? 'index.html' : '',
			// Unknown paths: S3 answers 403 or 404 depending on list permission.
			errorResponses: converged
				? [403, 404].map((httpStatus) => ({
						httpStatus,
						responseHttpStatus: 404,
						responsePagePath: '/404.html',
					}))
				: undefined,
			priceClass: cloudfront.PriceClass.PRICE_CLASS_100,
			minimumProtocolVersion: cloudfront.SecurityPolicyProtocol.TLS_V1_2_2021,
			httpVersion: cloudfront.HttpVersion.HTTP2,
			enableIpv6: true,
		})

		const cfnDistribution = distribution.node.defaultChild as cloudfront.CfnDistribution

		// `cdk import` marks the imported resources Retain; keep that, so deleting the stack
		// never deletes the live site.
		for (const imported of [distribution, urlRewriteFunction, originAccessControl, bucket.policy]) {
			imported?.applyRemovalPolicy(cdk.RemovalPolicy.RETAIN)
		}
		cfnDistribution.addPropertyOverride('DistributionConfig.Origins.0.Id', LIVE_ORIGIN_ID)
		cfnDistribution.addPropertyOverride(
			'DistributionConfig.DefaultCacheBehavior.TargetOriginId',
			LIVE_ORIGIN_ID,
		)

		// Route53 alias record in the shared mrpitch.rocks zone. The live A record predates
		// the stack and stays outside it: only the AAAA record is managed here.
		const hostedZone = route53.HostedZone.fromHostedZoneAttributes(this, 'HostedZone', {
			hostedZoneId: props.hostedZoneId,
			zoneName: props.hostedZoneName,
		})

		const aliasTarget = route53.RecordTarget.fromAlias(
			new route53Targets.CloudFrontTarget(distribution),
		)
		new route53.AaaaRecord(this, 'AliasRecordAAAA', {
			zone: hostedZone,
			recordName: props.domainName,
			target: aliasTarget,
		})

		// The account's GitHub OIDC provider already exists: reference it by ARN, never declare it.
		const oidcProvider = iam.OpenIdConnectProvider.fromOpenIdConnectProviderArn(
			this,
			'GitHubOidcProvider',
			`arn:aws:iam::${this.account}:oidc-provider/token.actions.githubusercontent.com`,
		)

		const regions = [props.regionCert, props.regionMain]

		const deployRole = new iam.Role(this, 'GitHubDeployRole', {
			roleName: props.githubDeployRoleName,
			assumedBy: new iam.OpenIdConnectPrincipal(oidcProvider, {
				StringEquals: {
					'token.actions.githubusercontent.com:aud': 'sts.amazonaws.com',
					'token.actions.githubusercontent.com:sub': props.githubRepoRef,
				},
			}),
		})

		bucket.grantReadWrite(deployRole)

		deployRole.addToPolicy(
			new iam.PolicyStatement({
				actions: ['cloudfront:CreateInvalidation'],
				resources: [
					`arn:aws:cloudfront::${this.account}:distribution/${distribution.distributionId}`,
				],
			}),
		)

		// CDK CLI reads the bootstrap version in both regions
		deployRole.addToPolicy(
			new iam.PolicyStatement({
				actions: ['ssm:GetParameter'],
				resources: regions.map(
					(region) =>
						`arn:aws:ssm:${region}:${this.account}:parameter/cdk-bootstrap/${BOOTSTRAP_QUALIFIER}/version`,
				),
			}),
		)

		deployRole.addToPolicy(
			new iam.PolicyStatement({
				actions: [
					'cloudformation:DescribeStacks',
					'cloudformation:DescribeStackEvents',
					'cloudformation:DescribeStackResources',
					'cloudformation:ListStackResources',
					'cloudformation:GetTemplate',
					'cloudformation:DeleteStack',
				],
				resources: [
					`arn:aws:cloudformation:${props.regionMain}:${this.account}:stack/XeniapolisStack/*`,
					`arn:aws:cloudformation:${props.regionCert}:${this.account}:stack/XeniapolisCertStack/*`,
				],
			}),
		)

		// CDK CLI assumes the bootstrap roles and hands the CloudFormation execution role over
		deployRole.addToPolicy(
			new iam.PolicyStatement({
				actions: ['sts:AssumeRole'],
				resources: [
					`arn:aws:iam::${this.account}:role/cdk-${BOOTSTRAP_QUALIFIER}-*-role-${this.account}-*`,
				],
			}),
		)

		deployRole.addToPolicy(
			new iam.PolicyStatement({
				actions: ['iam:PassRole'],
				resources: regions.map(
					(region) =>
						`arn:aws:iam::${this.account}:role/cdk-${BOOTSTRAP_QUALIFIER}-cfn-exec-role-${this.account}-${region}`,
				),
				conditions: {
					StringEquals: { 'iam:PassedToService': 'cloudformation.amazonaws.com' },
				},
			}),
		)

		new cdk.CfnOutput(this, 'BucketName', { value: bucket.bucketName })
		new cdk.CfnOutput(this, 'DistributionId', { value: distribution.distributionId })
		new cdk.CfnOutput(this, 'DistributionDomain', { value: distribution.distributionDomainName })
		new cdk.CfnOutput(this, 'DeployRoleArn', { value: deployRole.roleArn })
	}
}
