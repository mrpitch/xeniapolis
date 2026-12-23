import { describe, expect, it } from 'vitest'

import { formatReadingTime } from './format-reading-time'

describe('formatReadingTime', () => {
	it.each([
		[37, '37 Min.'],
		[60, '1 Std.'],
		[101, '1 Std. 41 Min.'],
	])('writes %i minutes as %s', (minutes, text) => {
		expect(formatReadingTime(minutes)).toBe(text)
	})
})
