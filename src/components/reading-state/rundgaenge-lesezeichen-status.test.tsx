import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { renderToStaticMarkup } from 'react-dom/server'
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

const { RundgaengeLesezeichenStatus } = await import('./rundgaenge-lesezeichen-status')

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

const kontexte = graph.getViertel('wissensstadt/stadt/kontexte')
if (!kontexte) throw new Error('fixture missing wissensstadt/stadt/kontexte')
if (!graph.zentrum) throw new Error('fixture missing wissensstadt/stadt/zentrum')
const zentrumOrt = graph.zentrum

const ortTitelByStationId = Object.fromEntries(
	rundgaenge.flatMap(({ stationen }) =>
		stationen.flatMap((station) => {
			if (station.ortId === kontexte.id) return [[station.id, kontexte.title]]
			if (station.ortId === zentrumOrt.id) return [[station.id, zentrumOrt.title]]
			return []
		}),
	),
)

const [ersteEins, ersteZwei] = erste.stationen
const [zentrumA, zentrumB] = zentrum.stationen
if (!ersteEins || !ersteZwei)
	throw new Error('fixture missing at least two Stationen in erste-annaeherung')
if (!zentrumA || !zentrumB)
	throw new Error('fixture missing at least two Stationen in besuch-im-zentrum')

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
	const props = { rundgaenge, ortTitelByStationId }
	RundgaengeLesezeichenStatus(props) // first render: no Lesezeichen yet, effect fires
	const result = RundgaengeLesezeichenStatus(props) // second render: sees the effect's own write
	return result ? renderToStaticMarkup(result) : null
}

describe('RundgaengeLesezeichenStatus', () => {
	beforeEach(() => {
		stateBox.initialized = false
		vi.useFakeTimers()
	})

	afterEach(() => {
		vi.useRealTimers()
	})

	it('renders nothing before any Rundgang has a Lesezeichen — the Erstbesuch default', () => {
		stubWindow(createFakeStorage())
		stateBox.initialized = false

		const firstRender = RundgaengeLesezeichenStatus({ rundgaenge, ortTitelByStationId })

		expect(firstRender).toBeNull()
	})

	it('shows the Station most recently visited across every Rundgang, not an earlier one in another', () => {
		const storage = createFakeStorage()
		recordVisit(storage, ersteEins.id)
		vi.advanceTimersByTime(1000)
		recordVisit(storage, zentrumA.id)

		const html = render(storage)

		expect(html).toContain('Besuch im Zentrum')
		expect(html).not.toContain('Erste Annäherung')
	})

	it("includes the Lesezeichen Station's own Ort title when it has one", () => {
		const storage = createFakeStorage()
		recordVisit(storage, ersteEins.id)

		const html = render(storage)

		expect(html).toContain(
			`Station ${ersteEins.number} von ${erste.stationen[0]?.lastNumber} · ${kontexte.title}`,
		)
	})

	it('omits the Ort fragment when the Lesezeichen Station stands at none', () => {
		const storage = createFakeStorage()
		recordVisit(storage, zentrumB.id)

		const html = render(storage)

		expect(html).toContain(`Station ${zentrumB.number} von ${zentrum.stationen[0]?.lastNumber}`)
		expect(html).not.toContain(kontexte.title)
		expect(html).not.toContain(zentrumOrt.title)
	})

	it('links "Fortsetzen" to the next unread Station, not the Lesezeichen itself', () => {
		const storage = createFakeStorage()
		recordVisit(storage, ersteEins.id)

		const html = render(storage)

		expect(html).toContain(`href="${ersteZwei.url}"`)
	})

	it("falls back to the Lesezeichen's own Station once its Rundgang is already fully gelesen", () => {
		const storage = createFakeStorage()
		recordVisit(storage, zentrumA.id)
		vi.advanceTimersByTime(1000)
		recordVisit(storage, zentrumB.id)

		const html = render(storage)

		expect(html).toContain(`href="${zentrumB.url}"`)
	})

	it('shows how long ago the Lesezeichen was set', () => {
		vi.setSystemTime(new Date('2026-11-29T12:00:00Z'))
		const storage = createFakeStorage()
		recordVisit(storage, ersteEins.id)
		vi.setSystemTime(new Date('2026-12-02T12:00:00Z'))

		const html = render(storage)

		expect(html).toContain('vor 3 Tagen')
	})
})
