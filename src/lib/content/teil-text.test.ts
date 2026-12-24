import { describe, expect, it } from 'vitest'

import {
	measureTeilText,
	validateAtelierText,
	validateNoFussnote,
	validateTeilMarkup,
} from './teil-text'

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

	it('counts the words of a footnote, but leaves them out of the heading it stands at', () => {
		const text = measureTeilText(
			FILE,
			'## Zwei Wörter<Fussnote>Drei [mehr](/ziel) hier</Fussnote>\n',
		)

		expect(text.wordCount).toBe(5)
		expect(text.outline).toMatchObject([{ id: 'zwei-worter', title: 'Zwei Wörter' }])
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
		'Text<Fussnote />',
		'Text<Fussnote>Eins<Fussnote>Zwei</Fussnote></Fussnote>',
		'[Text<Fussnote>Eins</Fussnote>](/ziel)',
		'<Abbildung>\n![Bild](./a.png)<Fussnote>Eins</Fussnote>\n</Abbildung>',
		'<Bildraster>\n![Bild](./a.png)<Fussnote>Eins</Fussnote>\n</Bildraster>',
		'Text\n\n<Fussnote>Eins</Fussnote>',
		'Text\n\n<Fussnote>\nEins\n</Fussnote>',
	])('fails for what the page could not serve: %j', (body) => {
		expect(() => validateTeilMarkup(FILE, body)).toThrow(/write it as/)
	})

	it.each([
		'## Kapitel\n\n![Bild](./bild.png "Titel")\n',
		'<Matrix>\n<tr><th>Kopf</th></tr>\n</Matrix>\n',
		'Text<Fussnote>Eins [zwei](/ziel)</Fussnote> weiter.\n',
		'<Matrix>\n<tr><td>*<Fussnote>Eins</Fussnote></td></tr>\n</Matrix>\n',
		"Ein{' '}Leerzeichen {/* <Luecke /> */}\n",
	])('passes what the page can serve: %j', (body) => {
		expect(() => validateTeilMarkup(FILE, body)).not.toThrow()
	})
})

describe('validateAtelierText', () => {
	it.each([
		'# Noch ein Titel',
		'### Ohne Kapitel',
		'## Kapitel\n\n#### Zu tief',
		'## Kapitel\n\n<h4>Zu tief</h4>',
		'![](./a.png)',
		'<Bildraster>\n![](./a.png)\n</Bildraster>',
	])('fails for what a screen reader could not follow: %j', (body) => {
		expect(() => validateAtelierText(FILE, body)).toThrow(/write it as/)
	})

	it('passes headings that go down one level at a time, and up by any number', () => {
		const body = '## Eins\n\n### Zwei\n\n#### Drei\n\n## Vier\n\n![Bild](./a.png)'

		expect(() => validateAtelierText(FILE, body)).not.toThrow()
	})
})

describe('validateNoFussnote', () => {
	it('fails for a footnote on a page that has no list for it', () => {
		expect(() => validateNoFussnote(FILE, 'Text<Fussnote>Eins</Fussnote>')).toThrow(
			/<Fussnote> outside a Teil or an Aufsatz/,
		)
	})

	it('passes a body that only names one in a comment', () => {
		expect(() => validateNoFussnote(FILE, 'Text {/* <Fussnote> */}')).not.toThrow()
	})
})
