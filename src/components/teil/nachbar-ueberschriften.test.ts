import { describe, expect, it } from 'vitest'

import type { BaumTeil } from './baum-teile'
import { nachbarUeberschriften } from './nachbar-ueberschriften'

function teil(id: string, ueberschriften: BaumTeil['ueberschriften'] = []): BaumTeil {
	return { id, url: `/${id}`, title: `Teil ${id}`, isAnhang: false, ueberschriften }
}

const teile = [
	teil('a'),
	teil('b', [
		{ id: 'eins', title: 'Eins', unterueberschriften: [{ id: 'eins-a', title: 'Eins A' }] },
		{ id: 'zwei', title: 'Zwei', unterueberschriften: [] },
	]),
	teil('c', [{ id: 'drei', title: 'Drei', unterueberschriften: [] }]),
]

const inB = { teile, currentTeilId: 'b', previousTeilId: 'a', nextTeilId: 'c' }

describe('nachbarUeberschriften', () => {
	it('names the H2 of an H3 and steps from H2 to H2', () => {
		expect(nachbarUeberschriften({ ...inB, currentUeberschriftId: 'eins-a' })).toEqual({
			currentTitle: 'Eins',
			previous: { url: '/a', title: 'Teil a' },
			next: { url: '/b#zwei', title: 'Zwei', ueberschriftId: 'zwei' },
		})
	})

	it('goes on to the first chapter of the next Teil', () => {
		expect(nachbarUeberschriften({ ...inB, currentUeberschriftId: 'zwei' })).toEqual({
			currentTitle: 'Zwei',
			previous: { url: '/b#eins', title: 'Eins', ueberschriftId: 'eins' },
			next: { url: '/c#drei', title: 'Drei' },
		})
	})

	it('goes back to the last chapter of the previous Teil and ends with the Werk', () => {
		const inC = { teile, currentTeilId: 'c', previousTeilId: 'b', currentUeberschriftId: 'drei' }
		expect(nachbarUeberschriften(inC)).toEqual({
			currentTitle: 'Drei',
			previous: { url: '/b#zwei', title: 'Zwei' },
			next: undefined,
		})
	})

	it('names a Teil without chapters by its title', () => {
		expect(nachbarUeberschriften({ teile, currentTeilId: 'a', nextTeilId: 'b' })).toEqual({
			currentTitle: 'Teil a',
			previous: undefined,
			next: { url: '/b#eins', title: 'Eins' },
		})
	})
})
