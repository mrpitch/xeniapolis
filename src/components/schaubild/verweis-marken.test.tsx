import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { sceneSchema } from '@/lib/content'

import { VerweisMarken } from './verweis-marken'

const shape = { kind: 'shape', shape: 'rect', width: 100, height: 10 }
const { nodes } = sceneSchema.parse({
	width: 1000,
	height: 500,
	background: '#ffffff',
	nodes: [
		{ ...shape, id: 'haus', x: 100, y: 50 },
		{ ...shape, id: 'garten', x: 300, y: 50 },
		{ ...shape, id: 'zaun', x: 200, y: 100, rotation: 330 },
		{ ...shape, id: 'fern', x: 800, y: 50 },
	],
})
const verweise = [
	{ key: 'dashaus', text: 'Das Haus', nodeIds: ['haus', 'fern'] },
	{ key: 'derzaun', text: 'Der Zaun', nodeIds: ['zaun'] },
]

function handleSelect() {}

describe('VerweisMarken', () => {
	const html = renderToStaticMarkup(
		<VerweisMarken
			nodes={nodes}
			verweise={verweise}
			selected="derzaun"
			onSelect={handleSelect}
			visible={{ x: 50, y: 0, width: 500, height: 250 }}
			scale={2}
		/>,
	)
	const marks = html.split('<li').slice(1)

	it('outlines the labels with a Verweis that are in view, and no other', () => {
		expect(marks.map((mark) => mark.match(/aria-label="([^"]+)"/)?.[1])).toEqual([
			'Verweis: Das Haus',
			'Verweis: Der Zaun',
		])
	})

	it('puts an outline on its label, turned with it', () => {
		expect(marks[0]).toContain('style="left:200px;top:110px;rotate:0deg"')
		expect(marks[0]).toContain('style="width:200px;height:20px"')
		expect(marks[1]).toContain('rotate:330deg')
	})

	it('marks the picked one', () => {
		expect(marks.map((mark) => mark.includes('aria-pressed="true"'))).toEqual([false, true])
	})
})
