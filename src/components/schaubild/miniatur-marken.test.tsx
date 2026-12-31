import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { MiniaturMarken } from './miniatur-marken'

const HAMMER = {
	id: 'n1',
	url: '/werk/schaubilder/hammer',
	title: 'Der Hammer',
	nummer: 2,
	x: 100,
	y: 100,
	width: 20,
	height: 10,
}
const SHEET = { x: 0, y: 0, width: 200, height: 200 }

describe('MiniaturMarken', () => {
	it('has a tag at the place of a miniature that names and opens its Schaubild', () => {
		const html = renderToStaticMarkup(
			<MiniaturMarken miniaturen={[HAMMER]} visible={SHEET} scale={2} />,
		)

		expect(html).toContain('style="left:200px;top:172px"')
		expect(html).toMatch(/<a [^>]*aria-label="Schaubild 2 öffnen: Der Hammer"/)
		expect(html).toContain('href="/werk/schaubilder/hammer"')
	})

	it('moves the tag off a label that has to stay in sight', () => {
		const html = renderToStaticMarkup(
			<MiniaturMarken
				miniaturen={[HAMMER]}
				visible={SHEET}
				scale={2}
				keepClear={[{ x: 180, y: 160, width: 80, height: 30 }]}
			/>,
		)

		expect(html).toContain('style="left:200px;top:190px"')
	})

	it('leaves out the tag of a miniature that is not in view, and an empty list', () => {
		const visible = { x: 0, y: 0, width: 50, height: 50 }

		expect(
			renderToStaticMarkup(<MiniaturMarken miniaturen={[HAMMER]} visible={visible} scale={8} />),
		).not.toContain('<a ')
		expect(renderToStaticMarkup(<MiniaturMarken miniaturen={[]} visible={SHEET} scale={2} />)).toBe(
			'',
		)
	})
})
