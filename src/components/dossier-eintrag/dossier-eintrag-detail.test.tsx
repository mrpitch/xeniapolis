import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

import { buildContentGraph } from '@/lib/content'

const fixturesDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '__fixtures__')
const fixtureGraph = buildContentGraph(path.join(fixturesDir, 'dossier-eintrag-detail-valid'))
// The real getBody resolves MDX through a Vite dynamic import of src/content,
// which a fixture directory isn't part of; the body itself isn't under test.
const graph = { ...fixtureGraph, getBody: async () => () => null } as typeof fixtureGraph

vi.mock('@/lib/content', async (importOriginal) => ({
	...(await importOriginal<typeof import('@/lib/content')>()),
	contentGraph: () => graph,
}))

const { DossierEintragDetail } = await import('./dossier-eintrag-detail')

async function render(eintragId: string) {
	const eintrag = graph.getDossierEintrag(eintragId)
	if (!eintrag) throw new Error(`fixture content has no ${eintragId}`)
	return renderToStaticMarkup(await DossierEintragDetail({ eintrag }))
}

describe('DossierEintragDetail', () => {
	it('shows the eyebrow with its Dossier title, title, Quelle lead, typ Badge and minutes', async () => {
		const html = await render('wissensstadt/bibliothek/dossiers/vollstaendig/erster-eintrag')

		expect(html).toContain('Dossier-Eintrag 01 · Vollständiges Dossier')
		expect(html).toContain('Erster Eintrag')
		expect(html).toContain('Quelle: xeniapolis.de/ins/eintrag1.html')
		expect(html).toContain('Bericht')
		expect(html).toContain('2 Min.')
	})

	it('omits the Quelle lead and the minutes when an Eintrag sets neither', async () => {
		const html = await render('wissensstadt/bibliothek/dossiers/vollstaendig/zweiter-eintrag')

		expect(html).toContain('Zweiter Eintrag')
		expect(html).not.toContain('Quelle:')
		expect(html).not.toContain('Min.')
	})

	it("links the right rail card back to the Eintrag's own Dossier (issue #230)", async () => {
		const html = await render('wissensstadt/bibliothek/dossiers/vollstaendig/erster-eintrag')
		const dossier = graph.getDossier('wissensstadt/bibliothek/dossiers/vollstaendig')

		expect(html).toContain('data-slot="inhaltsseite-right-rail"')
		expect(html).toContain('Zum Dossier')
		expect(html).toContain('Vollständiges Dossier')
		expect(html).toContain(`href="${dossier!.url}"`)
	})

	it('walks breadcrumbs up to its own Dossier, not another one', async () => {
		const html = await render('wissensstadt/bibliothek/dossiers/schlicht/einziger-eintrag')
		const dossier = graph.getDossier('wissensstadt/bibliothek/dossiers/schlicht')

		expect(html).toContain(`href="${dossier!.url}"`)
		expect(html).not.toContain('Vollständiges Dossier')
	})
})
