import fs from 'node:fs'
import path from 'node:path'

import { describe, expect, it } from 'vitest'

import { karteiKind } from '@/lib/schaubild'

import { buildContentGraph } from './graph'
import { REAL_CONTENT_DIR } from './index'
import type { SceneNode } from './scene'
import type { SheetBox } from './types'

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

function middle({ x, y, width, height }: SheetBox) {
	return { x: x + width / 2, y: y + height / 2 }
}

// Whether the middle of a node lies on a turned track, across its narrow side.
function liesOn(node: SceneNode, track: SceneNode): boolean {
	const angle = (track.rotation * Math.PI) / 180
	const from = middle(track)
	const to = middle(node)
	const across = (to.y - from.y) * Math.cos(angle) - (to.x - from.x) * Math.sin(angle)
	return Math.abs(across) <= track.height / 2
}

function isIn(node: SceneNode, box: SheetBox | undefined): boolean {
	return (
		box !== undefined &&
		node.x >= box.x &&
		node.y >= box.y &&
		node.x + node.width <= box.x + box.width &&
		node.y + node.height <= box.y + box.height
	)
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
			[578, 129, false],
			[578, 24, true],
			[undefined, 6, true],
			[undefined, 3, true],
			[undefined, undefined, false],
		])
	})

	it('brings forward the tracks that the sentence speaks of', () => {
		expect(tracks(blickpunkte[3].emphasised)).toEqual({ diagonal: 0, horizontal: 6, vertical: 0 })
		expect(tracks(blickpunkte[4].emphasised)).toEqual({ diagonal: 0, horizontal: 0, vertical: 6 })
	})

	it('shows an arrow on every track where the Lesehilfe says which way the arrows point', () => {
		const { emphasised = [], framed } = blickpunkte[7]
		const nodes = emphasised.flatMap((id) => nodeById.get(id) ?? [])
		const arrows = nodes.filter((node) => karteiKind(node) === 'pfeil')
		const diagonal = nodes.filter((node) => karteiKind(node) === 'querung')
		const arrowsByTrack = diagonal.map((track) => arrows.filter((arrow) => liesOn(arrow, track)))

		expect(arrowsByTrack.flat()).toHaveLength(arrows.length)
		expect(arrowsByTrack.map((onTrack) => onTrack.some((arrow) => isIn(arrow, framed)))).toEqual([
			true,
			true,
			true,
			true,
			true,
		])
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
