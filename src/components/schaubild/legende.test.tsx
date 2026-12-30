import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { Legende } from './legende'

function handleKindChange() {}

describe('Legende', () => {
	it('stands folded at first', () => {
		const html = renderToStaticMarkup(
			<Legende kinds={['bahn', 'halt']} onKindChange={handleKindChange} />,
		)

		expect(html).toMatch(/<button[^>]*aria-expanded="false"[^>]*>.*Legende</)
		expect(html).not.toContain('aria-pressed')
	})

	it('says which sign is picked while it is folded', () => {
		const html = renderToStaticMarkup(
			<Legende kinds={['bahn', 'halt']} kind="halt" onKindChange={handleKindChange} />,
		)

		expect(html).toMatch(/<button[^>]*aria-expanded="false"[^>]*>.*Legende: Halt</)
	})

	it('is not there without a sign to explain', () => {
		expect(renderToStaticMarkup(<Legende kinds={[]} onKindChange={handleKindChange} />)).toBe('')
	})
})
