import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { GruppenLeiste } from './gruppen-leiste'

const still = { width: 100, height: 50, background: '#ffffff', nodes: [] }

describe('GruppenLeiste', () => {
	const html = renderToStaticMarkup(
		<GruppenLeiste
			eintraege={(['enthaelt', 'aktuell', 'daneben', 'liegtDarin'] as const).map((lage, index) => ({
				nummer: index + 1,
				lage,
				url: `/werk/schaubilder/${lage}`,
				title: `Titel ${lage}`,
				imageBase: '/content',
				still,
			}))}
		/>,
	)
	const tabs = html.split('<li').slice(1)

	it('names number, title and relation of every Schaubild', () => {
		const texts = tabs.map((tab) => tab.split('</li>')[0].match(/(?<=>)[^<]+/g))

		expect(texts).toEqual([
			['1', 'Titel enthaelt', 'enthält dieses Schaubild'],
			['2', 'Titel aktuell', 'Sie sind hier'],
			['3', 'Titel daneben', 'liegt im selben Schaubild'],
			['4', 'Titel liegtDarin', 'liegt in diesem Schaubild'],
		])
	})

	it('marks the current one alone', () => {
		expect(tabs.map((tab) => tab.includes('aria-current="page"'))).toEqual([
			false,
			true,
			false,
			false,
		])
	})

	it('starts folded, without a picture', () => {
		expect(html).toMatch(/<button[^>]*aria-expanded="false"[^>]*>Bilder/)
		expect(html).not.toContain('data-slot="zeichnung"')
	})
})
