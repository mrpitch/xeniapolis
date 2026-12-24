import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: () => {} }) }))

const { InhaltsSheet } = await import('./inhalts-sheet')

function handleUeberschriftOpen() {}

// Opening and closing: e2e/fixture-build/klebende-leiste.spec.ts.
describe('InhaltsSheet', () => {
	it('shows the button and keeps the tree out of the page while closed', () => {
		const html = renderToStaticMarkup(
			<InhaltsSheet
				werke={[]}
				werk={{ id: 'werk', title: 'Ein Werk', url: '/werk', indexTitle: 'Ein Werk' }}
				teile={[]}
				currentTeilId="a"
				onUeberschriftOpen={handleUeberschriftOpen}
			/>,
		)

		expect(html).toMatch(/<button[^>]*aria-expanded="false"/)
		expect(html).toContain('Inhalt')
		expect(html).not.toContain('Zur Werkseite')
	})
})
