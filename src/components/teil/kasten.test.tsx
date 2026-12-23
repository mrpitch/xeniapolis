import { describe, expect, it } from 'vitest'

import { renderBody, visibleText } from '@/components/teil/__fixtures__/render-body'

describe('Kasten', () => {
	it('keeps its title and the original spelling of its text', () => {
		const html = renderBody(
			'<Kasten titel="Kasten 5-2 Erläuterungen">\nDie Phantasie muß man *haben*.\n</Kasten>\n',
		)

		expect(visibleText(html)).toBe('Kasten 5-2 Erläuterungen Die Phantasie muß man haben .')
	})

	it('has no title line without a title', () => {
		expect(renderBody('<Kasten>\nText.\n</Kasten>\n')).not.toContain('kasten-titel')
	})

	it('renders a box in a box, which takes off its own frame', () => {
		const html = renderBody('<Kasten>\nAußen.\n\n<Kasten>\nInnen.\n</Kasten>\n</Kasten>\n')

		expect(html.match(/data-slot="kasten"/g)).toHaveLength(2)
		expect(html).toContain('in-data-[slot=kasten]:border-x-0')
	})
})
