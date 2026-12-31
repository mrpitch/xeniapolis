import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { Legende } from './legende'

function handleKindChange() {}
function handleOpenChange() {}

describe('Legende', () => {
	it('stands folded at first', () => {
		const html = renderToStaticMarkup(
			<Legende
				kinds={['bahn', 'halt']}
				onKindChange={handleKindChange}
				isOpen={false}
				onOpenChange={handleOpenChange}
			/>,
		)

		expect(html).toMatch(/<button[^>]*aria-expanded="false"[^>]*>.*Legende</)
		expect(html).not.toContain('aria-pressed')
	})

	it('says which sign is picked while it is folded', () => {
		const html = renderToStaticMarkup(
			<Legende
				kinds={['bahn', 'halt']}
				kind="halt"
				onKindChange={handleKindChange}
				isOpen={false}
				onOpenChange={handleOpenChange}
			/>,
		)

		expect(html).toMatch(/<button[^>]*aria-expanded="false"[^>]*>.*Legende: Halt</)
	})

	it('as a line, has the picked sign in the name of its button and its signs in a row', () => {
		const html = renderToStaticMarkup(
			<Legende
				kinds={['bahn', 'halt']}
				kind="halt"
				onKindChange={handleKindChange}
				isOpen
				onOpenChange={handleOpenChange}
				layout="zeile"
			/>,
		)

		expect(html).toMatch(/<button[^>]*aria-label="Legende: Halt"[^>]*><span[^>]*>Legende</)
		expect(html).toMatch(/<button[^>]*aria-pressed="true"[^>]*>.*Halt</)
	})

	it('is not there without a sign to explain', () => {
		expect(
			renderToStaticMarkup(
				<Legende
					kinds={[]}
					onKindChange={handleKindChange}
					isOpen={false}
					onOpenChange={handleOpenChange}
				/>,
			),
		).toBe('')
	})
})
