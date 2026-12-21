import { describe, expect, it } from 'vitest'

import { rewriteQuery } from './rewrite-query'

describe('rewriteQuery', () => {
	it('leaves a word with no known variant unchanged', () => {
		expect(rewriteQuery('Rundgang')).toEqual(['Rundgang'])
	})

	it('adds the old-spelling variant for a vocabulary word (letter-insertion)', () => {
		expect(rewriteQuery('Tür')).toEqual(['Tür', 'thür'])
		expect(rewriteQuery('Teil')).toEqual(['Teil', 'theil'])
	})

	it('adds every compound and misspelling variant for a word in more than one group', () => {
		const variants = rewriteQuery('Gesellschaft')
		expect(variants).toContain('Gesellschaft')
		expect(variants).toContain('wissensgesellschaft')
		expect(variants).toContain('geselschaft')
		expect(variants).toHaveLength(3)
	})

	it('adds the ASCII-umlaut/ß variant for a word no vocabulary group lists', () => {
		expect(rewriteQuery('dass')).toEqual(['dass', 'daß'])
		expect(rewriteQuery('strasse')).toEqual(['strasse', 'straße'])
	})

	it('is case-insensitive looking a word up, but the vocabulary variant stays lowercase', () => {
		expect(rewriteQuery('TÜR')).toEqual(['TÜR', 'thür'])
	})

	it('substitutes only the matching word of a multi-word query, leaving the rest as typed', () => {
		expect(rewriteQuery('Alte Gesellschaft')).toEqual(
			expect.arrayContaining(['Alte Gesellschaft', 'Alte wissensgesellschaft', 'Alte geselschaft']),
		)
	})

	it('does not rewrite a word whose ASCII-umlaut transform is a no-op', () => {
		expect(rewriteQuery('Archiv')).toEqual(['Archiv'])
	})
})
