import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { sceneSchema } from '@/lib/content'

import type { Look } from './kartei-look'
import { SceneNode } from './scene-node'

const BOX = { id: 'form', x: 10, y: 20, width: 100, height: 50 }

function draw(fields: Record<string, unknown>, hasLabel?: boolean, look: Look = 'original') {
	const { nodes } = sceneSchema.parse({
		width: 1280,
		height: 720,
		background: '#000000',
		nodes: [{ ...BOX, ...fields }],
	})
	return renderToStaticMarkup(
		<svg>
			<SceneNode
				look={look}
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

	it('gives a form the look of its kind in the Kartei drawing', () => {
		const html = draw(
			{
				kind: 'shape',
				shape: 'roundRect',
				fill: '#92d050',
				text: {
					anchor: 'middle',
					paragraphs: [{ align: 'center', runs: [{ text: 'Ro', size: 12, color: '#ff0000' }] }],
				},
			},
			true,
			'kartei',
		)

		expect(html).toContain('class="fill-foreground"')
		expect(html).toContain('text-background')
		expect(html).toContain('class="font-mono font-normal"')
		// 12pt are 16px, and DM Mono is set at 0.8 of that.
		expect(html).toContain('font-size:calc(12.8px * var(--fit, 1))')
		expect(html).not.toContain('#92d050')
		expect(html).not.toContain('#ff0000')
	})

	it('keeps the words of a flipped arrow off its tip, which is on the left', () => {
		const text = { anchor: 'middle', insets: [0, 0, 0, 0] }
		const paragraphs = [{ align: 'left', runs: [{ text: 'Zurück' }] }]
		const arrow = { kind: 'shape', shape: 'rightArrow', text: { ...text, paragraphs } }

		// The insets of the arrow, and 2 % of each side: top, right, bottom, left.
		expect(draw(arrow, true, 'kartei')).toContain('padding:13.5px 14.5px 13.5px 2px')
		expect(draw({ ...arrow, flipH: true }, true, 'kartei')).toContain(
			'padding:13.5px 2px 13.5px 14.5px',
		)
		expect(draw(arrow, true, 'kartei')).toContain('data-fit="outline"')
	})

	it('draws connectors and pictures in the colours of the Kartei', () => {
		const connector = { kind: 'connector', line: '#112233', arrowEnd: true }

		expect(draw(connector, true, 'kartei')).toMatch(
			/class="stroke-foreground".*class="fill-foreground"/,
		)
		expect(draw(connector, true, 'kartei')).not.toContain('#112233')
		expect(draw({ kind: 'image', src: 'netz.webp' }, true, 'kartei')).toContain('grayscale')
	})

	it('shows a form without an outline as a dashed box in the Kartei drawing too', () => {
		expect(draw({ kind: 'shape', shape: 'heart', fill: '#ffcc00' }, true, 'kartei')).toContain(
			'stroke-dasharray',
		)
	})

	it('keeps the outline of a blue form, which would be gone on a blue ground', () => {
		const chevron = { kind: 'shape', shape: 'chevron', fill: '#5b9bd5' }

		expect(draw({ ...chevron, line: '#000000' }, true, 'kartei')).toContain('stroke-card')
		expect(draw(chevron, true, 'kartei')).not.toContain('stroke-')
	})

	it('gives a hollow frame a line where the original has none', () => {
		expect(draw({ kind: 'shape', shape: 'frame', fill: '#5b9bd5' }, true, 'kartei')).toContain(
			'fill-border stroke-muted-foreground',
		)
	})

	it('lets what lies under a form without words shine through', () => {
		const text = { anchor: 'top', paragraphs: [{ align: 'left', runs: [{ text: ' ' }] }] }
		const form = { kind: 'shape', shape: 'rect', fill: '#dddddd', fillOpacity: 0.4, text }

		expect(draw(form, true, 'kartei')).toContain('fill-opacity="0.4"')
	})
})
