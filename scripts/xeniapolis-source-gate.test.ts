import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { afterEach, describe, expect, it } from 'vitest'

import { PROCESS_TIMEOUT_MS } from './process-timeout'

// The source-text gate as a black box (issue #229, epic #228): a source root, the approved mapping table and the finished content tree go in,
// a sentence-coverage report comes out. Carried by the same script and exit
// code as the completion gate (xeniapolis-gate.test.ts) — this file only
// covers the source-text gate's own behaviour.
const scriptsDir = path.dirname(fileURLToPath(import.meta.url))
const scriptPath = path.join(scriptsDir, 'xeniapolis-gate.mts')
const fixtures = path.join(scriptsDir, '__fixtures__/xeniapolis-source-gate')

const tmpFiles: string[] = []

function freshFile(name: string) {
	const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'xeniapolis-source-gate-')), name)
	tmpFiles.push(path.dirname(file))
	return file
}

afterEach(() => {
	for (const dir of tmpFiles.splice(0)) fs.rmSync(dir, { recursive: true, force: true })
})

function runGate(scenario: string, sourceRoot: string) {
	const reportFile = freshFile('report.md')
	const sourceReportFile = freshFile('source-report.md')
	const args = [
		scriptPath,
		path.join(fixtures, scenario, 'content'),
		path.join(fixtures, scenario, 'xeniapolis-import-mapping.json'),
		reportFile,
		sourceRoot,
		sourceReportFile,
	]
	const result = spawnSync('node', args, { encoding: 'utf8' })
	return {
		result,
		sourceReport: fs.existsSync(sourceReportFile)
			? fs.readFileSync(sourceReportFile, 'utf8')
			: null,
	}
}

describe('xeniapolis:check source-text gate', { timeout: PROCESS_TIMEOUT_MS }, () => {
	it('fails when a row’s sourceFile is missing from the source root', () => {
		const { result, sourceReport } = runGate('hit', path.join(fixtures, 'hit'))

		expect(result.status).toBe(1)
		expect(result.stderr).toContain(
			'/q/hit.html: source file docs/xeniapolis/beispiel.mdx is missing',
		)
		expect(sourceReport).not.toBeNull()
	})

	it('fails when a file in the source folder has no mapping row', () => {
		const { result } = runGate('stray', path.join(fixtures, 'stray/old-repo'))

		expect(result.status).toBe(1)
		expect(result.stderr).toContain(
			'docs/reference/xeniapolis-source/verwaist.mdx: source file has no mapping row',
		)
	})

	it('fails when a row without a sourceFile has no note', () => {
		const { result } = runGate('no-note', path.join(fixtures, 'no-note'))

		expect(result.status).toBe(1)
		expect(result.stderr).toContain('/q/chrome.html: no sourceFile and no note')
	})

	it('lists a missing sentence as a Treffer and fails the run when the row carries no unclear note (issue #239)', () => {
		const { result, sourceReport } = runGate('hit', path.join(fixtures, 'hit/old-repo'))

		expect(result.status).not.toBe(0)
		expect(result.stderr).toContain(
			'/q/hit.html → wissensstadt/beispiel-hit: source-text gate reports a gap',
		)
		expect(sourceReport).not.toBeNull()
		expect(sourceReport).toMatch(/## Treffer\n\n- `\/q\/hit.html`/)
		expect(sourceReport).toContain('Zweiter Satz fehlt im Ziel.')
		expect(sourceReport).toMatch(/## Ausnahmen\n\nNone\./)
	})

	it('lists a missing sentence as an Ausnahme, with the row’s own unclear note, when the row carries one', () => {
		const { result, sourceReport } = runGate('exception', path.join(fixtures, 'exception/old-repo'))

		expect(result.status, result.stderr).toBe(0)
		expect(sourceReport).not.toBeNull()
		expect(sourceReport).toMatch(/## Treffer\n\nNone\./)
		expect(sourceReport).toContain('## Ausnahmen')
		expect(sourceReport).toContain('Zweiter Satz fehlt im Ziel.')
		expect(sourceReport).toContain(
			'Ausnahme: docs/xeniapolis/beispiel.mdx fasst mehrere Ziel-Dokumente in einer Datei zusammen',
		)
	})

	it('lists neither a Treffer nor an Ausnahme for full coverage, navigation lines excluded', () => {
		const { result, sourceReport } = runGate(
			'full-coverage',
			path.join(fixtures, 'full-coverage/old-repo'),
		)

		expect(result.status, result.stderr).toBe(0)
		expect(sourceReport).not.toBeNull()
		expect(sourceReport).toMatch(/## Treffer\n\nNone\./)
		expect(sourceReport).toMatch(/## Ausnahmen\n\nNone\./)
		expect(sourceReport).not.toContain('Zurück')
	})
})
