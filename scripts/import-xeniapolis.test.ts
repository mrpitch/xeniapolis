import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { afterAll, afterEach, describe, expect, it } from 'vitest'

import { PROCESS_TIMEOUT_MS } from './process-timeout'

// The importer as a black box (issue #172): a small copy of the old repo goes
// in, a mapping table and a report come out. Nothing here reaches into the
// importer's modules.
const scriptsDir = path.dirname(fileURLToPath(import.meta.url))
const repoRoot = path.resolve(scriptsDir, '..')
const scriptPath = path.join(scriptsDir, 'import-xeniapolis.mts')
const fixtures = path.join(scriptsDir, '__fixtures__/import-xeniapolis')
const oldRepo = path.join(fixtures, 'old-repo')
const oldRepoWithUnmapped = path.join(fixtures, 'old-repo-unmapped')

interface Row {
	source: string
	status: string
	sourceFile: string | null
	target: { kind: string; id: string } | null
	viertel: string | null
	note: string
	unclear: string | null
}

const tmpDirs: string[] = []

function runImporter(repo: string, outDir: string) {
	return spawnSync('node', [scriptPath, repo, '--out', outDir], { encoding: 'utf8' })
}

function freshOutDir() {
	const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'import-xeniapolis-'))
	tmpDirs.push(dir)
	return dir
}

function readTable(outDir: string): Row[] {
	return JSON.parse(fs.readFileSync(path.join(outDir, 'xeniapolis-import-mapping.json'), 'utf8'))
		.rows
}

function readReport(outDir: string): string {
	return fs.readFileSync(path.join(outDir, 'xeniapolis-import-report.md'), 'utf8')
}

function listTree(dir: string): string[] {
	return fs
		.readdirSync(dir, { recursive: true, withFileTypes: true })
		.filter((entry) => entry.isFile())
		.map((entry) => {
			const file = path.join(entry.parentPath, entry.name)
			return `${path.relative(dir, file)}:${fs.statSync(file).mtimeMs}:${fs.statSync(file).size}`
		})
		.sort()
}

afterEach(() => {
	for (const dir of tmpDirs.splice(0)) fs.rmSync(dir, { recursive: true, force: true })
})

function runFixture(outDir = freshOutDir()) {
	const result = runImporter(oldRepo, outDir)
	expect(result.status, result.stderr).toBe(0)
	const rows = readTable(outDir)
	const byId = new Map(rows.map((row) => [row.source, row]))
	return { outDir, rows, byId }
}

// One run for every test that only reads what the importer wrote for the old-repo
// fixture. A test about repeated runs, unchanged files or exit codes starts its own.
// Its folder is not in tmpDirs, so afterEach leaves it for the tests that follow.
const sharedOutDir = fs.mkdtempSync(path.join(os.tmpdir(), 'import-xeniapolis-shared-'))
let fixtureOutput: ReturnType<typeof runFixture> | undefined

function sharedFixtureOutput() {
	fixtureOutput ??= runFixture(sharedOutDir)
	return fixtureOutput
}

afterAll(() => {
	fs.rmSync(sharedOutDir, { recursive: true, force: true })
})

