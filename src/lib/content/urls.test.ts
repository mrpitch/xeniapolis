import { describe, expect, it } from 'vitest'

import {
	abschnittUrl,
	bibliothekUrl,
	chronikUrl,
	kapitelUrl,
	pathUrl,
	schaubildUebersichtUrl,
	schaubildUrl,
	stationUrl,
} from './urls'

describe('pathUrl', () => {
	it('is the folder path for German, with the root as /', () => {
		expect(pathUrl('')).toBe('/')
		expect(pathUrl('idee')).toBe('/idee')
		expect(pathUrl('wissensstadt/stadt/kontexte')).toBe('/wissensstadt/stadt/kontexte')
	})

	it('prefixes a locale and replaces the final segment with the translated slug', () => {
		expect(pathUrl('', { locale: 'xx' })).toBe('/xx')
		expect(pathUrl('', { locale: 'xx' }, 'start')).toBe('/xx/start')
		expect(pathUrl('wissensstadt/stadt/kontexte', { locale: 'xx' }, 'contexts')).toBe(
			'/xx/wissensstadt/stadt/contexts',
		)
	})

	it("uses an ancestor Seite's translated slug", () => {
		const scope = {
			locale: 'xx',
			slugOf: (id: string) => (id === 'wissensstadt/stadt' ? 'city' : undefined),
		}
		expect(pathUrl('wissensstadt/stadt/kontexte', scope)).toBe('/xx/wissensstadt/city/kontexte')
		expect(pathUrl('wissensstadt/stadt/kontexte', scope, 'contexts')).toBe(
			'/xx/wissensstadt/city/contexts',
		)
	})
})

describe('derived URLs', () => {
	it('continue the parent URL with the number, or a translated slug', () => {
		expect(kapitelUrl('/wissensstadt/stadt/kontexte', 3)).toBe(
			'/wissensstadt/stadt/kontexte/kapitel-3',
		)
		expect(abschnittUrl('/wissensstadt/stadt/kontexte/kapitel-3', 2)).toBe(
			'/wissensstadt/stadt/kontexte/kapitel-3/2',
		)
		expect(stationUrl('/wissensstadt/rundgaenge/besuch', 0)).toBe(
			'/wissensstadt/rundgaenge/besuch/0',
		)
		expect(stationUrl('/xx/wissensstadt/rundgaenge/besuch', 0, 'start')).toBe(
			'/xx/wissensstadt/rundgaenge/besuch/start',
		)
	})
})

describe('bibliothekUrl', () => {
	it("is the Bibliothek area's URL plus the document's own folder slug, dropping its subfolder", () => {
		expect(bibliothekUrl('wissensstadt/bibliothek/aufsaetze/wege-durch-die-stadt')).toBe(
			'/wissensstadt/bibliothek/wege-durch-die-stadt',
		)
		expect(bibliothekUrl('wissensstadt/bibliothek/dossiers/ein-dossier')).toBe(
			'/wissensstadt/bibliothek/ein-dossier',
		)
		expect(bibliothekUrl('wissensstadt/bibliothek/mosaik-bausteine/ein-baustein')).toBe(
			'/wissensstadt/bibliothek/ein-baustein',
		)
	})

	it('prefixes a locale and replaces the own segment with a translated slug', () => {
		expect(
			bibliothekUrl('wissensstadt/bibliothek/aufsaetze/ein-aufsatz', { locale: 'xx' }, 'an-essay'),
		).toBe('/xx/wissensstadt/bibliothek/an-essay')
	})
})

describe('schaubildUebersichtUrl', () => {
	it("is the Werk's URL and `schaubilder`, translated or not", () => {
		expect(schaubildUebersichtUrl('/atelier-fuer-innovationen/vitafutur')).toBe(
			'/atelier-fuer-innovationen/vitafutur/schaubilder',
		)
		expect(schaubildUebersichtUrl('/xx/atelier-fuer-innovationen/a-work')).toBe(
			'/xx/atelier-fuer-innovationen/a-work/schaubilder',
		)
	})
})

describe('schaubildUrl', () => {
	const id = 'atelier-fuer-innovationen/vitafutur/ein-teil/schaubilder/abbildung-5-3'

	it("is the Werk's URL, `schaubilder` and the own folder slug, without the Teil", () => {
		expect(schaubildUrl('/atelier-fuer-innovationen/vitafutur', id)).toBe(
			'/atelier-fuer-innovationen/vitafutur/schaubilder/abbildung-5-3',
		)
	})

	it("continues the Werk's translated URL", () => {
		expect(schaubildUrl('/xx/atelier-fuer-innovationen/a-work', id)).toBe(
			'/xx/atelier-fuer-innovationen/a-work/schaubilder/abbildung-5-3',
		)
	})
})

describe('chronikUrl', () => {
	it("is the Chronik area's URL plus the document's own folder slug", () => {
		expect(chronikUrl('wissensstadt/chronik/ein-ereignis')).toBe(
			'/wissensstadt/chronik/ein-ereignis',
		)
	})

	it('prefixes a locale and replaces the own segment with a translated slug', () => {
		expect(chronikUrl('wissensstadt/chronik/ein-ereignis', { locale: 'xx' }, 'an-event')).toBe(
			'/xx/wissensstadt/chronik/an-event',
		)
	})
})
