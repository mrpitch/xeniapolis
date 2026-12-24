// The wording check over a whole import: every prepared text against the
// document written from it, read from disk (issue #334).
import fs from 'node:fs'
import path from 'node:path'

import { splitDocument } from '../src/lib/content/index'
import { readBooks, readTexts } from './import-werke-source'
import { ATELIER, contentFile } from './import-werke-tree'
import { compareWords, type Deviation, MARK, splitWords, wordsOf } from './wording-check'

export interface CheckedText {
	readonly text: string
	// False when no document holds the text: all of it is missing.
	readonly written: boolean
	readonly words: number
	readonly deviations: Deviation[]
	readonly footnoteDeviations: Deviation[]
	// The date of the text where the document writes it otherwise, or not at all.
	// Counted apart from the wording.
	readonly date?: { readonly source: string; readonly result: string }
	// Lines of the source's title page that the content format has no place for.
	readonly titleBlock: string[]
}

const WERK_FIELDS = [
	['titel', 'title'],
	['untertitel', 'untertitel'],
	['autor', 'autor'],
	['entstehung', 'entstehung'],
	['stand', 'stand'],
] as const

function read(file: string): { frontmatter: Record<string, unknown>; body: string } | undefined {
	if (!fs.existsSync(file)) return undefined
	const { frontmatter, body } = splitDocument(file, fs.readFileSync(file, 'utf8'))
	return { frontmatter: frontmatter as Record<string, unknown>, body }
}

const wordsIn = (value: unknown): string[] => splitWords(String(value ?? ''))

export function checkWording(source: string, content: string): CheckedText[] {
	const werke = [...readBooks(source)].map(([book, buch]): CheckedText => {
		const document = read(path.join(content, ATELIER, book, 'index.mdx'))
		const written = WERK_FIELDS.flatMap(([, field]) => wordsIn(document?.frontmatter[field]))
		const expected = WERK_FIELDS.flatMap(([field]) => wordsIn(buch[field]))
		return {
			text: book,
			written: document !== undefined,
			words: expected.length,
			deviations: document ? compareWords(expected, written) : [],
			footnoteDeviations: [],
			titleBlock: [],
		}
	})

	const texts = readTexts(source).map(({ text, slug, book, meta, body }): CheckedText => {
		const document = read(path.join(content, contentFile({ text, slug, book, meta, body })))
		const expected = wordsOf(body, text)
		const written = wordsOf(document?.body ?? '', text)
		const title = wordsIn(meta.titel)
		return {
			text,
			written: document !== undefined,
			words:
				title.length +
				[...expected.text, ...expected.footnotes].filter((word) => word !== MARK).length,
			date:
				document && meta.stand && meta.stand !== document.frontmatter.stand
					? { source: meta.stand, result: String(document.frontmatter.stand ?? '') }
					: undefined,
			deviations: document
				? compareWords(
						[...title, ...expected.text],
						[...wordsIn(document.frontmatter.title), ...written.text],
					)
				: [],
			footnoteDeviations: document ? compareWords(expected.footnotes, written.footnotes) : [],
			titleBlock: (meta.titelblock ?? []).flatMap(({ zeilen }) => zeilen),
		}
	})

	return [...werke, ...texts]
}

export function wordingReport(checked: readonly CheckedText[]): string {
	const list = (deviations: readonly Deviation[]) =>
		deviations.map(
			({ kind, source, result, after }) =>
				`- **${kind}** after "${after}": source "${source}", result "${result}"`,
		)
	const sections = checked.map(
		({ text, written, words, deviations, footnoteDeviations, titleBlock, date }) =>
			[
				`## ${text}`,
				written
					? `${words} words, ${deviations.length + footnoteDeviations.length} deviation(s)`
					: `NOT WRITTEN: all ${words} words are missing`,
				...(date ? [`Date: source "${date.source}", document "${date.result}"`] : []),
				...list(deviations),
				...(footnoteDeviations.length ? ['', 'Footnotes:', ...list(footnoteDeviations)] : []),
				...(titleBlock.length
					? [
							'',
							'Title page lines of the source, not carried over:',
							...titleBlock.map((line) => `> ${line}`),
						]
					: []),
			].join('\n'),
	)
	return `# Wording check\n\n${sections.join('\n\n')}\n`
}
