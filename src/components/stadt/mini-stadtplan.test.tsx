import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

import { buildContentGraph } from '@/lib/content'
import { createFakeStorage, recordVisit } from '@/lib/reading-state'

vi.mock('react', async (importOriginal) => {
	const actual = await importOriginal<typeof import('react')>()
	const mocked = await import('@/lib/hooks/mock-effectful-hooks')
	return { ...actual, useEffect: mocked.useEffect, useState: mocked.useState }
})

import { renderTwice } from '@/lib/hooks/mock-effectful-hooks'

const { MiniStadtplan } = await import('./mini-stadtplan')

const fixturesDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '__fixtures__')

describe('MiniStadtplan', () => {
	it('marks only the current Viertel "aktuell" and every other Plan-Feld, the Zentrum included, "offen"', () => {
		const graph = buildContentGraph(path.join(fixturesDir, 'stadtplan-valid'))
		const aktuell = graph.viertel.find((viertel) => viertel.id === 'wissensstadt/stadt/kontexte')
		if (!aktuell) throw new Error('fixture missing wissensstadt/stadt/kontexte')

		const html = renderToStaticMarkup(
			<MiniStadtplan viertel={graph.viertel} zentrum={graph.zentrum} aktuellId={aktuell.id} />,
		)

		expect(html.match(/data-status="aktuell"/g)).toHaveLength(1)
		expect(html.match(/data-status="offen"/g)).toHaveLength(8)
	})

	it('marks the Zentrum "aktuell" when its own page passes the Zentrum\'s ID (issue #98)', () => {
		const graph = buildContentGraph(path.join(fixturesDir, 'stadtplan-valid'))
		if (!graph.zentrum) throw new Error('fixture missing the Zentrum')

		const html = renderToStaticMarkup(
			<MiniStadtplan
				viertel={graph.viertel}
				zentrum={graph.zentrum}
				aktuellId={graph.zentrum.id}
			/>,
		)

		expect(html.match(/data-status="aktuell"/g)).toHaveLength(1)
		expect(html.match(/data-status="offen"/g)).toHaveLength(8)
	})

	it('is hidden from assistive tech, since the Items beside it carry the real links', () => {
		const graph = buildContentGraph(path.join(fixturesDir, 'stadtplan-valid'))
		const aktuell = graph.viertel[0]
		if (!aktuell) throw new Error('fixture missing a Viertel')

		const html = renderToStaticMarkup(
			<MiniStadtplan viertel={graph.viertel} zentrum={graph.zentrum} aktuellId={aktuell.id} />,
		)

		expect(html).toContain('aria-hidden="true"')
	})

	it('stays Erstbesuch on first paint, then shows "gelesen" for a visited Viertel once hydrated (issue #197)', () => {
		const graph = buildContentGraph(path.join(fixturesDir, 'stadtplan-valid'))
		const aktuell = graph.viertel.find((viertel) => viertel.id === 'wissensstadt/stadt/kontexte')
		const gelesen = graph.viertel.find((viertel) => viertel.id === 'wissensstadt/stadt/annaeherung')
		if (!aktuell || !gelesen)
			throw new Error(
				'fixture missing wissensstadt/stadt/kontexte or wissensstadt/stadt/annaeherung',
			)

		const storage = createFakeStorage()
		recordVisit(storage, gelesen.id)
		vi.stubGlobal('window', { localStorage: storage })

		const [firstPaint, afterMount] = renderTwice(() =>
			renderToStaticMarkup(
				<MiniStadtplan viertel={graph.viertel} zentrum={graph.zentrum} aktuellId={aktuell.id} />,
			),
		)

		expect(firstPaint.match(/data-status="gelesen"/g)).toBeNull()
		expect(firstPaint.match(/data-status="offen"/g)).toHaveLength(8)

		expect(afterMount.match(/data-status="gelesen"/g)).toHaveLength(1)
		expect(afterMount.match(/data-status="aktuell"/g)).toHaveLength(1)
		expect(afterMount.match(/data-status="offen"/g)).toHaveLength(7)
	})

	it('keeps the current Viertel "aktuell", never "gelesen", even once hydrated and visited', () => {
		const graph = buildContentGraph(path.join(fixturesDir, 'stadtplan-valid'))
		const aktuell = graph.viertel.find((viertel) => viertel.id === 'wissensstadt/stadt/kontexte')
		if (!aktuell) throw new Error('fixture missing wissensstadt/stadt/kontexte')

		const storage = createFakeStorage()
		recordVisit(storage, aktuell.id)
		vi.stubGlobal('window', { localStorage: storage })

		const [, afterMount] = renderTwice(() =>
			renderToStaticMarkup(
				<MiniStadtplan viertel={graph.viertel} zentrum={graph.zentrum} aktuellId={aktuell.id} />,
			),
		)

		expect(afterMount.match(/data-status="aktuell"/g)).toHaveLength(1)
		expect(afterMount.match(/data-status="gelesen"/g)).toBeNull()
	})
})
