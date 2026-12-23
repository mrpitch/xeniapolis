import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

import { buildContentGraph } from '@/lib/content'

import { formatEyebrow, formatStand, formatWoerter } from './umfang'

const graph = buildContentGraph(
	path.join(path.dirname(fileURLToPath(import.meta.url)), '__fixtures__/werk-detail-valid'),
)
const [prolog, ersterTeil, zweiterTeil, anhang] = graph.getTeileByWerk(
	'atelier-fuer-innovationen/ein-werk',
)

describe('formatWoerter', () => {
	it('counts one word and many', () => {
		expect([formatWoerter(1), formatWoerter(88079)]).toEqual(['1 Wort', '88.079 Wörter'])
	})
})

describe('formatEyebrow', () => {
	it('counts the numbered Teile and names a Prolog, but no Anhang', () => {
		expect(formatEyebrow([prolog, ersterTeil])).toBe('Werk · Prolog und 1 Teil')
		expect(formatEyebrow([ersterTeil, zweiterTeil, anhang])).toBe('Werk · 2 Teile')
	})
})

describe('formatStand', () => {
	it('names what the Werk is made of, and its whole length', () => {
		expect(
			formatStand('1998, unvollendet', [
				{ ...prolog, wordCount: 8358 },
				{ ...ersterTeil, wordCount: 16194 },
				{ ...anhang, wordCount: 17118 },
			]),
		).toBe('Stand: 1998, unvollendet · Prolog, 1 Teil, Anhang · 41.670 Wörter')
	})
})
