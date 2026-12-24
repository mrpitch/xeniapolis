import { describe, expect, it } from 'vitest'

import { compareWords, wordsOf } from './wording-check'

const SOURCE = `## Der Garten

Der alte Gärtner giesst die Rosen im Hofe, und zwar allmorgentlich.
`

function deviations(result: string) {
	return compareWords(wordsOf(SOURCE).text, wordsOf(result).text)
}

describe('wording check', () => {
	it('passes old spelling and slips unchanged', () => {
		expect(deviations(SOURCE)).toEqual([])
	})

	it('lists a changed, a missing and an added word', () => {
		const result = `## Der Garten

Der junge Gärtner giesst Rosen im Hofe, und zwar stets allmorgentlich.
`
		expect(deviations(result)).toMatchObject([
			{ kind: 'changed', source: 'alte', result: 'junge' },
			{ kind: 'missing', source: 'die', result: '' },
			{ kind: 'added', source: '', result: 'stets' },
		])
	})

	it('shows a corrected slip as a deviation', () => {
		expect(deviations(SOURCE.replace('giesst', 'gießt'))).toMatchObject([
			{ kind: 'changed', source: 'giesst', result: 'gießt' },
		])
	})

	it('reads footnotes apart from the text, in the order of their marks', () => {
		const listed = `Ein Wort<Fn n={1} /> und noch eines.<Fn n={2} />

<Fussnoten>
<Fussnote n={1}>Erste Anmerkung.</Fussnote>
<Fussnote n={2}>Zweite Anmerkung.</Fussnote>
</Fussnoten>
`
		const inline = `Ein Wort<Fussnote>Erste Anmerkung.</Fussnote> und noch eines.<Fussnote>Zweite Anmerkung.</Fussnote>
`
		expect(wordsOf(inline)).toEqual(wordsOf(listed))
		expect(wordsOf(inline).text).toEqual(['Ein', 'Wort', '[Fn]', 'und', 'noch', 'eines.', '[Fn]'])
	})

	it('reads the words in captions, titles and table cells', () => {
		const source = `<Matrix>
  <table><tbody><tr><td>Nagel</td><td>krumm<br />und alt</td></tr></tbody></table>
</Matrix>

![Ein Bild](abb/a.webp)

Abbildung 1 Der Plan
`
		const result = `<Matrix>
<tr><td>Nagel</td><td>krumm<br />und alt</td></tr>
</Matrix>

<Abbildung unterschrift="Abbildung 1 Der Plan">
![Ein Bild](abb/a.webp)
</Abbildung>
`
		expect(wordsOf(result)).toEqual(wordsOf(source))
	})

	it('reads the two halves of a fraction written in a line', () => {
		expect(wordsOf('Es ist 1 + <Bruch zaehler="oben" nenner="unten" /> genau.').text).toEqual([
			'Es',
			'ist',
			'1',
			'+',
			'oben',
			'unten',
			'genau.',
		])
	})

	it('shows a footnote mark that moved to another word', () => {
		const at = (body: string) => wordsOf(body).text
		expect(
			compareWords(
				at('Eins<Fussnote>Note.</Fussnote> zwei.'),
				at('Eins zwei.<Fussnote>Note.</Fussnote>'),
			),
		).not.toEqual([])
	})

	it('keeps a listed footnote that nothing marks', () => {
		const source = 'Wort.\n\n<Fussnoten>\n<Fussnote n={1}>Verwaist.</Fussnote>\n</Fussnoten>\n'
		expect(wordsOf(source).footnotes).toContain('Verwaist.')
	})
})
