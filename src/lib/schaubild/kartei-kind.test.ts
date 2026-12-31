import { describe, expect, it } from 'vitest'

import { sceneSchema } from '@/lib/content'

import { isOfKind, karteiKind, kindsIn, wordsOf } from './kartei-kind'

const LARGE = { width: 200, height: 100 }

function kindOf(fields: Record<string, unknown>, words?: string) {
	const text = words !== undefined && {
		text: { anchor: 'middle', paragraphs: [{ align: 'center', runs: [{ text: words }] }] },
	}
	const { nodes } = sceneSchema.parse({
		width: 1280,
		height: 720,
		background: '#000000',
		nodes: [{ kind: 'shape', id: 'n1', x: 0, y: 0, width: 40, height: 20, ...text, ...fields }],
	})
	return karteiKind(nodes[0])
}

describe('karteiKind', () => {
	it.each([
		['a yellow road', { shape: 'rect', fill: '#ffff00' }, undefined, 'bahn'],
		['a yellow road turned by 90°', { shape: 'rect', fill: '#ffff00', rotation: 90 }, '', 'bahn'],
		[
			'a yellow road across the grid',
			{ shape: 'rect', fill: '#ffff00', rotation: 45 },
			'',
			'querung',
		],
		[
			'a stop on the way, whatever its colour',
			{ shape: 'ellipse', fill: '#5b9bd5' },
			'Auf-   Bruch',
			'halt',
		],
		['a stop on a yellow ground', { shape: 'rect', fill: '#ffff00' }, 'Großer Basar', 'halt'],
		['a large pale area', { shape: 'rect', fill: '#dae3f3', ...LARGE }, undefined, 'feld'],
		[
			'a large pale area of an embedded slide',
			{ shape: 'rect', fill: '#dae3f3', width: 20, height: 10, scale: 0.1 },
			undefined,
			'feld',
		],
		['a numbered circle', { shape: 'ellipse', fill: '#ffffff' }, '22', 'marke'],
		['a circle with a letter', { shape: 'ellipse', fill: '#f739d3' }, 'L', 'marke'],
		['a small pale label', { shape: 'roundRect', fill: '#fbe5d6' }, 'Rollen', 'etikett'],
		['a blue form', { shape: 'rect', fill: '#3333cc' }, undefined, 'akzent'],
		['a blue form with words', { shape: 'roundRect', fill: '#5b9bd5' }, 'Perspektiven', 'akzent'],
		['a green tag with a code', { shape: 'roundRect', fill: '#92d050' }, 'Ro', 'kuerzel'],
		['a white counter', { shape: 'roundRect', fill: '#ffffff' }, 'A 1', 'zaehler'],
		['a magenta arrow', { shape: 'bentArrow', fill: '#e64ad3' }, undefined, 'pfeil'],
		['a blue arrow without words', { shape: 'leftArrow', fill: '#5b9bd5' }, ' ', 'pfeil'],
		['a yellow box with a term', { shape: 'roundRect', fill: '#ffc000' }, 'Vision', 'begriff'],
		['a loud box with a term', { shape: 'roundRect', fill: '#ff3300' }, 'Klima', 'begriff'],
		['a hollow frame', { shape: 'frame', fill: '#00cc99' }, undefined, 'rahmen'],
		['words without a ground', { shape: 'rect' }, 'Alles fließt', 'text'],
		['words in an outline', { shape: 'rect', line: '#000000' }, 'Alles fließt', 'linie'],
		['a connector', { kind: 'connector', line: '#000000' }, undefined, 'linie'],
		['a black form', { shape: 'rect', fill: '#000000' }, 'helmvolk', 'dunkel'],
		['any other form', { shape: 'chevron', fill: '#ff3300' }, undefined, 'form'],
		[
			'an embedded slide',
			{ kind: 'frame', slideWidth: 1280, slideHeight: 720 },
			undefined,
			'folie',
		],
		['a picture', { kind: 'image', src: 'netz.webp' }, undefined, 'bild'],
	])('takes %s for its kind', (_name, fields, words, kind) => {
		expect(kindOf(fields, words)).toBe(kind)
	})
})

describe('the kinds of a scene', () => {
	const box = { x: 0, y: 0, width: 40, height: 20 }
	const { nodes } = sceneSchema.parse({
		width: 1280,
		height: 720,
		background: '#000000',
		nodes: [
			{ kind: 'image', id: 'bild', ...box, src: 'netz.webp' },
			{ kind: 'connector', id: 'weg', ...box, line: '#000000' },
			{ kind: 'frame', id: 'folie', ...box, slideWidth: 800, slideHeight: 400 },
			{ kind: 'connector', id: 'weg-der-folie', parent: 'folie', ...box, line: '#000000' },
		],
	})

	it('are listed once each, in an order that no scene changes', () => {
		expect(kindsIn(nodes)).toEqual(['linie', 'folie', 'bild'])
		expect(kindsIn(nodes.toReversed())).toEqual(['linie', 'folie', 'bild'])
		expect(kindsIn([])).toEqual([])
	})

	it('count what lies on an embedded slide as part of the slide too', () => {
		function idsOf(kind: 'linie' | 'folie') {
			return nodes.filter((node) => isOfKind(node, kind)).map(({ id }) => id)
		}
		expect(idsOf('linie')).toEqual(['weg', 'weg-der-folie'])
		expect(idsOf('folie')).toEqual(['folie', 'weg-der-folie'])
	})
})

describe('wordsOf', () => {
	function wordsIn(...paragraphs: string[][]) {
		const [node] = sceneSchema.parse({
			width: 10,
			height: 10,
			background: '#ffffff',
			nodes: [
				{
					kind: 'shape',
					id: 'a',
					shape: 'rect',
					x: 0,
					y: 0,
					width: 10,
					height: 10,
					...(paragraphs.length > 0 && {
						text: {
							anchor: 'top',
							paragraphs: paragraphs.map((runs) => ({
								align: 'left',
								runs: runs.map((text) => ({ text })),
							})),
						},
					}),
				},
			],
		}).nodes
		return node.kind === 'shape' ? wordsOf(node) : undefined
	}

	it('joins runs as they stand and paragraphs with a space', () => {
		expect(wordsIn(['Welt-', 'Sichten'], ['  von\n heute '])).toBe('Welt-Sichten von heute')
	})

	it('is empty without words', () => {
		expect(wordsIn([' '], ['\n'])).toBe('')
		expect(wordsIn()).toBe('')
	})
})
