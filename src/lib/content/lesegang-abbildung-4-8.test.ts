import { describe, expect, it } from 'vitest'

import { wordsOf } from '@/lib/schaubild'

import { realSchaubild } from './real-schaubild'

// The Lesegang of Abbildung 4-8 as it is checked in (issue #378): seven Blickpunkte whose
// selectors pick from the real scene, and whose sentences come from the real Teil.
const ID =
	'atelier-fuer-innovationen/vitafutur/weichenstellungen-zum-kurswechsel/schaubilder/abbildung-4-8-eine-hypothetische-zukunft-gd-hf'

const { schaubild, blickpunkte, released } = realSchaubild(ID)

// The labels among these nodes of the scene.
function labels(ids: readonly string[] = []): string[] {
	return (schaubild?.scene.nodes ?? []).flatMap((node) =>
		node.kind === 'shape' && ids.includes(node.id) ? [wordsOf(node)] : [],
	)
}

describe('The Lesegang of Abbildung 4-8', () => {
	it('is released with all its Blickpunkte', () => {
		expect(released?.draft).toBe(false)
		expect(released?.lesegang?.blickpunkte).toHaveLength(7)
	})

	it('says how to read the picture and has a title and a Lesehilfe at each Blickpunkt', () => {
		expect(schaubild?.lesegang?.introduction).toMatch(/\S/)
		expect(blickpunkte).toHaveLength(7)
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
		for (const { emphasised } of blickpunkte.slice(2, 6)) {
			expect(labels(emphasised)).toEqual([statements])
		}
	})

	it('frames the text field, and nothing else, while the text goes through the statements', () => {
		// The place of the text field on the sheet of 1280 by 720.
		const field = { x: 204, y: 140, width: 873, height: 490 }
		expect(blickpunkte.map(({ framed }) => framed)).toEqual([
			undefined,
			undefined,
			field,
			field,
			field,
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
