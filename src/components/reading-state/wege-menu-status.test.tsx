import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { buildContentGraph } from '@/lib/content'
import { createFakeStorage, recordVisit } from '@/lib/reading-state'

// The hook reads window.localStorage after mount; here it runs at once.
vi.mock('@/lib/hooks/use-storage-sync', () => ({
	useStorageSync: (compute: () => unknown) => compute(),
}))

const { WegeMenuStatus } = await import('./wege-menu-status')

// Real Illustration registry IDs, not placeholders: a Lesezeichen renders an
// `Illustration`, a fixed map keyed by the real places' folder names.
const fixturesDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '__fixtures__')
const graph = buildContentGraph(path.join(fixturesDir, 'start-wiederkehr-valid'))

const rundgang = graph.getRundgang('wissensstadt/rundgaenge/besuch-im-zentrum')
if (!rundgang) throw new Error('fixture missing wissensstadt/rundgaenge/besuch-im-zentrum')
const stationen = graph.getStationenByRundgang(rundgang.id)
const [stationA, stationB, stationC] = stationen
if (!stationA || !stationB || !stationC) throw new Error('fixture missing Stationen')

const { kapitel, leitthema } = graph
const [kapitelEins, kapitelZwei] = kapitel
if (!kapitelEins || !kapitelZwei) throw new Error('fixture missing Kapitel')
if (!leitthema) throw new Error('fixture missing a Leitthema')

const daten = {
	rundgaenge: [{ rundgang, stationen }],
	ortTitelByStationId: {} as Record<string, string>,
	kapitel,
	leitthema,
}

function render(storage: ReturnType<typeof createFakeStorage>) {
	vi.stubGlobal('window', { localStorage: storage })
	return renderToStaticMarkup(<WegeMenuStatus daten={daten} />)
}

describe('WegeMenuStatus', () => {
	beforeEach(() => {
		vi.useFakeTimers()
	})

	afterEach(() => {
		vi.useRealTimers()
		vi.unstubAllGlobals()
	})

	it('renders nothing without a Lesezeichen', () => {
		expect(render(createFakeStorage())).toBe('')
	})

	it('renders "Ihre Wege" with the number of started Wege', () => {
		const storage = createFakeStorage()
		recordVisit(storage, stationA.id)
		recordVisit(storage, kapitelEins.id)

		const html = render(storage)

		expect(html).toContain('Ihre Wege')
		expect(html).toContain('aria-label="2 angefangen"')
	})
})
