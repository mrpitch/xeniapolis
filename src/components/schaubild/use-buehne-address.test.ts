import { describe, expect, it } from 'vitest'

import { placeIn } from './use-buehne-address'

const inhalt = { count: 3, keys: ['agora'], verweise: ['agora', 'größe'] }

// The way there and back is in e2e/fixture-build/schaubild-verweise.spec.ts.
describe('placeIn', () => {
	it('reads the Blickpunkt with the chosen label or the picked Verweis beside it', () => {
		expect(placeIn('#blickpunkt-3&beschriftung-agora', inhalt)).toEqual({ nummer: 3, key: 'agora' })
		expect(placeIn('#blickpunkt-3&verweis-gr%C3%B6%C3%9Fe', inhalt)).toEqual({
			nummer: 3,
			verweis: 'größe',
		})
		expect(placeIn('#verweis-agora', inhalt)).toEqual({ verweis: 'agora' })
	})

	it('takes the label where an address names both', () => {
		expect(placeIn('#verweis-agora&beschriftung-agora', inhalt)).toEqual({ key: 'agora' })
	})

	it('reads nothing the stage does not have', () => {
		expect(placeIn('#blickpunkt-4&verweis-garten', inhalt)).toEqual({})
		expect(placeIn('', inhalt)).toEqual({})
	})
})
