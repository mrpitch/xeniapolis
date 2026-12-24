import { describe, expect, it } from 'vitest'

import { ueberschriftIds } from './ueberschrift-ids'

const teil = {
	id: 'a',
	url: '/a',
	title: 'A',
	isAnhang: false,
	ueberschriften: [
		{ id: 'eins', title: 'Eins', unterueberschriften: [{ id: 'eins-a', title: 'Eins A' }] },
		{ id: 'zwei', title: 'Zwei', unterueberschriften: [] },
	],
}

describe('ueberschriftIds', () => {
	it('lists the H2 and H3 of one Teil in the order of the text', () => {
		expect(ueberschriftIds([{ ...teil, id: 'b' }, teil], 'a')).toEqual(['eins', 'eins-a', 'zwei'])
		expect(ueberschriftIds([teil], 'unknown')).toEqual([])
	})
})
