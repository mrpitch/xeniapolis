import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { buildContentGraph } from '@/lib/content'

import { MehrAusDemViertel } from './mehr-aus-dem-viertel'

const fixturesDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '__fixtures__')

describe('MehrAusDemViertel', () => {
	it("renders a Viertel's Aufsätze, Dossiers and Mosaik-Bausteine as Bibliothek / Eintrag rows", () => {
		const graph = buildContentGraph(path.join(fixturesDir, 'mehr-aus-dem-viertel-valid'))

		const html = renderToStaticMarkup(
			<MehrAusDemViertel
				aufsaetze={graph.getAufsaetzeByViertel('wissensstadt/stadt/ein-viertel')}
				dossiers={graph.getDossiersByViertel('wissensstadt/stadt/ein-viertel')}
				mosaikBausteine={graph.getMosaikBausteineByViertel('wissensstadt/stadt/ein-viertel')}
			/>,
		)

		expect(html).toContain('data-slot="mehr-aus-dem-viertel"')
		expect(html).toContain('data-slot="bibliothek-eintrag"')
		expect(html).toContain('Mehr aus dem Viertel')

		expect(html).toContain('Ein Aufsatz')
		expect(html).toContain(
			`href="${graph.getAufsatz('wissensstadt/bibliothek/aufsaetze/ein-aufsatz')!.url}"`,
		)

		expect(html).toContain('Ein Dossier')
		expect(html).toContain('8.–15. März 1995')
		expect(html).toContain(
			`href="${graph.getDossier('wissensstadt/bibliothek/dossiers/ein-dossier')!.url}"`,
		)

		expect(html).toContain('Ein Baustein')
		expect(html).toContain('XENARIO 64/96')
		expect(html).toContain(
			`href="${graph.getMosaikBaustein('wissensstadt/bibliothek/mosaik-bausteine/ein-baustein')!.url}"`,
		)
	})

	it('lists a Viertel with only a Dossier (no Aufsatz or Mosaik-Baustein) rather than omitting the section', () => {
		const graph = buildContentGraph(path.join(fixturesDir, 'mehr-aus-dem-viertel-valid'))

		const html = renderToStaticMarkup(
			<MehrAusDemViertel
				aufsaetze={[]}
				dossiers={graph.getDossiersByViertel('wissensstadt/stadt/ein-viertel')}
				mosaikBausteine={[]}
			/>,
		)

		expect(html).toContain('data-slot="mehr-aus-dem-viertel"')
		expect(html).toContain('Ein Dossier')
	})

	it('lists a Viertel with only a Mosaik-Baustein (no Aufsatz or Dossier) rather than omitting the section', () => {
		const graph = buildContentGraph(path.join(fixturesDir, 'mehr-aus-dem-viertel-valid'))

		const html = renderToStaticMarkup(
			<MehrAusDemViertel
				aufsaetze={[]}
				dossiers={[]}
				mosaikBausteine={graph.getMosaikBausteineByViertel('wissensstadt/stadt/ein-viertel')}
			/>,
		)

		expect(html).toContain('data-slot="mehr-aus-dem-viertel"')
		expect(html).toContain('Ein Baustein')
	})

	it('renders nothing for a Viertel with no Aufsätze, Dossiers or Mosaik-Bausteine', () => {
		const graph = buildContentGraph(path.join(fixturesDir, 'mehr-aus-dem-viertel-valid'))

		const html = renderToStaticMarkup(
			<MehrAusDemViertel
				aufsaetze={graph.getAufsaetzeByViertel('wissensstadt/stadt/leeres-viertel')}
				dossiers={graph.getDossiersByViertel('wissensstadt/stadt/leeres-viertel')}
				mosaikBausteine={graph.getMosaikBausteineByViertel('wissensstadt/stadt/leeres-viertel')}
			/>,
		)

		expect(html).toBe('')
	})
})
