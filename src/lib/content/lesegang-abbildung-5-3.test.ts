import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { afterAll, describe, expect, it } from 'vitest'

import { buildContentGraph } from './graph'

// The proof of the selectors (issue #368): the eleven Blickpunkte the prototype had for
// Abbildung 5-3 as functions, written as data, against the real scene and the passage of the Werk.
const FIXTURES = fileURLToPath(new URL('./__fixtures__', import.meta.url))
const LESEGANG = path.join(FIXTURES, 'lesegang-abbildung-5-3')
const SLUG = 'abbildung-5-3-zukunfts-querung-suche-und-neu-orientierung'
const SCENE = path.resolve(
	'src/content/atelier-fuer-innovationen/vitafutur/im-uebergang-zur-post-industriellen-gesellschaft/schaubilder',
	SLUG,
)
const TEIL = 'atelier-fuer-innovationen/ein-werk/ein-teil'

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'lesegang-'))

afterAll(() => fs.rmSync(root, { recursive: true, force: true }))

function buildLesegang() {
	const teil = path.join(root, TEIL)
	const schaubild = path.join(teil, 'schaubilder', SLUG)
	fs.cpSync(path.join(FIXTURES, 'schaubild-valid'), root, { recursive: true })
	fs.rmSync(path.join(teil, 'schaubilder'), { recursive: true })
	fs.cpSync(SCENE, schaubild, { recursive: true })
	// It names Schaubilder of the real Werk.
	fs.rmSync(path.join(schaubild, 'group.json'))
	fs.copyFileSync(path.join(LESEGANG, 'index.mdx'), path.join(teil, 'index.mdx'))
	fs.copyFileSync(path.join(LESEGANG, 'lesegang.json'), path.join(schaubild, 'lesegang.json'))
	const graph = buildContentGraph(root, { development: true })
	return graph.getSchaubild(`${TEIL}/schaubilder/${SLUG}`)?.lesegang ?? []
}

describe('The Lesegang of Abbildung 5-3', () => {
	const lesegang = buildLesegang()

	it('passes the content check and selects the nodes the prototype showed', () => {
		expect(
			lesegang.map(({ title, drawn, emphasised, framed, mark }) => [
				title,
				drawn?.length,
				emphasised?.length,
				framed !== undefined,
				mark !== undefined,
			]),
		).toEqual([
			['Das Grundgerüst', 76, undefined, false, true],
			['Fünf AnBahnungen und die Ziel-Arena', 531, 435, false, true],
			['Die Überlagerung', 531, 76, false, true],
			['Meinungs- und Wirkungs-Bahnen', 531, 37, false, true],
			['Die Wirkungs-Schleifen', 531, 8, false, true],
			['Das Ziel der Bahnen', 531, 428, true, true],
			['Richtungen und Kreuzungspunkte', 578, 96, false, true],
			['Die unendliche Schleife', 578, 10, true, true],
			['Der Richtungswechsel', undefined, 6, true, true],
			['Die Zu Beteiligenden', undefined, 3, true, true],
			['Das ganze Bild', undefined, undefined, false, false],
		])
	})

	// The stage test of issue #369 takes these boxes (frame-abbildung-5-3.test.ts).
	it('frames these parts of the sheet', () => {
		expect(lesegang.flatMap(({ framed }) => framed ?? [])).toEqual([
			{ x: 763, y: 7, width: 517, height: 282 },
			{ x: 171, y: 432, width: 223, height: 160 },
			{ x: 586, y: 412, width: 114, height: 116 },
			{ x: 555, y: 574, width: 167, height: 76 },
		])
	})

	it('quotes the passage once, word for word, from the first opening to the end of its section', () => {
		const passage = fs
			.readFileSync(path.join(LESEGANG, 'index.mdx'), 'utf8')
			.split('\n## ')[1]
			.split('\n')
			.slice(1)
			.filter((line) => line !== '' && !/^[<!]/.test(line))
			.map((line) => line.replaceAll('*', ''))
			.join(' ')

		expect(lesegang.flatMap(({ saetze }) => saetze).join(' ')).toBe(passage)
		expect(lesegang[2].saetze).toEqual([
			'Die Zukunfts-Querung überlagert das Grundgerüst zur Repräsentation der Gesellschaft im Wandel als Ganzes (Abschnitt 3).',
		])
	})
})
