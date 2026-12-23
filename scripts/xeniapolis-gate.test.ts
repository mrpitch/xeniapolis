import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { afterEach, describe, expect, it } from 'vitest'

// The gate as a black box (issue #179): an approved mapping table and the
// finished content tree go in, a pass/fail and a completion report come out.
// Nothing here reaches into the gate's own rule module.
const scriptsDir = path.dirname(fileURLToPath(import.meta.url))
const repoRoot = path.resolve(scriptsDir, '..')
const scriptPath = path.join(scriptsDir, 'xeniapolis-gate.mts')
const fixtures = path.join(scriptsDir, '__fixtures__/xeniapolis-gate')

const tmpFiles: string[] = []

function freshReportFile() {
	const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'xeniapolis-gate-')), 'report.md')
	tmpFiles.push(path.dirname(file))
	return file
}

afterEach(() => {
	for (const dir of tmpFiles.splice(0)) fs.rmSync(dir, { recursive: true, force: true })
})

function runGate(
	contentDir: string,
	mappingFile: string,
	reportFile: string,
	sourceRoot?: string,
	sourceReportFileOverride?: string,
) {
	// Unless a source root is given, an empty one and a throwaway source report keep these runs off the repo's own source folder and report.
	const scratch = fs.mkdtempSync(path.join(os.tmpdir(), 'xeniapolis-gate-root-'))
	tmpFiles.push(scratch)
	const emptySourceRoot = sourceRoot ?? scratch
	const sourceReportFile = sourceReportFileOverride ?? path.join(scratch, 'source-report.md')
	return spawnSync(
		'node',
		[scriptPath, contentDir, mappingFile, reportFile, emptySourceRoot, sourceReportFile],
		{ encoding: 'utf8' },
	)
}

