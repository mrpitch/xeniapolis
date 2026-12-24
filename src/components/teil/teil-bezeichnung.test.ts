import { describe, expect, it } from 'vitest'

import type { Teil } from '@/lib/content'

import { teilBezeichnung } from './teil-bezeichnung'

describe('teilBezeichnung', () => {
	it.each([
		[{ rolle: 'teil', number: 'II' }, 'Teil II'],
		[{ rolle: 'prolog' }, 'Prolog'],
		[{ rolle: 'anhang' }, 'Anhang'],
	])('names %o as %s', (teil, label) => {
		expect(teilBezeichnung(teil as Teil)).toBe(label)
	})
})
