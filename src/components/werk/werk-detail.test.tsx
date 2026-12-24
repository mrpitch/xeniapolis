import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

import { buildContentGraph } from '@/lib/content'

const fixturesDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '__fixtures__')
const fixtureGraph = buildContentGraph(path.join(fixturesDir, 'werk-detail-valid'))
// The real getBody imports MDX from src/content, which a fixture directory isn't part of.
const graph = { ...fixtureGraph, getBody: async () => () => null } as typeof fixtureGraph

vi.mock('@/lib/content', async (importOriginal) => ({
	...(await importOriginal<typeof import('@/lib/content')>()),
	contentGraph: () => graph,
}))

const { WerkDetail } = await import('./werk-detail')

async function render(slug: string) {
	const werk = graph.getWerk(`atelier-fuer-innovationen/${slug}`)
	if (!werk) throw new Error(`fixture missing the Werk ${slug}`)
	return renderToStaticMarkup(await WerkDetail({ werk }))
}

function sections(html: string) {
	return html.split('data-slot="werk-inhalt"').slice(1)
}

describe('WerkDetail', () => {
	it('shows title, subtitle, author, years, Stand and length', async () => {
		const html = await render('ein-werk')

		expect(html).toContain('Werk · Prolog und 2\u00a0Teile')
		expect(html).toContain('>Ein Werk</h1>')
		expect(html).toContain('>Ein Untertitel</p>')
		expect(html).toContain('>Eine Testperson</p>')
		expect(html).toContain('>Entstanden 1990 bis 1991</p>')
		expect(html).toContain(
			'>Stand:\u00a03. Januar 1991 · Prolog, 2\u00a0Teile, 2\u00a0Anhänge · 12\u00a0Wörter</p>',
		)
	})

	it('starts at the first Teil, here the Prolog', async () => {
		expect(await render('ein-werk')).toMatch(
			/href="\/atelier-fuer-innovationen\/ein-werk\/prolog"[^>]*>Mit dem Prolog beginnen/,
		)
	})

	it('lists Prolog and Teile, and every Anhang in a list of its own', async () => {
		const [inhalt, anhang, ...rest] = sections(await render('ein-werk'))

		expect(rest).toEqual([])
		expect(inhalt).toContain('>Inhalt</h2>')
		expect(inhalt.match(/data-slot="teil-zeile"/g)).toHaveLength(3)
		expect(inhalt).not.toContain('Notizen')
		expect(anhang).toContain('>Anhang</h2>')
		expect(anhang).toContain('Bruchstück')
		expect(anhang).toContain('>Nicht eingearbeitet</p>')
	})

	it('lists the chapters of a single Teil directly, subchapters shown, with the button "Lesen"', async () => {
		const html = await render('kurzes-werk')
		const teil = '/atelier-fuer-innovationen/kurzes-werk/der-text'

		expect(html).toContain('Werk · 1\u00a0Teil')
		expect(html).toContain('>Stand:\u00a0April 1998 · 4\u00a0Wörter</p>')
		expect(html).toMatch(new RegExp(`href="${teil}"[^>]*>Lesen<`))
		expect(html).not.toContain('data-slot="teil-zeile"')
		expect(html).toContain(`href="${teil}#kapitel"`)
		expect(html).toContain(`href="${teil}#unterpunkt"`)
		expect(html).toContain('Unterpunkte ausblenden')
	})

	it('keeps the table of contents out of the search index', async () => {
		expect(await render('ein-werk')).toMatch(/data-pagefind-ignore=""[^>]*><section/)
	})

	it('ends with the link to its place in the Werkgeschichte', async () => {
		const html = await render('ein-werk')
		const [head, end] = html.split('data-slot="werkgeschichte-hinweis"')
		const link =
			/href="\/atelier-fuer-innovationen\/werkgeschichte#ein-werk"[^>]*>Zur Werkgeschichte</

		expect(head).toMatch(link)
		expect(end).toMatch(link)
		expect(end).toContain('Fassungen und Vorstufen von 1990 bis 1991.')
	})

	it('has no such link without an entry in the Werkgeschichte', async () => {
		expect(await render('kurzes-werk')).not.toContain('Werkgeschichte')
	})

	it('lists its related Aufsätze after the contents and before the Werkgeschichte', async () => {
		const html = await render('ein-werk')
		const position = html.indexOf('data-slot="begleittexte"')

		expect(position).toBeGreaterThan(html.lastIndexOf('data-slot="werk-inhalt"'))
		expect(position).toBeLessThan(html.indexOf('data-slot="werkgeschichte-hinweis"'))
		expect(html).toContain('href="/wissensstadt/bibliothek/eine-rede"')
	})

	it('has no section for them without a related Aufsatz', async () => {
		expect(await render('kurzes-werk')).not.toContain('Begleittexte')
	})
})
