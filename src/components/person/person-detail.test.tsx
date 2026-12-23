import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

import { buildContentGraph } from '@/lib/content'

const fixturesDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '__fixtures__')
const fixtureGraph = buildContentGraph(path.join(fixturesDir, 'person-detail-valid'))
// The real getBody resolves MDX through a Vite dynamic import of src/content,
// which a fixture directory isn't part of; the body itself isn't under test.
const graph = { ...fixtureGraph, getBody: async () => () => null } as typeof fixtureGraph

vi.mock('@/lib/content', async (importOriginal) => ({
	...(await importOriginal<typeof import('@/lib/content')>()),
	contentGraph: () => graph,
}))

const { PersonDetail } = await import('./person-detail')

function getPerson(id: string) {
	const person = graph.getPerson(id)
	if (!person) throw new Error(`fixture missing Person ${id}`)
	return person
}

describe('PersonDetail', () => {
	it('renders the Team eyebrow, the name and the task as lead', async () => {
		const html = renderToStaticMarkup(
			await PersonDetail({ person: getPerson('wissensstadt/mitwirkende/team-person') }),
		)

		expect(html).toContain('Mitwirkende · Team')
		expect(html).toContain('Erika Team')
		expect(html).toContain('Werkstudentin')
	})

	it('renders the Partner eyebrow for a Partner', async () => {
		const html = renderToStaticMarkup(
			await PersonDetail({ person: getPerson('wissensstadt/mitwirkende/partner-person') }),
		)

		expect(html).toContain('Mitwirkende · Partner')
	})

	it('walks the credits order in the Ortsleiste', async () => {
		const html = renderToStaticMarkup(
			await PersonDetail({ person: getPerson('wissensstadt/mitwirkende/team-person') }),
		)

		// "Anna Partner" sorts before "Erika Team".
		expect(html).toContain('href="/wissensstadt/mitwirkende/partner-person"')
	})
})
