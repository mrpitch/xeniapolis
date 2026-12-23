import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { BaumUeberschriftenListe } from './baum-ueberschriften-liste'

const ueberschriften = [
	{ id: 'eins', title: 'Eins', unterueberschriften: [{ id: 'eins-a', title: 'Eins A' }] },
	{ id: 'zwei', title: 'Zwei', unterueberschriften: [{ id: 'zwei-a', title: 'Zwei A' }] },
]

describe('BaumUeberschriftenListe', () => {
	it('shows the H3 of the current H2 only, and marks one entry', () => {
		const html = renderToStaticMarkup(
			<BaumUeberschriftenListe
				ueberschriften={ueberschriften}
				teilUrl="/werk/teil"
				currentId="eins"
			/>,
		)

		expect(html).toContain('href="/werk/teil#eins-a"')
		expect(html).not.toContain('Zwei A')
		expect(html.match(/aria-current="location"/g)).toHaveLength(1)
	})

	it('keeps the H3 open while the reader is at one of them', () => {
		const html = renderToStaticMarkup(
			<BaumUeberschriftenListe
				ueberschriften={ueberschriften}
				teilUrl="/werk/teil"
				currentId="zwei-a"
			/>,
		)

		expect(html).toMatch(
			/<a[^>]*href="\/werk\/teil#zwei-a"[^>]*aria-current="location"|aria-current="location"[^>]*href="\/werk\/teil#zwei-a"/,
		)
		expect(html).not.toContain('Eins A')
	})

	it('marks nothing in a Teil the reader is not at', () => {
		const html = renderToStaticMarkup(
			<BaumUeberschriftenListe ueberschriften={ueberschriften} teilUrl="/werk/teil" />,
		)

		expect(html).toContain('href="/werk/teil#eins"')
		expect(html).not.toContain('aria-current')
	})
})
