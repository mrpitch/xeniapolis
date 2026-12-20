import * as cdk from 'aws-cdk-lib'
import { Match, Template } from 'aws-cdk-lib/assertions'
import { XeniapolisStack } from '../lib/cdk-stack'
import { XeniapolisCertStack } from '../lib/cert-stack'

const account = '890179951921'
const domainName = 'atelier-fuer-innovationen.mrpitch.rocks'
const hostedZoneId = 'Z101967436NINE8V1MY7N'
const hostedZoneName = 'mrpitch.rocks'
const certificateArn = `arn:aws:acm:us-east-1:${account}:certificate/81b451b4-1ea1-4251-87ad-837f33059e89`
const repoRef = 'repo:mrpitch/xeniapolis:ref:refs/heads/main'

function createStacks(phase?: 'import' | 'converged') {
	const app = new cdk.App()
	const certStack = new XeniapolisCertStack(app, 'XeniapolisCertStack', {
		env: { account, region: 'us-east-1' },
		domainName,
	})
	const mainStack = new XeniapolisStack(app, 'XeniapolisStack', {
		env: { account, region: 'eu-central-1' },
		certificateArn,
		domainName,
		hostedZoneId,
		hostedZoneName,
		bucketName: 'atelier-fuer-innovationen',
		githubDeployRoleName: 'xeniapolis-github-deploy',
		githubRepoRef: repoRef,
		regionCert: 'us-east-1',
		regionMain: 'eu-central-1',
		phase,
	})
	return {
		certStack,
		mainStack,
		certTemplate: Template.fromStack(certStack),
		mainTemplate: Template.fromStack(mainStack),
	}
}

describe('stacks', () => {
	test('stack IDs are specific to this project', () => {
		const { certStack, mainStack } = createStacks()
		expect(certStack.node.id).toBe('XeniapolisCertStack')
		expect(mainStack.node.id).toBe('XeniapolisStack')
	})
})

describe('XeniapolisCertStack', () => {
	test('declares the live certificate: one domain, DNS validation, retained', () => {
		const { certTemplate } = createStacks()
		certTemplate.resourceCountIs('AWS::CertificateManager::Certificate', 1)
		certTemplate.hasResourceProperties('AWS::CertificateManager::Certificate', {
			DomainName: domainName,
			ValidationMethod: 'DNS',
		})
		certTemplate.hasResource('AWS::CertificateManager::Certificate', {
			DeletionPolicy: 'Retain',
		})
		const cert = Object.values(
			certTemplate.findResources('AWS::CertificateManager::Certificate'),
		)[0]
		expect(cert.Properties.SubjectAlternativeNames).toBeUndefined()
		expect(cert.Properties.DomainValidationOptions).toBeUndefined()
	})
})

