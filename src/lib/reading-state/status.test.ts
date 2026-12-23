import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

import { buildContentGraph } from '@/lib/content'

import { createFakeStorage } from './fake-storage'
import {
	gelesenKapitelCount,
	gelesenStationCount,
	kapitelStatus,
	rundgangStatus,
	stationNavStatus,
	stationNavStatuses,
	stationStatus,
	viertelStatus,
} from './status'
import { recordVisit } from './visits'

const fixturesDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '__fixtures__')
const graph = buildContentGraph(path.join(fixturesDir, 'valid'))

const viertel = graph.getViertel('wissensstadt/stadt/annaeherung')
if (!viertel) throw new Error('fixture: no Viertel "wissensstadt/stadt/annaeherung"')
const kapitel = graph.getKapitel('wissensstadt/leitthema/mein-kapitel')
if (!kapitel) throw new Error('fixture: no Kapitel "wissensstadt/leitthema/mein-kapitel"')
const rundgang = graph.getRundgang('wissensstadt/rundgaenge/besuch-im-zentrum')
if (!rundgang) throw new Error('fixture: no Rundgang "wissensstadt/rundgaenge/besuch-im-zentrum"')
const stationen = graph.getStationenByRundgang(rundgang.id)
const [ersteStation, zweiteStation] = stationen
if (!ersteStation || !zweiteStation) throw new Error('fixture: expected two Stationen')
const abschnitte = graph.getAbschnitteByKapitel(kapitel.id)
const [ersterAbschnitt, zweiterAbschnitt] = abschnitte
if (!ersterAbschnitt || !zweiterAbschnitt) throw new Error('fixture: expected two Abschnitte')

// IDs no document has: a page that was removed, one that never existed, and a
// real Station's ID from before the Stränge under the current version.
const UNKNOWN_IDS = [
	'wissensstadt/rundgaenge/besuch-im-zentrum/entfernte-station',
	'wissensstadt/leitthema/mein-kapitel/entfernter-abschnitt',
	'wissensstadt/leitthema/entferntes-kapitel',
	'nirgendwo',
	'',
	'__proto__',
	ersteStation.id.replace('wissensstadt/', ''),
]

describe('with visits to unknown document IDs', () => {
	function storageWithUnknownVisits() {
		const storage = createFakeStorage()
		for (const id of UNKNOWN_IDS) recordVisit(storage, id)
		return storage
	}

	it('leaves every status and count as on an Erstbesuch', () => {
		const storage = storageWithUnknownVisits()
		expect(rundgangStatus(storage, stationen)).toBe('offen')
		expect(kapitelStatus(storage, abschnitte)).toBe('offen')
		expect(viertelStatus(storage, viertel)).toBe('offen')
		expect(gelesenStationCount(storage, stationen)).toBe(0)
		expect(gelesenKapitelCount(storage, graph.kapitel)).toBe(0)
		expect(stationNavStatuses(storage, stationen)).toEqual({
			[ersteStation.id]: 'offen',
			[zweiteStation.id]: 'offen',
		})
	})

	it('counts only the known pages next to them', () => {
		const storage = storageWithUnknownVisits()
		recordVisit(storage, ersteStation.id)
		expect(rundgangStatus(storage, stationen)).toBe('aktuell')
		expect(gelesenStationCount(storage, stationen)).toBe(1)
	})
})

describe('stationStatus', () => {
	it('is offen before any visit, gelesen once visited', () => {
		const storage = createFakeStorage()
		expect(stationStatus(storage, ersteStation)).toBe('offen')
		recordVisit(storage, ersteStation.id)
		expect(stationStatus(storage, ersteStation)).toBe('gelesen')
	})
})

describe('stationNavStatus', () => {
	it('marks the current Station "aktuell", even when it is itself already gelesen', () => {
		const storage = createFakeStorage()
		recordVisit(storage, ersteStation.id)
		expect(stationNavStatus(storage, ersteStation, ersteStation.id)).toBe('aktuell')
	})

	it('marks a visited Station "gelesen" when it is not the current one', () => {
		const storage = createFakeStorage()
		recordVisit(storage, zweiteStation.id)
		expect(stationNavStatus(storage, zweiteStation, ersteStation.id)).toBe('gelesen')
	})

	it('marks an unvisited Station "offen"', () => {
		const storage = createFakeStorage()
		expect(stationNavStatus(storage, zweiteStation, ersteStation.id)).toBe('offen')
	})
})

