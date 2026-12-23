import path from 'node:path'
import { fileURLToPath } from 'node:url'

import type * as React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import type { StoppStatus } from '@/components/navigation/stopp'
import { buildContentGraph } from '@/lib/content'

import { RundgangEintrag } from './rundgang-eintrag'

const fixturesDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '__fixtures__')
const graph = buildContentGraph(path.join(fixturesDir, 'rundgang-eintrag-valid'))

function render(rundgangId: string) {
	const rundgang = graph.getRundgang(rundgangId)
	if (!rundgang) throw new Error(`fixture content has no ${rundgangId}`)
	const stationen = graph.getStationenByRundgang(rundgang.id)
	return renderToStaticMarkup(<RundgangEintrag rundgang={rundgang} stationen={stationen} />)
}

describe('RundgangEintrag', () => {
	it('shows the Kennzeichen badge when the Rundgang has one', () => {
		const html = render('wissensstadt/rundgaenge/erste-annaeherung')

		expect(html).toContain('data-slot="badge"')
		expect(html).toContain('Einstieg')
	})

	it('omits the Kennzeichen badge when the Rundgang has none', () => {
		const html = render('wissensstadt/rundgaenge/besuch-im-zentrum')

		expect(html).not.toContain('Einstieg')
	})

	it('renders a Stopp for a Station at an Ort and a Routen-Stopp for one without, both "offen"', () => {
		const html = render('wissensstadt/rundgaenge/erste-annaeherung')

		expect(html.match(/data-slot="stopp"/g)).toHaveLength(1)
		expect(html.match(/data-slot="routen-stopp"/g)).toHaveLength(1)
		expect(html).not.toContain('data-status="aktuell"')
		expect(html.match(/data-status="offen"/g)).toHaveLength(2)
	})

	it('renders only a Routen-Stopp for a Rundgang whose only Station has no Ort', () => {
		const html = render('wissensstadt/rundgaenge/besuch-im-zentrum')

		expect(html).not.toContain('data-slot="stopp"')
		expect(html.match(/data-slot="routen-stopp"/g)).toHaveLength(1)
	})

	it('links "Rundgang starten" to the first Station and "Route ansehen" to the Rundgang itself', () => {
		const rundgang = graph.getRundgang('wissensstadt/rundgaenge/erste-annaeherung')
		if (!rundgang) throw new Error('fixture missing wissensstadt/rundgaenge/erste-annaeherung')
		const [firstStation] = graph.getStationenByRundgang(rundgang.id)
		if (!firstStation) throw new Error('fixture missing a Station')

		const html = render('wissensstadt/rundgaenge/erste-annaeherung')

		expect(html).toContain(`href="${firstStation.url}"`)
		expect(html).toContain(`href="${rundgang.url}"`)
		expect(html).toContain('Rundgang starten')
		expect(html).toContain('Route ansehen')
	})

	it('shows each Station as its own "n · Name" badge', () => {
		const html = render('wissensstadt/rundgaenge/erste-annaeherung')

		expect(html).toContain('0 · Am Zentrum')
		expect(html).toContain('1 · Stätten der Begegnung')
	})

	describe('reading state (issue #201)', () => {
		function renderWithState(
			rundgangId: string,
			extra: {
				badge?: React.ReactNode
				aktion?: React.ReactNode
				stopStatuses?: Record<string, StoppStatus>
			},
		) {
			const rundgang = graph.getRundgang(rundgangId)
			if (!rundgang) throw new Error(`fixture content has no ${rundgangId}`)
			const stationen = graph.getStationenByRundgang(rundgang.id)
			return renderToStaticMarkup(
				<RundgangEintrag rundgang={rundgang} stationen={stationen} {...extra} />,
			)
		}

		it('renders the badge slot next to the Kennzeichen when passed', () => {
			const html = renderWithState('wissensstadt/rundgaenge/erste-annaeherung', {
				badge: <span data-testid="begonnen-badge">Begonnen · 1/2</span>,
			})

			expect(html).toContain('Begonnen · 1/2')
		})

		it('omits the badge slot when unset — the Erstbesuch default', () => {
			const html = render('wissensstadt/rundgaenge/erste-annaeherung')

			expect(html).not.toContain('Begonnen')
		})

		it('overrides "Rundgang starten" with the aktion slot when passed', () => {
			const html = renderWithState('wissensstadt/rundgaenge/erste-annaeherung', {
				aktion: <span data-testid="aktion-slot">Fortsetzen bei Station 2</span>,
			})

			expect(html).toContain('Fortsetzen bei Station 2')
			expect(html).not.toContain('Rundgang starten')
			expect(html).toContain('Route ansehen')
		})

		it("passes each Station's real status through to its Stopp when stopStatuses is set", () => {
			const rundgang = graph.getRundgang('wissensstadt/rundgaenge/erste-annaeherung')
			if (!rundgang) throw new Error('fixture missing wissensstadt/rundgaenge/erste-annaeherung')
			const stationen = graph.getStationenByRundgang(rundgang.id)
			const [first] = stationen
			if (!first) throw new Error('fixture missing a Station')

			const html = renderWithState('wissensstadt/rundgaenge/erste-annaeherung', {
				stopStatuses: { [first.id]: 'aktuell' },
			})

			expect(html).toContain('data-status="aktuell"')
			expect(html.match(/data-status="offen"/g)).toHaveLength(1)
		})
	})
})
