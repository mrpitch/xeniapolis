import { describe, expect, it } from 'vitest'

import { type SceneNode, sceneSchema } from '@/lib/content'

import { comfortableScale, isLabelReadable, largestScale } from './type-size'

// A label with runs of these sizes, in points: 3pt are 4px.
function label(sizes: number[], scale = 1, text = 'Haus'): SceneNode {
	const { nodes } = sceneSchema.parse({
		width: 1280,
		height: 720,
		background: '#000000',
		nodes: [
			{
				kind: 'shape',
				id: 'haus',
				shape: 'rect',
				x: 0,
				y: 0,
				width: 100,
				height: 50,
				scale,
				text: {
					anchor: 'top',
					paragraphs: [{ align: 'left', runs: sizes.map((size) => ({ text, size })) }],
				},
			},
		],
	})
	return nodes[0]
}

describe('isLabelReadable', () => {
	it.each([
		{ name: 'a label of 12px on the whole sheet', node: label([9]), zoom: 1, expected: true },
		{ name: 'the same label at half the size', node: label([9]), zoom: 0.5, expected: false },
		{ name: 'a label exactly at the threshold', node: label([4.875]), zoom: 1, expected: true },
		{ name: 'a label just below it', node: label([4.8]), zoom: 1, expected: false },
		{ name: 'a small label once zoomed in', node: label([3]), zoom: 2, expected: true },
		{ name: 'a label on an embedded slide', node: label([18], 0.1), zoom: 1, expected: false },
		{ name: 'that label once zoomed in', node: label([18], 0.1), zoom: 3, expected: true },
		{ name: 'small words beside large ones', node: label([3, 18]), zoom: 1, expected: true },
		{ name: 'a label of spaces', node: label([18], 1, '  '), zoom: 1, expected: false },
	])('$name: $expected', ({ node, zoom, expected }) => {
		expect(isLabelReadable(node, zoom, 'original')).toBe(expected)
	})

	it('counts the smaller type of the Kartei drawing', () => {
		expect(isLabelReadable(label([5]), 1, 'original')).toBe(true)
		expect(isLabelReadable(label([5]), 1, 'kartei')).toBe(false)
	})
})

describe('comfortableScale', () => {
	it('is the scale at which the label of a node is 12px large', () => {
		expect(comfortableScale(label([9]), 'original')).toBe(1)
		expect(comfortableScale(label([9], 0.1), 'original')).toBeCloseTo(10)
		expect(comfortableScale(label([9]), 'kartei')).toBeCloseTo(1 / 0.86)
	})

	it('asks for no scale without words', () => {
		expect(comfortableScale(label([9], 1, ' '), 'original')).toBe(0)
	})
})

describe('largestScale', () => {
	it('goes on until the smallest label is 12px large in the Kartei drawing', () => {
		expect(largestScale([label([18]), label([9], 0.01), label([18], 0.001, ' ')])).toBeCloseTo(
			100 / 0.86,
		)
	})

	it('allows four times the size of a sheet with large labels or none', () => {
		expect(largestScale([label([18])])).toBe(4)
		expect(largestScale([])).toBe(4)
	})
})
