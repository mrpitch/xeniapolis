import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { evaluateBody } from '@/components/teil/__fixtures__/render-body'
import { numberMatrizen, numberUebersichten } from '@/components/teil/number-by-position'

const ROW = '<tr><td>Eins</td></tr>'

describe('numberMatrizen', () => {
	it('gives every Matrix without a title a name of its own, one in a box too', () => {
		const body = `<Matrix>\n${ROW}\n</Matrix>\n\n<Matrix titel="Die Tabelle">\n${ROW}\n</Matrix>\n\n<Kasten>\n<Matrix>\n${ROW}\n</Matrix>\n</Kasten>\n`
		const html = renderToStaticMarkup(numberMatrizen(evaluateBody(body)))

		expect(
			[...html.matchAll(/role="region" aria-label="([^"]+)"/g)].map(([, name]) => name),
		).toEqual(['Tabelle ohne Titel 1', 'Die Tabelle', 'Tabelle ohne Titel 2'])
	})
})

describe('numberUebersichten', () => {
	const uebersicht = '<Uebersicht>\nEin Punkt\n</Uebersicht>\n'
	function labels(body: string) {
		const html = renderToStaticMarkup(numberUebersichten(evaluateBody(body)))
		return [...html.matchAll(/<summary[^>]*>([^<]*)/g)].map(([, label]) => label)
	}

	it('tells several overviews apart by their position, one in a box too', () => {
		const body = `${uebersicht}\n## Eins\n\n<Kasten>\n${uebersicht}</Kasten>\n`

		expect(labels(body)).toEqual(['Übersicht des Autors 1', 'Übersicht des Autors 2'])
	})

	it('leaves the only overview of a Teil without a number', () => {
		expect(labels(uebersicht)).toEqual(['Übersicht des Autors'])
	})
})
