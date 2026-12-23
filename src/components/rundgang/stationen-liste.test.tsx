import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { buildContentGraph } from '@/lib/content'

import { StationenListe } from './stationen-liste'

const fixturesDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '__fixtures__')
const graph = buildContentGraph(path.join(fixturesDir, 'stations-buehne-valid'))
const rundgang = graph.getRundgang('wissensstadt/rundgaenge/besuch-im-zentrum')
if (!rundgang) throw new Error('fixture missing wissensstadt/rundgaenge/besuch-im-zentrum')
const stationen = graph.getStationenByRundgang(rundgang.id)
const [first, second] = stationen
if (!first || !second) throw new Error('fixture missing at least two Stationen')

describe('StationenListe', () => {
	it('renders every row plain, with no Badge, when no status is given — the Erstbesuch default', () => {
		const html = renderToStaticMarkup(<StationenListe rundgang={rundgang} stationen={stationen} />)

		expect(html).not.toContain('Besucht')
		expect(html).not.toContain('Zuletzt hier')
		expect(html.match(/Hier einsteigen/g)).toHaveLength(stationen.length)
	})

	it('marks a "besucht" row with a "✓ Besucht" Badge, plain CTA', () => {
		const html = renderToStaticMarkup(
			<StationenListe
				rundgang={rundgang}
				stationen={stationen}
				status={{ [first.id]: 'besucht' }}
			/>,
		)

		expect(html).toContain('✓ Besucht')
		expect(html).toContain('Hier einsteigen')
	})

	it('marks a "zuletzt" row with a "Zuletzt hier" Badge instead', () => {
		const html = renderToStaticMarkup(
			<StationenListe
				rundgang={rundgang}
				stationen={stationen}
				status={{ [first.id]: 'zuletzt' }}
			/>,
		)

		expect(html).toContain('Zuletzt hier')
		expect(html).not.toContain('✓ Besucht')
	})

	it('marks exactly the "weiter" row with a filled "Hier weiter" CTA and the muted Item variant', () => {
		const html = renderToStaticMarkup(
			<StationenListe
				rundgang={rundgang}
				stationen={stationen}
				status={{ [second.id]: 'weiter' }}
			/>,
		)

		expect(html.match(/Hier weiter/g)).toHaveLength(1)
		expect(html.match(/bg-muted\/50/g)).toHaveLength(1)
		expect(html.match(/Hier einsteigen/g)).toHaveLength(stationen.length - 1)
	})
})
