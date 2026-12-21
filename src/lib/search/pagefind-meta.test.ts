import { describe, expect, it } from 'vitest'

import { pagefindMeta, parsePagefindMeta } from './pagefind-meta'

describe('pagefindMeta', () => {
	it('carries only the type when a page has no place', () => {
		expect(pagefindMeta('Seite')).toBe('type:Seite')
	})

	it('adds the place as a second key', () => {
		expect(pagefindMeta('Kapitel', 'Bibliothek')).toBe('type:Kapitel, place:Bibliothek')
	})

	it('turns a comma inside a value into a space so Pagefind keeps it whole', () => {
		expect(pagefindMeta('Kapitel', 'Hamburg, Altona')).toBe('type:Kapitel, place:Hamburg Altona')
	})
})

describe('parsePagefindMeta', () => {
	it('splits the combined string Pagefind returns as meta.type', () => {
		expect(parsePagefindMeta('Abschnitt, place:Wertschöpfung', undefined)).toEqual({
			type: 'Abschnitt',
			place: 'Wertschöpfung',
		})
	})

	it('leaves a type-only value and an already-split pair alone', () => {
		expect(parsePagefindMeta('Person', undefined)).toEqual({ type: 'Person', place: undefined })
		expect(parsePagefindMeta('Aufsatz', 'Basar')).toEqual({ type: 'Aufsatz', place: 'Basar' })
		expect(parsePagefindMeta(undefined, undefined)).toEqual({ type: undefined, place: undefined })
	})
})
