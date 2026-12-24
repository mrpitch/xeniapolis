import { describe, expect, it } from 'vitest'

import { teilUmfang } from './teil-umfang'

describe('teilUmfang', () => {
	it('gives the date of the text, the words and the minutes', () => {
		expect(teilUmfang({ stand: '22. Januar 2025', wordCount: 9789, readingTimeMinutes: 49 })).toBe(
			'Stand:\u00a022. Januar 2025 · 9.789\u00a0Wörter · 49\u00a0Min.',
		)
	})

	it('counts in hours from 60 minutes on', () => {
		expect(teilUmfang({ stand: '1998', wordCount: 18080, readingTimeMinutes: 91 })).toBe(
			'Stand:\u00a01998 · 18.080\u00a0Wörter · 1\u00a0Std. 31\u00a0Min.',
		)
		expect(teilUmfang({ stand: '1998', wordCount: 24000, readingTimeMinutes: 120 })).toBe(
			'Stand:\u00a01998 · 24.000\u00a0Wörter · 2\u00a0Std.',
		)
	})
})
