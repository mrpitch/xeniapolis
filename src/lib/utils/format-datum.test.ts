import { describe, expect, it } from 'vitest'

import { formatDatum } from './format-datum'

describe('formatDatum', () => {
	it('is as precise as the date, and no more', () => {
		expect(['1993', '2022-08', '2015-09-05'].map(formatDatum)).toEqual([
			'1993',
			'August 2022',
			'5. September 2015',
		])
	})
})
