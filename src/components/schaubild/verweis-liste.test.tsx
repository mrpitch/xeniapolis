import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { VerweisListe } from './verweis-liste'

const HAUS = { key: 'dashaus', text: 'Das Haus', nodeIds: ['a'] }
const GROESSE = { key: 'größe', text: 'Größe', nodeIds: ['b'] }
const verwandte = [
	{ url: '/plan', title: 'Der Plan', verweise: [HAUS, GROESSE] },
	{ url: '/hammer', title: 'Der Hammer', verweise: [HAUS] },
]

function handleSelect() {}

function render(selected?: typeof HAUS) {
	const html = renderToStaticMarkup(
		<VerweisListe verwandte={verwandte} selected={selected} onSelect={handleSelect} />,
	)
	const [targets, list] = html.split('<section')
	return { targets, list }
}

function hrefs(html: string) {
	return [...html.matchAll(/href="([^"]+)"/g)].map(([, href]) => href)
}

function pressed(html: string) {
	return [...html.matchAll(/<button[^>]*aria-pressed="true".*?<\/button>/g)].map(([button]) =>
		button.replace(/<[^>]+>/g, ''),
	)
}

describe('VerweisListe', () => {
	it('lists every related Schaubild with the shared labels', () => {
		const { targets, list } = render()

		expect(hrefs(targets)).toEqual([])
		expect(targets).toContain('Ein Verweis ist eine Beschriftung')
		expect(hrefs(list)).toEqual(['/plan', '/hammer'])
		expect(list.match(/>(Das Haus|Größe)</g)).toEqual(['>Das Haus<', '>Größe<', '>Das Haus<'])
		expect(pressed(list)).toEqual([])
	})

	it('leads from the picked label to the Schaubilder that carry it, at that label', () => {
		const { targets, list } = render(GROESSE)

		expect(targets).toContain('„Größe“ steht auch auf:')
		expect(hrefs(targets)).toEqual(['/plan#verweis-gr%C3%B6%C3%9Fe'])
		expect(pressed(list)).toEqual(['Größe'])
		expect(hrefs(render(HAUS).targets)).toEqual([
			'/plan#verweis-dashaus',
			'/hammer#verweis-dashaus',
		])
	})
})
