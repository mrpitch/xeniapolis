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

const { RundgangFortschrittHinweisStatus } = await import('./rundgang-fortschritt-hinweis-status')

const fixturesDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '__fixtures__')
const graph = buildContentGraph(path.join(fixturesDir, 'rundgang-station-valid'))
const rundgang = (() => {
	const item = graph.getRundgang('wissensstadt/rundgaenge/besuch-im-zentrum')
	if (!item) throw new Error('fixture missing wissensstadt/rundgaenge/besuch-im-zentrum')
	return item
})()
const stationen = graph.getStationenByRundgang(rundgang.id)
const [first, second] = stationen
if (!first || !second) throw new Error('fixture missing at least two Stationen')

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
	const props = { total: 4, stationen }
	RundgangFortschrittHinweisStatus(props) // first render: undefined, effect fires
	return RundgangFortschrittHinweisStatus(props) // second render: sees the effect's own write
}

describe('RundgangFortschrittHinweisStatus', () => {
	beforeEach(() => {
		stateBox.initialized = false
		vi.useFakeTimers()
	})

	afterEach(() => {
		vi.useRealTimers()
	})

	it('renders nothing before any Station has been opened — the Erstbesuch default', () => {
		stubWindow(createFakeStorage())
		stateBox.initialized = false

		const firstRender = RundgangFortschrittHinweisStatus({ total: 4, stationen })

		expect(firstRender).toBeNull()
	})

	it('fills the Fortschritt bar to the gelesen count, current Lesezeichen excluded, and names it in the caption', () => {
		const storage = createFakeStorage()
		recordVisit(storage, first.id)
		vi.advanceTimersByTime(1000)
		recordVisit(storage, second.id)

		const result = render(storage)

		expect(result).not.toBeNull()
		const [fortschritt, caption] = result?.props.children
		expect(fortschritt.props.current).toBe(1)
		expect(caption.props.children).toBe(`Zuletzt bei Station ${second.number} · ${second.title}`)
	})
})