describe('xeniapolis:check', () => {
	it('exits non-zero and names the row when one stays unmapped', () => {
		const result = runGate(
			path.join(fixtures, 'report/content'),
			path.join(fixtures, 'unmapped/xeniapolis-import-mapping.json'),
			freshReportFile(),
		)

		expect(result.status).not.toBe(0)
		expect(result.stderr).toContain('/xyz/seltsam.html')
		expect(result.stderr).toContain('unmapped')
	})

	it('exits non-zero and names the target when a deferred page was written into its scope', () => {
		const result = runGate(
			path.join(fixtures, 'written/content'),
			path.join(fixtures, 'written/xeniapolis-import-mapping.json'),
			freshReportFile(),
		)

		expect(result.status).not.toBe(0)
		expect(result.stderr).toContain('wissensstadt/bibliothek/aufsaetze/beispiel')
	})

	it('exits non-zero and names the target when an excluded page with a target was written', () => {
		const result = runGate(
			path.join(fixtures, 'excluded-written/content'),
			path.join(fixtures, 'excluded-written/xeniapolis-import-mapping.json'),
			freshReportFile(),
		)

		expect(result.status).not.toBe(0)
		expect(result.stderr).toContain('wissensstadt/bibliothek/aufsaetze/beispiel')
		expect(result.stderr).toContain('excluded')
	})

	it('exits non-zero for a deferred Mosaik Seite (wissensstadt/bibliothek/mosaik-register), no longer out of scope (issue #239)', () => {
		const result = runGate(
			path.join(fixtures, 'mosaik-seite/content'),
			path.join(fixtures, 'mosaik-seite/xeniapolis-import-mapping.json'),
			freshReportFile(),
		)

		expect(result.status).not.toBe(0)
		expect(result.stderr).toContain('/pot/reg0.html: deferred')
		expect(result.stderr).toContain(
			'wissensstadt/bibliothek/mosaik-register: deferred page is written into the content tree',
		)
	})

	it('exits non-zero for a deferred Mosaik-Baustein target, no longer out of scope (issue #239)', () => {
		const result = runGate(
			path.join(fixtures, 'out-of-scope/content'),
			path.join(fixtures, 'out-of-scope/xeniapolis-import-mapping.json'),
			freshReportFile(),
		)

		expect(result.status).not.toBe(0)
		expect(result.stderr).toContain('/pot/msk01.html: deferred')
		expect(result.stderr).toContain(
			'wissensstadt/bibliothek/mosaik-bausteine/beispiel: deferred page is written into the content tree',
		)
	})

	it('exits non-zero and names the row when one stays deferred (issue #239)', () => {
		const result = runGate(
			path.join(fixtures, 'deferred/content'),
			path.join(fixtures, 'deferred/xeniapolis-import-mapping.json'),
			freshReportFile(),
		)

		expect(result.status).not.toBe(0)
		expect(result.stderr).toContain('/ins/aufstz99.html: deferred')
	})

	it('exits non-zero and names the target when a migrated page still holds Platzhalter text (issue #239)', () => {
		const result = runGate(
			path.join(fixtures, 'migrated-placeholder/content'),
			path.join(fixtures, 'migrated-placeholder/xeniapolis-import-mapping.json'),
			freshReportFile(),
		)

		expect(result.status).not.toBe(0)
		expect(result.stderr).toContain(
			'wissensstadt/beispiel: migrated target still holds Platzhalter text',
		)
	})

	it('exits non-zero when the source-text gate reports a gap with no unclear exception (issue #239)', () => {
		const result = runGate(
			path.join(fixtures, 'source-gap/content'),
			path.join(fixtures, 'source-gap/xeniapolis-import-mapping.json'),
			freshReportFile(),
			path.join(fixtures, 'source-gap'),
		)

		expect(result.status).not.toBe(0)
		expect(result.stderr).toContain('source-text gate reports a gap')
	})

	it('stays green when the source-text gate finds a gap the row already marks unclear', () => {
		const result = runGate(
			path.join(fixtures, 'source-gap-exception/content'),
			path.join(fixtures, 'source-gap-exception/xeniapolis-import-mapping.json'),
			freshReportFile(),
			path.join(fixtures, 'source-gap-exception'),
		)

		expect(result.status, result.stderr).toBe(0)
	})

	it('fails when the unclear note names only some of the missing sentences (issue #245)', () => {
		const sourceReportFile = freshReportFile()
		const result = runGate(
			path.join(fixtures, 'source-gap-partial-exception/content'),
			path.join(fixtures, 'source-gap-partial-exception/xeniapolis-import-mapping.json'),
			freshReportFile(),
			path.join(fixtures, 'source-gap-partial-exception'),
			sourceReportFile,
		)

		expect(result.status).not.toBe(0)
		expect(result.stderr).toContain(
			'/q/beispiel.html → wissensstadt/beispiel: source-text gate reports a gap',
		)
		const report = fs.readFileSync(sourceReportFile, 'utf8')
		// The Treffer lists the sentence no note names, the Ausnahme list stays empty.
		expect(report).toMatch(/## Treffer\n\n- `\/q\/beispiel.html`[^\n]*1 ohne Ausnahme/)
		expect(report).toContain('Satz drei fehlt auch.')
		expect(report).not.toMatch(/## Treffer[\s\S]*- `Satz zwei fehlt im Ziel.`[\s\S]*## Ausnahmen/)
	})

	it('writes a report naming each page’s missing fields and missing alt texts, leaving a finished page out', () => {
		const reportFile = freshReportFile()

		const result = runGate(
			path.join(fixtures, 'report/content'),
			path.join(fixtures, 'report/xeniapolis-import-mapping.json'),
			reportFile,
		)

		expect(result.status, result.stderr).toBe(0)
		const report = fs.readFileSync(reportFile, 'utf8')
		expect(report).toContain('wissensstadt/entwurf-seite')
		expect(report).toContain('steckbrief.prozessansatz')
		expect(report).toContain('description')
		expect(report).toContain('./bild.gif')
		expect(report).not.toMatch(/^- `wissensstadt`/m)
	})

	it('lists a page that leaves a required field empty, apart from a Platzhalter field', () => {
		const reportFile = freshReportFile()

		const result = runGate(
			path.join(fixtures, 'report/content'),
			path.join(fixtures, 'report/xeniapolis-import-mapping.json'),
			reportFile,
		)

		expect(result.status, result.stderr).toBe(0)
		const report = fs.readFileSync(reportFile, 'utf8')
		expect(report).toMatch(
			/^- `wissensstadt\/leere-felder` \(seite\)\n {2}- missing field: `description`/m,
		)
		expect(report).toContain('- Platzhalter field: `description`')
	})

	it('reports a Platzhalter alt text as Platzhalter and an empty alt text as missing', () => {
		const reportFile = freshReportFile()

		const result = runGate(
			path.join(fixtures, 'report/content'),
			path.join(fixtures, 'report/xeniapolis-import-mapping.json'),
			reportFile,
		)

		expect(result.status, result.stderr).toBe(0)
		const report = fs.readFileSync(reportFile, 'utf8')
		expect(report).toContain('Platzhalter alt text: `./bild.gif`')
		expect(report).not.toContain('missing alt text: `./bild.gif`')
		expect(report).toContain('missing alt text: `./leer.gif`')
		expect(report).not.toContain('Platzhalter alt text: `./leer.gif`')
	})

	it('stays green against the real mapping table and content tree', () => {
		const result = runGate(
			path.join(repoRoot, 'src/content'),
			path.join(repoRoot, 'docs/reference/xeniapolis-import-mapping.json'),
			freshReportFile(),
			repoRoot,
		)

		expect(result.status, result.stderr).toBe(0)
	})
})
