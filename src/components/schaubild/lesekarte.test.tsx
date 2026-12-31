import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { Lesekarte } from './lesekarte'

const lesegang = [
	{ title: 'Der Weg', lesehilfe: 'Eine gelbe Bahn.', saetze: ['Hier liegt ein Weg.', 'Er führt.'] },
	{ title: 'Das Beet', lesehilfe: 'Ein grünes Feld.', saetze: ['Unten beginnt das Beet.'] },
]

function handleChange() {}

function render(current?: number, visited: number[] = []) {
	return renderToStaticMarkup(
		<Lesekarte
			lesegang={lesegang}
			current={current}
			visited={new Set(visited)}
			onBlickpunktChange={handleChange}
			onStep={handleChange}
		/>,
	)
}

describe('Lesekarte (issue #368)', () => {
	it('opens with the introduction and the way into the Lesegang', () => {
		const html = render()

		expect(html).toMatch(/data-slot="lesegang-einleitung" aria-current="step"/)
		expect(html).toContain('So lesen Sie dieses Bild')
		expect(html).toContain('Lesegang beginnen')
	})

	it('carries the whole Lesegang as headings and a list, whatever is in view', () => {
		const html = render()

		expect(
			[...html.matchAll(/<h([23])[^>]*>([^<]*)</g)].map(([, level, text]) => [level, text]),
		).toEqual([
			['2', 'Lesegang'],
			['3', 'So lesen Sie dieses Bild'],
			['3', 'Der Weg'],
			['3', 'Das Beet'],
		])
		for (const { lesehilfe, saetze } of lesegang) {
			expect(html).toContain(lesehilfe)
			saetze.forEach((satz) => expect(html).toContain(`<p>${satz}</p>`))
		}
	})

	it('marks the Lesehilfe as copy of the site and keeps the sentences closed at first', () => {
		const html = render(1)
		const current = /<li data-slot="blickpunkt" aria-current="step".*?<\/li>/.exec(html)?.[0]

		expect(current).toContain('Lesehilfe dieser Website')
		expect(current).toContain('Eine gelbe Bahn.')
		expect(current).not.toContain('Hier liegt ein Weg.')
		expect(html).toMatch(/aria-expanded="false"[^>]*>Sätze des Werks/)
	})

	it('marks the current and the visited Blickpunkte in the strip', () => {
		const html = render(2, [1, 2])

		expect(html).toMatch(/aria-label="Blickpunkt 1, besucht: Der Weg"[^>]*data-visited/)
		expect(html).toMatch(/aria-label="Blickpunkt 2, besucht: Das Beet"[^>]*aria-current="step"/)
		expect(html).toContain('Blickpunkt 2 von 2: Das Beet')
	})
})
