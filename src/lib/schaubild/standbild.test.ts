import { describe, expect, it } from 'vitest'

import { sceneSchema } from '@/lib/content'

import { smallImageSizes, withSmallImages } from './standbild'

function image(id: string, src: string, width: number, height: number) {
	return { kind: 'image', id, src, x: 0, y: 0, width, height }
}

// A sheet of 1600px, so half of its pixels are those of a still picture on a dense screen.
const scene = sceneSchema.parse({
	width: 1600,
	height: 900,
	background: '#ffffff',
	nodes: [
		image('klein', 'foto.webp', 100, 50),
		image('groß', 'foto.webp', 401, 300),
		image('plan', 'plan.svg', 1600, 900),
	],
})

describe('the pictures of a still picture', () => {
	it('are as large as their largest place needs', () => {
		expect([...smallImageSizes(scene)]).toEqual([['foto.webp', { width: 201, height: 150 }]])
	})

	it('are the small versions, except a drawing in vectors', () => {
		const nodes = withSmallImages(scene).nodes
		expect(nodes.map((node) => node.kind === 'image' && node.src)).toEqual([
			'klein/foto.webp',
			'klein/foto.webp',
			'plan.svg',
		])
	})
})
