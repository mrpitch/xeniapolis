import { describe, expect, it } from 'vitest'

import { bibliothekTypHref, parseBibliothekTyp } from './bibliothek-typ'

describe('parseBibliothekTyp', () => {
	it('maps the three real query values to their kind', () => {
		expect(parseBibliothekTyp('aufsatz')).toBe('aufsatz')
		expect(parseBibliothekTyp('dossier')).toBe('dossier')
		expect(parseBibliothekTyp('mosaik')).toBe('mosaikBaustein')
	})

	it('falls back to "alle" for no `typ` and for an unknown value (issue #182)', () => {
		expect(parseBibliothekTyp(null)).toBe('alle')
		expect(parseBibliothekTyp('literatur')).toBe('alle')
		expect(parseBibliothekTyp('')).toBe('alle')
	})
})

describe('bibliothekTypHref', () => {
	it('is the Bibliothek-Liste’s own URL for "alle", and a shareable `?typ=` address for the rest', () => {
		expect(bibliothekTypHref('/wissensstadt/bibliothek', 'alle')).toBe('/wissensstadt/bibliothek')
		expect(bibliothekTypHref('/wissensstadt/bibliothek', 'dossier')).toBe(
			'/wissensstadt/bibliothek?typ=dossier',
		)
		expect(bibliothekTypHref('/wissensstadt/bibliothek', 'mosaikBaustein')).toBe(
			'/wissensstadt/bibliothek?typ=mosaik',
		)
	})
})
