import { describe, expect, it } from 'vitest'

import { stepOf } from './use-step-keys'

const PLAIN = { altKey: false, ctrlKey: false, metaKey: false, shiftKey: false }

describe('stepOf', () => {
	it.each([
		['ArrowRight', {}, 1],
		['ArrowLeft', {}, -1],
		['ArrowUp', {}, undefined],
		['ArrowRight', { shiftKey: true }, undefined],
		['ArrowLeft', { altKey: true }, undefined],
	])('takes %s with %o as %s', (key, modifiers, step) => {
		expect(stepOf({ key, ...PLAIN, ...modifiers })).toBe(step)
	})
})
