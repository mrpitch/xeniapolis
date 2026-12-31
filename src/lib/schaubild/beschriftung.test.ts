import { describe, expect, it } from 'vitest'

import { sceneSchema } from '@/lib/content'

import { beschriftungsFinder, tieLesegang } from './beschriftung'

type Fields = Record<string, unknown>

// Nodes with these labels, a line of the label per entry. Each has its own label as its ID.
function nodesWith(...labels: (string[] | Fields)[]) {
	return sceneSchema.parse({
		width: 1280,
		height: 720,
		background: '#000000',
		nodes: labels.map((label) => {
			const { lines, ...fields } = Array.isArray(label) ? { lines: label } : label
			const texts = lines as string[]
			return {
				kind: 'shape',
				id: texts.join('|'),
				shape: 'rect',
				x: 0,
				y: 0,
				width: 40,
				height: 20,
				text: {
					anchor: 'middle',
					paragraphs: texts.map((text) => ({ align: 'center', runs: [{ text }] })),
				},
				...fields,
			}
		}),
	}).nodes
}

function circle(words: string, id = words) {
	return { lines: [words], id, shape: 'ellipse', fill: '#ffffff' }
}

// The tied words of a text, each with the nodes it stands for.
function tiedIn(text: string, ...labels: Parameters<typeof nodesWith>) {
	const { beschriftungen, find } = beschriftungsFinder(nodesWith(...labels))
	const idsByKey = new Map(beschriftungen.map(({ key, nodeIds }) => [key, nodeIds]))
	const pieces = find(text)
	expect(pieces.map((piece) => piece.text).join('')).toBe(text)
	return pieces.flatMap((piece) =>
		piece.keys ? [[piece.text, piece.keys.flatMap((key) => idsByKey.get(key))]] : [],
	)
}

describe('the words of a text that stand as labels in the picture (issue #371)', () => {
	it.each<[string, string, string[], string[]]>([
		['the full text', 'Hier liegt die AGORA.', ['AGORA'], ['AGORA']],
		[
			'two words over a line break',
			'Der Großer\nBasar ist auf.',
			['Großer Basar'],
			['Großer\nBasar'],
		],
		['an ending more', 'des Kontextwissens', ['Kontextwissen'], ['Kontextwissens']],
		[
			'an ending less',
			'eine Planetarische Vision',
			['Planetarischer Vision'],
			['Planetarische Vision'],
		],
		[
			'another ending',
			'zur Planetarischen Vision',
			['Planetarische Vision'],
			['Planetarischen Vision'],
		],
		['an ending on a short word', 'am Ende des Weges', ['Weges'], ['Weges']],
		['the dative of a plural', 'nach Leitbildern', ['Leitbilder'], ['Leitbildern']],
		['an ending on a word that seems to have one', 'des Wassers', ['Wasser'], ['Wassers']],
		['a plural of such a word', 'zwei Visionen', ['Vision'], ['Visionen']],
		['no other form of a stop word either', 'Ziel und Region', ['Ziel'], []],
		['no singular of a stop word', 'eine Institution', ['Institution'], []],
		['the first line', 'Der Kurs VitaFutur gilt.', ['Kurs VitaFutur', '2,0'], ['Kurs VitaFutur']],
		[
			'the first line with words',
			'Das Wissen lebt: Kreation.',
			['  ', 'Kreation', 'von Neuem'],
			['Kreation'],
		],
		['no other line', 'Eliten und Experten', ['Zu Beteiligende', 'Eliten'], []],
		[
			'without a leading letter',
			'die Weg-Ziel-Markierung',
			[' W Weg-Ziel-Markierung'],
			['Weg-Ziel-Markierung'],
		],
		['a closed hyphen', 'zum Auf-Bruch', ['Auf-', ' ', 'Bruch'], ['Auf-Bruch']],
		[
			'a closed syllable',
			'das Beteiligungspotenzial',
			['Beteiligungs-', 'potenzial'],
			['Beteiligungspotenzial'],
		],
		['no half of a broken word', 'Auf und ab', ['Auf-', 'Bruch'], []],
		[
			'without its last sign',
			'die Umkehr des Denkens',
			['Umkehr des Denkens!'],
			['Umkehr des Denkens'],
		],
		['no part of a word', 'Weltsichtenbild und Welt-Narrative', ['Weltsichten'], []],
		['no part of a word with a hyphen', 'die Narrative-Karte', ['Narrative'], []],
		['no code', 'das HF und D2', ['HF'], []],
		['no word on the stop list', 'Die Zukunft der Menschen', ['Zukunft'], []],
		[
			'no form of a word on the stop list',
			'mit Institution und Perspektive',
			['Institutionen'],
			[],
		],
		['no first line on the stop list', 'Unser Planet', ['P Unser', 'Garten'], []],
		['no number outside a label', 'im Jahr 2050', ['2050'], []],
	])('finds %s', (_name, text, lines, words) => {
		expect(tiedIn(text, lines)).toEqual(words.map((word) => [word, [lines.join('|')]]))
	})

	it('takes the longest label, and every place of it', () => {
		expect(
			tiedIn('Die Ziel-Arena, die Arena und die Neue Arena', ['Arena'], ['Neue Arena']),
		).toEqual([
			['Arena', ['Arena']],
			['Neue Arena', ['Neue Arena']],
		])
	})

	it('ties a word to every label it stands for, the one with just this text first', () => {
		expect(tiedIn('Großer Basar', ['Großer Basar', 'im Osten'], ['Großer Basar'])).toEqual([
			['Großer Basar', ['Großer Basar', 'Großer Basar|im Osten']],
		])
	})

	it('takes one label for all nodes that carry it', () => {
		const labels = [['Narrative'], { lines: ['Narrative'], id: 'zweites' }]
		expect(tiedIn('Narrative', ...labels)).toEqual([['Narrative', ['Narrative', 'zweites']]])
	})

	it('calls a label by its first line only if that is a name', () => {
		const { beschriftungen } = beschriftungsFinder(
			nodesWith(['Zu Beteiligende', 'Eliten, Experten'], ['Der', 'Brunnen'], ['Auf-', 'Bruch']),
		)
		expect(beschriftungen.map(({ text }) => text)).toEqual([
			'Zu Beteiligende',
			'Der Brunnen',
			'Auf- Bruch',
		])
	})

	it('answers to every way a label is written on the sheet', () => {
		const labels = [['Welt-', 'Sichten'], ['Weltsichten']]
		const both = ['Welt-|Sichten', 'Weltsichten']
		expect(tiedIn('Weltsichten und Welt-Sichten', ...labels)).toEqual([
			['Weltsichten', both],
			['Welt-Sichten', both],
		])
	})

	it('ties a word to both labels that differ by an ending', () => {
		expect(tiedIn('die Visionen', ['Vision'], ['Visionen'])).toEqual([
			['Visionen', ['Visionen', 'Vision']],
		])
	})

	it('leaves out the labels of an embedded slide', () => {
		const frame = { kind: 'frame', id: 'folie', x: 0, y: 0, width: 9, height: 9 }
		const { nodes } = sceneSchema.parse({
			width: 10,
			height: 10,
			background: '#000000',
			nodes: [
				{ ...frame, slideWidth: 9, slideHeight: 9 },
				{ ...nodesWith(['Narrative'])[0], parent: 'folie' },
			],
		})
		expect(beschriftungsFinder(nodes).find('Narrative')).toEqual([{ text: 'Narrative' }])
	})
})

