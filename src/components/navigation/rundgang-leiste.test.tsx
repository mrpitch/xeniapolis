import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

import { buildContentGraph } from '@/lib/content'

const fixturesDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '__fixtures__')
const graph = buildContentGraph(path.join(fixturesDir, 'rundgang-station-valid'))

vi.mock('@/lib/content', async (importOriginal) => ({
	...(await importOriginal<typeof import('@/lib/content')>()),
	contentGraph: () => ({
		...graph,
		getHeader: (documentId: string) => ({
			...graph.getHeader(documentId),
			homeUrl: `/front-page-of/${documentId}`,
		}),
	}),
}))

const { RundgangLeiste } = await import('./rundgang-leiste')

const rundgang = graph.getRundgang('wissensstadt/rundgaenge/besuch-im-zentrum')
if (!rundgang) throw new Error('fixture missing wissensstadt/rundgaenge/besuch-im-zentrum')
const station = graph.getStation('wissensstadt/rundgaenge/besuch-im-zentrum/im-ersten-viertel')
if (!station) throw new Error('fixture missing the Station')
const stationen = graph.getStationenByRundgang(rundgang.id)
const hub = graph.getSeite('wissensstadt/rundgaenge')
if (!hub) throw new Error('fixture missing the Rundgänge-Hub Seite')

describe('RundgangLeiste', () => {
	it("shows the Rundgang and the current Station's position and remaining time", () => {
		const html = renderToStaticMarkup(
			<RundgangLeiste rundgang={rundgang} station={station} stationen={stationen} />,
		)

		expect(html).toContain('data-slot="rundgang-leiste"')
		expect(html).toContain(rundgang.title)
		expect(html).toContain(`Station ${station.number} von ${station.lastNumber}`)
		expect(html).toContain(`ca. ${station.remainingMinutes} Min.`)
	})

	it('links "Route" to the Rundgang-Übersicht\'s "Die Route" section and "Rundgang beenden" to the Rundgänge-Hub', () => {
		const html = renderToStaticMarkup(
			<RundgangLeiste rundgang={rundgang} station={station} stationen={stationen} />,
		)

		expect(html).toContain(`href="${rundgang.url}#route"`)
		expect(html).toContain(`href="${hub.url}"`)
		expect(hub.url).not.toBe(rundgang.url)
		expect(html).toContain('Rundgang beenden')
	})

	it("links the Wortmarke to the front page of the Station's Strang, without its tagline", () => {
		const html = renderToStaticMarkup(
			<RundgangLeiste rundgang={rundgang} station={station} stationen={stationen} />,
		)

		expect(html).toMatch(
			new RegExp(`<a[^>]*data-slot="wortmarke"[^>]*href="/front-page-of/${station.id}"`),
		)
		expect(html).toContain('Testname')
		expect(html).not.toContain('Test-Tagline')
	})

	it('renders the Fortschritt unfilled on the server-rendered Erstbesuch markup (issue #196)', () => {
		const html = renderToStaticMarkup(
			<RundgangLeiste rundgang={rundgang} station={station} stationen={stationen} />,
		)

		expect(html.match(/data-slot="rundgang-fortschritt"/g)).toHaveLength(1)
		expect(html).not.toContain('bg-primary')
	})
})
