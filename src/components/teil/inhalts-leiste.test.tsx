import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: () => {} }) }))

const { InhaltsLeiste } = await import('./inhalts-leiste')

// Scrolling needs a layout: e2e/fixture-build/leseseite.spec.ts.
describe('InhaltsLeiste', () => {
	it('marks the first chapter of the current Teil before any script', () => {
		const html = renderToStaticMarkup(
			<InhaltsLeiste
				werke={[{ id: 'werk', title: 'Ein Werk', lesenUrl: '/werk/a' }]}
				werk={{ id: 'werk', title: 'Ein Werk', url: '/werk', indexTitle: 'Ein Werk' }}
				teile={[
					{
						id: 'a',
						url: '/werk/a',
						title: 'Teil a',
						isAnhang: false,
						ueberschriften: [
							{ id: 'eins', title: 'Eins', unterueberschriften: [] },
							{ id: 'zwei', title: 'Zwei', unterueberschriften: [] },
						],
					},
				]}
				currentTeilId="a"
			/>,
		)

		expect(html).toMatch(/aria-current="location"[^>]*>Eins</)
	})
})
