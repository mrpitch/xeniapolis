import * as cdk from 'aws-cdk-lib'
import * as acm from 'aws-cdk-lib/aws-certificatemanager'
import { Construct } from 'constructs'

export interface XeniapolisCertStackProps extends cdk.StackProps {
	domainName: string
}

// CloudFront only accepts certificates from us-east-1, hence a stack of its own.
// Reproduces the live certificate (single domain, DNS validation) so it can be imported.
export class XeniapolisCertStack extends cdk.Stack {
	public readonly certificate: acm.ICertificate

	constructor(scope: Construct, id: string, props: XeniapolisCertStackProps) {
		super(scope, id, props)

		this.certificate = new acm.Certificate(this, 'Certificate', {
			domainName: props.domainName,
			// No hosted zone: the validation record already exists in the live zone, and
			// the live certificate carries no DomainValidationOptions.
			validation: acm.CertificateValidation.fromDns(),
		})
		// The certificate backs the live site: never delete it with the stack.
		this.certificate.applyRemovalPolicy(cdk.RemovalPolicy.RETAIN)

		new cdk.CfnOutput(this, 'CertificateArn', { value: this.certificate.certificateArn })
	}
}
