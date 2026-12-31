import { describe, expect, it } from 'vitest'

import { sceneSchema } from './scene'
import { verwandteOf } from './schaubild-verweis'
import type { Schaubild } from './types'

const BOX = { x: 0, y: 0, width: 10, height: 10 }

interface Label {
	id: string
	text: string
	parent?: string
}

function schaubild(id: string, labels: readonly (Label | string)[]): Schaubild {
	const nodes = labels.map((label, index) => {
		const { text, ...node } = typeof label === 'string' ? { id: `n${index}`, text: label } : label
		const paragraphs = text.split('\n').map((line) => ({ align: 'left', runs: [{ text: line }] }))
		return { ...BOX, ...node, kind: 'shape', shape: 'rect', text: { anchor: 'top', paragraphs } }
	})
	const frame = { ...BOX, kind: 'frame', id: 'folie', slideWidth: 10, slideHeight: 10 }
	return {
		id,
		url: `/${id}`,
		title: id,
		description: id,
		draft: false,
		werkId: 'werk',
		enthaelt: [],
		scene: sceneSchema.parse({
			width: 100,
			height: 100,
			background: '#ffffff',
			nodes: [frame, ...nodes],
		}),
	}
}

function sharedTexts(a: readonly (Label | string)[], b: readonly (Label | string)[]) {
	const [verwandtes] = verwandteOf('a', [schaubild('a', a), schaubild('b', b)])
	return verwandtes?.verweise.map(({ text }) => text) ?? []
}

describe('verwandteOf', () => {
	it('has exactly the labels two scenes share, by alphabet', () => {
		const a = ['Zukunft', 'Nur hier', 'Ärmel', 'Begegnung']
		const b = ['Begegnung', 'Zukunft', 'Nur dort', 'Ärmel']

		expect(sharedTexts(a, b)).toEqual(['Ärmel', 'Begegnung', 'Zukunft'])
		expect(sharedTexts(b, a)).toEqual(['Ärmel', 'Begegnung', 'Zukunft'])
	})

	it.each<[string, string, string]>([
		['the same word', 'Zukunft', 'Zukunft'],
		['another case', 'ZUKUNFT', 'Zukunft'],
		['a hyphen of a line break', 'Welt-\nSichten', 'Weltsichten'],
		['blanks and punctuation', 'Umkehr  des Denkens!', 'Umkehr des\nDenkens'],
		['a slash', 'Klima/Umwelt-Problem', 'Klima/Umweltproblem'],
		['exactly five characters', 'Input', 'Input'],
		['a number that belongs to a term', '4 Hypo-Thesen', '4 Hypothesen'],
		['a term with a year', 'Agenda 2030', 'Agenda 2030'],
		['a short term with a year', 'Ziel 2030', 'Ziel 2030'],
		['a term with two years', 'Rio 1992 2012', 'Rio 1992 – 2012'],
		['a version that is no house number', 'Arbeitsplatz 4.0', 'Arbeitsplatz 4.0'],
		['a month in a term', 'Maifeier 2020', 'Maifeier 2020'],
		['a way with a number', 'Der Weg 3', 'Der Weg 3'],
	])('connects %s', (_, a, b) => {
		expect(sharedTexts([a], [b])).toEqual([a.replace(/\s+/g, ' ')])
	})

	it.each<[string, string, string?]>([
		['another word', 'Zukunft', 'Herkunft'],
		['a part of a label', 'Zukunft', 'Die Zukunft'],
		['an umlaut', 'Fordern', 'Fördern'],
		['fewer than five characters', 'Wozu?'],
		['a year', '2050'],
		['a long number', '20200809 1444'],
		['a sum with a symbol', '2050: CO2 = 0'],
		['the version of a slide', '28v47'],
		['a date in digits', '12.09.2020'],
		['a date in words', '12. September 2020'],
		['a month with its year', 'Sept. 2020'],
		['a day with its date', 'Montag, 4. Mai 2020'],
		['an address on the web', 'www.example.org'],
		['a domain in a line', 'Mehr auf beispiel.de'],
		['a mail address', 'post@example.org'],
		['a street', 'Beispielstr. 12'],
		['a square', 'Marktplatz 5'],
		['a town', '12345 Musterstadt'],
		['a month', 'April'],
		['a day', 'Donnerstag'],
		['the signature of the author', 'helmvolk'],
		['the name of the author', 'Helmut Volkmann'],
		['the name of the author with the title', 'Dr. Helmut Volkmann'],
		['nothing but blanks', '      '],
	])('leaves out %s', (_, a, b = a) => {
		expect(sharedTexts([a], [b])).toEqual([])
	})

	it('leaves out the labels of an embedded slide', () => {
		const embedded = { id: 'innen', text: 'Zukunft', parent: 'folie' }

		expect(sharedTexts([embedded], ['Zukunft'])).toEqual([])
		expect(sharedTexts(['Zukunft'], [embedded])).toEqual([])
	})

	it('names every node of a label that stands on the sheet twice', () => {
		const twice = [
			{ id: 'oben', text: 'Welt-Sichten' },
			{ id: 'unten', text: 'Weltsichten' },
		]
		const [verwandtes] = verwandteOf('a', [schaubild('a', twice), schaubild('b', ['Weltsichten'])])

		expect(verwandtes.verweise).toEqual([
			{ key: 'weltsichten', text: 'Welt-Sichten', nodeIds: ['oben', 'unten'] },
		])
	})

	it('lists only the Schaubilder that share a label, in their order', () => {
		const all = [
			schaubild('c', ['Zukunft']),
			schaubild('a', ['Zukunft', 'Begegnung']),
			schaubild('d', ['Herkunft']),
			schaubild('b', ['Begegnung', 'Zukunft']),
		]
		const verwandte = verwandteOf('a', all).map(({ schaubild: { id }, verweise }) => [
			id,
			verweise.map(({ key }) => key),
		])

		expect(verwandte).toEqual([
			['c', ['zukunft']],
			['b', ['begegnung', 'zukunft']],
		])
		expect(verwandteOf('fehlt', all)).toEqual([])
	})
})
