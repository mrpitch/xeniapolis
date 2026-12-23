import { describe, expect, it } from 'vitest'

import { measureTeilText, validateTeilMarkup } from './teil-text'

const FILE = 'atelier-fuer-innovationen/ein-werk/ein-teil/index.mdx'

describe('measureTeilText', () => {
	it('counts the words a reader sees', () => {
		const body = '## Zwei *Wör*ter\n\n1. Und [drei](/ziel) – hier\n\n![Bild](./b.png) <Luecke />\n'

		expect(measureTeilText(FILE, body).wordCount).toBe(5)
	})

	it('counts a gap between stray backticks, but none in code or a comment', () => {
		const body =
			'So geht`s.\n\n<Luecke />\n\nSo gibt`s.\n\n`<Luecke />`\n\n{/*\n```\n<Luecke />\n*/}\n\n<Luecke />\n'

		expect(measureTeilText(FILE, body).gapCount).toBe(2)
	})

	it.each([
		['<Luecke />\n\n## Eins\n\nText.\n', true],
		['Text <Luecke /> weiter.\n\n### Darunter\n\n<Luecke />\n', true],
		['Text ohne Kapitel. <Luecke />\n', true],
		['Text.\n\n## Eins <Luecke />\n', false],
		['Text.\n\n## Eins\n\n<Luecke />\n', false],
		['`<Luecke />`\n\n## Eins\n', false],
	])('knows whether a gap stands before the first heading: %j', (body, expected) => {
		expect(measureTeilText(FILE, body).hasOpeningGap).toBe(expected)
	})

	it('names the file of a text that is no valid MDX', () => {
		expect(() => measureTeilText(FILE, 'Ein <Offenes Tag')).toThrow(/ein-teil.*invalid MDX/)
	})
})

describe('validateTeilMarkup', () => {
	it.each([
		'<h2>Roh</h2>',
		'<img src="./bild.png" />',
		'![Bild][b]\n\n[b]: ./bild.png',
		'![Bild](./bild.png (Titel))',
	])('fails for what the page could not serve: %j', (body) => {
		expect(() => validateTeilMarkup(FILE, body)).toThrow(/write it as/)
	})

	it('passes a heading and an image in markdown', () => {
		expect(() =>
			validateTeilMarkup(FILE, '## Kapitel\n\n![Bild](./bild.png "Titel")\n'),
		).not.toThrow()
	})
})
