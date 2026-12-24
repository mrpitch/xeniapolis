import { describe, expect, it } from 'vitest'

import { findCurrentHeading } from './find-current-heading'

const middle = { landingOffset: 24, viewportHeight: 800, scrolled: 1000, remaining: 5000 }
const end = { landingOffset: 24, viewportHeight: 800, scrolled: 6000, remaining: 0 }

describe('findCurrentHeading', () => {
	it('takes the first heading before any has passed the upper quarter', () => {
		const headings = [
			{ id: 'a', top: 500 },
			{ id: 'b', top: 900 },
		]
		expect(findCurrentHeading(headings, middle)).toBe('a')
	})

	it('takes the last heading that has passed the upper quarter', () => {
		const headings = [
			{ id: 'a', top: -900 },
			{ id: 'b', top: 150 },
			{ id: 'c', top: 300 },
		]
		expect(findCurrentHeading(headings, middle)).toBe('b')
	})

	it('keeps the heading just jumped to when the next one follows closely', () => {
		const headings = [
			{ id: 'a', top: 24 },
			{ id: 'b', top: 100 },
		]
		expect(findCurrentHeading(headings, { ...middle, targetId: 'a' })).toBe('a')
		expect(findCurrentHeading(headings, middle)).toBe('b')
	})

	it('ignores a target the reader has scrolled away from', () => {
		const headings = [
			{ id: 'a', top: -2000 },
			{ id: 'b', top: 100 },
		]
		expect(findCurrentHeading(headings, { ...middle, targetId: 'a' })).toBe('b')
	})

	it('takes the target, or the last heading in view, at the end of the page', () => {
		const headings = [
			{ id: 'a', top: -100 },
			{ id: 'b', top: 400 },
			{ id: 'c', top: 600 },
		]
		expect(findCurrentHeading(headings, { ...end, targetId: 'b' })).toBe('b')
		expect(findCurrentHeading(headings, end)).toBe('c')
	})

	it('gives every short chapter at the end its turn while scrolling', () => {
		const passed = Array.from({ length: 13 }, (_, step) => {
			const remaining = 600 - step * 50
			return findCurrentHeading(
				[
					{ id: 'a', top: remaining - 100 },
					{ id: 'b', top: remaining + 300 },
					{ id: 'c', top: remaining + 500 },
				],
				{ ...end, scrolled: 6000 - remaining, remaining },
			)
		})
		expect([...new Set(passed)]).toEqual(['a', 'b', 'c'])
	})

	it('starts at the first heading on a page that hardly scrolls', () => {
		const headings = [
			{ id: 'a', top: 300 },
			{ id: 'b', top: 500 },
		]
		for (const remaining of [0, 40]) {
			expect(findCurrentHeading(headings, { ...middle, scrolled: 0, remaining })).toBe('a')
		}
	})

	it('has nothing to name without a heading', () => {
		expect(findCurrentHeading([], middle)).toBeUndefined()
	})
})
