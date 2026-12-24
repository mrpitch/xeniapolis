import { describe, expect, it } from 'vitest'

import { renderBody, visibleText } from '@/components/teil/__fixtures__/render-body'

describe('Bildraster', () => {
	it('gives every picture a frame of its own and keeps title and captions', () => {
		const html = renderBody(
			'<Bildraster titel="Die Aggregate">\n<Abbildung unterschrift="ChronoTopos">\n![Eins](./1.png)\n</Abbildung>\n\n![Zwei](./2.png)\n![Drei](./3.png)\n</Bildraster>\n',
		)

		expect(html.match(/data-slot="abbildung"/g)).toHaveLength(3)
		expect(visibleText(html)).toBe('Die Aggregate ChronoTopos Vergrößern Vergrößern Vergrößern')
	})

	it('fails for text, which it would have to drop', () => {
		expect(() => renderBody('<Bildraster>\n![Eins](./1.png) und Text\n</Bildraster>\n')).toThrow(
			/only pictures/,
		)
	})
})
