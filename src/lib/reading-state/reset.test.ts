import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { buildContentGraph } from '@/lib/content'

import { createFakeStorage } from './fake-storage'
import { rundgangLesezeichen } from './lesezeichen'
import { resetRundgang } from './reset'
import { isGelesen, recordVisit } from './visits'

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

beforeEach(() => {
	vi.useFakeTimers()
})

afterEach(() => {
	vi.useRealTimers()
})

describe('resetRundgang', () => {
	it('clears its Stationen and its Lesezeichen', () => {
		const storage = createFakeStorage()
		recordVisit(storage, ersteStation.id)
		vi.advanceTimersByTime(1000)
		recordVisit(storage, zweiteStation.id)
		expect(rundgangLesezeichen(storage, stationen)?.id).toBe(zweiteStation.id)

		resetRundgang(storage, stationen)

		expect(isGelesen(storage, ersteStation.id)).toBe(false)
		expect(isGelesen(storage, zweiteStation.id)).toBe(false)
		expect(rundgangLesezeichen(storage, stationen)).toBeUndefined()
	})

	it('leaves every other page untouched, including one visited through a different context', () => {
		const storage = createFakeStorage()
		recordVisit(storage, ersteStation.id)
		recordVisit(storage, kapitel.id)
		recordVisit(storage, viertel.id)

		resetRundgang(storage, stationen)

		expect(isGelesen(storage, ersteStation.id)).toBe(false)
		expect(isGelesen(storage, kapitel.id)).toBe(true)
		expect(isGelesen(storage, viertel.id)).toBe(true)
	})
})
