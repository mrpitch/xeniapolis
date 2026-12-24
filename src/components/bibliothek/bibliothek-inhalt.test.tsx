import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import type {
	Aufsatz,
	BibliothekEintrag,
	Dossier,
	MosaikBaustein,
	Seite,
	Werk,
} from '@/lib/content'

import { bibliothekRowFor } from './bibliothek-eintrag-props'
import { BibliothekInhalt } from './bibliothek-inhalt'
import { countBibliothekRows } from './bibliothek-typ'

const seite: Seite = {
	id: 'wissensstadt/bibliothek',
	url: '/wissensstadt/bibliothek',
	title: 'Bibliothek',
	description: 'Platzhalter für Tests.',
	body: '',
	draft: false,
}

const aufsatz: Aufsatz = {
	id: 'wissensstadt/bibliothek/aufsaetze/ein-aufsatz',
	url: '/mein-aufsatz',
	title: 'Ein Aufsatz',
	description: 'Aufsatz-Teaser.',
	body: '',
	draft: false,
	viertelId: 'wissensstadt/stadt/ein-viertel',
	jahr: 1995,
	wordCount: 4800,
	readingTimeMinutes: 24,
	toc: [],
}

const werk = { title: 'Ein Werk', url: '/ein-werk' } as Werk

const dossier: Dossier = {
	id: 'wissensstadt/bibliothek/dossiers/ein-dossier',
	url: '/mein-dossier',
	title: 'Ein Dossier',
	description: 'Dossier-Teaser.',
	body: '',
	draft: false,
	typ: 'Ausstellung',
	zeitraum: 'März 1995',
	inhalt: [
		{
			id: 'wissensstadt/bibliothek/dossiers/ein-dossier/erste-seite',
			url: '/mein-dossier/1',
			title: 'Erste Seite',
			description: 'Platzhalter für Tests.',
			body: '',
			draft: false,
			typ: 'Originalseite',
			dossierId: 'wissensstadt/bibliothek/dossiers/ein-dossier',
			number: 1,
		},
	],
	umfang: '1 Originalseite',
	number: 1,
}

const mosaikBaustein: MosaikBaustein = {
	id: 'wissensstadt/bibliothek/mosaik-bausteine/ein-baustein',
	url: '/mein-baustein',
	title: 'Ein Mosaik-Baustein',
	description: 'Baustein-Teaser.',
	body: '',
	draft: false,
	abschnittIds: ['wissensstadt/stadt/ein-viertel/kapitel-1/abschnitt-1'],
	quelle: 'XENARIO 64/96',
	label: '1_1',
	viertelId: 'wissensstadt/stadt/ein-viertel',
	number: 1,
}

const entries: readonly BibliothekEintrag[] = [
	{ nummer: 1, kind: 'dossier', document: dossier },
	{ nummer: 2, kind: 'aufsatz', document: aufsatz },
	{ nummer: 3, kind: 'mosaikBaustein', document: mosaikBaustein },
]

// Each row's own opening `<li>` tag, in document order, so a test can check
// whether a specific row carries the `hidden` attribute without depending
// on where in the row's own markup its title text happens to sit.
function listRows(html: string): string[] {
	return [...html.matchAll(/<li[^>]*data-slot="bibliothek-listen-eintrag"[^>]*>/g)].map(
		(match) => match[0],
	)
}

function render(typ: 'alle' | 'aufsatz' | 'dossier' | 'mosaikBaustein', ownEntries = entries) {
	const rows = ownEntries.map((entry) =>
		bibliothekRowFor(entry, entry.kind === 'aufsatz' && entry.document.werkId ? werk : undefined),
	)
	return renderToStaticMarkup(
		<BibliothekInhalt
			typ={typ}
			seite={seite}
			breadcrumbsBase={[
				{ id: 'wissensstadt', url: '/wissensstadt', title: 'Start' },
				{ id: 'wissensstadt/bibliothek', url: '/wissensstadt/bibliothek', title: 'Bibliothek' },
			]}
			counts={countBibliothekRows(rows)}
			rows={rows}
			alleIntro={<p>Alle-Einführung.</p>}
		/>,
	)
}

describe('BibliothekInhalt', () => {
	it('shows every row under "Alle", none of them hidden (user stories 3, 5)', () => {
		const html = render('alle')
		const rows = listRows(html)

		expect(rows).toHaveLength(3)
		expect(rows.every((row) => !row.includes('hidden'))).toBe(true)
		expect(html).toContain('Ein Dossier')
		expect(html).toContain('Ein Aufsatz')
		expect(html).toContain('Ein Mosaik-Baustein')
	})

	it('hides every row that is not a Dossier under the Dossiers tab, and follows the eyebrow, title and heading (user stories 2, 3, 9)', () => {
		const html = render('dossier')
		const [dossierRow, aufsatzRow, mosaikRow] = listRows(html)

		expect(listRows(html)).toHaveLength(3)
		expect(dossierRow).not.toContain('hidden')
		expect(aufsatzRow).toContain('hidden')
		expect(mosaikRow).toContain('hidden')

		expect(html).toContain('BIBLIOTHEK · 1 DOSSIER')
		expect(html).toContain('>Dossiers<')
		expect(html).toContain('Alle Dossiers')
	})

	it('hides every row that is not an Aufsatz under the Aufsätze tab (user story 3)', () => {
		const html = render('aufsatz')
		const [dossierRow, aufsatzRow, mosaikRow] = listRows(html)

		expect(dossierRow).toContain('hidden')
		expect(aufsatzRow).not.toContain('hidden')
		expect(mosaikRow).toContain('hidden')

		expect(html).toContain('Alle Aufsätze')
	})

	it('hides every row that is not a Mosaik-Baustein under the Mosaik-Bausteine tab, and shows its own badge, meta, Umfang and action (user stories 3, 6)', () => {
		const html = render('mosaikBaustein')
		const [dossierRow, aufsatzRow, mosaikRow] = listRows(html)

		expect(dossierRow).toContain('hidden')
		expect(aufsatzRow).toContain('hidden')
		expect(mosaikRow).not.toContain('hidden')

		expect(html).toContain('Alle Mosaik-Bausteine')
		expect(html).toContain('Mosaik-Baustein')
		expect(html).toContain('XENARIO 64/96')
		expect(html).toContain('1 Abschnitt')
		expect(html).toContain('Baustein lesen')
	})

	it("adds the tab's own breadcrumb after Bibliothek when a tab other than Alle is selected (user story 1)", () => {
		const html = render('dossier')

		expect(html.indexOf('Bibliothek')).toBeLessThan(html.indexOf('Dossiers'))
	})

	it('omits the list entirely instead of rendering an empty one (issue #182, "the omitted empty list")', () => {
		const html = render('alle', [])

		expect(html).not.toContain('<ul')
		expect(html).not.toContain('data-slot="bibliothek-listen-eintrag"')
	})

	it('names and links the Werk of an Aufsatz that has one (issue #322)', () => {
		const html = render('alle', [
			{ nummer: 1, kind: 'aufsatz', document: { ...aufsatz, viertelId: undefined, werkId: 'w' } },
			{ nummer: 2, kind: 'aufsatz', document: aufsatz },
		])

		expect(html.match(/href="\/ein-werk"[^>]*>Zum Werk Ein Werk</g)).toHaveLength(1)
	})
})
