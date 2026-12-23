import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { buildContentGraph } from '@/lib/content'

import { createFakeStorage } from './fake-storage'
import {
	rundgangLesezeichen,
	themenWegFortsetzenKapitel,
	themenWegLesezeichen,
} from './lesezeichen'
import { STORAGE_KEY, VERSION } from './store'
import { recordVisit } from './visits'

const fixturesDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '__fixtures__')
const graph = buildContentGraph(path.join(fixturesDir, 'valid'))

const kapitel = graph.getKapitel('wissensstadt/leitthema/mein-kapitel')
if (!kapitel) throw new Error('fixture: no Kapitel "wissensstadt/leitthema/mein-kapitel"')
const zweitesKapitel = graph.getKapitel('wissensstadt/leitthema/zweites-kapitel')
if (!zweitesKapitel) throw new Error('fixture: no Kapitel "wissensstadt/leitthema/zweites-kapitel"')
const rundgang = graph.getRundgang('wissensstadt/rundgaenge/besuch-im-zentrum')
if (!rundgang) throw new Error('fixture: no Rundgang "wissensstadt/rundgaenge/besuch-im-zentrum"')
const stationen = graph.getStationenByRundgang(rundgang.id)
const [ersteStation, zweiteStation] = stationen
if (!ersteStation || !zweiteStation) throw new Error('fixture: expected two Stationen')

beforeEach(() => {
	vi.useFakeTimers()
})

afterEach(() => {
	vi.useRealTimers()
})

describe('rundgangLesezeichen', () => {
	it('is undefined before any Station has been opened', () => {
		const storage = createFakeStorage()
		expect(rundgangLesezeichen(storage, stationen)).toBeUndefined()
	})

	it('is the most recently opened Station, moving on each new visit', () => {
		const storage = createFakeStorage()
		recordVisit(storage, ersteStation.id)
		expect(rundgangLesezeichen(storage, stationen)?.id).toBe(ersteStation.id)

		vi.advanceTimersByTime(1000)
		recordVisit(storage, zweiteStation.id)
		expect(rundgangLesezeichen(storage, stationen)?.id).toBe(zweiteStation.id)

		vi.advanceTimersByTime(1000)
		recordVisit(storage, ersteStation.id)
		expect(rundgangLesezeichen(storage, stationen)?.id).toBe(ersteStation.id)
	})
})

describe('with unknown document IDs or broken data stored', () => {
	it('stays on the last known page when an unknown one was opened later', () => {
		const storage = createFakeStorage()
		recordVisit(storage, ersteStation.id)
		recordVisit(storage, kapitel.id)
		vi.advanceTimersByTime(1000)
		recordVisit(storage, 'wissensstadt/rundgaenge/besuch-im-zentrum/entfernte-station')
		recordVisit(storage, 'wissensstadt/leitthema/entferntes-kapitel')

		expect(rundgangLesezeichen(storage, stationen)?.id).toBe(ersteStation.id)
		expect(themenWegLesezeichen(storage, graph.kapitel)?.id).toBe(kapitel.id)
	})

	it('moves on with the next visit when a stored time lies in the future', () => {
		const storage = createFakeStorage({
			[STORAGE_KEY]: JSON.stringify({
				version: VERSION,
				visits: { [zweiteStation.id]: Date.now() + 1000 },
			}),
		})
		recordVisit(storage, ersteStation.id)

		expect(rundgangLesezeichen(storage, stationen)?.id).toBe(ersteStation.id)
	})
})

describe('themenWegLesezeichen', () => {
	it('is undefined before any Kapitel has been opened', () => {
		const storage = createFakeStorage()
		expect(themenWegLesezeichen(storage, graph.kapitel)).toBeUndefined()
	})

	it('is the most recently opened Kapitel', () => {
		const storage = createFakeStorage()
		recordVisit(storage, kapitel.id)
		expect(themenWegLesezeichen(storage, graph.kapitel)?.id).toBe(kapitel.id)
	})

	it('does not move when only a Station is visited', () => {
		const storage = createFakeStorage()
		recordVisit(storage, ersteStation.id)
		expect(themenWegLesezeichen(storage, graph.kapitel)).toBeUndefined()
	})
})

describe('themenWegFortsetzenKapitel', () => {
	it('is undefined before any Kapitel has been opened', () => {
		const storage = createFakeStorage()
		expect(themenWegFortsetzenKapitel(storage, graph.kapitel)).toBeUndefined()
	})

	it('is the Kapitel right after the Lesezeichen, in number order', () => {
		const storage = createFakeStorage()
		recordVisit(storage, kapitel.id)
		expect(themenWegFortsetzenKapitel(storage, graph.kapitel)?.id).toBe(zweitesKapitel.id)
	})

	it('is undefined once the Lesezeichen is already the last Kapitel', () => {
		const storage = createFakeStorage()
		recordVisit(storage, zweitesKapitel.id)
		expect(themenWegFortsetzenKapitel(storage, graph.kapitel)).toBeUndefined()
	})
})
