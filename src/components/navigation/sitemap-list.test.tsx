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
		'lists the front page of the Wissensstadt first, and only once: %s',
		(fixture) => {
			currentGraph = buildContentGraph(path.join(fixturesDir, fixture))
			const hrefs = [...render().matchAll(/href="([^"]*)"/g)].map((match) => match[1])

			expect(hrefs.slice(0, 2)).toEqual(['/wissensstadt', '/wissensstadt/eine-seite'])
			expect(hrefs.filter((href) => href === '/wissensstadt')).toHaveLength(1)
		},
	)

	it('names the whole nav "Sitemap"', () => {
		const html = render()

		expect(html).toMatch(/<nav[^>]*aria-label="Sitemap"/)
	})

	it('has one column per Strang, headed by its tagline, then one for the shared pages', () => {
		currentGraph = buildContentGraph(path.join(fixturesDir, 'sitemap-list-with-root'))
		const columns = render()
			.split('data-slot="sitemap-column"')
			.slice(1)
			.map((column) => ({
				heading: /<h2[^>]*>([^<]*)</.exec(column)?.[1],
				hrefs: [...column.matchAll(/href="([^"]*)"/g)].map((match) => match[1]),
			}))

		expect(columns).toEqual([
			{
				heading: 'Test-Tagline',
				hrefs: ['/wissensstadt', '/wissensstadt/eine-seite', currentGraph.zentrum?.url],
			},
			{
				heading: 'Atelier-Tagline',
				hrefs: [
					'/atelier-fuer-innovationen',
					'/atelier-fuer-innovationen/ein-werk',
					'/atelier-fuer-innovationen/ein-werk/ein-teil',
				],
			},
			{ heading: 'Service', hrefs: ['/', '/impressum'] },
		])
	})

	it('has no column for a Strang without published pages', () => {
		expect(render()).not.toContain('Atelier-Tagline')
	})

	it('nests an entry’s own pages under it, as the Sitemap tree nests them', () => {
		const html = render()

		const stadtEntry = html.slice(html.indexOf('>Stadtplan<'))
		expect(stadtEntry).toContain('>Zentrum<')
		expect(stadtEntry).toContain('>Ein Viertel<')
	})

	it('lists the Startseite first, without nesting the other pages under it', () => {
		const html = render()

		expect(html.indexOf('href="/wissensstadt"')).toBeLessThan(html.indexOf('>Stadtplan<'))
		expect(html).toMatch(/href="\/wissensstadt"[^>]*>[^<]*<\/a><\/li>/)
		expect(html.match(/href="\/wissensstadt\/idee"/g)).toHaveLength(1)
	})

	it('lists a Kapitel, although the Leitthema has no Seite', () => {
		expect(render()).toContain('>Ein Kapitel<')
	})

	it('nests a deeper branch — a Kapitel’s own Abschnitt — under that Kapitel, not flattened into the column', () => {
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

	it('links every page once', () => {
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
