import { describe, expect, it } from 'vitest'

import { teilUmfang } from './teil-umfang'

describe('teilUmfang', () => {
	it('gives the date of the text, the words and the minutes', () => {
		expect(teilUmfang({ stand: '22. Januar 2025', wordCount: 9789, readingTimeMinutes: 49 })).toBe(
			'Stand: 22. Januar 2025 · 9.789\u00a0Wörter · 49 Min.',
		)
	})

	it('leaves an unknown date out', () => {
		expect(teilUmfang({ wordCount: 12000, readingTimeMinutes: 60 })).toBe(
			'12.000\u00a0Wörter · 1 Std.',
		)
	})

	it('counts in hours from 60 minutes on', () => {
		expect(teilUmfang({ wordCount: 18080, readingTimeMinutes: 91 })).toBe(
			'18.080\u00a0Wörter · 1 Std. 31 Min.',
		)
		expect(teilUmfang({ wordCount: 24000, readingTimeMinutes: 120 })).toBe(
			'24.000\u00a0Wörter · 2 Std.',
		)
	})
})
