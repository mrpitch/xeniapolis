import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { buildContentGraph } from '@/lib/content'

const fixturesDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '__fixtures__')

const graph = buildContentGraph(path.join(fixturesDir, 'sitemap-list-valid'))
let currentGraph = graph

vi.mock('@/lib/content', async (importOriginal) => ({
	...(await importOriginal<typeof import('@/lib/content')>()),
	contentGraph: () => currentGraph,
}))

const { SitemapList } = await import('./sitemap-list')

function render() {
	return renderToStaticMarkup(<SitemapList />)
}

describe('SitemapList', () => {
	afterEach(() => {
		currentGraph = graph
	})

	it.each(['sitemap-list-with-root', 'sitemap-list-without-root'])(
		'lists the front page of the Wissensstadt first and no other front page: %s',
		(fixture) => {
			currentGraph = buildContentGraph(path.join(fixturesDir, fixture))
			const hrefs = [...render().matchAll(/href="([^"]*)"/g)].map((match) => match[1])

			expect(hrefs).toEqual(['/wissensstadt', '/wissensstadt/eine-seite', '/impressum'])
		},
	)

	it('names the whole nav "Sitemap"', () => {
		const html = render()

		expect(html).toMatch(/<nav[^>]*aria-label="Sitemap"/)
	})

	it('lays out one column per `sitemap` Menu group, headed by the group label in menu order', () => {
		const html = render()

		const headings = (html.match(/<h2[^>]*>[\s\S]*?<\/h2>/g) ?? []).map((heading) =>
			heading.replace(/<[^>]*>/g, ''),
		)
		expect(headings).toEqual(['Entdecken', 'Projekt'])
	})

	it('nests an entry’s own pages under it, as the Sitemap tree nests them', () => {
		const html = render()

		const stadtEntry = html.slice(html.indexOf('>Stadtplan<'))
		expect(stadtEntry).toContain('>Zentrum<')
		expect(stadtEntry).toContain('>Ein Viertel<')
	})

	it('lists the Startseite first in the first column, without its children', () => {
		const html = render()
		const entdecken = html.slice(html.indexOf('>Entdecken<'), html.indexOf('>Projekt<'))

		expect(entdecken.indexOf('href="/wissensstadt"')).toBeGreaterThan(-1)
		expect(entdecken.indexOf('href="/wissensstadt"')).toBeLessThan(entdecken.indexOf('>Stadtplan<'))
		expect(html.match(/href="\/wissensstadt\/idee"/g)).toHaveLength(1)
	})

	it('places a Kapitel by its own Menu entry, since the Leitthema has no Seite', () => {
		const html = render()
		const entdecken = html.slice(html.indexOf('>Entdecken<'), html.indexOf('>Projekt<'))

		expect(entdecken).toContain('>Ein Kapitel<')
	})

	it('nests a deeper branch — a Kapitel’s own Abschnitt — under that Kapitel, not flattened into its column', () => {
		const html = render()

		const kapitelIndex = html.indexOf('>Ein Kapitel<')
		const abschnittIndex = html.indexOf('>Ein Abschnitt<')
		expect(kapitelIndex).toBeGreaterThan(-1)
		expect(abschnittIndex).toBeGreaterThan(kapitelIndex)

		// The Abschnitt sits in its own nested <ul>, inside the Kapitel's <li>.
		const kapitelLi = html.slice(kapitelIndex, abschnittIndex + '>Ein Abschnitt<'.length)
		expect(kapitelLi).toMatch(/<ul[^>]*>[^<]*<li[^>]*><a[^>]*>Ein Abschnitt</)
	})

	it('lists pages as a bulleted list, without their paths', () => {
		const html = render()

		expect(html).toContain('list-disc')
		expect(html).not.toContain(' — /')
	})

	it('links every Menu-listed page once', () => {
		const html = render()
		const kapitel = graph.getKapitel('wissensstadt/leitthema/ein-kapitel')
		const abschnitt = graph.getAbschnitt('wissensstadt/leitthema/ein-kapitel/ein-abschnitt')
		if (!kapitel || !abschnitt) throw new Error('fixture missing an expected document')

		expect(html.match(/href="\/wissensstadt\/idee"/g)).toHaveLength(1)
		expect(html).toContain('href="/wissensstadt/stadt/zentrum"')
		expect(html).toContain('href="/wissensstadt/stadt/ein-viertel"')
		expect(html).toContain(`href="${kapitel.url}"`)
		expect(html).toContain(`href="${abschnitt.url}"`)
	})
})
