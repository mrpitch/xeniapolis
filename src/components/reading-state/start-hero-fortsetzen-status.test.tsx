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

const { StartHeroFortsetzenStatus } = await import('./start-hero-fortsetzen-status')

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
	return renderToStaticMarkup(
		<StartHeroFortsetzenStatus
			daten={daten}
			stadtplanAction={<span>Zum Stadtplan</span>}
			erstbesuchActions={<span>Rundgang starten</span>}
		/>,
	)
}

describe('StartHeroFortsetzenStatus', () => {
	beforeEach(() => {
		vi.useFakeTimers()
	})

	afterEach(() => {
		vi.useRealTimers()
		vi.unstubAllGlobals()
	})

	it('shows the Erstbesuch actions without a Lesezeichen', () => {
		const html = render(createFakeStorage())

		expect(html).toContain('Rundgang starten')
		expect(html).not.toContain('Fortsetzen')
		expect(html).not.toContain('Weitere Wege')
	})

	it('resumes the newest Lesezeichen, keeps "Zum Stadtplan" and offers no other Weg yet', () => {
		const storage = createFakeStorage()
		recordVisit(storage, stationA.id)

		const html = render(storage)

		expect(html).toContain('Fortsetzen')
		expect(html).toContain(`href="${stationB.url}"`)
		expect(html).toContain('Zum Stadtplan')
		expect(html).not.toContain('Rundgang starten')
		expect(html).not.toContain('Weitere Wege')
	})

	it('resumes the Lesezeichen opened last and counts the others under "Weitere Wege"', () => {
		const storage = createFakeStorage()
		recordVisit(storage, stationA.id)
		vi.advanceTimersByTime(1000)
		recordVisit(storage, kapitelEins.id)

		const html = render(storage)

		expect(html).toContain('Weiterlesen')
		expect(html).toContain(`href="${kapitelZwei.url}"`)
		expect(html).toContain('Weitere Wege')
		expect(html).toContain('aria-label="1 angefangen"')
	})
})
