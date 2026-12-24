import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { afterAll, describe, expect, it } from 'vitest'

import { buildContentGraph } from './graph'

// An invented site with one Werk, to which each test adds its own Aufsatz body.
const BASE = fileURLToPath(
	new URL('../../components/aufsatz/__fixtures__/aufsatz-detail-valid', import.meta.url),
)
const root = fs.mkdtempSync(path.join(os.tmpdir(), 'aufsatz-footnotes-'))

afterAll(() => fs.rmSync(root, { recursive: true, force: true }))

function buildWith(name: string, body: string) {
	const directory = path.join(root, name)
	fs.cpSync(BASE, directory, { recursive: true })
	fs.writeFileSync(
		path.join(directory, 'wissensstadt/bibliothek/aufsaetze/nur-werk/index.mdx'),
		`---\ntitle: T\ndescription: D\nwerkId: atelier-fuer-innovationen/ein-werk\n---\n\n${body}\n`,
	)
	return () => buildContentGraph(directory)
}

describe('the text of an Aufsatz', () => {
	it('fails for a footnote that could not be listed properly, as in a Teil', () => {
		expect(buildWith('alone', '<Fussnote>Eins</Fussnote>')).toThrow(/on a line of its own/)
	})

	it('needs a description of each picture when it belongs to a Werk', () => {
		expect(buildWith('alt', '![](./bild.svg)')).toThrow(/without a description/)
	})
})
