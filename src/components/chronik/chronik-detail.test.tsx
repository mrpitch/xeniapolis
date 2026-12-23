import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

import { buildContentGraph } from '@/lib/content'

const fixturesDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '__fixtures__')
const fixtureGraph = buildContentGraph(path.join(fixturesDir, 'chronik-detail-valid'))
// The real getBody resolves MDX through a Vite dynamic import of src/content,
// which a fixture directory isn't part of; the body itself isn't under test.
const graph = { ...fixtureGraph, getBody: async () => () => null } as typeof fixtureGraph

vi.mock('@/lib/content', async (importOriginal) => ({
	...(await importOriginal<typeof import('@/lib/content')>()),
	contentGraph: () => graph,
}))

const { ChronikDetail } = await import('./chronik-detail')

function getChronikSeite() {
	const seite = graph.getSeite('wissensstadt/chronik')
	if (!seite) throw new Error('fixture missing the Chronik Seite')
	return seite
}

describe('ChronikDetail', () => {
	it('renders the fixed eyebrow, the title and the intro (epic #180 user story 29)', async () => {
		const html = renderToStaticMarkup(await ChronikDetail({ seite: getChronikSeite() }))

		expect(html).toContain('Chronik · 1991–1999')
		expect(html).toContain('Projektgeschichte')
		expect(html).toContain('Platzhalter-Intro für die Chronik.')
	})

	it('merges Ereignisse and Chronik-Einträge into one timeline, sorted by jahr, the year shown once per year (user stories 30, 31)', async () => {
		const html = renderToStaticMarkup(await ChronikDetail({ seite: getChronikSeite() }))
		const items = html
			.split('data-slot="chronik-zeitleisten-eintrag"')
			.slice(1)
			.map((item, index, all) => item.slice(0, all[index + 1] ? undefined : item.length))

		const projektIndex = items.findIndex((item) => item.includes('Projekt-Eintrag'))
		const ausstellungIndex = items.findIndex((item) => item.includes('Eine Ausstellung'))
		const presseIndex = items.findIndex((item) => item.includes('Presse-Eintrag'))
		expect(projektIndex).toBe(0)
		expect(ausstellungIndex).toBe(1)
		expect(presseIndex).toBe(2)

		// Both items share jahr 1995; only the one that comes first (the
		// Ausstellung, an Ereignis) shows the year.
		expect(items[projektIndex]).toContain('>1991<')
		expect(items[ausstellungIndex]).toContain('>1995<')
		expect(items[presseIndex]).not.toContain('>1995<')
	})

	it('opens the Ereignis for an Ausstellung item (user story 32, acceptance criterion)', async () => {
		const html = renderToStaticMarkup(await ChronikDetail({ seite: getChronikSeite() }))

		expect(html).toContain('Zur Ausstellung')
		expect(html).toContain(
			`href="${graph.getEreignis('wissensstadt/chronik/eine-ausstellung')!.url}"`,
		)
	})

	it('opens the Dossier for a Chronik-Eintrag whose dossierId resolves (user story 32, acceptance criterion)', async () => {
		const html = renderToStaticMarkup(await ChronikDetail({ seite: getChronikSeite() }))

		expect(html).toContain('Dossier: Presse')
		expect(html).toContain(
			`href="${graph.getDossier('wissensstadt/bibliothek/dossiers/ein-dossier')!.url}"`,
		)
	})

	it('leaves the button out for a Chronik-Eintrag without a dossierId', async () => {
		const html = renderToStaticMarkup(await ChronikDetail({ seite: getChronikSeite() }))
		const meilensteine = html.slice(
			html.indexOf('data-slot="meilensteine"'),
			html.indexOf('data-slot="arbeitsschwerpunkte"'),
		)
		const projektEintrag = meilensteine.slice(
			meilensteine.indexOf('Projekt-Eintrag'),
			meilensteine.indexOf('Eine Ausstellung'),
		)

		expect(projektEintrag).not.toContain('<a')
	})

	it('draws the last entry without a trailing connecting line (user story 33)', async () => {
		const html = renderToStaticMarkup(await ChronikDetail({ seite: getChronikSeite() }))
		const items = html.split('data-slot="chronik-zeitleisten-eintrag"')

		expect(items).toHaveLength(4)
		expect(items[1]).toContain('bg-border')
		expect(items[2]).toContain('bg-border')
		expect(items[3]).not.toContain('bg-border')
	})

	it('renders the Arbeitsschwerpunkte section below the timeline, wrapping the Seite body (user story 34)', async () => {
		const html = renderToStaticMarkup(await ChronikDetail({ seite: getChronikSeite() }))

		expect(html).toContain('Arbeitsschwerpunkte')
		const arbeitsschwerpunkteIndex = html.indexOf('data-slot="arbeitsschwerpunkte"')
		expect(arbeitsschwerpunkteIndex).toBeGreaterThan(html.indexOf('data-slot="meilensteine"'))
	})
})
