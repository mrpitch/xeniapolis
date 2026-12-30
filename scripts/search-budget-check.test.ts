import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { afterAll, describe, expect, it } from 'vitest'

import { PROCESS_TIMEOUT_MS } from './process-timeout'

const scriptsDir = path.dirname(fileURLToPath(import.meta.url))
const scriptPath = path.join(scriptsDir, 'search-budget-check.mts')

const tempDirs: string[] = []

// Builds a fixture `<dir>/pagefind/` totalling exactly `totalBytes` across
// `chunkCount` index chunks, so a chosen limit lands precisely "under", "at"
// or "over" it. The content is arbitrary bytes, not real HTML or JSON, so it
// is written at test time rather than checked in (as `search-check.test.ts`
// does for the same reason with its own synthetic fragment edits).
function fixture(totalBytes: number, chunkCount: number): string {
	const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'search-budget-check-'))
	tempDirs.push(dir)
	const pagefindDir = path.join(dir, 'out', 'pagefind')
	const indexDir = path.join(pagefindDir, 'index')
	fs.mkdirSync(indexDir, { recursive: true })

	for (let i = 0; i < chunkCount; i++) {
		fs.writeFileSync(path.join(indexDir, `de_chunk${i}.pf_index`), '')
	}
	fs.writeFileSync(path.join(pagefindDir, 'fragment.bin'), Buffer.alloc(totalBytes))

	return path.join(dir, 'out')
}

function run(outDir: string, limitBytes: number): { status: number; output: string } {
	try {
		const output = execFileSync('node', [scriptPath, outDir, String(limitBytes)], {
			encoding: 'utf8',
			stdio: 'pipe',
		})
		return { status: 0, output }
	} catch (error) {
		const execError = error as NodeJS.ErrnoException & { status: number; stderr: string }
		return { status: execError.status, output: execError.stderr }
	}
}

afterAll(() => {
	for (const dir of tempDirs) fs.rmSync(dir, { recursive: true, force: true })
})

describe('search:budget', { timeout: PROCESS_TIMEOUT_MS }, () => {
	it('exits zero and reports size and chunk count when under the limit', () => {
		const outDir = fixture(100, 3)

		const { status, output } = run(outDir, 200)

		expect(status).toBe(0)
		expect(output).toContain('100 byte(s), 3 chunk(s)')
		expect(output).toContain('within the 200 byte budget')
	})

	it('exits zero when exactly at the limit', () => {
		const outDir = fixture(200, 3)

		const { status, output } = run(outDir, 200)

		expect(status).toBe(0)
		expect(output).toContain('200 byte(s), 3 chunk(s)')
	})

	it('exits non-zero, reporting size and chunk count, when over the limit', () => {
		const outDir = fixture(201, 3)

		const { status, output } = run(outDir, 200)

		expect(status).not.toBe(0)
		expect(output).toContain('201 byte(s), 3 chunk(s)')
		expect(output).toContain('over the 200 byte budget')
	})

	it('exits non-zero when there is no Pagefind index to measure', () => {
		const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'search-budget-check-'))
		tempDirs.push(dir)

		const { status, output } = run(dir, 200)

		expect(status).not.toBe(0)
		expect(output).toContain('no Pagefind index')
	})

	it('exits non-zero, not a silent pass, when the limit argument is not a number', () => {
		const outDir = fixture(100, 3)

		const { status, output } = run(outDir, NaN)

		expect(status).not.toBe(0)
		expect(output).toContain('is not a number')
	})
})
