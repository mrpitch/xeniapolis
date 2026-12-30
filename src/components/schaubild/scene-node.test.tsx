import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { sceneSchema } from '@/lib/content'

import { SceneNode } from './scene-node'

const BOX = { id: 'form', x: 10, y: 20, width: 100, height: 50 }

function draw(fields: Record<string, unknown>, hasLabel?: boolean) {
	const { nodes } = sceneSchema.parse({
		width: 1280,
		height: 720,
		background: '#000000',
		nodes: [{ ...BOX, ...fields }],
	})
	return renderToStaticMarkup(
		<svg>
			<SceneNode
				node={nodes[0]}
				imageBase="/content/ein-teil/schaubilder/plan"
				hasLabel={hasLabel}
			/>
		</svg>,
	)
}

describe('SceneNode', () => {
	it("draws a form in the author's colours, at its place", () => {
		const html = draw({
			kind: 'shape',
			shape: 'rect',
			fill: '#ffcc00',
			line: '#112233',
			lineWidth: 2,
		})

		expect(html).toContain('transform="translate(10 20)"')
		expect(html).toMatch(/d="M0,0H100V50H0Z" fill="#ffcc00"[^>]*stroke="#112233" stroke-width="2"/)
	})

	it('draws a form without its label where that would be too small to read', () => {
		const text = { anchor: 'top', paragraphs: [{ align: 'left', runs: [{ text: 'Haus' }] }] }
		const fields = { kind: 'shape', shape: 'rect', fill: '#ffcc00', text }

		expect(draw(fields)).toContain('Haus')
		expect(draw(fields, false)).toContain('fill="#ffcc00"')
		expect(draw(fields, false)).not.toContain('Haus')
	})

	it('shows a form it has no outline for as a dashed box', () => {
		expect(draw({ kind: 'shape', shape: 'heart', fill: '#ffcc00' })).toContain('stroke-dasharray')
	})

	it('draws a form of the author’s own along its path', () => {
		const html = draw({ kind: 'shape', shape: 'custom', path: 'M0,0L100,50H0Z', fill: '#ffcc00' })

		expect(html).toContain('d="M0,0L100,50H0Z" fill="#ffcc00"')
		expect(html).not.toContain('stroke-dasharray')
	})

	it('draws the inner lines of a form without filling them', () => {
		expect(draw({ kind: 'shape', shape: 'cloud', fill: '#ffcc00', line: '#112233' })).toMatch(
			/<path d="[^"]+" fill="none" stroke="#112233" stroke-width="1"/,
		)
	})

	it('darkens the curls of a scroll', () => {
		expect(draw({ kind: 'shape', shape: 'verticalScroll', fill: '#ffcc00' })).toMatch(
			/fill="#ffcc00".*<path d="[^"]+" fill="#000000" fill-opacity="0.2"/,
		)
	})

	it('turns a form around its middle, in the size of its own slide', () => {
		expect(draw({ kind: 'shape', shape: 'rect', rotation: 90, scale: 0.5 })).toContain(
			'transform="translate(10 20) scale(0.5) rotate(90 100 50)"',
		)
	})

	it('flips the form but not its words', () => {
		const html = draw({
			kind: 'shape',
			shape: 'rightArrow',
			flipH: true,
			text: { anchor: 'middle', paragraphs: [{ align: 'center', runs: [{ text: 'Zukunft' }] }] },
		})

		expect(html).toMatch(
			/<g transform="translate\(100 0\) scale\(-1 1\)"><path[^>]*><\/path><\/g><foreignObject/,
		)
	})

	it('draws a connector with a head at the ends that have one', () => {
		const line = { kind: 'connector', line: '#112233' }

		expect(draw(line)).not.toContain('<path')
		expect(draw({ ...line, arrowStart: true, arrowEnd: true }).match(/<path/g)).toHaveLength(2)
	})

	it('takes a picture from the folder of the Schaubild', () => {
		expect(draw({ kind: 'image', src: 'netz.webp' })).toContain(
			'href="/content/ein-teil/schaubilder/plan/netz.webp"',
		)
	})
})
