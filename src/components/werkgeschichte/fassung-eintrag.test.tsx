import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import type { Fassung, Werk } from '@/lib/content'

import { FassungEintrag } from './fassung-eintrag'

const werk = { id: 'werk', title: 'Ein Werk', url: '/ein-werk' } as Werk

const current: Fassung = {
	werk,
	jahr: 2015,
	datum: '2015-09-05',
	titel: 'Titel der Fassung',
	text: 'Was sich geändert hat.',
	woerter: 94823,
	aktuell: true,
	anchor: 'ein-werk',
}
const earlier: Fassung = {
	...current,
	aktuell: false,
	anchor: undefined,
	gliederung: [
		{ titel: 'Prolog', unterpunkte: [] },
		{ titel: 'Kapitel', unterpunkte: ['Annäherung', 'Ausblick'] },
	],
}

function render(fassung: Fassung) {
	return renderToStaticMarkup(<FassungEintrag fassung={fassung} />)
}

describe('FassungEintrag', () => {
	it('names Werk, date, length, title and what changed', () => {
		const html = render(current)

		expect(html).toContain('>2015<')
		expect(html).toContain('>Ein Werk · 5. September 2015 · 94.823\u00a0Wörter<')
		expect(html).toContain('>Titel der Fassung<')
		expect(html).toContain('>Was sich geändert hat.<')
	})

	it('leaves out an unknown length and states the date no more precisely than known', () => {
		expect(render({ ...current, datum: '2015-09', woerter: undefined })).toContain(
			'>Ein Werk · September 2015<',
		)
	})

	it('marks the current Fassung, links its Werk and carries the anchor', () => {
		const html = render(current)

		expect(html).toMatch(/^<li [^>]*id="ein-werk"/)
		expect(html).toContain('Aktueller Stand')
		expect(html).toMatch(/href="\/ein-werk"[^>]*>Zum Werk Ein Werk</)
		expect(html).not.toContain('nicht veröffentlicht')
	})

	it('shows an earlier Fassung with its closed outline, the note, and no link', () => {
		const html = render(earlier)

		expect(html).toContain('Der Text dieser Fassung ist nicht veröffentlicht.')
		expect(html).toContain('Gliederung zeigen')
		expect(html).toContain('Annäherung')
		expect(html).not.toContain('Aktueller Stand')
		expect(html).not.toContain('<a ')

		const titleId = /<p id="([^"]+)"[^>]*>Titel der Fassung</.exec(html)?.[1]
		expect(html).toContain(`aria-describedby="${titleId}"`)
	})

	it('has neither note nor switch for an earlier Fassung without an outline', () => {
		const html = render({ ...earlier, gliederung: undefined })

		expect(html).not.toContain('nicht veröffentlicht')
		expect(html).not.toContain('<button')
	})
})
