import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

import { buildContentGraph } from '@/lib/content'

import { buildStadtTabelle } from './stadt-tabelle-rows'

const fixturesDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '__fixtures__')

function graph() {
	return buildContentGraph(path.join(fixturesDir, 'stadt-tabelle-valid'))
}

describe('buildStadtTabelle', () => {
	it('names the Leitthema in the heading, and the Rundgang only when one covers every Ort', () => {
		const current = graph()
		const { headings } = buildStadtTabelle(current, current.viertel, current.zentrum)

		// Two Rundgänge here (A: Zentrum, Mit Allem; B: Ohne Kapitel).
		expect(headings.station).toBe('Rundgang')
		expect(headings.kapitel).toBe('Themen-Weg „Testleitthema“')

		const einzeln = buildContentGraph(
			path.join(fixturesDir, '..', '..', 'zentrum', '__fixtures__', 'zentrum-detail-valid'),
		)
		const { headings: einzelnHeadings, rows } = buildStadtTabelle(
			einzeln,
			einzeln.viertel,
			einzeln.zentrum,
		)

		expect(einzelnHeadings.station).toBe('Rundgang „Testrundgang A“')
		expect(rows[0].station.label).toBe('Station 0 · Station am Zentrum')
	})

	it('builds the Zentrum row with "Einführung" linking to the Leitthema, and no Themen-Ort', () => {
		const current = graph()
		const leitthema = current.getThema('wissensstadt/themen/thema-leit')
		if (!leitthema || !current.zentrum)
			throw new Error('fixture is missing the Leitthema or Zentrum')

		const { rows } = buildStadtTabelle(current, current.viertel, current.zentrum)
		const zentrumRow = rows[0]

		expect(zentrumRow.ort).toEqual({ label: 'Testzentrum', href: current.zentrum.url })
		expect(zentrumRow.station.label).toBe('Station 0 · Station am Zentrum (Testrundgang A)')
		expect(zentrumRow.kapitel).toEqual({ label: 'Einführung', href: leitthema.url })
		expect(zentrumRow.themenOrt).toEqual({ label: '–' })
	})

	it('builds a Viertel row with its Kapitel and the Themen-Ort branching off it', () => {
		const current = graph()
		const mitAllem = current.getViertel('wissensstadt/stadt/mit-allem')
		const kapitel = current.getKapitel('wissensstadt/leitthema/kapitel-mit-allem')
		const themenOrt = current.getThema('wissensstadt/themen/thema-ort')
		if (!mitAllem || !kapitel || !themenOrt)
			throw new Error('fixture is missing expected documents')

		const { rows } = buildStadtTabelle(current, current.viertel, current.zentrum)
		const mitAllemRow = rows[1]

		expect(mitAllemRow.ort).toEqual({ label: 'Viertel 01 · Mit Allem', href: mitAllem.url })
		expect(mitAllemRow.station.label).toBe('Station 1 · Station bei Mit Allem (Testrundgang A)')
		expect(mitAllemRow.kapitel).toEqual({
			label: 'Kapitel 1 · Kapitel mit Allem',
			href: kapitel.url,
		})
		expect(mitAllemRow.themenOrt).toEqual({
			label: 'Testthemenort – zweigt bei Kapitel 1 ab',
			href: themenOrt.url,
		})
	})

	it("shows a Viertel's Station from its own Schauen Rundgang, named in the cell, even when the Zentrum's Rundgang is another", () => {
		const current = graph()
		const ohneKapitel = current.getViertel('wissensstadt/stadt/ohne-kapitel')
		const station = current.getStation('wissensstadt/rundgaenge/rundgang-b/station-ohne-kapitel')
		if (!ohneKapitel || !station)
			throw new Error('fixture is missing wissensstadt/stadt/ohne-kapitel')

		const { rows } = buildStadtTabelle(current, current.viertel, current.zentrum)
		const ohneKapitelRow = rows[2]

		expect(ohneKapitelRow.ort).toEqual({
			label: 'Viertel 02 · Ohne Kapitel',
			href: ohneKapitel.url,
		})
		expect(ohneKapitelRow.station).toEqual({
			label: `Station ${station.number} · ${station.title} (Testrundgang B)`,
			href: station.url,
		})
		expect(ohneKapitelRow.kapitel).toEqual({ label: '–' })
		expect(ohneKapitelRow.themenOrt).toEqual({ label: '–' })
	})

	it('uses "–" for an Ort no Rundgang visits', () => {
		const einzeln = buildContentGraph(
			path.join(fixturesDir, '..', '..', 'zentrum', '__fixtures__', 'zentrum-detail-valid'),
		)
		const { rows } = buildStadtTabelle(einzeln, einzeln.viertel, einzeln.zentrum)
		const fuehrung = rows.find((row) => row.key === 'wissensstadt/stadt/fuehrung')

		expect(fuehrung?.station).toEqual({ label: '–' })
	})
})
