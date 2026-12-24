// The import end to end, on invented source text: what it writes is a content
// directory the graph accepts, and the wording check reads it back (issue #334).
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { buildContentGraph } from '@/lib/content'

import { type ImportResult, importWerke } from './import-werke-tree'
import { checkWording } from './wording-check-tree'

const BASE = path.resolve('e2e/__fixtures__/content')
const root = fs.mkdtempSync(path.join(os.tmpdir(), 'import-werke-'))
const source = path.join(root, 'source')
const out = path.join(root, 'content')

function write(file: string, content: string | object) {
	const target = path.join(source, file)
	fs.mkdirSync(path.dirname(target), { recursive: true })
	fs.writeFileSync(target, typeof content === 'string' ? content : JSON.stringify(content))
}

const teil = (titel: string, extra: object = {}) => ({
	titel,
	rolle: 'teil',
	status: 'vollstaendig',
	stand: '1990 (Fußzeile "x")',
	...extra,
})

let result: ImportResult

beforeAll(() => {
	write('muster/buch.json', {
		titel: 'Der erfundene Turm',
		untertitel: 'Ein Buch für Tests',
		autor: 'Erfundene Person',
		entstehung: '1990 bis 1991',
		stand: '1991-02-03',
		teile: ['anfang', 'ende'],
	})
	write('muster/anfang/teil.json', teil('Der Anfang'))
	write(
		'muster/anfang/index.mdx',
		`### Vorweg

Der Turm steht<Fn n={1} /> noch immer im Nebel.

![](abb/abb-1.webp)

Abbildung 1 Der Turm

Geheime Zeile über eine erfundene Person.

<Matrix>
  <table>
    <tbody>
      <tr><td>Stein</td><td>grau</td></tr>
    </tbody>
  </table>
</Matrix>

![Ein gesperrtes Bild](abb/abb-2.webp)

![](abb/abb-3.webp)

<Fussnoten>
<Fussnote n={1}>Eine erfundene Anmerkung.</Fussnote>
</Fussnoten>
`,
	)
	write('muster/ende/teil.json', teil('Das Ende', { status: 'entwurf', rolle: 'anhang' }))
	write('muster/ende/index.mdx', '## Schluss\n\nUnd so weiter.\n')
	write('muster/privat.csv', 'teil,fundstelle,art\nanfang,"Zeile 9, Abschnitt ""Vorweg""",Name\n')
	write('begleittexte/rede/teil.json', teil('Eine Rede', { gehoert_zu: 'muster' }))
	write('begleittexte/rede/index.mdx', 'Meine Damen und Herren.\n')
	write('begleittexte/noten/teil.json', teil('Mit Noten', { gehoert_zu: 'muster' }))
	write(
		'begleittexte/noten/index.mdx',
		'Ein Wort<Fn n={1} />.\n\n<Fussnoten>\n<Fussnote n={1}>Note.</Fussnote>\n</Fussnoten>\n',
	)
	write(
		'abbildungen/abbildungen.csv',
		'buch,teil,anker,bild,unterschrift,beschreibung,status,bild_web\n' +
			'muster,anfang,abb-1,muster/a.webp,"Abbildung 1 Der Turm",Turm,bestätigt,web/muster/a.webp\n' +
			'muster,anfang,abb-2,muster/b.webp,,Plan,vorgeschlagen,web/muster/b.webp\n' +
			'muster,anfang,abb-3,muster/c.webp,,Hof,vorgeschlagen,web/muster/a.webp\n',
	)
	write(
		'abbildungen/privat-bilder.csv',
		'bild,art,status,bild_web\nabbildungen/muster/b.webp,x,manuell prüfen,\n',
	)
	write('abbildungen/web/muster/a.webp', 'bereinigt')
	write('abbildungen/web/muster/b.webp', 'nicht verwenden')
	write('muster/anfang/abb/abb-1.webp', 'Original')

	result = importWerke(source, out, {
		base: BASE,
		config: { omit: [{ text: 'muster/anfang', from: 9, to: 9, rows: ['muster:1'] }] },
	})
})

afterAll(() => fs.rmSync(root, { recursive: true, force: true }))

