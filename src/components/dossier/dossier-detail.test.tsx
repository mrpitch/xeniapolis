import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

import { buildContentGraph } from '@/lib/content'

const fixturesDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '__fixtures__')
const fixtureGraph = buildContentGraph(path.join(fixturesDir, 'dossier-detail-valid'))
// The real getBody resolves MDX through a Vite dynamic import of src/content,
// which a fixture directory isn't part of; the body itself isn't under test.
const graph = { ...fixtureGraph, getBody: async () => () => null } as typeof fixtureGraph

vi.mock('@/lib/content', async (importOriginal) => ({
	...(await importOriginal<typeof import('@/lib/content')>()),
	contentGraph: () => graph,
}))

const { DossierDetail } = await import('./dossier-detail')

async function render(dossierId: string) {
	const dossier = graph.getDossier(dossierId)
	if (!dossier) throw new Error(`fixture content has no ${dossierId}`)
	return renderToStaticMarkup(await DossierDetail({ dossier }))
}

describe('DossierDetail', () => {
	it('shows the eyebrow, Umfang Badge, zitate as Leads and the right rail cards', async () => {
		const html = await render('wissensstadt/bibliothek/dossiers/vollstaendig')

		expect(html).toContain('Dossier 01 · Ausstellung · Platzhalter-Zeitraum.')
		expect(html).toContain('Einleitung der Redaktion')
		expect(html).toContain('1 Bericht · 1 Presse · ca. 2 Min.')
		expect(html).toContain('data-slot="lead"')
		expect(html).toContain('Erstes Zitat.')
		expect(html).toContain('Zweites Zitat.')

		expect(html).toContain('data-slot="inhaltsseite-right-rail"')
		expect(html).toContain('In der Chronik')
		expect(html).toContain('1848 · Ausstellung')
		expect(html).toContain(`href="${graph.getEreignis('wissensstadt/chronik/ein-ereignis')!.url}"`)
		expect(html).toContain('Im Original')
		expect(html).toContain('xeniapolis.de/ins/original.html')
		expect(html).toContain('href="https://xeniapolis.de/ins/original.html"')
	})

	it("lists every Inhalt entry with its number, title, source address, type Badge and minutes, omitting what an entry doesn't set", async () => {
		const html = await render('wissensstadt/bibliothek/dossiers/vollstaendig')

		expect(html).toContain('Inhalt des Dossiers')
		expect(html).toContain('Erster Eintrag')
		expect(html).toContain('Quelle: xeniapolis.de/ins/eintrag1.html')
		expect(html).toContain('2 Min.')
		expect(html).toContain('Zweiter Eintrag')
		expect(html).not.toContain('Quelle: undefined')
	})

	it('links each Inhalt entry to its own Dossier-Eintrag page (issue #230)', async () => {
		const html = await render('wissensstadt/bibliothek/dossiers/vollstaendig')

		const ersterEintrag = graph.getDossierEintrag(
			'wissensstadt/bibliothek/dossiers/vollstaendig/erster-eintrag',
		)
		expect(ersterEintrag).toBeDefined()
		expect(html).toContain(`href="${ersterEintrag!.url}"`)
	})

	it("lists every Dossier in the left rail, labelled with the total count and each sibling's Short title", async () => {
		const html = await render('wissensstadt/bibliothek/dossiers/vollstaendig')

		expect(html).toContain('Alle Dossiers · 4')
		expect(html).toContain('01 · Vollständiges Dossier')
		expect(html).toContain('02 · Schlicht')
		expect(html).not.toContain('02 · Schlichtes Dossier')
		expect(html).toContain(
			`href="${graph.getDossier('wissensstadt/bibliothek/dossiers/schlicht')!.url}"`,
		)
	})

	it('shows only the "Im Original" card when ereignisId is unset but originalUrl is set', async () => {
		const html = await render('wissensstadt/bibliothek/dossiers/nur-original')

		expect(html).toContain('data-slot="inhaltsseite-right-rail"')
		expect(html).toContain('Im Original')
		expect(html).toContain('xeniapolis.de/ins/nur-original.html')
		expect(html).not.toContain('In der Chronik')
	})

	it('shows only the "In der Chronik" card when originalUrl is unset but ereignisId is set', async () => {
		const html = await render('wissensstadt/bibliothek/dossiers/nur-ereignis')

		expect(html).toContain('data-slot="inhaltsseite-right-rail"')
		expect(html).toContain('In der Chronik')
		expect(html).toContain('1848 · Ausstellung')
		expect(html).toContain(`href="${graph.getEreignis('wissensstadt/chronik/ein-ereignis')!.url}"`)
		expect(html).not.toContain('Im Original')
	})

	it('leaves out the right rail entirely without an ereignisId or an originalUrl, reserving no xl column', async () => {
		const html = await render('wissensstadt/bibliothek/dossiers/schlicht')

		expect(html).not.toContain('data-slot="inhaltsseite-right-rail"')
		expect(html).not.toContain('In der Chronik')
		expect(html).not.toContain('Im Original')
		expect(html).not.toContain('xl:grid-cols-[240px_minmax(0,1fr)_240px]')
	})

	it('leaves out the Zitate block without any zitate, and computes an Umfang with no Dauer when inhalt sets no minuten', async () => {
		const html = await render('wissensstadt/bibliothek/dossiers/schlicht')

		// One `data-slot="lead"` is InhaltsseiteLayout's own Seitenkopf subtitle
		// (the Dossier's description); zitate would add one more each.
		expect(html.match(/data-slot="lead"/g)).toHaveLength(1)
		expect(html).toContain('1 Originalseite')
		expect(html).not.toContain('ca.')
	})
})
