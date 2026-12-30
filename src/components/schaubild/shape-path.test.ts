import { describe, expect, it } from 'vitest'

import { buildContentGraph, REAL_CONTENT_DIR } from '@/lib/content'

import { isBoundByOutline, shapeDetail, shapePath, wordInsets } from './shape-path'

// Drafts too: whoever checks one against the original has to see all of its forms.
const { schaubilder } = buildContentGraph(REAL_CONTENT_DIR, { development: true })

describe('shapePath', () => {
	it('draws a form in its box', () => {
		expect(shapePath('rect', 20, 10)).toBe('M0,0H20V10H0Z')
		expect(shapePath('triangle', 20, 10)).toBe('M10,0L20,10H0Z')
	})

	it("follows the author's adjust value, measured by the shorter side", () => {
		expect(shapePath('frame', 20, 10, [0.1])).toBe('M0,0H20V10H0ZM1,1V9H19V1Z')
		expect(shapePath('trapezoid', 20, 10, [0.4])).toBe('M4,0H16L20,10H0Z')
		expect(shapePath('homePlate', 20, 10, [0.2])).toBe('M0,0H18L20,5L18,10H0Z')
		expect(shapePath('foldedCorner', 20, 10, [0.2])).toBe('M0,0H20V8L18,10H0Z')
	})

	it('bends an arc from its first angle to its second, as thick as its third value', () => {
		// Half a ring: 180° is 108, the value PowerPoint stores divided by 100000.
		expect(shapePath('blockArc', 20, 10, [108, 0, 0.2])).toBe(
			'M0,5A10,5 0 0 1 20,5L18,5A8,3 0 0 0 2,5Z',
		)
	})

	it('draws the curls of a scroll and the billows of a cloud as lines of their own', () => {
		expect(shapePath('verticalScroll', 40, 16)).toMatch(/^M2,14V1A1,1 0 0 1 3,0H39/)
		expect(shapeDetail('verticalScroll', 40, 16)).toBeDefined()
		expect(shapePath('cloud', 43200, 43200)).toMatch(/^M3900,14370A6753,9190 0 0 1 14005,5202A/)
		expect(shapeDetail('cloud', 43200, 43200)).toBeDefined()
		expect(shapeDetail('rect', 20, 10)).toBeUndefined()
	})

	it('has an outline for every form of the scenes in the content', () => {
		const missing = schaubilder.flatMap(({ scene }) =>
			scene.nodes.filter(
				(node) =>
					node.kind === 'shape' &&
					node.path === undefined &&
					shapePath(node.shape, node.width, node.height, node.adjust) === undefined,
			),
		)

		expect(schaubilder).not.toEqual([])
		expect(missing.map(({ id }) => id)).toEqual([])
	})

	it('keeps the words off the curls of a scroll, but not off the edges of a rectangle', () => {
		expect(wordInsets('verticalScroll', 40, 16)).toEqual([2, 2, 2, 0])
		expect(wordInsets('rect', 40, 16)).toEqual([0, 0, 0, 0])
	})

	it('keeps the words of an arrow on its shaft and off its tip', () => {
		expect(wordInsets('rightArrow', 40, 16)).toEqual([0, 4, 4, 4])
		expect(wordInsets('leftArrow', 40, 16)).toEqual([4, 4, 0, 4])
		expect(wordInsets('upArrow', 16, 40)).toEqual([4, 4, 4, 0])
		expect(wordInsets('downArrow', 16, 40)).toEqual([4, 0, 4, 4])
	})

	it('checks words against the outline, but not in a rectangle or a hollow frame', () => {
		expect(['rightArrow', 'ellipse', 'custom'].filter(isBoundByOutline)).toHaveLength(3)
		expect(['rect', 'bevel', 'frame'].filter(isBoundByOutline)).toEqual([])
	})

	it('has none for a form it does not know', () => {
		expect(shapePath('heart', 20, 10)).toBeUndefined()
		expect(shapePath('toString', 20, 10)).toBeUndefined()
	})
})
