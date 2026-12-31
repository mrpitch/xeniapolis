import { describe, expect, it } from 'vitest'

import { ContentValidationError } from './errors'
import { lesegangSchema, resolveLesegang, selectNodes } from './lesegang'
import type { SceneNode } from './scene'
import { sceneSchema } from './scene'

function shape(id: string, words: string, fields: object = {}) {
	return {
		id,
		kind: 'shape',
		shape: 'rect',
		x: 0,
		y: 0,
		width: 20,
		height: 10,
		text: {
			anchor: 'middle',
			paragraphs: words
				.split('\n')
				.map((line) => ({ align: 'center', runs: [{ text: line || ' ' }] })),
		},
		...fields,
	}
}

const circle = { shape: 'ellipse', fill: '#ffffff' }
const scene = sceneSchema.parse({
	width: 200,
	height: 100,
	background: '#ffffff',
	nodes: [
		shape('basar', 'Großer\nBasar', { x: 100, y: 50 }),
		shape('eins', '1', { ...circle, x: 10, y: 80 }),
		shape('zwei', '2', { ...circle, x: 60, y: 80 }),
		shape('a', 'A', { ...circle, x: 180, y: 80 }),
		// Upright once it is turned: 10 wide and 40 high, from 145, 10.
		{ ...shape('turm', 'Turm', { x: 130, y: 25, width: 40, rotation: 90 }) },
		{
			id: 'folie',
			kind: 'frame',
			x: 0,
			y: 0,
			width: 40,
			height: 20,
			slideWidth: 400,
			slideHeight: 200,
		},
		shape('innen', '2', { ...circle, x: 190, y: 0, scale: 0.1, parent: 'folie' }),
	],
})
const BODY = 'Zuerst das eine. Dann das andere.\n\n## Ende\n'

const INTRODUCTION = 'Lesen Sie von links nach rechts.'

function blickpunkt(fields: object = {}) {
	return { title: 'Der Anfang', lesehilfe: 'Schauen Sie hin.', opening: 'Zuerst das', ...fields }
}

function resolve(...blickpunkte: object[]) {
	return resolveLesegang(
		{
			file: 'plan/lesegang.json',
			...lesegangSchema.parse({ introduction: INTRODUCTION, blickpunkte }),
		},
		scene,
		{ file: 'teil/index.mdx', title: 'Der Teil', body: BODY, url: '/werk/teil' },
	)
}

describe('selectNodes (issue #368)', () => {
	it.each<[name: string, selection: object[], ids: string[]]>([
		['by label, over the line breaks of the author', [{ label: 'Großer Basar' }], ['basar']],
		['by one of several labels', [{ label: ['1', 'A'] }], ['eins', 'a']],
		['by kind', [{ kind: 'marke' }], ['eins', 'zwei', 'a']],
		[
			'by region, for a node whose middle lies in it',
			[{ region: box(0, 70, 80, 30) }],
			['eins', 'zwei'],
		],
		[
			'by everything a selector names at once',
			[{ kind: 'marke', region: box(100, 0, 100, 100) }],
			['a'],
		],
		['without some of them', [{ kind: 'marke', without: { label: 'A' } }], ['eins', 'zwei']],
		['by any selector of the list', [{ label: '1' }, { label: 'Turm' }], ['eins', 'turm']],
		['an embedded slide with what lies on it', [{ kind: 'folie' }], ['folie', 'innen']],
		['nothing on an embedded slide by itself', [{ label: '2' }], ['zwei']],
	])('selects %s', (_name, selection, ids) => {
		const {
			blickpunkte: [{ drawn }],
		} = lesegangSchema.parse({
			introduction: INTRODUCTION,
			blickpunkte: [blickpunkt({ drawn: selection })],
		})

		expect(idsOf(selectNodes(scene.nodes, drawn ?? []))).toEqual(ids)
	})

	function box(x: number, y: number, width: number, height: number) {
		return { x, y, width, height }
	}

	function idsOf(nodes: readonly SceneNode[]) {
		return nodes.map(({ id }) => id)
	}
})