describe('importWerke', () => {
	it('writes a Werk, its Teile and an Aufsatz that the build accepts', () => {
		const graph = buildContentGraph(out)
		const werk = graph.werke.find(({ id }) => id === 'atelier-fuer-innovationen/muster')
		expect(werk?.title).toBe('Der erfundene Turm')
		expect(werk?.stand).toBe('3. Februar 1991')
		expect(graph.getTeileByWerk(werk!.id).map(({ title }) => title)).toEqual([
			'Der Anfang',
			'Das Ende',
		])
		expect(graph.getAufsaetzeByWerk(werk!.id).map(({ title }) => title)).toEqual([
			'Mit Noten',
			'Eine Rede',
		])
	})

	it('takes a picture only from the web column, and never one to be checked', () => {
		const folder = path.join(out, 'atelier-fuer-innovationen/muster/anfang')
		expect(fs.readFileSync(path.join(folder, 'abb/abb-1.webp'), 'utf8')).toBe('bereinigt')
		expect(fs.existsSync(path.join(folder, 'abb/abb-2.webp'))).toBe(false)
	})

	it('places a suggested picture only in a Werk that allows it', () => {
		const file = 'atelier-fuer-innovationen/muster/anfang/abb/abb-3.webp'
		expect(fs.existsSync(path.join(out, file))).toBe(false)
		const allowed = path.join(root, 'allowed')
		const omit = [{ text: 'muster/anfang', from: 9, to: 9, rows: ['muster:1'] }]
		importWerke(source, allowed, { base: BASE, config: { omit, suggested: ['muster'] } })
		expect(fs.existsSync(path.join(allowed, file))).toBe(true)
	})

	it('writes an Aufsatz with its footnotes (issue #352)', () => {
		const file = path.join(out, 'wissensstadt/bibliothek/aufsaetze/noten/index.mdx')
		expect(fs.readFileSync(file, 'utf8')).toContain('Ein Wort<Fussnote>Note.</Fussnote>.')
		expect(result.skipped).toEqual([])
		const text = checkWording(source, out).find(({ text }) => text === 'begleittexte/noten')
		expect(text).toMatchObject({ written: true, deviations: [], footnoteDeviations: [] })
	})

	it('says why a text is not written', () => {
		const held = path.join(root, 'held')
		const omit = [{ text: 'muster/anfang', from: 9, to: 9, rows: ['muster:1'] }]
		const config = { omit, held: ['begleittexte/noten'] }
		expect(importWerke(source, held, { base: BASE, config }).skipped).toEqual([
			{ text: 'begleittexte/noten', reason: 'held' },
		])
		const text = checkWording(source, held).find(({ text }) => text === 'begleittexte/noten')
		expect(text?.written).toBe(false)
	})

	it('lists the omitted passage as missing, and nothing else in that text', () => {
		const text = checkWording(source, out).find(({ text }) => text === 'muster/anfang')
		expect(text?.deviations).toMatchObject([
			{ kind: 'missing', source: 'Geheime Zeile über eine erfundene Person.' },
		])
		expect(text?.footnoteDeviations).toEqual([])
	})

	it('refuses a privacy row that nothing deals with', () => {
		expect(() => importWerke(source, out, { base: BASE, config: {} })).toThrow('muster:1')
	})

	it('refuses an omission that does not hold the line a row names', () => {
		const config = { omit: [{ text: 'muster/anfang', from: 1, to: 1, rows: ['muster:1'] }] }
		expect(() => importWerke(source, out, { base: BASE, config })).toThrow('muster:1')
	})

	it('refuses an omission of a text that is not there', () => {
		const config = { omit: [{ text: 'muster/fort', from: 1, to: 1 }] }
		expect(() => importWerke(source, out, { base: BASE, config })).toThrow('muster/fort')
	})

	it('finds a changed word in a title and in a footnote of a written document', () => {
		const file = path.join(out, 'atelier-fuer-innovationen/muster/anfang/index.mdx')
		const written = fs.readFileSync(file, 'utf8')
		fs.writeFileSync(
			file,
			written.replace('Der Anfang', 'Ein Anfang').replace('erfundene Anmerkung', 'neue Anmerkung'),
		)
		const text = checkWording(source, out).find(({ text }) => text === 'muster/anfang')
		fs.writeFileSync(file, written)
		expect(text?.deviations).toContainEqual(
			expect.objectContaining({ source: 'Der', result: 'Ein' }),
		)
		expect(text?.footnoteDeviations).toMatchObject([{ source: 'erfundene', result: 'neue' }])
	})

	it('writes into no directory that it has not written before', () => {
		const config = { handled: { 'muster:1': 'invented' } }
		expect(() => importWerke(source, source, { base: BASE, config })).toThrow('not empty')
	})
})
