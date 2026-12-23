import { describe, expect, it } from 'vitest'

import type { Translation } from './loader'
import { localizeAbschnitt, localizeKapitel, localizeThema, localizeViertel } from './translation'
import type { Abschnitt, Kapitel, Thema, Viertel } from './types'

const viertel: Viertel = {
	id: 'wissensstadt/stadt/ein-viertel',
	url: '/wissensstadt/stadt/ein-viertel',
	title: 'Ein Viertel',
	description: 'Beschreibung',
	body: '<p>Body</p>',
	draft: false,
	kind: 'viertel',
	leitsatz: 'Deutscher Leitsatz',
	steckbrief: { prozessansatz: 'Ansatz', bauform: 'Bauform', prozessdokument: 'Dokument' },
	untertitel: 'Deutscher Untertitel',
	number: 1,
}

const kapitel: Kapitel = {
	id: 'wissensstadt/leitthema/ein-kapitel',
	url: '/wissensstadt/leitthema/ein-kapitel',
	title: 'Ein Kapitel',
	description: 'Beschreibung',
	body: '<p>Body</p>',
	draft: false,
	viertelId: 'wissensstadt/stadt/ein-viertel',
	untertitel: 'Deutscher Untertitel',
	number: 1,
}

const abschnitt: Abschnitt = {
	id: 'wissensstadt/leitthema/ein-kapitel/ein-abschnitt',
	url: '/wissensstadt/leitthema/ein-kapitel/ein-abschnitt',
	title: 'Ein Abschnitt',
	description: 'Beschreibung',
	body: '<p>Body</p>',
	draft: false,
	kapitelId: 'wissensstadt/leitthema/ein-kapitel',
	leitsatz: 'Deutscher Leitsatz',
	jahr: 1995,
	position: 1,
	number: '1',
	readingTimeMinutes: 1,
}

const thema: Thema = {
	id: 'wissensstadt/themen/ein-thema',
	url: '/wissensstadt/themen/ein-thema',
	title: 'Ein Thema',
	description: 'Beschreibung',
	body: '<p>Body</p>',
	draft: false,
	teaser: 'Deutscher Teaser',
}

function translationOf(frontmatter: Partial<Translation['frontmatter']>): Translation {
	return { file: 'ein-viertel/index.xx.mdx', frontmatter, body: '<p>Translated body</p>' }
}

describe('localizeViertel', () => {
	it('falls back to the German document when there is no translation', () => {
		const result = localizeViertel(viertel, undefined, '/xx/wissensstadt/stadt/ein-viertel')

		expect(result.title).toBe('Ein Viertel')
		expect(result.leitsatz).toBe('Deutscher Leitsatz')
		expect(result.steckbrief).toBe(viertel.steckbrief)
		expect(result.untertitel).toBe('Deutscher Untertitel')
		expect(result.url).toBe('/xx/wissensstadt/stadt/ein-viertel')
	})

	it('takes each translated field the translation sets, the German one otherwise', () => {
		const translation = translationOf({ leitsatz: 'English Leitsatz' })
		const result = localizeViertel(viertel, translation, '/xx/wissensstadt/stadt/ein-viertel')

		expect(result.leitsatz).toBe('English Leitsatz')
		expect(result.steckbrief).toBe(viertel.steckbrief)
		expect(result.untertitel).toBe('Deutscher Untertitel')
		expect(result.body).toBe('<p>Translated body</p>')
	})

	it('never carries a Viertel field localizeBase already sets', () => {
		const translation = translationOf({ title: 'English Title' })
		const result = localizeViertel(viertel, translation, '/xx/wissensstadt/stadt/ein-viertel')

		expect(result.title).toBe('English Title')
	})
})

describe('localizeKapitel', () => {
	it('translates Untertitel through the shared localize helper', () => {
		const translation = translationOf({ untertitel: 'English Untertitel' })
		const result = localizeKapitel(kapitel, translation, '/xx/wissensstadt/leitthema/ein-kapitel')

		expect(result.untertitel).toBe('English Untertitel')
		expect(result.title).toBe('Ein Kapitel')
	})
})

describe('localizeAbschnitt', () => {
	it('translates Leitsatz and Jahr through the shared localize helper', () => {
		const translation = translationOf({ leitsatz: 'English Leitsatz', jahr: 1996 })
		const result = localizeAbschnitt(
			abschnitt,
			translation,
			'/xx/wissensstadt/leitthema/ein-kapitel/ein-abschnitt',
		)

		expect(result.leitsatz).toBe('English Leitsatz')
		expect(result.jahr).toBe(1996)
	})
})

describe('localizeThema', () => {
	it('translates the Teaser through the shared localize helper', () => {
		const translation = translationOf({ teaser: 'English Teaser' })
		const result = localizeThema(thema, translation, '/xx/wissensstadt/themen/ein-thema')

		expect(result.teaser).toBe('English Teaser')
	})
})
