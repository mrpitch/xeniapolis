// Writes a content directory from the prepared material (issue #334): the real
// content of the site as its base, and in it the Werke, their Teile and the
// related texts as Aufsätze. Where it goes must be ignored by git: the CLI
// (import-werke.mts) sees to that.
import fs from 'node:fs'
import path from 'node:path'

import { type BodyNote, convertBody, type LineRange } from './import-werke-body'
import {
	type Buch,
	folders,
	readBooks,
	readCsv,
	readJson,
	readTexts,
	RELATED,
	type SourceText,
} from './import-werke-source'

export const ATELIER = 'atelier-fuer-innovationen'
const AUFSAETZE = 'wissensstadt/bibliothek/aufsaetze'
const MARKER = '.import-werke'

// What a run is told beyond the material itself. It names unreleased texts, so
// it stays with them, outside git.
export interface ImportConfig {
	// The order of the Werke, by folder name.
	readonly order?: readonly string[]
	// Texts not imported, such as ones not released yet.
	readonly held?: readonly string[]
	// A title decided on after the material was prepared, by text.
	readonly titles?: Readonly<Record<string, string>>
	// Passages left out, by lines of the source. `rows` names the privacy rows
	// this deals with, as `<book>:<row>`.
	readonly omit?: readonly (LineRange & {
		readonly text: string
		readonly rows?: readonly string[]
	})[]
	// Pictures left out, by text and file name without extension.
	readonly omitPictures?: readonly {
		readonly text: string
		readonly file: string
		readonly rows?: readonly string[]
	}[]
	// Werke whose suggested pictures stand where the source has them. In every
	// other one a picture stands only once it is confirmed.
	readonly suggested?: readonly string[]
	// Privacy rows that need nothing left out, each with the reason.
	readonly handled?: Readonly<Record<string, string>>
}

export interface ImportResult {
	readonly written: string[]
	readonly skipped: { text: string; reason: 'held' | 'footnotes' | 'no-werk' }[]
	readonly notes: (BodyNote & { text: string })[]
}

export function contentFile(text: SourceText): string {
	return text.text.startsWith(`${RELATED}/`)
		? `${AUFSAETZE}/${text.slug}/index.mdx`
		: `${ATELIER}/${text.book}/${text.slug}/index.mdx`
}

// The book's own note on its source stands in brackets after the date.
export function cleanStand(stand: string | undefined): string {
	const date = (stand ?? '').replace(/\s*\(.*$/, '').trim()
	const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date)
	if (!iso) return date
	return new Intl.DateTimeFormat('de-DE', { dateStyle: 'long', timeZone: 'UTC' }).format(
		new Date(date),
	)
}

// An address inside a picture and nowhere else: the picture comes from the web
// column, where the address is covered.
const onlyInPicture = (art: string): boolean =>
	art.startsWith('Privatanschrift') && /im Bild\)?$/.test(art) && !art.includes('Text')

// Every row of the privacy lists is dealt with, or nothing is written. A row is
// named by its position, so what deals with it must match its text and, where the
// row names a line, hold that line: a list that changed does not pass unnoticed.
function assertPrivacyCovered(
	source: string,
	texts: readonly SourceText[],
	config: ImportConfig,
): void {
	const bodies = new Map(texts.map(({ text, body }) => [text, body.split('\n')]))
	for (const { text, from, to } of config.omit ?? []) {
		const lines = bodies.get(text)
		if (!lines || from < 1 || to < from || to > lines.length) {
			throw new Error(`omit: no lines ${from} to ${to} in ${text}`)
		}
	}
	for (const { text, file } of config.omitPictures ?? []) {
		if (!bodies.get(text)?.some((line) => line.includes(`/${file}.`))) {
			throw new Error(`omitPictures: ${text} shows no ${file}`)
		}
	}

	const open: string[] = []
	for (const list of folders(source)) {
		const file = path.join(source, list, 'privat.csv')
		if (!fs.existsSync(file)) continue
		const rows = readCsv(file)
		const hasContent = fs.readFileSync(file, 'utf8').trim().split('\n').length > 1
		if (hasContent && !(rows[0] && 'teil' in rows[0] && 'art' in rows[0])) {
			throw new Error(`${list}/privat.csv: expected the comma-separated columns teil, art`)
		}
		rows.forEach(({ teil, art, fundstelle = '' }, index) => {
			const row = `${list}:${index + 1}`
			const text = `${list}/${teil}`
			if (onlyInPicture(art) || config.held?.includes(text) || config.handled?.[row]) return
			const line = /Zeile (\d+)/.exec(fundstelle)?.[1]
			const isOmitted = config.omit?.some(
				(entry) =>
					entry.rows?.includes(row) &&
					entry.text === text &&
					(!line || (entry.from <= Number(line) && entry.to >= Number(line))),
			)
			const isPictureOmitted = config.omitPictures?.some(
				(entry) => entry.rows?.includes(row) && entry.text === text,
			)
			if (!isOmitted && !isPictureOmitted) open.push(row)
		})
	}
	if (open.length > 0) {
		throw new Error(`privacy rows that nothing deals with: ${open.join(', ')}`)
	}
}

