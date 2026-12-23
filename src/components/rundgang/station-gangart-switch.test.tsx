import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import type { StationGangart } from './gangarten'
import { StationGangartSwitch } from './station-gangart-switch'

describe('StationGangartSwitch', () => {
	it('shows the aktion item (illustration, title, "Gangart wechseln" description and action) and the Ort link', () => {
		const gangart: StationGangart = {
			aktion: {
				illustrationId: 'wissensstadt/themen/eine-welt-fuer-morgen',
				illustrationLabel: 'Eine Welt für morgen',
				title: 'Kapitel 1 lesen',
				aktionLabel: 'Kapitel 1 lesen',
				aktionHref: '/test-thema/kapitel-1',
			},
			erkundenLabel: 'oder Viertel 01 frei erkunden',
			erkundenHref: '/test-viertel',
		}

		const html = renderToStaticMarkup(<StationGangartSwitch gangart={gangart} />)

		expect(html).toContain('data-slot="station-gangart-switch"')
		expect(html).toContain('Kapitel 1 lesen')
		expect(html).toContain('Gangart wechseln')
		expect(html).toContain('href="/test-thema/kapitel-1"')
		expect(html).toContain('oder Viertel 01 frei erkunden')
		expect(html).toContain('href="/test-viertel"')
	})

	it('omits the aktion item and shows only the Ort link when there is no aktion', () => {
		const gangart: StationGangart = {
			aktion: undefined,
			erkundenLabel: 'oder Viertel 02 frei erkunden',
			erkundenHref: '/test-anderes-viertel',
		}

		const html = renderToStaticMarkup(<StationGangartSwitch gangart={gangart} />)

		expect(html).not.toContain('Gangart wechseln')
		expect(html).toContain('oder Viertel 02 frei erkunden')
		expect(html).toContain('href="/test-anderes-viertel"')
	})
})