describe('XeniapolisStack (import phase: the live configuration)', () => {
	let main: Template

	beforeAll(() => {
		;({ mainTemplate: main } = createStacks('import'))
	})

	test('bucket blocks all public access and is retained', () => {
		main.hasResourceProperties('AWS::S3::Bucket', {
			BucketName: 'atelier-fuer-innovationen',
			PublicAccessBlockConfiguration: {
				BlockPublicAcls: true,
				BlockPublicPolicy: true,
				IgnorePublicAcls: true,
				RestrictPublicBuckets: true,
			},
		})
		main.hasResource('AWS::S3::Bucket', { DeletionPolicy: 'Retain' })
	})

	test('bucket policy is scoped to the CloudFront service principal and the distribution', () => {
		main.hasResourceProperties('AWS::S3::BucketPolicy', {
			PolicyDocument: {
				Statement: Match.arrayWith([
					Match.objectLike({
						Effect: 'Allow',
						Principal: { Service: 'cloudfront.amazonaws.com' },
						Action: 's3:GetObject',
						Condition: {
							StringEquals: {
								'AWS:SourceArn': {
									'Fn::Join': [
										'',
										[
											'arn:',
											{ Ref: 'AWS::Partition' },
											':cloudfront::',
											{ Ref: 'AWS::AccountId' },
											':distribution/',
											{ Ref: Match.stringLikeRegexp('^Distribution') },
										],
									],
								},
							},
						},
					}),
				]),
			},
		})
	})

	test('distribution keeps the live alias, price class, TLS policy and no error responses', () => {
		main.hasResourceProperties('AWS::CloudFront::Distribution', {
			DistributionConfig: Match.objectLike({
				Aliases: [domainName],
				PriceClass: 'PriceClass_100',
				ViewerCertificate: Match.objectLike({
					AcmCertificateArn: certificateArn,
					MinimumProtocolVersion: 'TLSv1.2_2021',
				}),
				DefaultRootObject: '',
				HttpVersion: 'http2',
				Origins: [
					Match.objectLike({
						Id: 'atelier-fuer-innovationen.s3-website.eu-central-1.amazonaws.com',
					}),
				],
			}),
		})
		const distribution = Object.values(main.findResources('AWS::CloudFront::Distribution'))[0]
		expect(distribution.Properties.DistributionConfig.CustomErrorResponses).toBeUndefined()
	})

	test('distribution uses an Origin Access Control that matches the live one', () => {
		main.hasResourceProperties('AWS::CloudFront::OriginAccessControl', {
			OriginAccessControlConfig: {
				Name: 'atelier-fuer-innovationen.s3.eu-central-1.amazonaws.com',
				OriginAccessControlOriginType: 's3',
				SigningBehavior: 'always',
				SigningProtocol: 'sigv4',
			},
		})
	})

	test('Function reproduces the live RewriteSPAUrls logic', () => {
		const fn = Object.values(main.findResources('AWS::CloudFront::Function'))[0]
		expect(fn.Properties.Name).toBe('RewriteSPAUrls')
		expect(fn.Properties.FunctionConfig.Runtime).toBe('cloudfront-js-2.0')
		const code: string = fn.Properties.FunctionCode
		expect(code).toContain('uri.startsWith("/api/search")')
		expect(code).toContain("request.uri += 'index.html'")
		expect(code).toContain("!uri.includes('.')")
		expect(code).toContain("request.uri += '/index.html'")
	})

	test('GitHub OIDC provider is referenced, not created', () => {
		main.resourceCountIs('Custom::AWSCDKOpenIdConnectProvider', 0)
		main.resourceCountIs('AWS::IAM::OIDCProvider', 0)
		main.hasResourceProperties('AWS::IAM::Role', {
			AssumeRolePolicyDocument: {
				Statement: [
					Match.objectLike({
						Principal: {
							Federated: `arn:aws:iam::${account}:oidc-provider/token.actions.githubusercontent.com`,
						},
					}),
				],
			},
		})
	})

	test('deploy role trusts only this repository on main', () => {
		main.hasResourceProperties('AWS::IAM::Role', {
			RoleName: 'xeniapolis-github-deploy',
			AssumeRolePolicyDocument: {
				Statement: [
					Match.objectLike({
						Action: 'sts:AssumeRoleWithWebIdentity',
						Condition: {
							StringEquals: {
								'token.actions.githubusercontent.com:aud': 'sts.amazonaws.com',
								'token.actions.githubusercontent.com:sub': repoRef,
							},
						},
					}),
				],
			},
		})
	})

	test('Route53 AAAA alias record points at the distribution; the live A record stays unmanaged', () => {
		main.resourceCountIs('AWS::Route53::RecordSet', 1)
		main.hasResourceProperties('AWS::Route53::RecordSet', {
			Type: 'AAAA',
			Name: `${domainName}.`,
			HostedZoneId: hostedZoneId,
			AliasTarget: Match.objectLike({ DNSName: Match.anyValue() }),
		})
	})

	test.each([
		'AWS::CloudFront::Distribution',
		'AWS::CloudFront::Function',
		'AWS::CloudFront::OriginAccessControl',
		'AWS::S3::BucketPolicy',
	])('imported %s is retained', (type) => {
		main.hasResource(type, { DeletionPolicy: 'Retain' })
	})

	test('outputs bucket name, distribution id, domain and deploy role ARN', () => {
		for (const name of ['BucketName', 'DistributionId', 'DistributionDomain', 'DeployRoleArn']) {
			main.hasOutput(name, {})
		}
	})
})

