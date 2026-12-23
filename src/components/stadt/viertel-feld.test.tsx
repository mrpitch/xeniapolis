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

const { ViertelFeld } = await import('./viertel-feld')

const fixturesDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '__fixtures__')

function graph() {
	return buildContentGraph(path.join(fixturesDir, 'stadtplan-valid'))
}

describe('ViertelFeld', () => {
	it("shows the Viertel's own number", () => {
		const viertel = graph().viertel.find((item) => item.id === 'wissensstadt/stadt/kontexte')
		if (!viertel) throw new Error('fixture missing wissensstadt/stadt/kontexte')

		const html = renderToStaticMarkup(
			<ViertelFeld viertel={viertel} aktuellId="wissensstadt/stadt/annaeherung" />,
		)

		expect(html).toContain(`>${viertel.number}<`)
	})

	it('marks the current Viertel "aktuell", even once hydrated and visited', () => {
		const viertel = graph().viertel.find((item) => item.id === 'wissensstadt/stadt/kontexte')
		if (!viertel) throw new Error('fixture missing wissensstadt/stadt/kontexte')

		const storage = createFakeStorage()
		recordVisit(storage, viertel.id)
		vi.stubGlobal('window', { localStorage: storage })

		const [, afterMount] = renderTwice(() =>
			renderToStaticMarkup(<ViertelFeld viertel={viertel} aktuellId={viertel.id} />),
		)

		expect(afterMount).toContain('data-status="aktuell"')
	})

	it('stays Erstbesuch ("offen") on first paint, even when already visited', () => {
		const viertel = graph().viertel.find((item) => item.id === 'wissensstadt/stadt/kontexte')
		if (!viertel) throw new Error('fixture missing wissensstadt/stadt/kontexte')

		const storage = createFakeStorage()
		recordVisit(storage, viertel.id)
		vi.stubGlobal('window', { localStorage: storage })

		const [firstPaint] = renderTwice(() =>
			renderToStaticMarkup(
				<ViertelFeld viertel={viertel} aktuellId="wissensstadt/stadt/annaeherung" />,
			),
		)

		expect(firstPaint).toContain('data-status="offen"')
	})

	it('shows "gelesen" once hydrated for a visited, non-current Viertel', () => {
		const viertel = graph().viertel.find((item) => item.id === 'wissensstadt/stadt/kontexte')
		if (!viertel) throw new Error('fixture missing wissensstadt/stadt/kontexte')

		const storage = createFakeStorage()
		recordVisit(storage, viertel.id)
		vi.stubGlobal('window', { localStorage: storage })

		const [, afterMount] = renderTwice(() =>
			renderToStaticMarkup(
				<ViertelFeld viertel={viertel} aktuellId="wissensstadt/stadt/annaeherung" />,
			),
		)

		expect(afterMount).toContain('data-status="gelesen"')
	})

	it('stays "offen" once hydrated for a non-current Viertel that has not been visited', () => {
		const viertel = graph().viertel.find((item) => item.id === 'wissensstadt/stadt/kontexte')
		if (!viertel) throw new Error('fixture missing wissensstadt/stadt/kontexte')

		const storage = createFakeStorage()
		vi.stubGlobal('window', { localStorage: storage })

		const [, afterMount] = renderTwice(() =>
			renderToStaticMarkup(
				<ViertelFeld viertel={viertel} aktuellId="wissensstadt/stadt/annaeherung" />,
			),
		)

		expect(afterMount).toContain('data-status="offen"')
	})
})
