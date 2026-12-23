import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { buildContentGraph } from '@/lib/content'
import { createFakeStorage, recordVisit } from '@/lib/reading-state'

import { buildWiederkehrEintraege } from './wiederkehr-eintraege'

// Real Illustration registry IDs, not placeholders: a Lesezeichen renders an
// `Illustration`, a fixed map keyed by the real places' folder names.
const fixturesDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '__fixtures__')
const graph = buildContentGraph(path.join(fixturesDir, 'start-wiederkehr-valid'))

const rundgang = graph.getRundgang('wissensstadt/rundgaenge/besuch-im-zentrum')
if (!rundgang) throw new Error('fixture missing wissensstadt/rundgaenge/besuch-im-zentrum')
const stationen = graph.getStationenByRundgang(rundgang.id)
const [stationA, stationB, stationC] = stationen
if (!stationA || !stationB || !stationC) throw new Error('fixture missing Stationen')

const { kapitel, leitthema } = graph
const [kapitelEins, kapitelZwei] = kapitel
if (!kapitelEins || !kapitelZwei) throw new Error('fixture missing Kapitel')
if (!leitthema) throw new Error('fixture missing a Leitthema')

const daten = {
	rundgaenge: [{ rundgang, stationen }],
	ortTitelByStationId: {} as Record<string, string>,
	kapitel,
	leitthema,
}

describe('buildWiederkehrEintraege', () => {
	beforeEach(() => {
		vi.useFakeTimers()
	})

	afterEach(() => {
		vi.useRealTimers()
		vi.unstubAllGlobals()
	})

	it('is empty without any visit', () => {
		expect(buildWiederkehrEintraege(createFakeStorage(), daten)).toEqual([])
	})

	it('is empty when every visited document ID is unknown', () => {
		const storage = createFakeStorage()
		recordVisit(storage, `${rundgang.id}/entfernte-station`)
		recordVisit(storage, 'wissensstadt/leitthema/entferntes-kapitel')

		expect(buildWiederkehrEintraege(storage, daten)).toEqual([])
	})

	it('builds an Eintrag for a started Rundgang, resuming at the next unread Station', () => {
		const storage = createFakeStorage()
		recordVisit(storage, stationA.id)

		const [eintrag, ...rest] = buildWiederkehrEintraege(storage, daten)

		expect(rest).toEqual([])
		expect(eintrag?.titel).toContain(`Station ${stationA.number} von ${stationC.number}`)
		expect(eintrag?.beschreibung).toContain(rundgang.title)
		expect(eintrag?.actionLabel).toBe('Fortsetzen')
		expect(eintrag?.actionHref).toBe(stationB.url)
	})

	it("falls back to the Rundgang's own Station once it is already fully gelesen", () => {
		const storage = createFakeStorage()
		for (const station of stationen) {
			recordVisit(storage, station.id)
			vi.advanceTimersByTime(1000)
		}

		expect(buildWiederkehrEintraege(storage, daten)[0]?.actionHref).toBe(stationC.url)
	})

	it('builds an Eintrag for the Themen-Weg, resuming at the next unread Kapitel', () => {
		const storage = createFakeStorage()
		recordVisit(storage, kapitelEins.id)

		const [eintrag] = buildWiederkehrEintraege(storage, daten)

		expect(eintrag?.titel).toContain(`Kapitel ${kapitelEins.number} von ${kapitel.length}`)
		expect(eintrag?.beschreibung).toContain(leitthema.title)
		expect(eintrag?.actionLabel).toBe('Weiterlesen')
		expect(eintrag?.actionHref).toBe(kapitelZwei.url)
	})

	it("falls back to the Themen-Weg's own Kapitel once it is already the last one", () => {
		const storage = createFakeStorage()
		recordVisit(storage, kapitelZwei.id)

		expect(buildWiederkehrEintraege(storage, daten)[0]?.actionHref).toBe(kapitelZwei.url)
	})

	it('puts the one the reader opened last first', () => {
		const storage = createFakeStorage()
		recordVisit(storage, stationA.id)
		vi.advanceTimersByTime(1000)
		recordVisit(storage, kapitelEins.id)

		expect(buildWiederkehrEintraege(storage, daten).map((e) => e.actionLabel)).toEqual([
			'Weiterlesen',
			'Fortsetzen',
		])

		vi.advanceTimersByTime(1000)
		recordVisit(storage, stationB.id)

		expect(buildWiederkehrEintraege(storage, daten).map((e) => e.actionLabel)).toEqual([
			'Fortsetzen',
			'Weiterlesen',
		])
	})

	it('adds no Themen-Weg Eintrag when only a Station is visited', () => {
		const storage = createFakeStorage()
		recordVisit(storage, stationA.id)

		expect(buildWiederkehrEintraege(storage, daten).map((e) => e.actionLabel)).toEqual([
			'Fortsetzen',
		])
	})
})