describe('XeniapolisStack (converged phase: the target configuration)', () => {
	let main: Template

	beforeAll(() => {
		;({ mainTemplate: main } = createStacks())
	})

	test('converged is the default phase', () => {
		const explicit = createStacks('converged').mainTemplate.toJSON()
		expect(createStacks().mainTemplate.toJSON()).toEqual(explicit)
	})

	test('default root object is index.html', () => {
		main.hasResourceProperties('AWS::CloudFront::Distribution', {
			DistributionConfig: Match.objectLike({ DefaultRootObject: 'index.html' }),
		})
	})

	test('403 and 404 map to the 404 page with status 404', () => {
		main.hasResourceProperties('AWS::CloudFront::Distribution', {
			DistributionConfig: Match.objectLike({
				CustomErrorResponses: Match.arrayWith([
					Match.objectLike({
						ErrorCode: 403,
						ResponseCode: 404,
						ResponsePagePath: '/404.html',
					}),
					Match.objectLike({
						ErrorCode: 404,
						ResponseCode: 404,
						ResponsePagePath: '/404.html',
					}),
				]),
			}),
		})
	})

	test('the response-headers policy is attached to the default behavior', () => {
		main.hasResourceProperties('AWS::CloudFront::Distribution', {
			DistributionConfig: Match.objectLike({
				DefaultCacheBehavior: Match.objectLike({
					ResponseHeadersPolicyId: { Ref: Match.stringLikeRegexp('^SecurityHeadersPolicy') },
				}),
			}),
		})
	})

	test('the CSP allows Pagefind WebAssembly', () => {
		const policy = Object.values(main.findResources('AWS::CloudFront::ResponseHeadersPolicy'))[0]
		const csp: string =
			policy.Properties.ResponseHeadersPolicyConfig.SecurityHeadersConfig.ContentSecurityPolicy
				.ContentSecurityPolicy
		expect(csp).toContain("script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'")
	})

	test('the Function serves flat files: /foo becomes /foo.html, / becomes /index.html', () => {
		const fn = Object.values(main.findResources('AWS::CloudFront::Function'))[0]
		expect(fn.Properties.Name).toBe('RewriteSPAUrls')
		const code: string = fn.Properties.FunctionCode
		const handler = new Function(`${code}; return handler;`)() as (event: {
			request: { uri: string }
		}) => { uri: string }
		const rewrite = (uri: string) => handler({ request: { uri } }).uri
		expect(rewrite('/')).toBe('/index.html')
		expect(rewrite('/viertel')).toBe('/viertel.html')
		expect(rewrite('/viertel/kapitel')).toBe('/viertel/kapitel.html')
		expect(rewrite('/viertel/')).toBe('/viertel.html')
		expect(rewrite('/_next/static/chunk.js')).toBe('/_next/static/chunk.js')
		expect(rewrite('/sitemap.xml')).toBe('/sitemap.xml')
		expect(rewrite('/index.html')).toBe('/index.html')
	})

	test('keeps what the import fixed: origin ID, alias, bucket, OAC', () => {
		main.hasResourceProperties('AWS::CloudFront::Distribution', {
			DistributionConfig: Match.objectLike({
				Aliases: [domainName],
				Origins: [
					Match.objectLike({
						Id: 'atelier-fuer-innovationen.s3-website.eu-central-1.amazonaws.com',
					}),
				],
			}),
		})
		main.hasResource('AWS::S3::Bucket', { DeletionPolicy: 'Retain' })
	})
})
