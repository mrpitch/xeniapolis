import { describe, expect, it } from 'vitest'

import { placeOf } from './place'
import type { ContentDocument, Dossier, Kapitel, Viertel, Werk } from './types'

const maerkte = { id: 'wissensstadt/stadt/maerkte', title: 'Märkte' } as Viertel
const kapitel = { id: 'k', viertelId: maerkte.id } as Kapitel
const dossier = { id: 'd', viertelId: maerkte.id } as Dossier
const werk = { id: 'w', title: 'Ein Werk' } as Werk
const loseDossier = { id: 'd2' } as Dossier

const graph = {
	getViertel: (id: string) => (id === maerkte.id ? maerkte : undefined),
	getKapitel: (id: string) => (id === kapitel.id ? kapitel : undefined),
	getDossier: (id: string) => [dossier, loseDossier].find((d) => d.id === id),
	getViertelOfKapitel: () => maerkte,
	getWerk: (id: string) => (id === werk.id ? werk : undefined),
}

function resolved(kind: string, document: object): ContentDocument {
	return { kind, document } as ContentDocument
}

describe('placeOf', () => {
	it.each([
		['aufsatz', { viertelId: maerkte.id }],
		['mosaikBaustein', { viertelId: maerkte.id }],
		['kapitel', kapitel],
		['abschnitt', { kapitelId: kapitel.id }],
		['dossier', dossier],
		['dossierEintrag', { dossierId: dossier.id }],
	])('is the Viertel title for a %s', (kind, document) => {
		expect(placeOf(graph, resolved(kind, document))).toBe('Märkte')
	})

	it('is the Werk title for an Aufsatz without a Viertel', () => {
		expect(placeOf(graph, resolved('aufsatz', { werkId: werk.id }))).toBe('Ein Werk')
		expect(placeOf(graph, resolved('aufsatz', { viertelId: maerkte.id, werkId: werk.id }))).toBe(
			'Märkte',
		)
	})

	it('is undefined for a Viertel, whose title is already the result title', () => {
		expect(placeOf(graph, resolved('viertel', maerkte))).toBeUndefined()
	})

	it('is undefined for a Dossier or Dossier-Eintrag without a Viertel', () => {
		expect(placeOf(graph, resolved('dossier', loseDossier))).toBeUndefined()
		expect(
			placeOf(graph, resolved('dossierEintrag', { dossierId: loseDossier.id })),
		).toBeUndefined()
	})

	it('is undefined for a Seite', () => {
		expect(placeOf(graph, resolved('seite', {}))).toBeUndefined()
	})
})
