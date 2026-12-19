import * as cdk from 'aws-cdk-lib'
import * as acm from 'aws-cdk-lib/aws-certificatemanager'
import { Construct } from 'constructs'

export interface XeniapolisCertStackProps extends cdk.StackProps {
	certificateArn: string
}

// CloudFront only accepts certificates from us-east-1, hence a stack of its own.
// The certificate already exists and is referenced by ARN, never declared here.
export class XeniapolisCertStack extends cdk.Stack {
	public readonly certificate: acm.ICertificate

	constructor(scope: Construct, id: string, props: XeniapolisCertStackProps) {
		super(scope, id, props)

		this.certificate = acm.Certificate.fromCertificateArn(this, 'Certificate', props.certificateArn)

		new cdk.CfnOutput(this, 'CertificateArn', { value: this.certificate.certificateArn })
	}
}
