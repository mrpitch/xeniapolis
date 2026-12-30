import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import zlib from 'node:zlib'

import { afterAll, describe, expect, it } from 'vitest'

import { PROCESS_TIMEOUT_MS } from './process-timeout'

const scriptsDir = path.dirname(fileURLToPath(import.meta.url))
const repoRoot = path.resolve(scriptsDir, '..')
const scriptPath = path.join(scriptsDir, 'search-check.mts')
const fixturesDir = path.join(scriptsDir, '__fixtures__/search-check')
const pagefindBin = path.join(repoRoot, 'node_modules/.bin/pagefind')

const tempDirs: string[] = []

// Copies a fixture to a temp dir and indexes it from the repo root, so Pagefind
// reads `pagefind.yml`.
function indexedFixture(name: string): string {
	const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'search-check-'))
	tempDirs.push(dir)
	const site = path.join(dir, 'out')
	fs.cpSync(path.join(fixturesDir, name), site, { recursive: true })
	execFileSync(pagefindBin, ['--site', site], { cwd: repoRoot, stdio: 'pipe' })
	return site
}

// Pagefind drops header, footer and nav by default, so a real index cannot show
// the failure. This rewrites one fragment to carry the text a broken exclusion
// would leave in it.
function appendToFragment(site: string, url: string, extra: string) {
	const fragmentDir = path.join(site, 'pagefind', 'fragment')
	for (const name of fs.readdirSync(fragmentDir)) {
		const file = path.join(fragmentDir, name)
		const prefix = 'pagefind_dcd'
		const bytes = zlib.gunzipSync(fs.readFileSync(file))
		const fragment = JSON.parse(bytes.subarray(prefix.length).toString('utf8'))
		if (fragment.url !== url) continue
		fragment.content += ` ${extra}`
		fs.writeFileSync(file, zlib.gzipSync(Buffer.from(prefix + JSON.stringify(fragment))))
	}
}

function stderrOfFailingRun(outDir: string): string {
	try {
		execFileSync('node', [scriptPath, outDir], { encoding: 'utf8', stdio: 'pipe' })
	} catch (error) {
		const execError = error as NodeJS.ErrnoException & { status: number; stderr: string }
		expect(execError.status).not.toBe(0)
		return execError.stderr
	}
	throw new Error(`search:check passed on ${outDir}`)
}

afterAll(() => {
	for (const dir of tempDirs) fs.rmSync(dir, { recursive: true, force: true })
})

describe('search:check', { timeout: PROCESS_TIMEOUT_MS }, () => {
	it('exits zero when content pages are indexed, the excluded pages are not and no chrome text is', () => {
		const site = indexedFixture('valid')

		expect(() =>
			execFileSync('node', [scriptPath, site], { encoding: 'utf8', stdio: 'pipe' }),
		).not.toThrow()
	})

	it('exits non-zero, naming the page, when the 404 page is in the index', () => {
		const site = indexedFixture('not-ignored')

		expect(stderrOfFailingRun(site)).toContain('/404.html is in the search index but must stay out')
	})

	it('exits non-zero, naming the page and element, when header and footer text is indexed', () => {
		const site = indexedFixture('valid')
		appendToFragment(site, '/wissensstadt/stadt.html', 'Zur Startseite Zum Stadtplan')
		appendToFragment(site, '/wissensstadt/stadt.html', 'Rechtliche Hinweise lesen')
		const stderr = stderrOfFailingRun(site)

		expect(stderr).toContain('/wissensstadt/stadt.html has its header text in the search index')
		expect(stderr).toContain('/wissensstadt/stadt.html has its footer text in the search index')
	})

	it('tells a title the page shows itself from the same title leaking out of the nav', () => {
		const site = indexedFixture('title-in-nav')
		expect(() => execFileSync('node', [scriptPath, site], { stdio: 'pipe' })).not.toThrow()

		appendToFragment(site, '/werk.html', 'Das Haus am Hang')
		expect(stderrOfFailingRun(site)).toContain('/werk.html has its nav text in the search index')
	})

	it('exits non-zero, naming the page, when a page of a Strang has no strang filter', () => {
		const site = indexedFixture('without-strang')
		const stderr = stderrOfFailingRun(site)

		expect(stderr).toContain('/wissensstadt/stadt.html has no strang filter in the search index')
		expect(stderr).not.toContain('/impressum.html')
	})

	it('exits non-zero when a content page is missing from the index', () => {
		const site = indexedFixture('valid')
		fs.writeFileSync(
			path.join(site, 'neu.html'),
			'<!doctype html><title>Neu</title><main>Neu</main>',
		)

		expect(stderrOfFailingRun(site)).toContain(
			'/neu.html is a built page but missing from the search index',
		)
	})
})
