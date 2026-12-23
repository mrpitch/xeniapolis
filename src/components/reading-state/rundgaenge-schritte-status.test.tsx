import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { renderToStaticMarkup } from 'react-dom/server'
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

const { RundgaengeSchritteStatus } = await import('./rundgaenge-schritte-status')

const fixturesDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '__fixtures__')
const graph = buildContentGraph(path.join(fixturesDir, 'rundgaenge-valid'))

function rundgangMitStationen(id: string) {
	const rundgang = graph.getRundgang(id)
	if (!rundgang) throw new Error(`fixture missing ${id}`)
	return { rundgang, stationen: graph.getStationenByRundgang(rundgang.id) }
}

const erste = rundgangMitStationen('wissensstadt/rundgaenge/erste-annaeherung')
const zentrum = rundgangMitStationen('wissensstadt/rundgaenge/besuch-im-zentrum')
const rundgaenge = [erste, zentrum]
const [ersteEins] = erste.stationen
if (!ersteEins) throw new Error('fixture missing a Station in erste-annaeherung')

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
	const props = { rundgaenge }
	RundgaengeSchritteStatus(props) // first render: not begonnen yet, effect fires
	return renderToStaticMarkup(RundgaengeSchritteStatus(props)) // second render: sees the effect's own write
}

describe('RundgaengeSchritteStatus', () => {
	it('shows "In drei Schritten" and three steps before any Rundgang has a Lesezeichen — the Erstbesuch default', () => {
		stubWindow(createFakeStorage())
		stateBox.initialized = false

		const html = renderToStaticMarkup(RundgaengeSchritteStatus({ rundgaenge }))

		expect(html).toContain('In drei Schritten')
		expect(html).not.toContain('In vier Schritten')
		expect(html).not.toContain('Später fortsetzen')
	})

	it('shows "In vier Schritten" and the fourth step once any Rundgang has a Lesezeichen', () => {
		const storage = createFakeStorage()
		recordVisit(storage, ersteEins.id)

		const html = render(storage)

		expect(html).toContain('In vier Schritten')
		expect(html).toContain('04 · Später fortsetzen')
		expect(html).toContain('Ihr Fortschritt bleibt gespeichert')
	})

	it('lays the fourth step out in a four-column grid, not three', () => {
		const storage = createFakeStorage()
		recordVisit(storage, ersteEins.id)

		const html = render(storage)

		expect(html).toMatch(/class="[^"]*\bmd:grid-cols-4\b/)
	})
})
