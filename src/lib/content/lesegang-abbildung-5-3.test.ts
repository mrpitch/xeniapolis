import fs from 'node:fs'
import path from 'node:path'

import { describe, expect, it } from 'vitest'

import { buildContentGraph } from './graph'
import { REAL_CONTENT_DIR } from './index'

// The Lesegang of Abbildung 5-3 as it is checked in (issue #376): eleven Blickpunkte whose
// selectors pick from the real scene, and whose sentences come from the real Teil.
const TEIL = 'atelier-fuer-innovationen/vitafutur/im-uebergang-zur-post-industriellen-gesellschaft'
const ID = `${TEIL}/schaubilder/abbildung-5-3-zukunfts-querung-suche-und-neu-orientierung`

const schaubild = buildContentGraph(REAL_CONTENT_DIR, { development: true }).getSchaubild(ID)
const blickpunkte = schaubild?.lesegang?.blickpunkte ?? []
const nodeById = new Map(schaubild?.scene.nodes.map((node) => [node.id, node]))

// The tracks among these nodes that run straight, by the way they run.
function tracks(ids: readonly string[] = []) {
	const nodes = ids.flatMap((id) => nodeById.get(id) ?? [])
	const long = nodes.filter(({ width, height }) => Math.max(width, height) > 300)
	return {
		diagonal: long.filter(({ rotation }) => rotation % 90 !== 0).length,
		horizontal: long.filter(
			({ rotation, width, height }) =>
				rotation % 90 === 0 && (rotation % 180 === 0 ? width > height : height > width),
		).length,
		vertical: long.filter(
			({ rotation, width, height }) =>
				rotation % 90 === 0 && (rotation % 180 === 0 ? height > width : width > height),
		).length,
	}
}

describe('The Lesegang of Abbildung 5-3', () => {
	it('is a Draft that no release has', () => {
		expect(schaubild?.draft).toBe(true)
		expect(
			buildContentGraph(REAL_CONTENT_DIR, { development: false }).getSchaubild(ID),
		).toBeUndefined()
	})

	it('builds the picture up and frames a part of it at four Blickpunkte', () => {
		expect(
			blickpunkte.map(({ drawn, emphasised, framed }) => [
				drawn?.length,
				emphasised?.length,
				framed !== undefined,
			]),
		).toEqual([
			[76, undefined, false],
			[531, 435, false],
			[531, 76, false],
			[531, 15, false],
			[531, 9, false],
			[531, 428, true],
			[578, 96, false],
			[578, 10, true],
			[undefined, 6, true],
			[undefined, 3, true],
			[undefined, undefined, false],
		])
	})

	it('brings forward the tracks that the sentence speaks of', () => {
		expect(tracks(blickpunkte[3].emphasised)).toEqual({ diagonal: 0, horizontal: 6, vertical: 0 })
		expect(tracks(blickpunkte[4].emphasised)).toEqual({ diagonal: 0, horizontal: 0, vertical: 6 })
	})

	it('quotes the passage once, word for word, from the first opening to the end of its section', () => {
		const passage = fs
			.readFileSync(path.join(REAL_CONTENT_DIR, TEIL, 'index.mdx'), 'utf8')
			.split('\nDie „immerwährende Anstrengung“')[1]
			.split('\n## ')[0]
			.split('\n')
			.filter((line) => line !== '' && !/^[<!]/.test(line))
			.map((line) => line.replaceAll('*', ''))
			.join(' ')

		expect(blickpunkte.flatMap(({ saetze }) => saetze).join(' ')).toBe(
			`Die „immerwährende Anstrengung“${passage}`,
		)
	})
})
