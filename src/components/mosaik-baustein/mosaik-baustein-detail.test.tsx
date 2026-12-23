import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

import { buildContentGraph } from '@/lib/content'

const fixturesDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '__fixtures__')

let graph: ReturnType<typeof buildContentGraph>

vi.mock('@/lib/content', async (importOriginal) => ({
	...(await importOriginal<typeof import('@/lib/content')>()),
	contentGraph: () => graph,
}))

const { MosaikBausteinDetail } = await import('./mosaik-baustein-detail')

function render(mosaikBausteinId: string) {
	const mosaikBaustein = graph.getMosaikBaustein(mosaikBausteinId)
	if (!mosaikBaustein) throw new Error(`fixture content has no ${mosaikBausteinId}`)
	return renderToStaticMarkup(<MosaikBausteinDetail mosaikBaustein={mosaikBaustein} />)
}

describe('MosaikBausteinDetail', () => {
	it('shows the eyebrow, title and lead, and the left rail of every Mosaik-Baustein', () => {
		graph = buildContentGraph(path.join(fixturesDir, 'mosaik-baustein-detail-valid'))

		const html = render('wissensstadt/bibliothek/mosaik-bausteine/vollstaendig')

		expect(html).toContain('Mosaik-Baustein 01 · Xenia-Kollektion Mosaik')
		expect(html).toContain('Vollständiger Baustein')
		expect(html).toContain('Ein Lead-Text für Tests.')

		expect(html).toContain('Alle Mosaik-Bausteine · 2')
		expect(html).toContain('01 · Vollständiger Baustein')
		expect(html).toContain('02 · Schlicht')
		expect(html).not.toContain('02 · Schlichter Baustein')
		expect(html).toContain(
			`href="${graph.getMosaikBaustein('wissensstadt/bibliothek/mosaik-bausteine/schlicht')!.url}"`,
		)
	})

	it('lists one Item per Abschnitt in the Bausteine section, each with its own Viertel, title, text and per-Abschnitt Baustein label', () => {
		graph = buildContentGraph(path.join(fixturesDir, 'mosaik-baustein-detail-valid'))

		const html = render('wissensstadt/bibliothek/mosaik-bausteine/vollstaendig')

		expect(html).toContain('Bausteine')
		expect(html).toContain('Der Marktplatz')
		expect(html).toContain(
			'Platzhalter-Beschreibung für den Marktplatz-Abschnitt. · Baustein 1_2 · XENARIO 64/96',
		)
		expect(html).toContain('Abschnitt 1.2 lesen')

		expect(html).toContain('Der Wegweiser')
		expect(html).toContain(
			'Platzhalter-Beschreibung für den Wegweiser-Abschnitt. · Baustein 2_1 · XENARIO 64/96',
		)
		expect(html).toContain('Abschnitt 2.1 lesen')

		const marktplatz = graph.getAbschnitt('wissensstadt/leitthema/erstes-kapitel/zweiter-abschnitt')
		const wegweiser = graph.getAbschnitt('wissensstadt/leitthema/zweites-kapitel/erster-abschnitt')
		expect(html).toContain(`href="${marktplatz!.url}"`)
		expect(html).toContain(`href="${wegweiser!.url}"`)
	})

	it('shows the right "Zum Baustein" rail linking the Leitthema', () => {
		graph = buildContentGraph(path.join(fixturesDir, 'mosaik-baustein-detail-valid'))

		const html = render('wissensstadt/bibliothek/mosaik-bausteine/vollstaendig')

		expect(html).toContain('data-slot="inhaltsseite-right-rail"')
		expect(html).toContain('Zum Baustein')
		expect(html).toContain('Eine Welt für morgen')
		expect(html).toContain('Themen-Weg mit 2 Abschnitten')
		expect(html).toContain(`href="${graph.leitthema!.url}"`)
	})

	it('leaves the right rail out entirely without a published Leitthema, reserving no xl column', () => {
		graph = buildContentGraph(path.join(fixturesDir, 'mosaik-baustein-detail-ohne-leitthema'))

		const html = render('wissensstadt/bibliothek/mosaik-bausteine/schlicht')

		expect(html).not.toContain('data-slot="inhaltsseite-right-rail"')
		expect(html).not.toContain('Zum Baustein')
		expect(html).not.toContain('xl:grid-cols-[240px_minmax(0,1fr)_240px]')
	})
})
