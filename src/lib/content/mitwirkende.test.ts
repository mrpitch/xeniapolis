import { describe, expect, it } from 'vitest'

import { sortPersonen } from './mitwirkende'
import type { Person } from './types'

function person(title: string): Person {
	return {
		id: `wissensstadt/mitwirkende/${title}`,
		title,
		gruppe: 'team',
		aufgabe: 'A',
		url: `/wissensstadt/mitwirkende/${title}`,
	} as Person
}

describe('sortPersonen', () => {
	it('sorts by name with German collation', () => {
		const result = sortPersonen([person('Udo'), person('Ärmel'), person('Zeno')])

		expect(result.map((p) => p.title)).toEqual(['Ärmel', 'Udo', 'Zeno'])
	})

	it('leaves its input untouched', () => {
		const input = [person('B'), person('A')]
		sortPersonen(input)

		expect(input.map((p) => p.title)).toEqual(['B', 'A'])
	})
})
