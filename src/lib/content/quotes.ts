import { GAP_MARK } from '@/lib/schaubild'

import type { BodyNode } from './body-tree'
import { isFussnote, parseBody, textOf } from './body-tree'

// Components whose words are no running text: a caption, a cell, a formula.
const WITHOUT_SENTENCES = new Set(['Abbildung', 'Bildraster', 'Matrix', 'Formel', 'table'])

// A paragraph of a body, or the end of a section.
type Block = { readonly text: string } | 'heading'

interface Place {
	readonly block: number
	readonly offset: number
}

export type CutQuotes =
	// For each opening its paragraphs, or the parts of them that are its own.
	| { readonly quotes: readonly (readonly string[])[] }
	// The first opening that can't be used, and why.
	| { readonly problem: { readonly index: number; readonly reason: string } }

// A line break in the source is a space on the page. A no-break space stays what it is.
function toLine(text: string): string {
	return text.replace(/[ \t\r\n]+/g, ' ').trim()
}

// A node with a mark in the place of each `<Luecke />`, which has no words of its own.
function withGapMarks(node: BodyNode): BodyNode {
	if (node.name === 'Luecke') return { type: 'text', value: GAP_MARK }
	return node.children ? { ...node, children: node.children.map(withGapMarks) } : node
}

function blocksOf(node: BodyNode): Block[] {
	const { type, name, children = [] } = node
	if (name === 'Luecke') return [{ text: GAP_MARK }]
	if (type === 'heading' || /^h[1-6]$/.test(name ?? '')) return ['heading']
	if (WITHOUT_SENTENCES.has(name ?? '') || isFussnote(node)) return []
	if (type !== 'paragraph') return children.flatMap(blocksOf)
	const text = toLine(textOf(withGapMarks(node)))
	return text === '' ? [] : [{ text }]
}

// The start of a paragraph or the end of a sentence, with the gaps that follow it.
const BEFORE_SENTENCE = new RegExp(
	`(?:^|[.!?…]["“”»«‘’)\\]]*(?:\\s+|(?=${GAP_MARK})))(?:${GAP_MARK}\\s*)*`,
	'g',
)

// Where a sentence can begin in a paragraph. An abbreviation gives a place too many, which
// is no harm: the words that open a quote are picked by hand. A gap inside a sentence gives none.
function sentenceStarts(text: string): number[] {
	return [...text.matchAll(BEFORE_SENTENCE)].map((before) => before.index + before[0].length)
}

function placesOf(blocks: readonly Block[], opening: string): Place[] {
	return blocks.flatMap((item, block) => {
		if (item === 'heading') return []
		const { text } = item
		return sentenceStarts(text)
			.filter(
				(offset) =>
					text.startsWith(opening, offset) &&
					// Whole words only.
					!/^[\p{L}\p{N}]/u.test(text.slice(offset + opening.length)),
			)
			.map((offset) => ({ block, offset }))
	})
}

function isAfter(a: Place, b: Place): boolean {
	return a.block > b.block || (a.block === b.block && a.offset > b.offset)
}

function textBetween(blocks: readonly Block[], from: Place, to: Place): string[] {
	return blocks.flatMap((item, block) => {
		if (item === 'heading' || block < from.block || block > to.block) return []
		const text = item.text
			.slice(block === from.block ? from.offset : 0, block === to.block ? to.offset : undefined)
			.trim()
		return text === '' ? [] : [text]
	})
}

// The sentences of a body, word for word, cut at the given openings (issue #368): each quote
// reaches from the sentence its words open to the next opening, the last one to the end of
// its section. A gap of the manuscript is a GAP_MARK in it. `file` is the file holding the
// body.
export function cutQuotes(file: string, body: string, openings: readonly string[]): CutQuotes {
	const blocks = blocksOf(parseBody(file, body))
	const starts: Place[] = []
	for (const [index, opening] of openings.entries()) {
		const places = placesOf(blocks, toLine(opening))
		const previous = starts.at(-1)
		if (places.length !== 1) {
			const reason =
				places.length === 0
					? `the words "${opening}" open no sentence`
					: `the words "${opening}" open ${places.length} sentences: take more words`
			return { problem: { index, reason } }
		}
		if (previous && !isAfter(places[0], previous)) {
			const reason = `the sentence "${opening} …" is not after the one before it: follow the order of the text`
			return { problem: { index, reason } }
		}
		starts.push(places[0])
	}

	const quotes = starts.map((start, index) => {
		const sectionEnd = blocks.findIndex((item, block) => item === 'heading' && block > start.block)
		const end = sectionEnd === -1 ? blocks.length : sectionEnd
		return textBetween(blocks, start, starts[index + 1] ?? { block: end, offset: 0 })
	})
	return { quotes }
}
