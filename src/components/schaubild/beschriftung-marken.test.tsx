import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'

import { sceneSchema } from '@/lib/content'

import { BeschriftungMarken } from './beschriftung-marken'

const { nodes } = sceneSchema.parse({
	width: 1000,
	height: 500,
	background: '#000000',
	nodes: ['beet', 'brunnen', 'weg', 'fern'].map((id, index) => ({
		kind: 'shape',
		id,
		shape: 'rect',
		x: id === 'fern' ? 900 : index * 100,
		y: 100,
		width: 50,
		height: 20,
	})),
})

const beschriftungen = ['beet', 'brunnen', 'fern'].map((id) => ({
	key: id,
	text: id,
	nodeIds: [id],
	blickpunkte: [1],
}))

function handleNothing() {}

function handlePoint() {
	return handleNothing
}

it('has a button on each named label in view, and light on the lit ones (issue #371)', () => {
	const html = renderToStaticMarkup(
		<BeschriftungMarken
			nodes={nodes}
			beschriftungen={beschriftungen}
			chosen="beet"
			lit={new Set(['beet', 'brunnen'])}
			isActive={({ id }) => id !== 'brunnen'}
			onPoint={handlePoint}
			onSelect={handleNothing}
			visible={{ x: 0, y: 0, width: 500, height: 250 }}
			scale={2}
		/>,
	)

	expect(html.match(/<button[^>]*>/g)).toEqual([
		expect.stringMatching(/aria-pressed="true" aria-label="Beschriftung: beet"/),
	])
	expect([...html.matchAll(/data-lit="(\w+)"/g)].map(([, id]) => id)).toEqual(['beet', 'brunnen'])
	expect(html).toContain('left:50px;top:220px;rotate:0deg;width:100px;height:40px')
})

it.each([
	['hides', { x: 0, y: 0, width: 95, height: 300 }, 0],
	['leaves free', { x: 0, y: 0, width: 70, height: 300 }, 1],
])('has a button only on what a card %s enough of', (_name, cover, count) => {
	const html = renderToStaticMarkup(
		<BeschriftungMarken
			nodes={nodes.slice(0, 1)}
			beschriftungen={beschriftungen}
			lit={new Set()}
			isActive={() => true}
			onPoint={handlePoint}
			onSelect={handleNothing}
			visible={{ x: 0, y: 0, width: 500, height: 250 }}
			scale={2}
			covers={[cover]}
		/>,
	)
	expect(html.match(/<button/g) ?? []).toHaveLength(count)
})