describe('the numbered circles', () => {
	const circles = ['3', '4', '9', '11', '13', '15', '17'].map((number) => circle(number))

	it.each<[string, string[]]>([
		['die Schleifen (13, 15, 17) zur', ['13', '15', '17']],
		['die Schleifen (13,15,17) zur', ['13', '15', '17']],
		['die Bahnen (horizontal; 3-4, 9–11, 7) sind', ['3', '4', '9', '11']],
		['die Schleifen (13 15 17) zur', ['13', '15', '17']],
		['die Schleifen (13; 15) zur', ['13', '15']],
		['die Schleifen (13, 15 und 17) zur', ['13', '15', '17']],
		['die Bahnen (3 bis 4) sind', ['3', '4']],
		['bis zur (3) hin', ['3']],
		['die 13 Schleifen, 15 und 17', []],
		['als Ganzes (Abschnitt 3)', []],
		['im Jahr (2015) und (13 Jahre)', []],
		['3, 4', []],
	])('are named in the brackets of "%s"', (text, numbers) => {
		expect(tiedIn(text, ...circles)).toEqual(numbers.map((number) => [number, [number]]))
	})

	it.each(['9-15', '9 – 15', '9 bis 15'])('are one word for all in the range "%s"', (range) => {
		expect(tiedIn(`die Bahnen (3, ${range}) sind`, ...circles)).toEqual([
			['3', ['3']],
			[range, ['9', '11', '13', '15']],
		])
	})

	it('are part of a label that has them in its own words', () => {
		expect(tiedIn('Der Weg (3) endet', { lines: ['Weg (3)'], id: 'weg' }, ...circles)).toEqual([
			['Weg (3)', ['weg']],
		])
	})

	it.each<[string, Fields]>([
		['the same number', { lines: ['13'], id: 'zahl' }],
		['a measurement', { lines: ['13‘‘'], id: 'mass', fill: '#c00000' }],
		['a number in an ellipse', circle('13.', 'punkt')],
	])('are circles only, not a form with %s', (_name, label) => {
		expect(tiedIn('(13)', label)).toEqual([])
		expect(tiedIn('(13)', label, circle('13', 'kreis'))).toEqual([['13', ['kreis']]])
	})
})

describe('tieLesegang', () => {
	const nodes = nodesWith(['Der Brunnen'], ['Holzbank'], ['Zaun'], circle('1'))
	const lesegang = [
		{ title: 'A', lesehilfe: 'Der Brunnen (1).', saetze: ['Eine Holzbank.', 'Nichts.'] },
		{ title: 'B', lesehilfe: 'Leer.', saetze: ['Die Holzbänke. Der Holzbank.'] },
	]

	it('names the Blickpunkte of each label the text has, and leaves out the others', () => {
		expect(tieLesegang(lesegang, nodes).beschriftungen).toEqual([
			{ key: 'derbrunnen', text: 'Der Brunnen', nodeIds: ['Der Brunnen'], blickpunkte: [1] },
			{ key: 'holzbank', text: 'Holzbank', nodeIds: ['Holzbank'], blickpunkte: [1, 2] },
			{ key: '1', text: '1', nodeIds: ['1'], blickpunkte: [1] },
		])
	})

	it('keeps the rest of a Blickpunkt and cuts its texts into pieces', () => {
		expect(tieLesegang(lesegang, nodes).lesegang[0]).toEqual({
			title: 'A',
			lesehilfe: [
				{ text: 'Der Brunnen', keys: ['derbrunnen'] },
				{ text: ' (' },
				{ text: '1', keys: ['1'] },
				{ text: ').' },
			],
			saetze: [
				[{ text: 'Eine ' }, { text: 'Holzbank', keys: ['holzbank'] }, { text: '.' }],
				[{ text: 'Nichts.' }],
			],
		})
	})
})
