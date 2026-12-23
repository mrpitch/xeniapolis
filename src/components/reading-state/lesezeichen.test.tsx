import path from 'node:path'
import { fileURLToPath } from 'node:url'

import Link from 'next/link'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { buildContentGraph } from '@/lib/content'

import { Lesezeichen } from './lesezeichen'

const fixturesDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '__fixtures__')
const graph = buildContentGraph(path.join(fixturesDir, 'rundgaenge-valid'))
const rundgang = graph.getRundgang('wissensstadt/rundgaenge/besuch-im-zentrum')
if (!rundgang) throw new Error('fixture missing wissensstadt/rundgaenge/besuch-im-zentrum')
const [station] = graph.getStationenByRundgang(rundgang.id)
if (!station) throw new Error('fixture missing a Station')

function render(fortschritt: { aktuell: number; gesamt: number }) {
	return renderToStaticMarkup(
		<Lesezeichen
			illustration={<svg data-testid="illustration" />}
			titel="Station 3 von 8 · Kontexte"
			beschreibung={'Rundgang „Besuch im Zentrum“ · vor 3 Tagen'}
			fortschritt={fortschritt}
			action={<Link href={station.url}>Fortsetzen</Link>}
		/>,
	)
}

describe('Lesezeichen', () => {
	it('shows the illustration, title, description and action', () => {
		const html = render({ aktuell: 3, gesamt: 8 })

		expect(html).toContain('data-slot="lesezeichen"')
		expect(html).toContain('data-testid="illustration"')
		expect(html).toContain('Station 3 von 8 · Kontexte')
		expect(html).toContain('Rundgang „Besuch im Zentrum“ · vor 3 Tagen')
		expect(html).toContain(`href="${station.url}"`)
		expect(html).toContain('Fortsetzen')
	})

	it('renders the Progress bar at the given fraction', () => {
		const html = render({ aktuell: 2, gesamt: 8 })

		expect(html).toContain('data-slot="progress"')
		expect(html).toContain('width:25%')
	})

	it('renders a full Progress bar once every step is gelesen', () => {
		const html = render({ aktuell: 8, gesamt: 8 })

		expect(html).toContain('width:100%')
	})
})
