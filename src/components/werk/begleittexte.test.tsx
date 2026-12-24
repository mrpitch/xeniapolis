import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { buildContentGraph } from '@/lib/content'

import { Begleittexte } from './begleittexte'

const fixturesDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '__fixtures__')
const graph = buildContentGraph(path.join(fixturesDir, 'werk-detail-valid'))
const aufsaetze = graph.getAufsaetzeByWerk('atelier-fuer-innovationen/ein-werk')

describe('Begleittexte', () => {
	it('links each Aufsatz, with its date, length and reading time', () => {
		const html = renderToStaticMarkup(<Begleittexte aufsaetze={aufsaetze} />)

		expect(html).toContain('>Begleittexte</h2>')
		expect(html.match(/href="\/wissensstadt\/bibliothek\//g)).toHaveLength(3)
		expect(html).toMatch(/>Rede vom 19\. Oktober 1995 · 3\u00a0Wörter · [^<]*1[^<]*Min\.</)
	})

	it('falls back to the year, and leaves the date out when neither is known', () => {
		const html = renderToStaticMarkup(<Begleittexte aufsaetze={aufsaetze} />)

		expect(html).toContain('>1994 · 2\u00a0Wörter · ')
		expect(html).toContain('>1\u00a0Wort · ')
	})

	it('stays out of the search index', () => {
		expect(renderToStaticMarkup(<Begleittexte aufsaetze={aufsaetze} />)).toContain(
			'data-pagefind-ignore=""',
		)
	})

	it('renders nothing without an Aufsatz', () => {
		expect(renderToStaticMarkup(<Begleittexte aufsaetze={[]} />)).toBe('')
	})
})
