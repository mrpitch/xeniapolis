import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

import { buildContentGraph } from '@/lib/content'

const fixturesDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '__fixtures__')
const graph = buildContentGraph(path.join(fixturesDir, 'mitwirkende-detail-valid'))

vi.mock('@/lib/content', async (importOriginal) => ({
	...(await importOriginal<typeof import('@/lib/content')>()),
	contentGraph: () => graph,
}))

const { MitwirkendeDetail } = await import('./mitwirkende-detail')

function render() {
	const seite = graph.getSeite('wissensstadt/mitwirkende')
	if (!seite) throw new Error('fixture missing the Mitwirkende Seite')
	return renderToStaticMarkup(<MitwirkendeDetail seite={seite} />)
}

describe('MitwirkendeDetail', () => {
	it('renders the eyebrow, the title and the intro', () => {
		const html = render()

		expect(html).toContain('Stand 1996')
		expect(html).toContain('Mitwirkende')
		expect(html).toContain('Platzhalter-Intro für die Mitwirkenden.')
	})

	it('lists the Team and the Partner in their own blocks, task beside the linked name', () => {
		const html = render()

		expect(html.indexOf('Das Team')).toBeLessThan(html.indexOf('Mit Partnern'))
		expect(html).toContain('Erika Team')
		expect(html).toContain('Werkstudentin')
		expect(html).toContain('Anna Partner')
		expect(html).toContain('Zeichnungen für Xenia')
		expect(html).toContain('href="/wissensstadt/mitwirkende/team-person"')
	})
})
