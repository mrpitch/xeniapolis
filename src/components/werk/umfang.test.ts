import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

import { buildContentGraph } from '@/lib/content'

import { formatEyebrow, formatStand, formatUmfang, formatWoerter } from './umfang'

const graph = buildContentGraph(
	path.join(path.dirname(fileURLToPath(import.meta.url)), '__fixtures__/werk-detail-valid'),
)
const [prolog, ersterTeil, zweiterTeil, anhang] = graph.getTeileByWerk(
	'atelier-fuer-innovationen/ein-werk',
)

describe('formatWoerter', () => {
	it('counts one word and many', () => {
		expect([formatWoerter(1), formatWoerter(88079)]).toEqual(['1\u00a0Wort', '88.079\u00a0Wörter'])
	})
})

describe('formatEyebrow', () => {
	it('counts the numbered Teile and names a Prolog, but no Anhang', () => {
		expect(formatEyebrow([prolog, ersterTeil])).toBe('Werk · Prolog und 1\u00a0Teil')
		expect(formatEyebrow([ersterTeil, zweiterTeil, anhang])).toBe('Werk · 2\u00a0Teile')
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
		).toBe('Stand:\u00a01998, unvollendet · Prolog, 1\u00a0Teil, Anhang · 41.670\u00a0Wörter')
	})
})

describe('formatUmfang', () => {
	it('names the gaps at the end, and the one Teil of a short Werk', () => {
		expect(
			formatUmfang({ stand: '1999', gapCount: 2 }, [prolog, { ...ersterTeil, wordCount: 1200 }]),
		).toMatch(/^Stand:\u00a01999 · Prolog, 1\u00a0Teil · 1\.\d{3}\u00a0Wörter · 2\u00a0Lücken$/)
		expect(formatUmfang({ stand: '1998', gapCount: 1 }, [{ ...ersterTeil, wordCount: 8002 }])).toBe(
			'Stand:\u00a01998 · 1\u00a0Teil · 8.002\u00a0Wörter · 1\u00a0Lücke',
		)
	})

	it('says nothing about gaps when there are none', () => {
		expect(formatUmfang({ stand: '1998', gapCount: 0 }, [{ ...ersterTeil, wordCount: 8002 }])).toBe(
			'Stand:\u00a01998 · 1\u00a0Teil · 8.002\u00a0Wörter',
		)
	})
})
