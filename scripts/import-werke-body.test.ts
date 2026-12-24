import { describe, expect, it } from 'vitest'

import { type BodyOptions, convertBody } from './import-werke-body'

const noPictures: BodyOptions = { picture: () => undefined }

function convert(source: string, options: Partial<BodyOptions> = {}) {
	return convertBody(source, { ...noPictures, ...options })
}

describe('convertBody', () => {
	it('writes each footnote at its mark', () => {
		const { body } = convert(`Ein Wort<Fn n={1} /> hier.

<Fussnoten>
<Fussnote n={1}>Eine Anmerkung.</Fussnote>
</Fussnoten>
`)
		expect(body).toBe('Ein Wort<Fussnote>Eine Anmerkung.</Fussnote> hier.\n')
	})

	it('drops the mark of an empty footnote and says so', () => {
		const { body, notes } = convert(`Ein Wort<Fn n={1} /> hier.

<Fussnoten>
<Fussnote n={1}></Fussnote>
</Fussnoten>
`)
		expect(body).toBe('Ein Wort hier.\n')
		expect(notes).toEqual([{ kind: 'footnote-empty', line: 1 }])
	})

	it('moves a picture out of a footnote, behind the block with its mark', () => {
		const { body, notes } = convert(
			`Ein Wort<Fn n={1} /> hier.

<Fussnoten>
<Fussnote n={1}>Siehe ![](abb/abb-1.webp) oben.</Fussnote>
</Fussnoten>
`,
			{ picture: () => ({ alt: 'Ein Plan' }) },
		)
		expect(body).toBe(
			'Ein Wort<Fussnote>Siehe  oben.</Fussnote> hier.\n\n<Abbildung>\n![Ein Plan](abb/abb-1.webp)\n</Abbildung>\n',
		)
		expect(notes).toEqual([{ kind: 'footnote-picture', line: 1 }])
	})

	it('leaves the table tags out of a Matrix', () => {
		const { body } = convert(`<Matrix>
  <table>
    <tbody>
      <tr>
        <td>Nagel</td>
      </tr>
    </tbody>
  </table>
</Matrix>
`)
		expect(body).toBe('<Matrix>\n      <tr>\n        <td>Nagel</td>\n      </tr>\n</Matrix>\n')
	})

	it('wraps a picture and its caption in an Abbildung', () => {
		const { body } = convert('![](abb/abb-1.webp)\n\nAbbildung 1-2 Der \\* Plan\n\nWeiter.\n', {
			picture: () => ({ alt: 'Ein Plan' }),
		})
		expect(body).toBe(
			'<Abbildung unterschrift="Abbildung 1-2 Der * Plan">\n![Ein Plan](abb/abb-1.webp)\n</Abbildung>\n\nWeiter.\n',
		)
	})

	it('keeps the place of a picture that may not be used', () => {
		const { body, notes } = convert(
			'![Alt](abb/abb-1.webp)\n\n<Matrix>\n<tr><td>![](abb/abb-2.webp)</td></tr>\n</Matrix>\n',
		)
		expect(body).toBe('<Abbildung />\n\n<Matrix>\n<tr><td></td></tr>\n</Matrix>\n')
		expect(notes.map(({ kind }) => kind)).toEqual(['picture-left-out', 'picture-left-out'])
	})

	it('leaves out the lines it is told to, and only those', () => {
		const { body } = convert(
			'Eins.\n\nGeheim.\n\nDrei<Fn n={1} />.\n\n<Fussnoten>\n<Fussnote n={1}>Note.</Fussnote>\n</Fussnoten>\n',
			{
				omit: [{ from: 3, to: 3 }],
			},
		)
		expect(body).toBe('Eins.\n\nDrei<Fussnote>Note.</Fussnote>.\n')
	})

	it('folds an old overview away', () => {
		const { body } = convert('Eins Zwei\n\nDrei\n\n## Kapitel\n', {
			overviews: [{ from: 1, to: 3 }],
		})
		expect(body).toBe('<Uebersicht>\nEins Zwei\n\nDrei\n</Uebersicht>\n\n## Kapitel\n')
	})

	it('writes a titled gap as its heading with the mark', () => {
		const { body } = convert('## Eins\n\n<Luecke id="a" titel="4.1 Fehlt" />\n\n### 4.2 Da\n')
		expect(body).toBe('## Eins\n\n### 4.1 Fehlt\n\n<Luecke />\n\n### 4.2 Da\n')
	})

	it('raises a heading that would skip a level', () => {
		const { body, notes } = convert('### Vorweg\n\n#### Darin\n\n## Eins\n\n#### Tief\n')
		expect(body).toBe('## Vorweg\n\n### Darin\n\n## Eins\n\n### Tief\n')
		expect(notes.map(({ kind }) => kind)).toEqual([
			'heading-raised',
			'heading-raised',
			'heading-raised',
		])
	})

	it('takes a caption set in italics', () => {
		const { body } = convert('![](abb/a.webp)\n\n*Abbildung 1*-2 Der Plan\n', {
			picture: () => ({ alt: 'Plan' }),
		})
		expect(body).toContain('<Abbildung unterschrift="Abbildung 1-2 Der Plan">')
	})

	it('drops the mark of an omitted footnote without calling it empty', () => {
		const source =
			'Wort<Fn n={1} />.\n\n<Fussnoten>\n<Fussnote n={1}>Geheim.</Fussnote>\n</Fussnoten>\n'
		const { body, notes } = convert(source, { omit: [{ from: 4, to: 4 }] })
		expect(body).toBe('Wort.\n')
		expect(notes).toEqual([])
	})

	it('lets a note go with the omitted passage that marks it', () => {
		const source =
			'Geheim<Fn n={1} />.\nWort.\n\n<Fussnoten>\n<Fussnote n={1}>Note.</Fussnote>\n</Fussnoten>\n'
		const { body, notes } = convert(source, { omit: [{ from: 1, to: 1 }] })
		expect(body).not.toContain('Note.')
		expect(notes).toEqual([])
	})
})
