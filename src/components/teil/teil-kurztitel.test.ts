import { describe, expect, it } from 'vitest'

import type { Teil } from '@/lib/content'

import { teilKurztitel } from './teil-kurztitel'

const teil: Teil = {
	id: 'werk/teil',
	url: '/werk/teil',
	title: 'Ein langer Titel',
	description: '',
	body: '',
	draft: false,
	rolle: 'teil',
	zustand: 'vollstaendig',
	werkId: 'werk',
	wordCount: 0,
	readingTimeMinutes: 1,
	gapCount: 0,
	outline: [],
	hasOpeningGap: false,
}

describe('teilKurztitel', () => {
	it('names a numbered Teil by its number', () => {
		expect(teilKurztitel({ ...teil, number: 'II' })).toBe('Teil II')
	})

	it('names a Prolog by its role and an Anhang by its Short title', () => {
		expect(teilKurztitel({ ...teil, rolle: 'prolog' })).toBe('Prolog')
		expect(teilKurztitel({ ...teil, rolle: 'anhang' })).toBe('Ein langer Titel')
		expect(teilKurztitel({ ...teil, rolle: 'anhang', shortTitle: 'Kurz' })).toBe('Kurz')
	})
})
