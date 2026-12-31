import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import sharp from 'sharp'
import { afterEach, describe, expect, it } from 'vitest'

import { PROCESS_TIMEOUT_MS } from './process-timeout'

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

describe('content:images', { timeout: PROCESS_TIMEOUT_MS }, () => {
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

	it('writes a small version of a picture of a Schaubild beside the full one', async () => {
		const [contentDir, publicDir] = [makeTempDir(), makeTempDir()]
		fs.cpSync(path.join(fixturesDir, 'schaubild-valid'), contentDir, { recursive: true })
		const folder = 'atelier-fuer-innovationen/ein-werk/ein-teil/schaubilder/der-plan-2'
		const sceneFile = path.join(contentDir, folder, 'scene.json')
		const scene = fs.readFileSync(sceneFile, 'utf8')
		fs.writeFileSync(sceneFile, scene.replaceAll('bild.svg', 'foto.webp'))
		const { width, nodes } = JSON.parse(scene)
		const node = nodes.find(({ kind }: { kind: string }) => kind === 'image')
		const noise = { type: 'gaussian', mean: 128, sigma: 60 } as const
		await sharp({
			create: { width: 1600, height: 1600, channels: 3, background: '#808080', noise },
		}).toFile(path.join(contentDir, folder, 'foto.webp'))

		runContentImages(contentDir, publicDir)

		const written = path.join(publicDir, 'content', folder)
		const [full, small] = await Promise.all(
			['foto.webp', 'klein/foto.webp'].map((file) => sharp(path.join(written, file)).metadata()),
		)
		expect(full.width).toBe(1600)
		// Twice as many pixels as it has on a still picture of 400px.
		const side = Math.max(node.width, node.height)
		expect(small.width).toBe(Math.ceil((side * 800) / width))
	})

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

	it('exits zero against the real content directory and copies the start image', () => {
		const publicDir = makeTempDir()
		expect(() => runContentImages(path.join(repoRoot, 'src/content'), publicDir)).not.toThrow()
		expect(fs.existsSync(path.join(publicDir, 'content', 'wissensstadt', 'startbild.svg'))).toBe(
			true,
		)
	})
})
