import { expect, it } from 'vitest'

import { sceneSchema } from '@/lib/content'

import { wordsOnInk } from './kartei-look'

const text = { anchor: 'top', paragraphs: [{ align: 'left', runs: [{ text: 'Ω' }] }] }
const block = { kind: 'shape', shape: 'rect', x: 100, y: 100, width: 200, height: 100 }
const black = { ...block, id: 'schwarz', fill: '#000000' }
const words = { ...block, id: 'omega', x: 250, width: 40, height: 40, text }

it.each<[string, object[], string[]]>([
	['words on a black form', [black, words], ['omega']],
	['no words beside it', [black, { ...words, x: 400 }], []],
	['no words below it', [words, black], []],
	[
		'no words on a light form that covers it',
		[black, { ...block, id: 'hell', fill: '#ffffff' }, words],
		[],
	],
	['no words with a ground of their own', [black, { ...words, fill: '#ffffff' }], []],
])('finds %s', (_name, nodes, ids) => {
	const scene = sceneSchema.parse({ width: 1280, height: 720, background: '#ffffff', nodes })
	expect([...wordsOnInk(scene.nodes)]).toEqual(ids)
})
