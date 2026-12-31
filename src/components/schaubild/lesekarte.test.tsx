import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { GAP_MARK } from '@/lib/schaubild'

import { Lesekarte } from './lesekarte'

const lesegang = [
	{
		title: 'Der Weg',
		lesehilfe: [{ text: 'Eine gelbe ' }, { text: 'Bahn', keys: ['bahn'] }, { text: '.' }],
		saetze: [[{ text: 'Hier liegt ein Weg.' }], [{ text: 'Er führt.' }]],
		stelle: { url: '/teil#:~:text=Hier%20liegt' },
	},
	{
		title: 'Das Beet',
		lesehilfe: [{ text: 'Ein grünes Feld.' }],
		saetze: [[{ text: 'Unten beginnt das Beet.' }]],
		stelle: { title: 'Der Platz', url: '/teil#der-platz:~:text=Unten%20beginnt' },
	},
]

const INTRODUCTION = 'Lesen Sie von links nach rechts.'

function handleChange() {}

function render(current?: number, visited: number[] = [], blickpunkte = lesegang) {
	return renderToStaticMarkup(
		<Lesekarte
			lesegang={{ introduction: INTRODUCTION, blickpunkte }}
			current={current}
			visited={new Set(visited)}
			onBlickpunktChange={handleChange}
			onStep={handleChange}
		/>,
	)
}

describe('Lesekarte (issue #368)', () => {
	it('opens with how to read this picture and the way into the Lesegang', () => {
		const html = render()

		expect(html).toMatch(/data-slot="lesegang-einleitung" aria-current="step"/)
		expect(html).toMatch(
			/So lesen Sie dieses Bild<\/h3><p[^>]*>Lesen Sie von links nach rechts\.<\/p>/,
		)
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
			expect(html).toContain(lesehilfe.map(({ text }) => text).join(''))
			saetze.forEach(([{ text }]) => expect(html).toContain(`<p>${text}</p>`))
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
		const saetze = [`Satz und ${GAP_MARK} hier.`, GAP_MARK, GAP_MARK].map((text) => [{ text }])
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

	describe('with words that stand as labels in the picture (issue #371)', () => {
		const beschriftung = { key: 'bahn', text: 'Bahn', nodeIds: ['n1'], blickpunkte: [1, 2] }

		function renderTied(current: number | undefined, chosen?: string) {
			return renderToStaticMarkup(
				<Lesekarte
					lesegang={{ introduction: INTRODUCTION, blickpunkte: lesegang }}
					current={current}
					visited={new Set()}
					onBlickpunktChange={handleChange}
					onStep={handleChange}
					bezug={{ pointed: [], chosen, onPoint: () => handleChange, onSelect: handleChange }}
					fundstellen={
						chosen === undefined
							? undefined
							: { beschriftung, onBlickpunktSelect: handleChange, onRelease: handleChange }
					}
				/>,
			)
		}

		it('has them as buttons only in the text in view', () => {
			expect(renderTied(1)).toMatch(/<button[^>]*data-slot="wort"[^>]*>Bahn<\/button>/)
			expect(renderTied(2)).not.toContain('data-slot="wort"')
			expect(render(1)).not.toContain('data-slot="wort"')
		})

		it('explains them in the introduction only if there are any', () => {
			expect(renderTied(undefined)).toContain('Unterstrichene Wörter stehen auch im Bild')
			expect(render()).not.toContain('Unterstrichene Wörter')
		})

		it('names the Blickpunkte of the chosen label', () => {
			expect(renderTied(1)).not.toContain('data-slot="fundstellen"')
			expect(renderTied(1, 'bahn')).toContain('data-slot="fundstellen"')
		})
	})
})
