import { describe, expect, it } from 'vitest'

import { pagefindMeta } from './pagefind-meta'

describe('pagefindMeta', () => {
	it('carries only the type when a page has no place', () => {
		expect(pagefindMeta('Seite')).toBe('type:Seite')
	})

	it('adds the place as a second key', () => {
		expect(pagefindMeta('Kapitel', 'Bibliothek')).toBe('type:Kapitel, place:Bibliothek')
	})
})
