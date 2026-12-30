import type * as React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { buildContentGraph, REAL_CONTENT_DIR, sceneSchema, type Schaubild } from '@/lib/content'

import type { Look } from './kartei-look'
import { Zeichnung } from './zeichnung'

describe('Zeichnung', () => {
	it('fits the whole sheet and names it by its description', () => {
		const html = renderToStaticMarkup(
			<Zeichnung
				scene={{ width: 1280, height: 720, background: '#000000', nodes: [] }}
				imageBase="/content/plan"
				label="Ein Plan"
				look="original"
			/>,
		)

		expect(html).toContain('viewBox="0 0 1280 720"')
		expect(html).toContain('role="img" aria-label="Ein Plan"')
		expect(html).toContain('<rect width="1280" height="720" fill="#000000">')
	})

	it('has the Kartei look without another one (ADR-0009)', () => {
		const html = renderToStaticMarkup(
			<Zeichnung
				scene={{ width: 1280, height: 720, background: '#000000', nodes: [] }}
				imageBase="/content/plan"
			/>,
		)

		expect(html).toContain('<rect width="1280" height="720" class="fill-background">')
	})

	it('is hidden from a screen reader without a description', () => {
		const html = renderToStaticMarkup(
			<Zeichnung
				scene={{ width: 1280, height: 720, background: '#000000', nodes: [] }}
				imageBase="/content/plan"
			/>,
		)

		expect(html).toMatch(/^<svg data-slot="zeichnung" aria-hidden="true"/)
		expect(html).not.toContain('role=')
	})
})

const { schaubilder } = buildContentGraph(REAL_CONTENT_DIR, { development: true })

function draw({ scene }: Schaubild, look: Look): string {
	return renderToStaticMarkup(<Zeichnung scene={scene} imageBase="" look={look} />)
}

// The ID, place and size of every node, every outline, picture and word, in the order drawn.
function contentsOf(html: string): string[] {
	const attributes = / (?:data-node|transform|d|x2|y2|width|height|href)="[^"]*"/g
	return html.match(new RegExp(`${attributes.source}|(?<=>)[^<]+`, 'g')) ?? []
}

describe('the Kartei drawing', () => {
	it.each(schaubilder.map((schaubild) => [schaubild.title, schaubild] as const))(
		'has every shape, text and position of the original: %s',
		(_title, schaubild) => {
			const original = contentsOf(draw(schaubild, 'original'))
			const { nodes } = schaubild.scene

			expect(original.filter((part) => part.startsWith(' data-node'))).toHaveLength(nodes.length)
			expect(contentsOf(draw(schaubild, 'kartei'))).toEqual(original)
		},
	)
})

describe('a picked kind', () => {
	const { nodes, ...sheet } = sceneSchema.parse({
		width: 1280,
		height: 720,
		background: '#000000',
		nodes: [
			{ kind: 'image', id: 'bild', x: 0, y: 0, width: 40, height: 20, src: 'netz.webp' },
			{ kind: 'connector', id: 'weg', x: 0, y: 0, width: 40, height: 0, line: '#000000' },
		],
	})
	function fadedIn(props: Partial<React.ComponentProps<typeof Zeichnung>>) {
		const html = renderToStaticMarkup(
			<Zeichnung scene={{ ...sheet, nodes }} imageBase="" {...props} />,
		)
		return [...html.matchAll(/data-node="([^"]+)"[^>]*class="opacity-/g)].map(([, id]) => id)
	}

	it('stays as it is while every other node is faded', () => {
		expect(fadedIn({ emphasis: 'linie' })).toEqual(['bild'])
		expect(fadedIn({})).toEqual([])
	})
})
