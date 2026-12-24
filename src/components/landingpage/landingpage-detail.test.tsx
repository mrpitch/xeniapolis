import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { ContentGraph, Seite } from '@/lib/content'

const WISSENSSTADT = { strang: 'wissensstadt', url: '/stadt-url', label: 'Die Stadt' } as const
const ATELIER = {
	strang: 'atelier-fuer-innovationen',
	url: '/atelier-url',
	label: 'Das Atelier',
} as const

let straenge: ReturnType<ContentGraph['getHeader']>['straenge']

vi.mock('@/lib/content', async (importOriginal) => ({
	...(await importOriginal<typeof import('@/lib/content')>()),
	contentGraph: () => ({ getHeader: () => ({ straenge }) }),
}))

const { LandingpageDetail } = await import('./landingpage-detail')

const seite: Seite = {
	id: '',
	title: 'Testname',
	description: 'Eine Beschreibung.',
	intro: 'Eine Einleitung.',
	strangTexte: {
		wissensstadt: { text: 'Ein Satz zur Stadt.', link: 'Zur Stadt' },
		'atelier-fuer-innovationen': { text: 'Ein Satz zum Atelier.', link: 'Zum Atelier' },
	},
	url: '/',
	body: '',
	draft: false,
}

beforeEach(() => {
	straenge = [WISSENSSTADT, ATELIER]
})

describe('LandingpageDetail', () => {
	it('opens with the title and the introduction', () => {
		const html = renderToStaticMarkup(<LandingpageDetail seite={seite} />)

		expect(html).toMatch(/<h1[^>]*>Testname<\/h1>/)
		expect(html).toContain('>Eine Einleitung.</p>')
	})

	it('shows each Strang with its drawing, sentence and an equal link', () => {
		const html = renderToStaticMarkup(<LandingpageDetail seite={seite} />)
		const [, stadt, atelier] = html.split('data-slot="strang-teaser"')

		expect(stadt).toContain('data-slot="illustration-zentrum"')
		expect(stadt).toMatch(/<h2[^>]*>Die Stadt<\/h2>/)
		expect(stadt).toContain('>Ein Satz zur Stadt.</p>')
		expect(stadt).toMatch(/<a[^>]*href="\/stadt-url"[^>]*>Zur Stadt</)
		expect(atelier).toContain('data-slot="illustration-vier-werke"')
		expect(atelier).toMatch(/<h2[^>]*>Das Atelier<\/h2>/)
		expect(atelier).toContain('>Ein Satz zum Atelier.</p>')
		expect(atelier).toMatch(/<a[^>]*href="\/atelier-url"[^>]*>Zum Atelier</)

		const linkClasses = [...html.matchAll(/<a[^>]*class="([^"]*)"/g)].map((match) => match[1])
		expect(new Set(linkClasses).size).toBe(1)
		expect(html).toContain('data-slot="panorama-weg"')
	})

	it('shows one Strang alone, without the path to the other', () => {
		straenge = [WISSENSSTADT]
		const html = renderToStaticMarkup(<LandingpageDetail seite={seite} />)

		expect(html).toContain('href="/stadt-url"')
		expect(html).not.toContain('Atelier')
		expect(html).not.toContain('illustration-vier-werke')
		expect(html).not.toContain('data-slot="panorama-weg"')
	})
})
