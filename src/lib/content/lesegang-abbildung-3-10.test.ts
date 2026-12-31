import { describe, expect, it } from 'vitest'

import { wordsOf } from '@/lib/schaubild'

import { buildContentGraph } from './graph'
import { REAL_CONTENT_DIR } from './index'

// The Lesegang of Abbildung 3-10 as it is checked in (issue #377): its selectors pick from the
// real scene, and its sentences come from the real Teil.
const ID =
	'atelier-fuer-innovationen/vitafutur/konstrukt-und-kalkuel/schaubilder/abbildung-3-10-umkehr-des-denkens-zwei-haltungen-im-vergleich'

const schaubild = buildContentGraph(REAL_CONTENT_DIR, { development: true }).getSchaubild(ID)
const blickpunkte = schaubild?.lesegang?.blickpunkte ?? []

// The single letters among these nodes, read down the left half of the sheet and the right one.
function lettersOf(ids: readonly string[] = []) {
	const middle = (schaubild?.scene.width ?? 0) / 2
	const letters = (schaubild?.scene.nodes ?? [])
		.flatMap((node) => (node.kind === 'shape' && ids.includes(node.id) ? [node] : []))
		.filter((node) => /^[A-Z]$/.test(wordsOf(node)))
		.toSorted((a, b) => a.y - b.y)
	return {
		left: letters.filter(({ x }) => x < middle).map(wordsOf),
		right: letters.filter(({ x }) => x >= middle).map(wordsOf),
	}
}

describe('The Lesegang of Abbildung 3-10', () => {
	it('is a Draft that no release has', () => {
		expect(schaubild?.draft).toBe(true)
		expect(
			buildContentGraph(REAL_CONTENT_DIR, { development: false }).getSchaubild(ID),
		).toBeUndefined()
	})

	it('frames the columns and the middle, each column with its letters in the order the Lesehilfe names', () => {
		expect(blickpunkte.map(({ framed }) => framed !== undefined)).toEqual([
			false,
			false,
			true,
			true,
			false,
			false,
			true,
			true,
		])
		expect(lettersOf(blickpunkte[2].emphasised)).toEqual({
			left: ['M', 'P', 'C', 'W'],
			right: [],
		})
		expect(lettersOf(blickpunkte[3].emphasised)).toEqual({
			left: [],
			right: ['W', 'C', 'P', 'M'],
		})
	})

	it('brings forward nothing but the letters of both columns where the text compares them', () => {
		expect(blickpunkte[4].emphasised).toHaveLength(8)
		expect(lettersOf(blickpunkte[4].emphasised)).toEqual({
			left: ['M', 'P', 'C', 'W'],
			right: ['W', 'C', 'P', 'M'],
		})
	})

	it('quotes the section "Wandel der Haltungen" from its first sentence to its last', () => {
		const saetze = blickpunkte.flatMap((blickpunkt) => blickpunkt.saetze)

		expect(saetze[0]).toMatch(/^Mit dieser Imagination zur Dynamik/)
		expect(saetze.at(-1)).toMatch(/noch die Chance auf ein gutes Ende\.$/)
	})
})
