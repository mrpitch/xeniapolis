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

const { GangartBoxLesezeichenStatus } = await import('./gangart-box-lesezeichen-status')

const fixturesDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '__fixtures__')
const graph = buildContentGraph(path.join(fixturesDir, 'gangart-valid'))
const rundgang = (() => {
	const item = graph.getRundgang('wissensstadt/rundgaenge/rundgang-a')
	if (!item) throw new Error('fixture missing wissensstadt/rundgaenge/rundgang-a')
	return item
})()
const stationen = graph.getStationenByRundgang(rundgang.id)
const [, eins] = stationen
if (!eins) throw new Error('fixture missing a second Station')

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
	GangartBoxLesezeichenStatus({ stationen }) // first render: undefined, effect fires
	return GangartBoxLesezeichenStatus({ stationen }) // second render: sees the effect's own write
}

describe('GangartBoxLesezeichenStatus', () => {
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

	it('names the most recently opened Station once the Rundgang has a Lesezeichen', () => {
		const storage = createFakeStorage()
		recordVisit(storage, eins.id)

		const result = render(storage)

		expect(result?.props.children).toBe(`Ihr Lesezeichen im Rundgang: Station ${eins.number}.`)
	})
})
