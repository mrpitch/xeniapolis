import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { parse as parseYaml } from 'yaml'

import { PROCESS_TIMEOUT_MS } from './process-timeout'

const scriptsDir = path.dirname(fileURLToPath(import.meta.url))
const repoRoot = path.resolve(scriptsDir, '..')

let outDir: string

beforeEach(() => {
	outDir = fs.mkdtempSync(path.join(os.tmpdir(), 'export-content-check-test-'))
})

afterEach(() => {
	fs.rmSync(outDir, { recursive: true, force: true })
})

function writePage(file: string, head: string) {
	const page = path.join(outDir, file)
	fs.mkdirSync(path.dirname(page), { recursive: true })
	fs.writeFileSync(page, `<html><head>${head}</head><body></body></html>`)
}

function runCheck() {
	return spawnSync('node', [path.join(scriptsDir, 'export-content-check.mts'), outDir], {
		encoding: 'utf8',
	})
}

describe('export:content-check', { timeout: PROCESS_TIMEOUT_MS }, () => {
	it('passes an export of the real content', () => {
		writePage('wissensstadt.html', '<title>Start</title>')

		expect(runCheck().status).toBe(0)
	})

	it('fails when one page was built from another content directory, naming it', () => {
		writePage('wissensstadt.html', '<title>Start</title>')
		writePage('wissensstadt/stadt.html', '<meta name="content-dir" content="entwurf"/>')

		const { status, stderr } = runCheck()
		expect(status).toBe(1)
		expect(stderr).toContain('wissensstadt/stadt.html')
	})

	it('fails for an export without pages', () => {
		expect(runCheck().status).toBe(1)
	})
})

describe('the deploy workflow', () => {
	interface Step {
		run?: string
		uses?: string
		if?: string
		'continue-on-error'?: boolean
	}

	it('runs the check between the build and the upload of the only artifact it publishes', () => {
		const workflow = parseYaml(
			fs.readFileSync(path.join(repoRoot, '.github/workflows/deploy.yml'), 'utf8'),
		) as { jobs: Record<string, { steps: Step[] }> }
		const { steps } = workflow.jobs.build
		const check = steps.findIndex((step) => step.run === 'pnpm export:content-check')

		expect(check).toBeGreaterThan(steps.findIndex((step) => step.run === 'pnpm build'))
		expect(check).toBeLessThan(
			steps.findIndex((step) => step.uses?.startsWith('actions/upload-artifact')),
		)
		expect(steps[check]).toEqual({ run: 'pnpm export:content-check' })

		const uploads = Object.values(workflow.jobs)
			.flatMap((job) => job.steps)
			.filter((step) => step.uses?.startsWith('actions/upload-artifact'))
		expect(uploads).toHaveLength(1)
	})
})
