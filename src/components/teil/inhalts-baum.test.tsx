import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: () => {} }) }))

const { InhaltsBaum } = await import('./inhalts-baum')

const werk = { id: 'werk', title: 'Ein Werk', url: '/werk', indexTitle: 'Ein Werk' }
const werke = [{ id: 'werk', title: 'Ein Werk', lesenUrl: '/werk/a' }]

function teil(id: string, isAnhang = false) {
	return {
		id,
		url: `/werk/${id}`,
		title: `Teil ${id}`,
		isAnhang,
		ueberschriften: [
			{ id: `${id}-1`, title: `Überschrift ${id} 1`, unterueberschriften: [] },
			{ id: `${id}-2`, title: `Überschrift ${id} 2`, unterueberschriften: [] },
		],
	}
}

// Scrolling needs a layout: e2e/fixture-build/leseseite.spec.ts.
describe('InhaltsBaum', () => {
	it('names the tree, links the Werk and marks the current chapter', () => {
		const html = renderToStaticMarkup(
			<InhaltsBaum
				werke={werke}
				werk={werk}
				teile={[teil('a'), teil('b')]}
				currentTeilId="a"
				currentUeberschriftId="a-1"
			/>,
		)

		expect(html).toContain('aria-label="Inhalt von Ein Werk"')
		expect(html).toContain('href="/werk"')
		expect(html).toMatch(/aria-current="location"[^>]*>Überschrift a 1</)
		expect(html).not.toContain('Überschrift b 1')
		expect(html).not.toContain('>Anhang<')
	})

	it('puts one heading above all the Anhänge', () => {
		const html = renderToStaticMarkup(
			<InhaltsBaum
				werke={werke}
				werk={werk}
				teile={[teil('a'), teil('b', true), teil('c', true)]}
				currentTeilId="a"
				currentUeberschriftId="a-1"
			/>,
		)

		expect(html.match(/>Anhang</g)).toHaveLength(1)
	})

	it('shows the chapters of a single Teil without the Teil', () => {
		const html = renderToStaticMarkup(
			<InhaltsBaum
				werke={werke}
				werk={werk}
				teile={[teil('a')]}
				currentTeilId="a"
				currentUeberschriftId="a-1"
			/>,
		)

		expect(html).toContain('Überschrift a 2')
		expect(html).not.toContain('Teil a')
		expect(html).not.toContain('aria-expanded="true"')
	})
})
