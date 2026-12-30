import { execFileSync } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

import { PROCESS_TIMEOUT_MS } from './process-timeout'

const scriptsDir = path.dirname(fileURLToPath(import.meta.url))
const scriptPath = path.join(scriptsDir, 'pages-check.mts')
const fixturesDir = path.join(scriptsDir, '__fixtures__/pages-check')

function runPagesCheck(outDir: string) {
	execFileSync('node', [scriptPath, outDir], { encoding: 'utf8', stdio: 'pipe' })
}

function stderrOfFailingRun(outDir: string): string {
	try {
		runPagesCheck(outDir)
	} catch (error) {
		const execError = error as NodeJS.ErrnoException & { status: number; stderr: string }
		expect(execError.status).not.toBe(0)
		return execError.stderr
	}
	throw new Error(`pages:check passed on ${outDir}`)
}

describe('pages:check', { timeout: PROCESS_TIMEOUT_MS }, () => {
	it('exits zero when every built page is in sitemap.xml with its canonical and Open Graph tags', () => {
		expect(() => runPagesCheck(path.join(fixturesDir, 'valid'))).not.toThrow()
	})

	it('exits non-zero, naming the page, when a built page is missing from sitemap.xml', () => {
		expect(stderrOfFailingRun(path.join(fixturesDir, 'missing-page'))).toContain(
			'/wissensstadt/stadt/ein-viertel is a built page but missing from sitemap.xml',
		)
	})

	it('exits non-zero, naming the page and tag, when a built page has no Open Graph tags', () => {
		const stderr = stderrOfFailingRun(path.join(fixturesDir, 'missing-og'))

		expect(stderr).toContain('/wissensstadt/stadt has no og:url')
		expect(stderr).not.toContain('pages:check: / has')
	})

	it('exits non-zero when sitemap.xml has no entries', () => {
		expect(stderrOfFailingRun(path.join(fixturesDir, 'empty-sitemap'))).toContain(
			'sitemap.xml has no entries',
		)
	})

	describe('at an old address (ADR-0007)', () => {
		it('exits non-zero, naming the page, when a built page sits there', () => {
			expect(stderrOfFailingRun(path.join(fixturesDir, 'old-page'))).toContain(
				'/stadt is built at an old address',
			)
		})

		it('exits non-zero, naming the page and address, when a canonical link points there', () => {
			expect(stderrOfFailingRun(path.join(fixturesDir, 'old-canonical'))).toContain(
				'/wissensstadt/stadt has a canonical link to the old address /stadt',
			)
		})

		it('exits non-zero, naming the address, when a sitemap.xml entry points there', () => {
			expect(stderrOfFailingRun(path.join(fixturesDir, 'old-sitemap-entry'))).toContain(
				'sitemap.xml lists the old address /themen/xenia',
			)
		})

		it.each([
			['a root path', '/wissensstadt/stadt links to the old address /stadt/zentrum'],
			['the misspelled prefix', '/wissensstadt/stadt links to the old address /wissenstadt/'],
			['the site’s full URL', '/wissensstadt/stadt links to the old address /chronik'],
			[
				'the site’s full URL over http',
				'/wissensstadt/stadt links to the old address /mitwirkende',
			],
			['a relative path', '/wissensstadt/stadt links to the old address /themen/xenia'],
			['a file', '/wissensstadt/stadt links to the old address /bibliothek/plan.svg'],
			['the 404 page', '/404 links to the old address /rundgaenge'],
		])(
			'exits non-zero, naming the page and address, when a link points there (%s)',
			(_, problem) => {
				expect(stderrOfFailingRun(path.join(fixturesDir, 'old-link'))).toContain(problem)
			},
		)
	})
})
