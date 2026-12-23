import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { buildContentGraph } from '@/lib/content'
import { createFakeStorage, isGelesen, recordVisit } from '@/lib/reading-state'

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

const { RundgangAktionenStatus } = await import('./rundgang-aktionen-status')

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
		location: { reload: vi.fn() },
	})
}

function render(storage: ReturnType<typeof createFakeStorage>) {
	stubWindow(storage)
	stateBox.initialized = false
	const props = { stationen, firstStation: first }
	RundgangAktionenStatus(props) // first render: Erstbesuch default, effect fires
	const result = RundgangAktionenStatus(props) // second render: sees the effect's own write
	if (!result) throw new Error('expected the "begonnen" Fragment')
	return result
}

describe('RundgangAktionenStatus', () => {
	beforeEach(() => {
		stateBox.initialized = false
		vi.useFakeTimers()
	})

	afterEach(() => {
		vi.useRealTimers()
	})

	it('links "Rundgang starten" to the first Station before any visit — the Erstbesuch default, no reset button', () => {
		stubWindow(createFakeStorage())
		stateBox.initialized = false

		const result = RundgangAktionenStatus({ stationen, firstStation: first })

		expect(result?.props.href).toBe(first.url)
		expect(result?.props.children[0]).toBe('Rundgang starten')
	})

	it('shows "Rundgang neu beginnen" once exactly one Station has been opened (Fortschritt still 0)', () => {
		const storage = createFakeStorage()
		recordVisit(storage, first.id)

		const result = render(storage)
		const [next, resetButton] = result.props.children

		expect(next.props.href).toBe(second.url)
		expect(resetButton.props.children).toBe('Rundgang neu beginnen')
	})

	it('shows "Fortsetzen bei Station n" and "Rundgang neu beginnen" once Fortschritt is above 0', () => {
		const storage = createFakeStorage()
		recordVisit(storage, first.id)
		vi.advanceTimersByTime(1000)
		recordVisit(storage, second.id)

		const result = render(storage)
		const [next, resetButton] = result.props.children

		expect(next.props.href).toBe(third.url)
		expect(resetButton.props.children).toBe('Rundgang neu beginnen')
	})

	it('omits "Fortsetzen bei Station n" once the Lesezeichen is already the route\'s own last Station', () => {
		const storage = createFakeStorage()
		recordVisit(storage, first.id)
		vi.advanceTimersByTime(1000)
		const [last] = [...stationen].slice(-1)
		if (!last) throw new Error('fixture missing a last Station')
		recordVisit(storage, last.id)

		const result = render(storage)
		const [next, resetButton] = result.props.children

		expect(next).toBeUndefined()
		expect(resetButton.props.children).toBe('Rundgang neu beginnen')
	})

	it('resets the Rundgang at once on click, with no confirmation dialog, and reloads the page', () => {
		const storage = createFakeStorage()
		recordVisit(storage, first.id)
		vi.advanceTimersByTime(1000)
		recordVisit(storage, second.id)

		const result = render(storage)
		const [, resetButton] = result.props.children

		resetButton.props.onClick()

		expect(isGelesen(storage, first.id)).toBe(false)
		expect(isGelesen(storage, second.id)).toBe(false)
		expect(window.location.reload).toHaveBeenCalledOnce()
	})
})
