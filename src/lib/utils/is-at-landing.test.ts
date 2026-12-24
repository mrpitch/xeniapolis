import { describe, expect, it } from 'vitest'

import { isAtLanding } from './is-at-landing'

describe('isAtLanding', () => {
	it('is the top edge in the middle of the page', () => {
		const middle = { viewportHeight: 800, remaining: 5000, landingOffset: 24 }
		expect(isAtLanding({ ...middle, top: 24 })).toBe(true)
		expect(isAtLanding({ ...middle, top: 100 })).toBe(false)
		expect(isAtLanding({ ...middle, top: -1 })).toBe(false)
	})

	it('is further down below a sticky bar', () => {
		const middle = { viewportHeight: 800, remaining: 5000, landingOffset: 96 }
		expect(isAtLanding({ ...middle, top: 96 })).toBe(true)
		expect(isAtLanding({ ...middle, top: 120 })).toBe(false)
	})

	it('is the whole screen at the end of the page', () => {
		const end = { viewportHeight: 800, remaining: 0, landingOffset: 24 }
		expect(isAtLanding({ ...end, top: 600 })).toBe(true)
		expect(isAtLanding({ ...end, top: 900 })).toBe(false)
		expect(isAtLanding({ ...end, top: -1 })).toBe(false)
	})
})
