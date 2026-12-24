import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: () => {} }) }))

const { KlebendeLeiste } = await import('./klebende-leiste')

function teil(id: string) {
	return {
		id,
		url: `/werk/${id}`,
		title: `Teil ${id}`,
		isAnhang: false,
		ueberschriften: [{ id: `${id}-1`, title: `Überschrift ${id}`, unterueberschriften: [] }],
	}
}

function render(nextTeilId?: string) {
	return renderToStaticMarkup(
		<KlebendeLeiste
			werke={[]}
			werk={{ id: 'werk', title: 'Ein Werk', url: '/werk', indexTitle: 'Ein Werk' }}
			teile={[teil('a'), teil('b')]}
			currentTeilId="a"
			nextTeilId={nextTeilId}
		/>,
	)
}

// Scrolling and the sheet: e2e/fixture-build/klebende-leiste.spec.ts.
describe('KlebendeLeiste', () => {
	it('names the first chapter before any script and links the next one', () => {
		const html = render('b')

		expect(html).toMatch(/<p[^>]*>Überschrift a</)
		expect(html).toContain('aria-label="Nächste Überschrift: Überschrift b"')
		expect(html).toContain('href="/werk/b#b-1"')
		expect(html).not.toContain('Vorige Überschrift')
	})

	it('has no arrow where the Werk has no further Teil', () => {
		expect(render()).not.toContain('klebende-leiste-pfeil')
	})
})
