import { afterEach, describe, expect, it, vi } from 'vitest'

import { firstPaintScript } from './first-paint'
import { STORAGE_KEY, VERSION } from './store'
import { recordVisit } from './visits'

const AREAS = { rundgaenge: 'rundgaenge', leitthema: 'leitthema' }

// The script ships as literal text, so these run it the same way the
// browser does: as a standalone function body against stubbed globals.
function runScript(
	getItem: (key: string) => string | null,
	setAttribute: (name: string, value: string) => void,
	areas = AREAS,
) {
	vi.stubGlobal('localStorage', { getItem })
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

	it('leaves Erstbesuch when no visit time is a finite number, matching readVisits', () => {
		const raw = JSON.stringify({
			version: VERSION,
			visits: {
				'wissensstadt/stadt/annaeherung': 'not a time',
				'wissensstadt/stadt/kontexte': Infinity,
			},
		})

		const setAttribute = vi.fn()
		runScript(() => raw, setAttribute)

		expect(setAttribute).not.toHaveBeenCalled()
	})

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