describe('stationNavStatuses', () => {
	it('derives each Station status from its own stored visit, not its position relative to the current one', () => {
		const storage = createFakeStorage()
		// zweiteStation comes after ersteStation in the route but is the one
		// visited — a position-based rule would never call a Station after the
		// current one "gelesen".
		recordVisit(storage, zweiteStation.id)
		expect(stationNavStatuses(storage, stationen, ersteStation.id)).toEqual({
			[ersteStation.id]: 'aktuell',
			[zweiteStation.id]: 'gelesen',
		})
	})

	it('marks every Station "offen" with no current ID and no visits — the Erstbesuch map', () => {
		const storage = createFakeStorage()
		expect(stationNavStatuses(storage, stationen)).toEqual({
			[ersteStation.id]: 'offen',
			[zweiteStation.id]: 'offen',
		})
	})
})

describe('gelesenStationCount', () => {
	it('counts only the gelesen Stationen, excluding the current one even when it was just visited', () => {
		const storage = createFakeStorage()
		recordVisit(storage, ersteStation.id)
		recordVisit(storage, zweiteStation.id)
		expect(gelesenStationCount(storage, stationen, ersteStation.id)).toBe(1)
	})

	it('is 0 with no stored visits — the Erstbesuch count', () => {
		const storage = createFakeStorage()
		expect(gelesenStationCount(storage, stationen)).toBe(0)
	})
})

describe('gelesenKapitelCount', () => {
	it('counts a gelesen Kapitel, excluding it when it is the current one', () => {
		const storage = createFakeStorage()
		recordVisit(storage, kapitel.id)
		expect(gelesenKapitelCount(storage, graph.kapitel, kapitel.id)).toBe(0)
		expect(gelesenKapitelCount(storage, graph.kapitel)).toBe(1)
	})

	it('is 0 with no stored visits — the Erstbesuch count', () => {
		const storage = createFakeStorage()
		expect(gelesenKapitelCount(storage, graph.kapitel)).toBe(0)
	})
})

describe('viertelStatus', () => {
	it('is offen before any visit, gelesen once visited', () => {
		const storage = createFakeStorage()
		expect(viertelStatus(storage, viertel)).toBe('offen')
		recordVisit(storage, viertel.id)
		expect(viertelStatus(storage, viertel)).toBe('gelesen')
	})

	it('stays offen when only the Viertel’s Kapitel is visited, not the Viertel itself', () => {
		const storage = createFakeStorage()
		recordVisit(storage, kapitel.id)
		expect(viertelStatus(storage, viertel)).toBe('offen')
	})
})

describe('kapitelStatus', () => {
	it('is offen when no Abschnitt is visited', () => {
		const storage = createFakeStorage()
		expect(kapitelStatus(storage, abschnitte)).toBe('offen')
	})

	it('is aktuell when some but not every Abschnitt is visited', () => {
		const storage = createFakeStorage()
		recordVisit(storage, ersterAbschnitt.id)
		expect(kapitelStatus(storage, abschnitte)).toBe('aktuell')
	})

	it('is gelesen only once every Abschnitt is visited', () => {
		const storage = createFakeStorage()
		recordVisit(storage, ersterAbschnitt.id)
		expect(kapitelStatus(storage, abschnitte)).toBe('aktuell')
		recordVisit(storage, zweiterAbschnitt.id)
		expect(kapitelStatus(storage, abschnitte)).toBe('gelesen')
	})
})

describe('rundgangStatus', () => {
	it('is offen when no Station is visited', () => {
		const storage = createFakeStorage()
		expect(rundgangStatus(storage, stationen)).toBe('offen')
	})

	it('is aktuell when some but not every Station is visited', () => {
		const storage = createFakeStorage()
		recordVisit(storage, ersteStation.id)
		expect(rundgangStatus(storage, stationen)).toBe('aktuell')
	})

	it('is gelesen only once every Station is visited', () => {
		const storage = createFakeStorage()
		recordVisit(storage, ersteStation.id)
		recordVisit(storage, zweiteStation.id)
		expect(rundgangStatus(storage, stationen)).toBe('gelesen')
	})
})
