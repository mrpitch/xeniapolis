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
				verweiseCount: index,
				imageBase: '/content',
				still,
			}))}
		/>,
	)
	const tabs = html.split('<li').slice(1)

	it('names number, title, relation and count of shared labels of every Schaubild', () => {
		const texts = tabs.map((tab) => tab.split('</li>')[0].match(/(?<=>)[^<]+/g))

		expect(texts).toEqual([
			['1', 'Titel enthaelt', 'enthält dieses Schaubild · kein\u00a0Verweis'],
			['2', 'Titel aktuell', 'Sie sind hier'],
			['3', 'Titel daneben', 'liegt im selben Schaubild · 2\u00a0Verweise'],
			['4', 'Titel liegtDarin', 'liegt in diesem Schaubild · 3\u00a0Verweise'],
		])
	})

	it('counts a single shared label in the singular', () => {
		const single = renderToStaticMarkup(
			<GruppenLeiste
				eintraege={[
					{
						nummer: 1,
						lage: 'daneben',
						url: '/a',
						title: 'A',
						verweiseCount: 1,
						imageBase: '/content',
						still,
					},
				]}
			/>,
		)
		expect(single).toContain('liegt im selben Schaubild · 1\u00a0Verweis<')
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
