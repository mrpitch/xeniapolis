// The prepared material as the import and the wording check read it (issue
// #334): one folder per book with its `buch.json`, one folder per text with
// `index.mdx` and `teil.json`, the related texts under `begleittexte/`, the
// tables of the pictures under `abbildungen/`.
import fs from 'node:fs'
import path from 'node:path'

export const RELATED = 'begleittexte'

export interface Buch {
	readonly titel: string
	readonly untertitel: string
	readonly autor: string
	readonly entstehung: string
	readonly stand: string
	readonly teile?: readonly string[]
	readonly reihenfolge?: readonly string[]
}

export interface TeilJson {
	readonly titel: string | null
	readonly rolle: 'prolog' | 'teil' | 'anhang'
	readonly status: 'vollstaendig' | 'luecke' | 'entwurf'
	readonly stand?: string
	readonly nummer?: number | string | null
	readonly gehoert_zu?: string
	readonly nur_steckbrief?: boolean
	readonly titelblock?: readonly { readonly zeilen: readonly string[] }[]
	readonly uebersichten?: readonly { readonly von: number; readonly bis: number }[]
}

export interface SourceText {
	// `<book>/<folder>` or `begleittexte/<folder>`.
	readonly text: string
	readonly book: string
	readonly slug: string
	readonly meta: TeilJson
	readonly body: string
}

export const readJson = <T>(file: string): T => JSON.parse(fs.readFileSync(file, 'utf8')) as T

// Comma-separated with quoted fields, the first row naming the columns.
export function readCsv(file: string): Record<string, string>[] {
	if (!fs.existsSync(file)) return []
	const text = fs.readFileSync(file, 'utf8').replace(/^﻿/, '')
	const rows: string[][] = [[]]
	const pattern = /("(?:[^"]|"")*"|[^",\r\n]*)(,|\r?\n|$)/g
	for (const [, field, end] of text.matchAll(pattern)) {
		rows.at(-1)!.push(field.startsWith('"') ? field.slice(1, -1).replaceAll('""', '"') : field)
		if (end === '') break
		if (end !== ',') rows.push([])
	}
	const [header, ...records] = rows.filter((row) => row.length > 1)
	return records.map((row) => Object.fromEntries(header.map((name, i) => [name, row[i] ?? ''])))
}

export const folders = (directory: string): string[] =>
	fs
		.readdirSync(directory, { withFileTypes: true })
		.filter((entry) => entry.isDirectory())
		.map(({ name }) => name)
		.sort()

export function readBooks(source: string): Map<string, Buch> {
	return new Map(
		folders(source)
			.filter((slug) => fs.existsSync(path.join(source, slug, 'buch.json')))
			.map((slug) => [slug, readJson<Buch>(path.join(source, slug, 'buch.json'))]),
	)
}

function readText(source: string, parent: string, slug: string): SourceText {
	const folder = path.join(source, parent, slug)
	const meta = readJson<TeilJson>(path.join(folder, 'teil.json'))
	const file = path.join(folder, 'index.mdx')
	return {
		text: `${parent}/${slug}`,
		book: parent === RELATED ? (meta.gehoert_zu ?? '') : parent,
		slug,
		meta,
		body: fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '',
	}
}

// Every text with a manuscript: the Teile of each book in its order, then the
// related texts. A profile without a text (`nur_steckbrief`) is none.
export function readTexts(source: string): SourceText[] {
	const teile = [...readBooks(source)].flatMap(([book, buch]) => {
		const listed = buch.teile ?? buch.reihenfolge ?? []
		const unlisted = folders(path.join(source, book)).filter(
			(slug) => !listed.includes(slug) && fs.existsSync(path.join(source, book, slug, 'teil.json')),
		)
		if (unlisted.length > 0) {
			throw new Error(`${book}: buch.json does not list ${unlisted.join(', ')}`)
		}
		return listed.map((slug) => readText(source, book, slug))
	})
	const relatedRoot = path.join(source, RELATED)
	const related = fs.existsSync(relatedRoot)
		? folders(relatedRoot).map((slug) => readText(source, RELATED, slug))
		: []
	return [...teile, ...related].filter(({ meta }) => !meta.nur_steckbrief)
}
