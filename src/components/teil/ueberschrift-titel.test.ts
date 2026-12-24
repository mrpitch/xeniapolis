import { describe, expect, it } from 'vitest'

import { ueberschriftTitel } from './ueberschrift-titel'

describe('ueberschriftTitel', () => {
	it.each([
		['4.3', '4.3 Ohne Titel'],
		['4.', '4. Ohne Titel'],
		['3.2.1', '3.2.1 Ohne Titel'],
		['IV.', 'IV. Ohne Titel'],
	])('says that a heading with only the number %s has no title', (title, expected) => {
		expect(ueberschriftTitel(title)).toBe(expected)
	})

	it.each(['4.1 Auf dem Wege', 'Vision', 'A. Viertel der Annäherung', '1998', ''])(
		'leaves %j as it is',
		(title) => {
			expect(ueberschriftTitel(title)).toBe(title)
		},
	)
})
