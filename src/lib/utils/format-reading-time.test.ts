import { describe, expect, it } from 'vitest'

import { formatReadingTime } from './format-reading-time'

describe('formatReadingTime', () => {
	it.each([
		[37, '37\u00a0Min.'],
		[60, '1\u00a0Std.'],
		[101, '1\u00a0Std. 41\u00a0Min.'],
	])('writes %i minutes as %s', (minutes, text) => {
		expect(formatReadingTime(minutes)).toBe(text)
	})
})
