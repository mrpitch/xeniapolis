import { describe, expect, it } from 'vitest'

import { formatNumber } from './format-number'

describe('formatNumber', () => {
	it('groups the digits by thousands', () => {
		expect([980, 7375, 88079].map(formatNumber)).toEqual(['980', '7.375', '88.079'])
	})
})
