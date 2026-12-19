#!/usr/bin/env node
import * as cdk from 'aws-cdk-lib'
import { XeniapolisStack } from '../lib/cdk-stack'
import { XeniapolisCertStack } from '../lib/cert-stack'
import { loadConfig } from '../lib/config'

const config = loadConfig()
const app = new cdk.App()
const account = process.env.CDK_DEFAULT_ACCOUNT

const certStack = new XeniapolisCertStack(app, 'XeniapolisCertStack', {
	env: { account, region: config.regionCert },
	crossRegionReferences: true,
	certificateArn: config.certificateArn,
})

new XeniapolisStack(app, 'XeniapolisStack', {
	env: { account, region: config.regionMain },
	crossRegionReferences: true,
	certificate: certStack.certificate,
	domainName: config.domainName,
	hostedZoneId: config.hostedZoneId,
	hostedZoneName: config.hostedZoneName,
	bucketName: config.bucketName,
	githubDeployRoleName: config.githubDeployRoleName,
	githubRepoRef: config.githubRepoRef,
	regionCert: config.regionCert,
	regionMain: config.regionMain,
})
