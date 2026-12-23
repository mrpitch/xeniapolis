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

const { StationenListeStatus } = await import('./stationen-liste-status')

const fixturesDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '__fixtures__')
const graph = buildContentGraph(path.join(fixturesDir, 'rundgang-station-valid'))
const rundgang = (() => {
	const item = graph.getRundgang('wissensstadt/rundgaenge/besuch-im-zentrum')
	if (!item) throw new Error('fixture missing wissensstadt/rundgaenge/besuch-im-zentrum')
	return item
})()
const stationen = graph.getStationenByRundgang(rundgang.id)
const [first, second, third] = stationen
if (!first || !second || !third) throw new Error('fixture missing at least three Stationen')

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
	const props = { rundgang, stationen }
	StationenListeStatus(props) // first render: status still undefined, effect fires
	return StationenListeStatus(props) // second render: sees the effect's own write
}

describe('StationenListeStatus', () => {
	beforeEach(() => {
		stateBox.initialized = false
		vi.useFakeTimers()
	})

	afterEach(() => {
		vi.useRealTimers()
	})

	it('passes StationenListe no status before the effect runs — the Erstbesuch default', () => {
		stubWindow(createFakeStorage())
		stateBox.initialized = false

		const firstRender = StationenListeStatus({ rundgang, stationen })

		expect(firstRender.props.status).toBeUndefined()
	})

	it('marks the Lesezeichen "zuletzt", the Station right after it "weiter", and an earlier gelesen Station "besucht"', () => {
		const storage = createFakeStorage()
		recordVisit(storage, first.id)
		vi.advanceTimersByTime(1000)
		recordVisit(storage, second.id)

		const result = render(storage)

		expect(result.props.status[first.id]).toBe('besucht')
		expect(result.props.status[second.id]).toBe('zuletzt')
		expect(result.props.status[third.id]).toBe('weiter')
	})

	it('omits a Station from status once it is neither gelesen, the Lesezeichen, nor right after it', () => {
		const storage = createFakeStorage()
		recordVisit(storage, first.id)

		const result = render(storage)

		expect(result.props.status[first.id]).toBe('zuletzt')
		expect(result.props.status[second.id]).toBe('weiter')
		expect(result.props.status[third.id]).toBeUndefined()
	})
})
