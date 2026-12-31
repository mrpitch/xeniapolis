import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { sceneSchema } from '@/lib/content'

import { BlattPlan } from './blatt-plan'

const still = sceneSchema.parse({ width: 1000, height: 500, background: '#ffffff', nodes: [] })

function markStyle(visible: { x: number; y: number; width: number; height: number }) {
	const html = renderToStaticMarkup(
		<BlattPlan still={still} imageBase="/content/plan" look="kartei" visible={visible} />,
	)
	return /data-slot="blatt-plan-ausschnitt"[^>]*style="([^"]*)"/.exec(html)?.[1]
}

describe('BlattPlan', () => {
	it('marks the part in view around its middle', () => {
		expect(markStyle({ x: 500, y: 100, width: 250, height: 200 })).toBe(
			'left:62.5%;top:40%;width:25%;height:40%',
		)
	})

	it('fills the part the current Blickpunkt frames', () => {
		const html = renderToStaticMarkup(
			<BlattPlan
				still={still}
				imageBase="/content/plan"
				look="kartei"
				visible={{ x: 0, y: 0, width: 500, height: 250 }}
				framed={{ x: 100, y: 50, width: 200, height: 100 }}
			/>,
		)

		expect(html).toMatch(
			/data-slot="blatt-plan-blickpunkt"[^>]*style="left:10%;top:10%;width:20%;height:20%"/,
		)
	})

	it('is as high as a control in a row, and a broad sheet no wider than one of 16:9', () => {
		function sizeOf(width: number, height: number) {
			const html = renderToStaticMarkup(
				<BlattPlan
					still={{ ...still, width, height }}
					imageBase="/content/plan"
					look="kartei"
					visible={{ x: 0, y: 0, width, height }}
					layout="zeile"
				/>,
			)
			return /width:([\d.]+)px;aspect-ratio/.exec(html)?.[1]
		}

		expect(sizeOf(500, 1000)).toBe('19')
		expect(sizeOf(3000, 1000)).toBe('68')
	})

	it('ends the mark at the edge of the sheet where the stage shows more', () => {
		expect(markStyle({ x: 250, y: -100, width: 500, height: 700 })).toBe(
			'left:50%;top:50%;width:50%;height:100%',
		)
	})

	it('moves to the top while the bottom right corner of the sheet is in view', () => {
		function cornerOf(x: number, y: number) {
			const html = renderToStaticMarkup(
				<BlattPlan
					still={still}
					imageBase="/content/plan"
					look="kartei"
					visible={{ x, y, width: 500, height: 250 }}
				/>,
			)
			return /data-corner="([^"]*)"/.exec(html)?.[1]
		}

		expect(cornerOf(500, 250)).toBe('top')
		expect(cornerOf(499, 250)).toBe('bottom')
		expect(cornerOf(500, 249)).toBe('bottom')
	})

	it('is decoration for a screen reader, which hears the description of the drawing', () => {
		const html = renderToStaticMarkup(
			<BlattPlan
				still={still}
				imageBase="/content/plan"
				look="kartei"
				visible={{ x: 0, y: 0, width: 500, height: 250 }}
			/>,
		)

		expect(html).toMatch(/^<div data-slot="blatt-plan"[^>]* aria-hidden="true"/)
		expect(html).toContain('viewBox="0 0 1000 500"')
	})
})
