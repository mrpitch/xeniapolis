import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { beforeEach, describe, expect, it, vi } from 'vitest'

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

const { StationsnavigationStatus } = await import('./stationsnavigation-status')

const fixturesDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '__fixtures__')
const graph = buildContentGraph(path.join(fixturesDir, 'rundgang-station-valid'))
const rundgang = (() => {
	const item = graph.getRundgang('wissensstadt/rundgaenge/besuch-im-zentrum')
	if (!item) throw new Error('fixture missing wissensstadt/rundgaenge/besuch-im-zentrum')
	return item
})()
const stationen = graph.getStationenByRundgang(rundgang.id)
const current = (() => {
	const station = stationen.find((item) => item.title === 'Im ersten Viertel')
	if (!station) throw new Error('fixture missing Station "Im ersten Viertel"')
	return station
})()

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
	const props = { rundgang, stationen, current }
	StationsnavigationStatus(props) // first render: statuses still undefined, effect fires
	return StationsnavigationStatus(props) // second render: sees the effect's own write
}

describe('StationsnavigationStatus', () => {
	beforeEach(() => {
		stateBox.initialized = false
	})

	it('passes Stationsnavigation no statuses before the effect runs — the Erstbesuch default', () => {
		stubWindow(createFakeStorage())
		stateBox.initialized = false

		const firstRender = StationsnavigationStatus({ rundgang, stationen, current })

		expect(firstRender.props.statuses).toBeUndefined()
	})

	it('marks a Station gelesen from its own stored visit, not its position in the route', () => {
		const storage = createFakeStorage()
		const [, , third] = stationen
		if (!third) throw new Error('fixture missing a third Station')
		recordVisit(storage, third.id)

		const result = render(storage)

		expect(result.props.statuses[third.id]).toBe('gelesen')
		expect(result.props.statuses[current.id]).toBe('aktuell')
	})

	it('marks every other Station offen with no stored visit', () => {
		const result = render(createFakeStorage())

		for (const station of stationen) {
			if (station.id === current.id) continue
			expect(result.props.statuses[station.id]).toBe('offen')
		}
	})
})
