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

const { WegLeisteStatus } = await import('./weg-leiste-status')

const fixturesDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '__fixtures__')
const graph = buildContentGraph(path.join(fixturesDir, 'rundgang-station-valid'))
const rundgang = (() => {
	const item = graph.getRundgang('wissensstadt/rundgaenge/besuch-im-zentrum')
	if (!item) throw new Error('fixture missing wissensstadt/rundgaenge/besuch-im-zentrum')
	return item
})()
const stationen = graph.getStationenByRundgang(rundgang.id)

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
	WegLeisteStatus(props) // first render: statuses still undefined, effect fires
	return WegLeisteStatus(props) // second render: sees the effect's own write
}

describe('WegLeisteStatus', () => {
	beforeEach(() => {
		stateBox.initialized = false
	})

	it('passes WegLeiste no statuses before the effect runs — the Erstbesuch default', () => {
		stubWindow(createFakeStorage())
		stateBox.initialized = false

		const firstRender = WegLeisteStatus({ rundgang, stationen })

		expect(firstRender.props.statuses).toBeUndefined()
	})

	it('marks a Station gelesen from its own stored visit, never aktuell (a Rundgang-Übersicht has no current position)', () => {
		const storage = createFakeStorage()
		const [, , third] = stationen
		if (!third) throw new Error('fixture missing a third Station')
		recordVisit(storage, third.id)

		const result = render(storage)

		expect(result.props.statuses[third.id]).toBe('gelesen')
		expect(Object.values(result.props.statuses)).not.toContain('aktuell')
	})

	it('marks every Station offen with no stored visits', () => {
		const result = render(createFakeStorage())

		for (const station of stationen) {
			expect(result.props.statuses[station.id]).toBe('offen')
		}
	})

	it('passes WegLeiste no Hinweis before the effect runs — the Erstbesuch default', () => {
		stubWindow(createFakeStorage())
		stateBox.initialized = false

		const firstRender = WegLeisteStatus({ rundgang, stationen })

		expect(firstRender.props.hinweis).toBeUndefined()
	})

	it('shows "Weiter bei Station n" for the Station right after the Lesezeichen', () => {
		const storage = createFakeStorage()
		const [first, second] = stationen
		if (!first || !second) throw new Error('fixture missing at least two Stationen')
		recordVisit(storage, first.id)

		const result = render(storage)

		expect(result.props.hinweis).toBe(`Weiter bei Station ${second.number}`)
	})

	it("omits the Hinweis once the Lesezeichen is already the route's own last Station", () => {
		const storage = createFakeStorage()
		const [last] = [...stationen].slice(-1)
		if (!last) throw new Error('fixture missing a last Station')
		recordVisit(storage, last.id)

		const result = render(storage)

		expect(result.props.hinweis).toBeUndefined()
	})
})
