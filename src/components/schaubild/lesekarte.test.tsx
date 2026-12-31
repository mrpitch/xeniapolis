import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { GAP_MARK } from '@/lib/schaubild'

import { Lesekarte } from './lesekarte'

const lesegang = [
	{
		title: 'Der Weg',
		lesehilfe: 'Eine gelbe Bahn.',
		saetze: ['Hier liegt ein Weg.', 'Er führt.'],
		stelle: { url: '/teil#:~:text=Hier%20liegt' },
	},
	{
		title: 'Das Beet',
		lesehilfe: 'Ein grünes Feld.',
		saetze: ['Unten beginnt das Beet.'],
		stelle: { title: 'Der Platz', url: '/teil#der-platz:~:text=Unten%20beginnt' },
	},
]

function handleChange() {}

function render(current?: number, visited: number[] = [], blickpunkte = lesegang) {
	return renderToStaticMarkup(
		<Lesekarte
			lesegang={blickpunkte}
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

	it('shows each gap of the manuscript with the short mark of a Teil', () => {
		const saetze = [`Satz und ${GAP_MARK} hier.`, GAP_MARK, GAP_MARK]
		const html = render(undefined, [], [{ ...lesegang[0], saetze }])

		expect(html.match(/\[Lücke im Manuskript\]/g)).toHaveLength(3)
		expect(html).toMatch(/<p>Satz und <span data-slot="luecke".*<\/span> hier\.<\/p>/)
		expect(html).not.toContain(GAP_MARK)
	})

	it.each([
		[1, '/teil#:~:text=Hier%20liegt', 'Im Werk lesen'],
		[2, '/teil#der-platz:~:text=Unten%20beginnt', 'Im Werk: „Der Platz“'],
	])('leads from Blickpunkt %i to its sentence in the Werk', (nummer, url, label) => {
		const footer = render(nummer).split('</ol>').at(-1)

		expect(footer).toContain(`href="${url}"`)
		expect(footer).toContain(`>${label}<svg`)
	})

	it('carries the number the frame on the picture has, and none at the introduction', () => {
		expect(render(2)).toMatch(/data-slot="blickpunkt-nummer"[^>]*>2</)
		expect(render()).not.toContain('data-slot="blickpunkt-nummer"')
	})

	it('has no link to the Werk at the introduction', () => {
		expect(render().split('</ol>').at(-1)).not.toContain('<a ')
	})

	it('marks the current and the visited Blickpunkte in the strip', () => {
		const html = render(2, [1, 2])

		expect(html).toMatch(/aria-label="Blickpunkt 1, besucht: Der Weg"[^>]*data-visited/)
		expect(html).toMatch(/aria-label="Blickpunkt 2, besucht: Das Beet"[^>]*aria-current="step"/)
		expect(html).toContain('Blickpunkt 2 von 2: Das Beet')
	})
})
