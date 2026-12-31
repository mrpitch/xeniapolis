import { describe, expect, it } from 'vitest'

import { sceneSchema } from '@/lib/content'

import { planWidth, stillScene } from './still-scene'

const BOX = { kind: 'shape', shape: 'rect', x: 0, y: 0, width: 200, height: 100, fill: '#ffffff' }

function words(size: number) {
	return { anchor: 'top', paragraphs: [{ align: 'left', runs: [{ text: 'Wort', size }] }] }
}

// A sheet of 1600px, so four of its pixels are one of the still picture.
function still(nodes: object[], width?: number) {
	const scene = sceneSchema.parse({ width: 1600, height: 900, background: '#ffffff', nodes })
	return stillScene(scene, width).nodes
}

describe('stillScene', () => {
	it('leaves out what is too small to see, but keeps a long thin line', () => {
		const line = { kind: 'connector', x: 0, y: 0, width: 400, height: 0, line: '#000000' }
		const nodes = still([
			{ ...BOX, id: 'dot', width: 4, height: 4 },
			{ ...line, id: 'line' },
		])

		expect(nodes.map(({ id }) => id)).toEqual(['line'])
	})

	it('leaves out words too small to read and keeps their form', () => {
		const nodes = still([
			{ ...BOX, id: 'large', text: words(18) },
			{ ...BOX, id: 'small', text: words(12) },
			{ ...BOX, id: 'embedded', scale: 0.5, text: words(18) },
			{ ...BOX, id: 'label', fill: undefined, text: words(12) },
		])

		expect(nodes.map((node) => [node.id, node.kind === 'shape' && !!node.text])).toEqual([
			['large', true],
			['small', false],
			['embedded', false],
		])
	})

	it('leaves out more from a smaller picture', () => {
		const dot = { ...BOX, id: 'dot', width: 10, height: 10 }

		expect(still([dot])).toHaveLength(1)
		expect(still([dot], 200)).toHaveLength(0)
	})

	it('counts the smaller type of the Kartei drawing', () => {
		// 16pt are 5.3px on the picture in the author's type and 4.6px in the Kartei's.
		const [node] = still([{ ...BOX, id: 'haus', text: words(16) }])

		expect(node).toMatchObject({ id: 'haus', text: undefined })
	})
})

describe('planWidth', () => {
	it('gives the longer side of every sheet the same length', () => {
		expect(planWidth({ width: 1280, height: 720 })).toBe(160)
		expect(planWidth({ width: 500, height: 1000 })).toBe(80)
	})
})
