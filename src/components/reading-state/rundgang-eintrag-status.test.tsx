import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it, vi } from 'vitest'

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

const { RundgangEintragStatus } = await import('./rundgang-eintrag-status')
const { RundgangBadgeStatus } = await import('./rundgang-badge-status')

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
	const props = { rundgang, stationen }
	RundgangEintragStatus(props) // first render: no Lesezeichen yet, effect fires
	return RundgangEintragStatus(props) // second render: sees the effect's own write
}

describe('RundgangEintragStatus', () => {
	it('passes the live Badge slot through unconditionally — RundgangBadgeStatus decides its own visibility', () => {
		stubWindow(createFakeStorage())
		stateBox.initialized = false

		const result = RundgangEintragStatus({ rundgang, stationen })

		expect(result.props.badge.type).toBe(RundgangBadgeStatus)
	})

	it('renders the Erstbesuch default — no aktion override, every Stopp "offen"', () => {
		stubWindow(createFakeStorage())
		stateBox.initialized = false

		const result = RundgangEintragStatus({ rundgang, stationen })

		expect(result.props.aktion).toBeUndefined()
		expect(result.props.stopStatuses).toBeUndefined()
	})

	it('swaps in "Fortsetzen bei Station n" once a Lesezeichen exists', () => {
		const storage = createFakeStorage()
		recordVisit(storage, first.id)

		const result = render(storage)

		expect(result.props.aktion.props.href).toBe(second.url)
	})

	it('marks the Lesezeichen\'s own Stopp "aktuell" and every other "offen"', () => {
		const storage = createFakeStorage()
		recordVisit(storage, first.id)

		const result = render(storage)

		expect(result.props.stopStatuses[first.id]).toBe('aktuell')
		expect(result.props.stopStatuses[second.id]).toBe('offen')
	})
})
