import { describe, expect, it } from 'vitest'

import type { OutlineEintrag, Teil } from '@/lib/content'

import { toBaumTeile } from './baum-teile'

function teil(id: string, outline: readonly OutlineEintrag[], rolle: Teil['rolle'] = 'teil'): Teil {
	return {
		id,
		url: `/${id}`,
		title: id,
		description: '',
		body: '',
		draft: false,
		rolle,
		zustand: 'vollstaendig',
		werkId: 'werk',
		wordCount: 0,
		readingTimeMinutes: 1,
		gapCount: 0,
		hasOpeningGap: false,
		outline,
	}
}

const outline: OutlineEintrag[] = [
	{ id: 'vorab', title: 'Vorab', level: 3, hasGap: false },
	{ id: 'eins', title: 'Eins', level: 2, hasGap: false },
	{ id: 'eins-a', title: 'Eins A', level: 3, hasGap: false },
	{ id: 'zwei', title: 'Zwei', level: 2, hasGap: false },
]

describe('toBaumTeile', () => {
	it('puts each H3 below its H2, and one before the first H2 beside it', () => {
		const [current] = toBaumTeile([teil('a', outline)], 'a')

		expect(current?.ueberschriften).toEqual([
			{ id: 'vorab', title: 'Vorab', unterueberschriften: [] },
			{ id: 'eins', title: 'Eins', unterueberschriften: [{ id: 'eins-a', title: 'Eins A' }] },
			{ id: 'zwei', title: 'Zwei', unterueberschriften: [] },
		])
	})

	it('says which heading has only a number', () => {
		const untitled: OutlineEintrag[] = [
			{ id: '4', title: '4.', level: 2, hasGap: false },
			{ id: '4-1', title: '4.1', level: 3, hasGap: false },
		]

		expect(toBaumTeile([teil('a', untitled)], 'a')[0]?.ueberschriften).toEqual([
			{
				id: '4',
				title: '4. Ohne Titel',
				unterueberschriften: [{ id: '4-1', title: '4.1 Ohne Titel' }],
			},
		])
	})

	it('leaves the H3 of every other Teil out', () => {
		const [, other] = toBaumTeile([teil('a', []), teil('b', outline, 'anhang')], 'a')

		expect(other?.isAnhang).toBe(true)
		expect(other?.ueberschriften.flatMap(({ unterueberschriften }) => unterueberschriften)).toEqual(
			[],
		)
	})
})