interface Picture {
	readonly file: string
	readonly alt: string
}

// The pictures that may be shown, by `<book>/<text>/<file name>`: only the web
// column of the table, and never one that someone still has to look at.
function usablePictures(source: string, suggested: readonly string[]): Map<string, Picture> {
	const directory = path.join(source, 'abbildungen')
	const table = path.join(directory, 'abbildungen.csv')
	const checks = path.join(directory, 'privat-bilder.csv')
	if (fs.existsSync(table) && !fs.existsSync(checks)) {
		throw new Error(`${checks} is missing: it names the pictures still to be checked`)
	}
	const nameOf = (bild: string) => bild.replace(/^abbildungen\//, '').replace(/\.\w+$/, '')
	const toCheck = new Set(
		readCsv(checks)
			.filter(({ status }) => status === 'manuell prüfen')
			.map(({ bild }) => nameOf(bild)),
	)
	return new Map(
		readCsv(table)
			.filter(
				(row) =>
					row.bild_web &&
					row.status !== 'ohne Zuordnung' &&
					row.status !== 'manuell prüfen' &&
					(row.status !== 'vorgeschlagen' || suggested.includes(row.buch)) &&
					!toCheck.has(nameOf(row.bild)),
			)
			.map((row) => [
				`${row.buch}/${row.teil}/${row.anker}`,
				{
					file: path.join(directory, row.bild_web),
					alt: row.unterschrift || row.beschreibung,
				},
			]),
	)
}

function writeFile(file: string, content: string): void {
	fs.mkdirSync(path.dirname(file), { recursive: true })
	fs.writeFileSync(file, content)
}

// JSON strings are YAML strings.
function document(frontmatter: Record<string, string | number | undefined>, body = ''): string {
	const lines = Object.entries(frontmatter)
		.filter(([, value]) => value !== undefined && value !== '')
		.map(([key, value]) => `${key}: ${JSON.stringify(value)}`)
	return `---\n${lines.join('\n')}\n---\n${body && `\n${body}`}`
}

function appendTo(file: string, entries: readonly unknown[]): void {
	const known = fs.existsSync(file) ? readJson<unknown[]>(file) : []
	writeFile(file, `${JSON.stringify([...known, ...entries], null, '\t')}\n`)
}

function prepare(out: string, base: string): void {
	const isOurs = fs.existsSync(path.join(out, MARKER))
	if (fs.existsSync(out) && !isOurs && fs.readdirSync(out).length > 0) {
		throw new Error(`${out} is not empty and no import wrote it`)
	}
	fs.rmSync(out, { recursive: true, force: true })
	fs.cpSync(base, out, { recursive: true })
	writeFile(path.join(out, MARKER), '')
}

function werkDocument(buch: Buch, texts: readonly SourceText[]): string {
	const years = /^(\d{4})( bis \d{4})?/.exec(buch.entstehung)
	const isRoman = texts.some(({ meta }) => /^[IVXL]+$/.test(String(meta.nummer)))
	return document({
		title: buch.titel,
		description: buch.untertitel,
		zaehlung: isRoman ? 'roemisch' : 'arabisch',
		untertitel: buch.untertitel,
		autor: buch.autor,
		entstehung: buch.entstehung,
		jahre: years ? years[0] : buch.entstehung,
		stand: cleanStand(buch.stand),
	})
}

export function importWerke(
	source: string,
	out: string,
	{ base, config }: { base: string; config: ImportConfig },
): ImportResult {
	const books = readBooks(source)
	const texts = readTexts(source)
	assertPrivacyCovered(source, texts, config)
	const pictures = usablePictures(source, config.suggested ?? [])
	prepare(out, base)

	const result: ImportResult = { written: [], skipped: [], notes: [] }
	const aufsaetze: string[] = []
	const werke = new Set<string>()

	for (const text of texts) {
		const { meta, slug, book } = text
		const isRelated = text.text.startsWith(`${RELATED}/`)
		const buch = books.get(book)
		const reason = config.held?.includes(text.text)
			? 'held'
			: !buch
				? 'no-werk'
				: isRelated && text.body.includes('<Fussnote')
					? 'footnotes'
					: undefined
		if (reason || !buch) {
			result.skipped.push({ text: text.text, reason: reason ?? 'no-werk' })
			continue
		}

		const file = path.join(out, contentFile(text))
		const copies = new Map<string, string>()
		const { body, notes } = convertBody(text.body, {
			omit: config.omit?.filter((entry) => entry.text === text.text),
			overviews: meta.uebersichten?.map(({ von, bis }) => ({ from: von, to: bis })),
			picture: (relative) => {
				const name = path.parse(relative).name
				const omitted = config.omitPictures?.some(
					(entry) => entry.text === text.text && entry.file === name,
				)
				const found = omitted ? undefined : pictures.get(`${text.text}/${name}`)
				if (found) copies.set(relative, found.file)
				return found
			},
		})
		result.notes.push(...notes.map((note) => ({ ...note, text: text.text })))

		const title = config.titles?.[text.text] ?? meta.titel ?? ''
		const stand = cleanStand(meta.stand)
		if (isRelated) {
			if (fs.existsSync(file)) throw new Error(`${text.text}: ${file} already exists`)
			const year = stand.match(/\d{4}/g)?.at(-1)
			const id = `${AUFSAETZE}/${slug}`
			aufsaetze.push(id)
			writeFile(
				file,
				document(
					{
						title,
						description: title,
						werkId: `${ATELIER}/${book}`,
						autor: buch.autor,
						jahr: year ? Number(year) : undefined,
						stand: year ? stand : undefined,
					},
					body,
				),
			)
		} else {
			werke.add(book)
			writeFile(
				file,
				document(
					{
						title,
						description: title,
						rolle: meta.rolle,
						zustand: meta.status === 'entwurf' ? 'nicht-eingearbeitet' : meta.status,
						stand: stand === cleanStand(buch.stand) ? undefined : stand,
					},
					body,
				),
			)
		}
		for (const [relative, from] of copies) {
			const to = path.join(path.dirname(file), relative)
			fs.mkdirSync(path.dirname(to), { recursive: true })
			fs.copyFileSync(from, to)
		}
		result.written.push(text.text)
	}

	const order = config.order ?? []
	const rank = (book: string) => order.indexOf(book) + 1 || order.length + 1
	const ordered = [...werke].sort((a, b) => rank(a) - rank(b))
	for (const book of ordered) {
		const folder = path.join(out, ATELIER, book)
		const own = texts.filter(
			(text) => text.text === `${book}/${text.slug}` && result.written.includes(text.text),
		)
		writeFile(path.join(folder, 'index.mdx'), werkDocument(books.get(book)!, own))
		appendTo(
			path.join(folder, 'meta.json'),
			own.map(({ slug }) => `${ATELIER}/${book}/${slug}`),
		)
	}
	const werkIds = ordered.map((book) => `${ATELIER}/${book}`)
	appendTo(path.join(out, ATELIER, 'meta.json'), werkIds)
	appendTo(
		path.join(out, 'menus', `header-${ATELIER}.json`),
		werkIds.map((id) => ({ id })),
	)
	// The Bibliothek's order file is optional, and one that exists lists every entry.
	const bibliothek = path.join(out, 'wissensstadt/bibliothek/meta.json')
	if (aufsaetze.length > 0 && fs.existsSync(bibliothek)) appendTo(bibliothek, aufsaetze)

	const siteFile = path.join(out, 'site.json')
	const site = readJson<{ straenge: Record<string, { frontPageId?: string }> }>(siteFile)
	site.straenge[ATELIER].frontPageId ??= ATELIER
	writeFile(siteFile, `${JSON.stringify(site, null, '\t')}\n`)

	return result
}