describe('import:xeniapolis dry run', { timeout: PROCESS_TIMEOUT_MS }, () => {
	it('gives every inventory page exactly one row and leaves none unmapped', () => {
		const { rows } = sharedFixtureOutput()
		const inventory = JSON.parse(
			fs.readFileSync(
				path.join(oldRepo, 'docs/reference/xeniapolis-source/xeniapolis-source-map.json'),
				'utf8',
			),
		) as { url: string }[]
		const inventoryPaths = inventory.map((record) => new URL(record.url).pathname).sort()

		expect(rows.map((row) => row.source).sort()).toEqual(inventoryPaths)
		expect(rows.filter((row) => row.status === 'unmapped')).toEqual([])
	})

	it('keeps the inventory status for chrome and errors, and excludes the Baustelle page', () => {
		const { byId } = sharedFixtureOutput()

		expect(byId.get('/index.html')?.status).toBe('chrome')
		expect(byId.get('/kon/ann/annstart.html')?.status).toBe('http-error')
		expect(byId.get('/baustelle.html')?.status).toBe('excluded')
		expect(byId.get('/baustelle.html')?.note).toBe(
			'Geteilte Under-construction-Seite, kein Inhalt.',
		)
	})

	it('maps Zentrum and the Viertel start pages, including the Märkte page with its old file name', () => {
		const { byId } = sharedFixtureOutput()

		expect(byId.get('/zen/zenstart.html')?.target).toEqual({
			kind: 'zentrum',
			id: 'wissensstadt/stadt/zentrum',
		})
		expect(byId.get('/ann/annstart.html')?.target).toEqual({
			kind: 'viertel',
			id: 'wissensstadt/stadt/annaeherung',
		})
		expect(byId.get('/mar/marstart.html')?.target).toEqual({
			kind: 'viertel',
			id: 'wissensstadt/stadt/maerkte-kooperation',
		})
		expect(byId.get('/kon/konstart.html')?.target).toEqual({
			kind: 'viertel',
			id: 'wissensstadt/stadt/kontexte',
		})
		expect(byId.get('/wer/werstart.html')?.target).toEqual({
			kind: 'viertel',
			id: 'wissensstadt/stadt/wertschoepfung',
		})
	})

	it('maps Leitthema chapters under wissensstadt/leitthema/ and sets chapter n in Viertel n', () => {
		const { byId } = sharedFixtureOutput()

		expect(byId.get('/kon/ewelt1.html')).toMatchObject({
			status: 'migrated',
			target: { kind: 'kapitel', id: 'wissensstadt/leitthema/einstimmung-zur-zukunftsgestaltung' },
			viertel: 'wissensstadt/stadt/annaeherung',
		})
		expect(byId.get('/kon/ewelt1a.html')).toMatchObject({
			target: {
				kind: 'abschnitt',
				id: 'wissensstadt/leitthema/einstimmung-zur-zukunftsgestaltung/wandel-der-beschaeftigungsstruktur',
			},
			viertel: 'wissensstadt/stadt/annaeherung',
		})
		expect(byId.get('/kon/ewelt3a.html')).toMatchObject({
			target: {
				kind: 'abschnitt',
				id: 'wissensstadt/leitthema/eine-welt-im-wandel/das-satori-konzept',
			},
			viertel: 'wissensstadt/stadt/kontexte',
		})
	})

	it('maps the tours to Rundgänge with Stationen', () => {
		const { byId } = sharedFixtureOutput()

		expect(byId.get('/ann/besuch9.html')?.target).toEqual({
			kind: 'rundgang',
			id: 'wissensstadt/rundgaenge/besuch-im-zentrum',
		})
		expect(byId.get('/ann/besuch1.html')?.target).toEqual({
			kind: 'station',
			id: 'wissensstadt/rundgaenge/besuch-im-zentrum/in-der-annaeherung',
		})
		expect(byId.get('/ann/kurzueb2.html')?.target).toEqual({
			kind: 'station',
			id: 'wissensstadt/rundgaenge/erste-annaeherung/kondratieffs-zyklen',
		})
		expect(byId.get('/ann/umgeb1.html')?.target).toEqual({
			kind: 'rundgang',
			id: 'wissensstadt/rundgaenge/besuch-in-der-umgebung',
		})
	})

	it('maps Wertschöpfung essays to Aufsätze and bios to Personen, named after the person', () => {
		const { byId } = sharedFixtureOutput()

		expect(byId.get('/wer/palfred.html')).toMatchObject({
			status: 'migrated',
			target: { kind: 'person', id: 'wissensstadt/mitwirkende/alfred-born' },
			viertel: null,
		})
		expect(byId.get('/wer/wmagn.html')?.target?.id).toBe('wissensstadt/mitwirkende/magnus-volkmann')
		expect(byId.get('/wer/gesch0.html')).toMatchObject({
			target: { kind: 'aufsatz', id: 'wissensstadt/bibliothek/aufsaetze/projektgeschichte' },
			viertel: 'wissensstadt/stadt/wertschoepfung',
		})
		expect(byId.get('/wer/werist0.html')?.target).toEqual({
			kind: 'seite',
			id: 'wissensstadt/mitwirkende',
		})
	})

	it('defers an Aufsatz no rule has written yet with a target proposal and excludes the Idee page with a reason', () => {
		const { byId } = sharedFixtureOutput()

		const row = byId.get('/ins/aufstz99.html')
		expect(row?.status).toBe('deferred')
		expect(row?.target).not.toBeNull()
		expect(row?.note.length).toBeGreaterThan(0)

		const idee = byId.get('/wer/idee0.html')
		expect(idee?.status).toBe('excluded')
		expect(idee?.note.length).toBeGreaterThan(0)
	})

	it('writes Telepolis pages into the Dossier, linking the ones already covered elsewhere instead of a second copy (issue #234)', () => {
		const { byId } = sharedFixtureOutput()

		expect(byId.get('/telepol/zuk.htm')).toMatchObject({
			status: 'migrated',
			target: {
				kind: 'dossierEintrag',
				id: 'wissensstadt/bibliothek/dossiers/xenia-in-telepolis-95/stadtviertel-zukunft',
			},
		})
		expect(byId.get('/telepol/leitbild.htm')).toMatchObject({
			status: 'migrated',
			target: {
				kind: 'station',
				id: 'wissensstadt/rundgaenge/erste-annaeherung/aufbruch-zum-kontinent-der-loesungen',
			},
		})
	})

	it('maps a MOSAIK-Baustein page as migrated, with its own source title (issue #236)', () => {
		const { byId } = sharedFixtureOutput()

		expect(byId.get('/pot/msk01.html')).toMatchObject({
			status: 'migrated',
			target: {
				kind: 'mosaikBaustein',
				id: 'wissensstadt/bibliothek/mosaik-bausteine/platzhalter',
			},
		})
	})

	it('names the Zentrum Steckbrief source the same way it names a Viertel Steckbrief source, now that zentrumFrontmatterSchema carries one (issue #237)', () => {
		const { byId, outDir } = sharedFixtureOutput()

		const row = byId.get('/ann/viertel0.html')
		expect(row).toMatchObject({
			status: 'migrated',
			target: { kind: 'zentrum', id: 'wissensstadt/stadt/zentrum' },
			note: 'Zentrum. Quelle der Steckbrief-Felder des Zentrums (Prozeßansatz, Konzeptionelle Hinweise, Prozeßdokument).',
			unclear:
				'Eine MDX-Datei trägt die Steckbriefe aller Viertel und des Zentrums; ihre Aufteilung auf die einzelnen Ziele darf den Text nicht verändern.',
		})
		// The note no longer says this content was left out (issue #209's fix,
		// superseded once #237 gave the Zentrum its own Steckbrief field).
		expect(row?.note).not.toContain('nicht übernommen')
		expect(row?.unclear).not.toContain('nicht übernommen')

		expect(readReport(outDir)).toContain(
			'/ann/viertel0.html` → `zentrum wissensstadt/stadt/zentrum`: Eine MDX-Datei trägt die Steckbriefe aller Viertel und des Zentrums',
		)
	})

	it('writes nothing into the content folder, only the table and the report into --out', () => {
		const contentDir = path.join(repoRoot, 'src/content')
		const before = listTree(contentDir)
		const outDir = freshOutDir()

		const result = runImporter(oldRepo, outDir)

		expect(result.status, result.stderr).toBe(0)
		expect(listTree(contentDir)).toEqual(before)
		expect(fs.readdirSync(outDir).sort()).toEqual([
			'xeniapolis-import-mapping.json',
			'xeniapolis-import-report.md',
		])
	})

	it('lists pages whose mapping is unclear in the report', () => {
		const { outDir } = sharedFixtureOutput()
		const report = readReport(outDir)

		// One MDX file holds the aggregated chapter 2, the tours and the Viertel Steckbriefe.
		expect(report).toContain('/kon/ewelt2a.html')
		expect(report).toContain('/ann/besuch1.html')
		expect(report).toContain('/ann/viertel1.html')
		// A Rundgang whose own page has no source row.
		expect(report).toContain('wissensstadt/rundgaenge/erste-annaeherung')
	})

	it('produces identical output on a second run', () => {
		const first = runFixture().outDir
		const second = runFixture().outDir

		for (const name of fs.readdirSync(first)) {
			expect(fs.readFileSync(path.join(second, name), 'utf8')).toBe(
				fs.readFileSync(path.join(first, name), 'utf8'),
			)
		}
	})

	it('leaves the same files with the same bytes when it runs again into the same --out folder', () => {
		const outDir = runFixture().outDir
		const before = Object.fromEntries(
			fs
				.readdirSync(outDir)
				.map((name) => [name, fs.readFileSync(path.join(outDir, name), 'utf8')]),
		)

		const result = runImporter(oldRepo, outDir)

		expect(result.status, result.stderr).toBe(0)
		const after = Object.fromEntries(
			fs
				.readdirSync(outDir)
				.map((name) => [name, fs.readFileSync(path.join(outDir, name), 'utf8')]),
		)
		expect(after).toEqual(before)
	})

	it('regenerates the committed mapping table and report from the in-repo source folder byte for byte', () => {
		{
			const outDir = freshOutDir()

			const result = runImporter(repoRoot, outDir)

			expect(result.status, result.stderr).toBe(0)
			for (const name of ['xeniapolis-import-mapping.json', 'xeniapolis-import-report.md']) {
				expect(fs.readFileSync(path.join(outDir, name), 'utf8')).toBe(
					fs.readFileSync(path.join(repoRoot, 'docs/reference', name), 'utf8'),
				)
			}
		}
	})

	it('exits non-zero, still writes the table and names the page when a page stays unmapped', () => {
		const outDir = freshOutDir()

		const result = runImporter(oldRepoWithUnmapped, outDir)

		expect(result.status).not.toBe(0)
		expect(result.stderr).toContain('/xyz/seltsam.html')
		const unmapped = readTable(outDir).filter((row) => row.status === 'unmapped')
		expect(unmapped.map((row) => row.source)).toEqual(['/xyz/seltsam.html'])
	})

	it('exits non-zero when a migrated page has no source file', () => {
		const outDir = freshOutDir()
		const repo = fs.mkdtempSync(path.join(os.tmpdir(), 'import-xeniapolis-repo-'))
		tmpDirs.push(repo)
		fs.cpSync(oldRepo, repo, { recursive: true })
		fs.rmSync(path.join(repo, 'src/content/docs/xeniapolis/annaeherung/index.mdx'))

		const result = runImporter(repo, outDir)

		expect(result.status).not.toBe(0)
		expect(result.stderr).toContain('/ann/annstart.html')
	})
})
