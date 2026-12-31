import { describe, expect, it } from 'vitest'

import { sceneSchema } from '@/lib/content'

import { wordsOf } from './words-of'

function textOf(...paragraphs: string[][]) {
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
				text: {
					anchor: 'top',
					paragraphs: paragraphs.map((runs) => ({
						align: 'left',
						runs: runs.map((text) => ({ text })),
					})),
				},
			},
		],
	}).nodes
	return node.kind === 'shape' ? node.text : undefined
}

describe('wordsOf', () => {
	it('joins runs as they stand and paragraphs with a space', () => {
		expect(wordsOf(textOf(['Welt-', 'Sichten'], ['  von\n heute ']))).toBe('Welt-Sichten von heute')
	})

	it('is empty without words', () => {
		expect(wordsOf(textOf([' '], ['\n']))).toBe('')
		expect(wordsOf(undefined)).toBe('')
	})
})