describe('resolveLesegang', () => {
	it('keeps the introduction and gives each Blickpunkt its sentences and what its selectors pick', () => {
		expect(
			resolve(
				blickpunkt({
					drawn: [{ kind: 'marke' }],
					emphasised: [{ label: '1' }],
					framed: [{ label: ['1', 'Turm'] }],
				}),
				blickpunkt({ title: 'Das Ende', opening: 'Dann das', mark: [{ label: 'Großer Basar' }] }),
			),
		).toEqual({
			introduction: INTRODUCTION,
			blickpunkte: [
				{
					title: 'Der Anfang',
					lesehilfe: 'Schauen Sie hin.',
					saetze: ['Zuerst das eine.'],
					suchworte: 'Zuerst das',
					stelle: { url: '/werk/teil#:~:text=Zuerst%20das' },
					drawn: ['eins', 'zwei', 'a'],
					emphasised: ['eins'],
					framed: { x: 10, y: 10, width: 145, height: 80 },
					mark: { x: 10, y: 10 },
				},
				{
					title: 'Das Ende',
					lesehilfe: 'Schauen Sie hin.',
					saetze: ['Dann das andere.'],
					suchworte: 'Dann das',
					stelle: { url: '/werk/teil#:~:text=Dann%20das' },
					mark: { x: 100, y: 50 },
				},
			],
		})
	})

	it.each<[name: string, blickpunkte: object[], field: string, reason: RegExp]>([
		[
			'opening words that are not in the Teil',
			[blickpunkt(), blickpunkt({ opening: 'Nie das' })],
			'blickpunkte.1.opening',
			/"Nie das" open no sentence.*teil\/index\.mdx/,
		],
		[
			'a label that is not in the scene',
			[blickpunkt({ emphasised: [{ kind: 'marke' }, { label: 'Basar' }] })],
			'blickpunkte.0.emphasised.1',
			/label "Basar" selects nothing/,
		],
		[
			'one label of a list',
			[blickpunkt({ framed: [{ label: ['1', '9'] }] })],
			'blickpunkte.0.framed.0',
			/label "9" selects nothing/,
		],
		[
			'a kind that is not in the scene',
			[blickpunkt({ drawn: [{ kind: 'pfeil' }] })],
			'blickpunkte.0.drawn.0',
			/kind "pfeil" selects nothing/,
		],
		[
			'an empty region',
			[blickpunkt({ mark: [{ region: { x: 0, y: 40, width: 5, height: 5 } }] })],
			'blickpunkte.0.mark.0',
			/selects nothing/,
		],
		[
			'a label left out that is not there',
			[blickpunkt({ drawn: [{ kind: 'marke', without: { label: 'Z' } }] })],
			'blickpunkte.0.drawn.0',
			/label "Z" selects nothing/,
		],
		[
			'a selector that leaves out all it names',
			[blickpunkt({ drawn: [{ label: '1', without: { kind: 'marke' } }] })],
			'blickpunkte.0.drawn.0',
			/selects nothing/,
		],
	])('fails for %s', (_name, blickpunkte, field, reason) => {
		let error: unknown
		try {
			resolve(...blickpunkte)
		} catch (thrown) {
			error = thrown
		}

		expect(error).toBeInstanceOf(ContentValidationError)
		expect(error).toMatchObject({
			file: 'plan/lesegang.json',
			field,
			reason: expect.stringMatching(reason),
		})
	})
})

describe('lesegangSchema', () => {
	it.each<[name: string, blickpunkte: unknown]>([
		['no Blickpunkt', []],
		['no Lesehilfe', [{ title: 'A', opening: 'Zuerst' }]],
		['a selector without a criterion', [blickpunkt({ drawn: [{}] })]],
		['a selector that only leaves out', [blickpunkt({ drawn: [{ without: { label: '1' } }] })]],
		['an empty selection', [blickpunkt({ drawn: [] })]],
		['an unknown kind', [blickpunkt({ drawn: [{ kind: 'strasse' }] })]],
		['an unknown key', [blickpunkt({ sichtbar: [{ label: '1' }] })]],
	])('rejects %s', (_name, blickpunkte) => {
		expect(lesegangSchema.safeParse({ introduction: INTRODUCTION, blickpunkte }).success).toBe(
			false,
		)
	})

	it('rejects a Lesegang that does not say how to read the picture', () => {
		const blickpunkte = [blickpunkt()]

		expect(lesegangSchema.safeParse({ introduction: INTRODUCTION, blickpunkte }).success).toBe(true)
		expect(lesegangSchema.safeParse({ blickpunkte }).success).toBe(false)
		expect(lesegangSchema.safeParse({ introduction: ' ', blickpunkte }).success).toBe(false)
	})
})
