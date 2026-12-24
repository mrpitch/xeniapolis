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
		['<Abbildung unterschrift="Fehlt" />\n\n## Eins\n', true],
		['<Abbildung>\n![Alt](./b.png)\n</Abbildung>\n\n## Eins\n', false],
	])('knows whether a gap stands before the first heading: %j', (body, expected) => {
		expect(measureTeilText(FILE, body).hasOpeningGap).toBe(expected)
	})

	it('keeps the words of neighbouring cells and of a broken line apart', () => {
		const body = '<Matrix>\n<tr><td>Eins</td><td>Zwei</td></tr>\n</Matrix>\n\nDrei<br />Vier\n'

		expect(measureTeilText(FILE, body).wordCount).toBe(4)
	})

	it('counts the words of a title, a caption and a fraction', () => {
		const body =
			'<Kasten titel="Kasten 5-2">\nText\n</Kasten>\n\n<Abbildung unterschrift="Ein Bild">\n![Alt](./b.png)\n</Abbildung>\n\n<Formel>\n1 + <Bruch zaehler="A – P" nenner="A + P" />\n</Formel>\n'

		expect(measureTeilText(FILE, body).wordCount).toBe(10)
	})

	it('counts a picture that is missing as a gap', () => {
		const body =
			'<Abbildung unterschrift="Fehlt" />\n\n<Abbildung>\n![Alt](./b.png)\n</Abbildung>\n'

		expect(measureTeilText(FILE, body).gapCount).toBe(1)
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
		'<table><tr><td>Zelle</td></tr></table>',
		'Text {<Luecke />}',
		'{<h2>Roh</h2>}',
		'<Luecke>Text</Luecke>',
		'<Kasten titel={<Luecke />}>\nText\n</Kasten>',
		'<Bildraster>\n![Bild](./b.png) und Text\n</Bildraster>',
		'<Abbildung>\nText\n</Abbildung>',
		'<Abbildung>\n![Bild](./a.png)\n\nText\n</Abbildung>',
		'<Abbildung>\n![Bild](./a.png)\n\n![Bild](./b.png)\n</Abbildung>',
		'<Abbildung>\n![](./a.png)\n</Abbildung>',
		'<Bildraster>\n![](./a.png)\n</Bildraster>',
	])('fails for what the page could not serve: %j', (body) => {
		expect(() => validateTeilMarkup(FILE, body)).toThrow(/write it as/)
	})

	it.each([
		'## Kapitel\n\n![Bild](./bild.png "Titel")\n',
		'<Matrix>\n<tr><th>Kopf</th></tr>\n</Matrix>\n',
		"Ein{' '}Leerzeichen {/* <Luecke /> */}\n",
	])('passes what the page can serve: %j', (body) => {
		expect(() => validateTeilMarkup(FILE, body)).not.toThrow()
	})
})
