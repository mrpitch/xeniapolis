import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { beforeEach, describe, expect, it, vi } from 'vitest'

import { buildContentGraph } from '@/lib/content'
import { createFakeStorage, recordVisit } from '@/lib/reading-state'

// useEffect runs synchronously under this mock (no DOM, no commit phase;
// testing-conventions.md's own precedent, visit-recorder.test.tsx). useState
// is a module-level box instead of a real hook, reset before each test, so a
// *second* call to the same component function sees what the first call's
// effect wrote — the same value React's own next render (after the state
// commit) would read, without mounting.
const stateBox = vi.hoisted(() => ({ value: undefined as unknown, initialized: false }))
vi.mock('react', async (importOriginal) => ({
	...(await importOriginal<typeof import('react')>()),
	useEffect: (effect: () => void) => effect(),
	useState: (initial: unknown) => {
		if (!stateBox.initialized) {
			stateBox.value = typeof initial === 'function' ? (initial as () => unknown)() : initial
			stateBox.initialized = true
		}
		return [
			stateBox.value,
			(next: unknown) => {
				stateBox.value =
					typeof next === 'function' ? (next as (prev: unknown) => unknown)(stateBox.value) : next
			},
		]
	},
}))

const { FortschrittStatus } = await import('./fortschritt-status')

const fixturesDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '__fixtures__')
const graph = buildContentGraph(path.join(fixturesDir, 'rundgang-station-valid'))
const rundgang = graph.getRundgang('wissensstadt/rundgaenge/besuch-im-zentrum')
if (!rundgang) throw new Error('fixture missing wissensstadt/rundgaenge/besuch-im-zentrum')
const stationen = graph.getStationenByRundgang(rundgang.id)
const current = (() => {
	const station = stationen.find((item) => item.title === 'Im ersten Viertel')
	if (!station) throw new Error('fixture missing Station "Im ersten Viertel"')
	return station
})()

function render(storage: ReturnType<typeof createFakeStorage>) {
	vi.stubGlobal('window', {
		localStorage: storage,
		addEventListener: () => {},
		removeEventListener: () => {},
	})
	stateBox.initialized = false
	FortschrittStatus({ total: 4, stationen, current }) // first render: Erstbesuch default (0), effect fires
	return FortschrittStatus({ total: 4, stationen, current }) // second render: sees the effect's own write
}

describe('FortschrittStatus', () => {
	beforeEach(() => {
		stateBox.initialized = false
	})

	it('fills to the Erstbesuch default (0) with no stored visits', () => {
		const result = render(createFakeStorage())

		expect(result.props.current).toBe(0)
	})

	it('fills to the real gelesen count from stored visits, current Station excluded', () => {
		const storage = createFakeStorage()
		for (const station of stationen) {
			if (station.id !== current.id) recordVisit(storage, station.id)
		}
		// Also visited by this page's own VisitRecorder — excluded all the same.
		recordVisit(storage, current.id)

		const result = render(storage)

		expect(result.props.current).toBe(stationen.length - 1)
	})

	it('fills to a partial count when only some Stationen are gelesen, regardless of their position', () => {
		const storage = createFakeStorage()
		const [, , last] = stationen
		if (!last) throw new Error('fixture missing a third Station')
		recordVisit(storage, last.id)

		const result = render(storage)

		expect(result.props.current).toBe(1)
	})
})
