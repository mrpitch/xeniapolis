import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { afterEach, describe, expect, it } from 'vitest'

const scriptsDir = path.dirname(fileURLToPath(import.meta.url))
const repoRoot = path.resolve(scriptsDir, '..')
const scriptPath = path.join(scriptsDir, 'content-images.mts')
const fixturesDir = path.join(repoRoot, 'src/lib/content/__fixtures__')

const tempDirs: string[] = []

function makeTempDir(): string {
	const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'content-images-test-'))
	tempDirs.push(dir)
	return dir
}

afterEach(() => {
	for (const dir of tempDirs.splice(0)) {
		fs.rmSync(dir, { recursive: true, force: true })
	}
})

function runContentImages(contentDir: string, publicDir: string, ...flags: string[]) {
	execFileSync('node', [scriptPath, contentDir, publicDir, ...flags], {
		encoding: 'utf8',
		stdio: 'pipe',
	})
}

describe('content:images', () => {
	it('copies every body image into public/content/ of the given public directory', () => {
		const publicDir = makeTempDir()

		runContentImages(path.join(fixturesDir, 'body-valid'), publicDir)

		expect(fs.existsSync(path.join(publicDir, 'content', 'wissensstadt', 'foto.svg'))).toBe(true)
		expect(fs.existsSync(path.join(publicDir, 'wissensstadt', 'foto.svg'))).toBe(false)
	})

	it.each([
		{ flags: [], withDraft: false },
		{ flags: ['--drafts'], withDraft: true },
	])(
		'copies the pictures of a Schaubild, of a Draft: $withDraft, with $flags',
		({ flags, withDraft }) => {
			const publicDir = makeTempDir()
			const folder = path.join(
				publicDir,
				'content/atelier-fuer-innovationen/ein-werk/ein-teil/schaubilder',
			)

			runContentImages(path.join(fixturesDir, 'schaubild-valid'), publicDir, ...flags)

			expect(fs.existsSync(path.join(folder, 'der-plan-2/bild.svg'))).toBe(true)
			expect(fs.existsSync(path.join(folder, 'abbildung-4-der-entwurf/entwurf.svg'))).toBe(
				withDraft,
			)
		},
	)

	it('removes the images of an earlier build from another content directory', () => {
		const publicDir = makeTempDir()
		const handAuthored = path.join(publicDir, 'robots.txt')
		const leftover = path.join(publicDir, 'content', 'entwurf', 'foto.svg')
		fs.mkdirSync(path.dirname(leftover), { recursive: true })
		fs.writeFileSync(leftover, '')
		fs.writeFileSync(handAuthored, '')

		runContentImages(path.join(fixturesDir, 'body-valid'), publicDir)

		expect(fs.existsSync(leftover)).toBe(false)
		expect(fs.existsSync(handAuthored)).toBe(true)
	})

	it('exits non-zero on a missing body image, naming the file and the path', () => {
		const publicDir = makeTempDir()
		expect.assertions(3)

		try {
			runContentImages(path.join(fixturesDir, 'body-image-missing'), publicDir)
		} catch (error) {
			const execError = error as NodeJS.ErrnoException & { status: number; stderr: string }
			expect(execError.status).not.toBe(0)
			expect(execError.stderr).toContain('wissensstadt/index.mdx')
			expect(execError.stderr).toContain('./fehlt.jpg')
		}
	})

	// The script builds the graph of the whole real content, which grows with it and can pass
	// Vitest's 5 s on a busy machine.
	it(
		'exits zero against the real content directory and copies the start image',
		{ timeout: 30_000 },
		() => {
			const publicDir = makeTempDir()
			expect(() => runContentImages(path.join(repoRoot, 'src/content'), publicDir)).not.toThrow()
			expect(fs.existsSync(path.join(publicDir, 'content', 'wissensstadt', 'startbild.svg'))).toBe(
				true,
			)
		},
	)
})
