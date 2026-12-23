import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { buildContentGraph } from '@/lib/content'
import { createFakeStorage, recordVisit } from '@/lib/reading-state'

// See fortschritt-status.test.tsx for why useEffect/useState are mocked this
// way: a second call to the same component function sees what the first
// call's effect wrote, the same value React's own next render would.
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

const { GangartKarteSchauenStatus } = await import('./gangart-karte-schauen-status')

const fixturesDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '__fixtures__')
const graph = buildContentGraph(path.join(fixturesDir, 'gangart-valid'))
const rundgang = (() => {
	const item = graph.getRundgang('wissensstadt/rundgaenge/rundgang-a')
	if (!item) throw new Error('fixture missing wissensstadt/rundgaenge/rundgang-a')
	return item
})()
const stationen = graph.getStationenByRundgang(rundgang.id)
const [stationNull, eins, zwei] = stationen
if (!stationNull || !eins || !zwei) throw new Error('fixture missing at least three Stationen')

function stubWindow(storage: ReturnType<typeof createFakeStorage>) {
	vi.stubGlobal('window', {
		localStorage: storage,
		addEventListener: () => {},
		removeEventListener: () => {},
	})
}

function render(storage: ReturnType<typeof createFakeStorage>) {
	stubWindow(storage)
	stateBox.initialized = false
	GangartKarteSchauenStatus({ stationen }) // first render: undefined, effect fires
	return GangartKarteSchauenStatus({ stationen }) // second render: sees the effect's own write
}

describe('GangartKarteSchauenStatus', () => {
	beforeEach(() => {
		stateBox.initialized = false
		vi.useFakeTimers()
	})

	afterEach(() => {
		vi.useRealTimers()
	})

	it('renders nothing before any Station has been opened — the Erstbesuch default', () => {
		const result = render(createFakeStorage())

		expect(result).toBeNull()
	})

	it('names the Lesezeichen alone when nothing else has been gesehen yet', () => {
		const storage = createFakeStorage()
		recordVisit(storage, stationNull.id)

		const result = render(storage)

		expect(result).not.toBeNull()
		const [fortschritt, caption] = result?.props.children
		expect(fortschritt.props.current).toBe(0)
		expect(caption.props.children).toBe(`Ihr Lesezeichen: Station ${stationNull.number}`)
	})

	it('fills the Fortschritt bar and names the gesehen range once more than the Lesezeichen is gesehen', () => {
		const storage = createFakeStorage()
		recordVisit(storage, stationNull.id)
		vi.advanceTimersByTime(1000)
		recordVisit(storage, eins.id)
		vi.advanceTimersByTime(1000)
		recordVisit(storage, zwei.id)

		const result = render(storage)

		expect(result).not.toBeNull()
		const [fortschritt, caption] = result?.props.children
		expect(fortschritt.props.total).toBe(stationNull.lastNumber)
		expect(fortschritt.props.current).toBe(2)
		expect(caption.props.children).toBe(
			`Stationen ${stationNull.number}–${eins.number} gesehen · Ihr Lesezeichen: Station ${zwei.number}`,
		)
	})
})
