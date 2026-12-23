import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { rejectContentDirInEnvFile, resolveContentDir } from './content-dir'

let repoRoot: string

beforeEach(() => {
	repoRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'content-dir-test-'))
	for (const dir of ['src/content', 'texte/entwurf', 'public/content', 'out', '.next/cache']) {
		fs.mkdirSync(path.join(repoRoot, dir), { recursive: true })
	}
	fs.writeFileSync(path.join(repoRoot, 'datei.txt'), '')
})

afterEach(() => {
	fs.rmSync(repoRoot, { recursive: true, force: true })
})

describe('resolveContentDir', () => {
	it.each([undefined, ''])('is the real content directory for CONTENT_DIR=%o', (value) => {
		expect(resolveContentDir(repoRoot, value)).toBe('src/content')
	})

	it.each(['texte/entwurf', './texte/entwurf/', 'texte/../texte/entwurf'])(
		'takes a directory inside the repo, written as %s',
		(value) => {
			expect(resolveContentDir(repoRoot, value)).toBe('texte/entwurf')
		},
	)

	it('takes an absolute path inside the repo', () => {
		expect(resolveContentDir(repoRoot, path.join(repoRoot, 'texte'))).toBe('texte')
	})

	it.each(['fehlt', 'datei.txt'])('fails for %s, which is no directory', (value) => {
		expect(() => resolveContentDir(repoRoot, value)).toThrow(
			`CONTENT_DIR=${value} is not a directory`,
		)
	})

	it.each(['..', os.tmpdir()])('fails for %s, outside the repo', (value) => {
		expect(() => resolveContentDir(repoRoot, value)).toThrow('must be inside the repo')
	})

	// A build deletes and rewrites these, the content with them.
	it.each(['.', 'public', 'public/content', 'out', '.next/cache'])(
		'fails for %s, which overlaps the build output',
		(value) => {
			expect(() => resolveContentDir(repoRoot, value)).toThrow('overlaps')
		},
	)
})

describe('rejectContentDirInEnvFile', () => {
	it.each(['CONTENT_DIR=texte', 'A=1\n export CONTENT_DIR = texte\n'])(
		'fails for %j in an env file, naming the file',
		(line) => {
			fs.writeFileSync(path.join(repoRoot, '.env.local'), line)

			expect(() => rejectContentDirInEnvFile(repoRoot)).toThrow('.env.local sets CONTENT_DIR')
		},
	)

	it('passes env files that leave it unset, and an example file that documents it', () => {
		fs.writeFileSync(path.join(repoRoot, '.env'), '# CONTENT_DIR=texte\nMY_CONTENT_DIR=texte\n')
		fs.writeFileSync(path.join(repoRoot, '.env.example'), 'CONTENT_DIR=texte\n')

		expect(() => rejectContentDirInEnvFile(repoRoot)).not.toThrow()
	})
})
