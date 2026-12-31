import { describe, expect, it } from 'vitest'

import { wordsOf } from '@/lib/schaubild'

import { buildContentGraph } from './graph'
import { REAL_CONTENT_DIR } from './index'

// The Lesegang of Abbildung 4-8 as it is checked in (issue #378): nine Blickpunkte whose
// selectors pick from the real scene, and whose sentences come from the real Teil.
const ID =
	'atelier-fuer-innovationen/vitafutur/weichenstellungen-zum-kurswechsel/schaubilder/abbildung-4-8-eine-hypothetische-zukunft-gd-hf'

const schaubild = buildContentGraph(REAL_CONTENT_DIR, { development: true }).getSchaubild(ID)
const blickpunkte = schaubild?.lesegang?.blickpunkte ?? []

// The labels among these nodes of the scene.
function labels(ids: readonly string[] = []): string[] {
	return (schaubild?.scene.nodes ?? []).flatMap((node) =>
		node.kind === 'shape' && ids.includes(node.id) ? [wordsOf(node)] : [],
	)
}

describe('The Lesegang of Abbildung 4-8', () => {
	it('is a Draft that no release has', () => {
		expect(schaubild?.draft).toBe(true)
		expect(
			buildContentGraph(REAL_CONTENT_DIR, { development: false }).getSchaubild(ID),
		).toBeUndefined()
	})

	it('says how to read the picture and has a title and a Lesehilfe at each Blickpunkt', () => {
		expect(schaubild?.lesegang?.introduction).toMatch(/\S/)
		expect(blickpunkte).toHaveLength(9)
		for (const { title, lesehilfe } of blickpunkte) {
			expect(title).toMatch(/\S/)
			expect(lesehilfe).toMatch(/\S/)
		}
	})

	it('leaves the eight statements out until the text comes to them', () => {
		const statements = expect.stringMatching(/^Das 2-Grad-Ziel ist erreicht/)

		expect(labels(blickpunkte[0].drawn)).not.toContainEqual(statements)
		expect(labels(blickpunkte[1].drawn)).not.toContainEqual(statements)
		expect(blickpunkte[2].drawn).toBeUndefined()
		expect(labels(blickpunkte[2].emphasised)).toEqual([statements])
		expect(labels(blickpunkte[5].emphasised)).toEqual([statements])
		expect(labels(blickpunkte[7].emphasised)).toEqual([statements])
	})

	it('brings forward and frames the corner that the Lesehilfe speaks of', () => {
		expect(labels(blickpunkte[3].emphasised)).toContain('Klima/Umweltproblem')
		expect(labels(blickpunkte[4].emphasised)).toContain('Bevölkerungsproblem')
		expect(labels(blickpunkte[6].emphasised)).toContain('Sinn-Orientierung')
		// The places of the text field and of the corners on the sheet of 1280 by 720.
		const field = { x: 204, y: 140, width: 873, height: 490 }
		expect(blickpunkte.map(({ framed }) => framed)).toEqual([
			undefined,
			undefined,
			field,
			{ x: 0, y: 648, width: 217, height: 72 },
			{ x: 0, y: 0, width: 229, height: 80 },
			field,
			{ x: 1052, y: 0, width: 228, height: 89 },
			field,
			undefined,
		])
	})

	it('quotes the text from the Grand Design to the end of its section', () => {
		const saetze = blickpunkte.flatMap((blickpunkt) => blickpunkt.saetze)

		expect(saetze.at(0)).toMatch(/^Ein Grand Design, wie es beispielsweise/)
		expect(saetze.at(-1)).toMatch(/im Prozess zur Großen Transformation engagieren\.$/)
	})
})
