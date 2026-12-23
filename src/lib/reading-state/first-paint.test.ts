import { afterEach, describe, expect, it, vi } from 'vitest'

import { createFakeStorage } from './fake-storage'
import { firstPaintScript } from './first-paint'
import { STORAGE_KEY, VERSION, VERSION_BEFORE_STRAENGE } from './store'
import { isGelesen, recordVisit, visitedAt } from './visits'

const AREAS = {
	start: 'wissensstadt',
	rundgaenge: 'wissensstadt/rundgaenge',
	leitthema: 'wissensstadt/leitthema',
}

// The script ships as literal text, so these run it the same way the
// browser does: as a standalone function body against stubbed globals.
function runScript(
	getItem: (key: string) => string | null,
	setAttribute: (name: string, value: string) => void,
	areas = AREAS,
	setItem: (key: string, value: string) => void = () => {},
) {
	vi.stubGlobal('localStorage', { getItem, setItem })
	vi.stubGlobal('document', { documentElement: { setAttribute } })
	new Function(firstPaintScript(areas))()
}

describe('firstPaintScript', () => {
	afterEach(() => {
		vi.unstubAllGlobals()
	})

	it('reads through the reading-state module key and version, not a copy', () => {
		const script = firstPaintScript(AREAS)
		expect(script).toContain(JSON.stringify(STORAGE_KEY))
		expect(script).toContain(String(VERSION))
	})

	it('sets data-returning when stored progress exists', () => {
		const stored = new Map<string, string>()
		const storage = {
			getItem: (key: string) => stored.get(key) ?? null,
			setItem: (key: string, value: string) => stored.set(key, value),
		}
		recordVisit(storage, 'wissensstadt/rundgaenge/besuch-im-zentrum/am-zentrum')

		const setAttribute = vi.fn()
		runScript(storage.getItem, setAttribute)

		expect(setAttribute).toHaveBeenCalledTimes(1)
		expect(setAttribute).toHaveBeenCalledWith('data-returning', '')
	})

	it('sets data-returning for a Themen-Weg Kapitel visit', () => {
		const raw = JSON.stringify({
			version: VERSION,
			visits: { 'wissensstadt/leitthema/einstimmung-zur-zukunftsgestaltung': 1 },
		})

		const setAttribute = vi.fn()
		runScript(() => raw, setAttribute)

		expect(setAttribute).toHaveBeenCalledWith('data-returning', '')
	})

	it.each([
		['oben/rundgaenge/besuch/station', 1],
		['oben/leitthema/kapitel', 1],
		['oben/leitthema/kapitel/abschnitt', 0],
		['wissensstadt/rundgaenge/besuch/station', 0],
	])('follows the areas it is given (%s)', (id, times) => {
		const raw = JSON.stringify({ version: VERSION, visits: { [id]: 1 } })

		const setAttribute = vi.fn()
		runScript(() => raw, setAttribute, {
			start: 'oben',
			rundgaenge: 'oben/rundgaenge',
			leitthema: 'oben/leitthema',
		})

		expect(setAttribute).toHaveBeenCalledTimes(times)
	})

	it.each([
		'wissensstadt/stadt/annaeherung',
		'wissensstadt/leitthema/einstimmung-zur-zukunftsgestaltung/abschnitt',
		'wissensstadt/themen/ort',
		'wissensstadt/rundgaenge/besuch',
	])('leaves Erstbesuch for a stored visit that cannot give Wiederkehr content (%s)', (id) => {
		const raw = JSON.stringify({ version: VERSION, visits: { [id]: 1 } })

		const setAttribute = vi.fn()
		runScript(() => raw, setAttribute)

		expect(setAttribute).not.toHaveBeenCalled()
	})

	describe('with an entry stored before the Stränge', () => {
		const STATION = 'rundgaenge/besuch-im-zentrum/am-zentrum'

		function runWithOldEntry(visits: Record<string, number>) {
			const storage = createFakeStorage({
				[STORAGE_KEY]: JSON.stringify({ version: VERSION_BEFORE_STRAENGE, visits }),
			})
			const setItem = vi.fn(storage.setItem.bind(storage))
			const setAttribute = vi.fn()
			function run() {
				runScript((key) => storage.getItem(key), setAttribute, AREAS, setItem)
			}
			run()
			return { storage, setItem, setAttribute, run }
		}

		it('keeps every visit with its time, under the ID the page has now', () => {
			const { storage } = runWithOldEntry({ [STATION]: 1, 'stadt/annaeherung': 2 })

			expect(visitedAt(storage, `wissensstadt/${STATION}`)).toBe(1)
			expect(visitedAt(storage, 'wissensstadt/stadt/annaeherung')).toBe(2)
			expect(isGelesen(storage, STATION)).toBe(false)
		})

		it('sets data-returning on that same load', () => {
			expect(runWithOldEntry({ [STATION]: 1 }).setAttribute).toHaveBeenCalledWith(
				'data-returning',
				'',
			)
			expect(runWithOldEntry({ 'stadt/annaeherung': 1 }).setAttribute).not.toHaveBeenCalled()
		})

		it('rewrites it once: the next load leaves the entry alone', () => {
			const { storage, setItem, run } = runWithOldEntry({ [STATION]: 1 })
			const rewritten = storage.getItem(STORAGE_KEY)
			run()

			expect(setItem).toHaveBeenCalledTimes(1)
			expect(storage.getItem(STORAGE_KEY)).toBe(rewritten)
		})
	})

	it('leaves Erstbesuch when storage is empty', () => {
		const setAttribute = vi.fn()
		runScript(() => null, setAttribute)

		expect(setAttribute).not.toHaveBeenCalled()
	})

	it('leaves Erstbesuch for a stored entry with an unknown version', () => {
		const raw = JSON.stringify({
			version: VERSION + 1,
			visits: { 'wissensstadt/stadt/annaeherung': 1 },
		})

		const setAttribute = vi.fn()
		runScript(() => raw, setAttribute)

		expect(setAttribute).not.toHaveBeenCalled()
	})

	it('leaves Erstbesuch when the stored visits are empty', () => {
		const raw = JSON.stringify({ version: VERSION, visits: {} })

		const setAttribute = vi.fn()
		runScript(() => raw, setAttribute)

		expect(setAttribute).not.toHaveBeenCalled()
	})

	it.each([
		['text', '"gestern"'],
		['null', 'null'],
		['too large for a number', '1e999'],
		['negative', '-1'],
		['in the future', String(Date.now() + 24 * 60 * 60 * 1000)],
	])('leaves Erstbesuch when the visit time is broken, matching readVisits (%s)', (_, time) => {
		const station = 'wissensstadt/rundgaenge/besuch-im-zentrum/am-zentrum'
		const raw = `{"version":${VERSION},"visits":{"${station}":${time}}}`

		const setAttribute = vi.fn()
		runScript(() => raw, setAttribute)

		expect(setAttribute).not.toHaveBeenCalled()
	})

	it.each(['null', '7', '[]', `{"version":${VERSION}}`, `{"version":${VERSION},"visits":null}`])(
		'leaves Erstbesuch, and never throws, for an entry of the wrong shape (%s)',
		(raw) => {
			const setAttribute = vi.fn()

			expect(() => runScript(() => raw, setAttribute)).not.toThrow()
			expect(setAttribute).not.toHaveBeenCalled()
		},
	)

	it('leaves Erstbesuch for unparsable JSON in storage', () => {
		const setAttribute = vi.fn()
		runScript(() => 'not json', setAttribute)

		expect(setAttribute).not.toHaveBeenCalled()
	})

	it('never throws, and leaves Erstbesuch, when storage is blocked', () => {
		const setAttribute = vi.fn()
		function getItem(): never {
			throw new Error('storage is blocked')
		}

		expect(() => runScript(getItem, setAttribute)).not.toThrow()
		expect(setAttribute).not.toHaveBeenCalled()
	})
})
