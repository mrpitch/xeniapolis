import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: () => {} }) }))

const { WerkAuswahl } = await import('./werk-auswahl')

// Switching: e2e/fixture-build/leseseite.spec.ts.
describe('WerkAuswahl', () => {
	it('has a name and shows the current Werk', () => {
		const html = renderToStaticMarkup(
			<WerkAuswahl
				werke={[
					{ id: 'a', title: 'Werk A', lesenUrl: '/a/eins' },
					{ id: 'b', title: 'Werk B', lesenUrl: '/b/eins' },
				]}
				currentWerkId="b"
			/>,
		)

		expect(html).toContain('aria-label="Werk wechseln"')
		expect(html).toContain('Werk B')
		expect(html).not.toContain('Werk A')
	})
})
