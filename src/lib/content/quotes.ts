import { GAP_MARK } from '@/lib/schaubild'

import type { BodyNode } from './body-tree'
import { isFussnote, listNodes, parseBody, stringProp, textOf, toLine } from './body-tree'
import type { TocEintrag } from './toc'
import { extractOutline, isOutlineHeading } from './toc'

// Components whose words are no running text: a caption, a cell, a formula.
const WITHOUT_SENTENCES = new Set(['Abbildung', 'Bildraster', 'Matrix', 'Formel', 'table'])

// A paragraph of a body, a heading, which ends a section, or a component whose words are no
// running text. `eintrag` is there for a heading with an anchor.
interface Block {
	readonly type: 'paragraph' | 'heading' | 'component'
	readonly text: string
	// The places in the text where the page breaks its words apart: a line break or the number of
	// a footnote.
	readonly breaks: readonly number[]
	readonly eintrag?: TocEintrag
}

type Headings = ReadonlyMap<BodyNode, TocEintrag>

interface Place {
	readonly block: number
	readonly offset: number
}

export interface Quote {
	// Its paragraphs, or the parts of them that are its own.
	readonly saetze: readonly string[]
	// The words that find its first sentence on the page of the Teil: those of the opening, and
	// more where they stand earlier in the text too. Without it no words find it.
	readonly suchworte?: string
	// The nearest H2 or H3 above it.
	readonly ueberschrift?: TocEintrag
}

export type CutQuotes =
	// One for each opening.
	| { readonly quotes: readonly Quote[] }
	// The first opening that can't be used, and why.
	| { readonly problem: { readonly index: number; readonly reason: string } }

// A node with a mark in the place of each `<Luecke />`, which has no words of its own.
function withGapMarks(node: BodyNode): BodyNode {
	if (node.name === 'Luecke') return { type: 'text', value: GAP_MARK }
	return node.children ? { ...node, children: node.children.map(withGapMarks) } : node
}

// Stands for a break while its place is looked up; a private character of Unicode.
const BREAK_MARK = '\uE000'

function withBreakMarks(node: BodyNode): BodyNode {
	if (isFussnote(node)) return { type: 'text', value: BREAK_MARK }
	// As in `textOf`, a line break is a space.
	if (node.type === 'break' || node.name === 'br') return { type: 'text', value: `${BREAK_MARK} ` }
	return node.children ? { ...node, children: node.children.map(withBreakMarks) } : node
}

// How much of the paragraph's text stands before each break.
function breaksOf(paragraph: BodyNode): number[] {
	const pieces = textOf(withBreakMarks(paragraph)).split(BREAK_MARK)
	return pieces.slice(1).map((_piece, index) => toLine(pieces.slice(0, index + 1).join('')).length)
}

// What stands above and below a component, in its attributes.
function labelsOf(node: BodyNode): string[] {
	return ['titel', 'unterschrift'].flatMap((name) => stringProp(node, name) ?? [])
}

function componentBlock(words: readonly string[]): Block {
	return { type: 'component', text: toLine(words.join(' ')), breaks: [] }
}

function blocksOf(node: BodyNode, headings: Headings): Block[] {
	const { type, name, children = [] } = node
	if (name === 'Luecke') return [{ type: 'paragraph', text: GAP_MARK, breaks: [] }]
	if (type === 'heading' || /^h[1-6]$/.test(name ?? '')) {
		return [
			{ type: 'heading', text: toLine(textOf(node)), breaks: [], eintrag: headings.get(node) },
		]
	}
	if (isFussnote(node)) return []
	if (WITHOUT_SENTENCES.has(name ?? '')) {
		return [componentBlock([textOf(node), ...listNodes(node).flatMap(labelsOf)])]
	}
	if (type !== 'paragraph') {
		const labels = labelsOf(node)
		const inside = children.flatMap((child) => blocksOf(child, headings))
		return labels.length > 0 ? [componentBlock(labels), ...inside] : inside
	}
	const marked = withGapMarks(node)
	const text = toLine(textOf(marked))
	return text === '' ? [] : [{ type: 'paragraph', text, breaks: breaksOf(marked) }]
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
	return blocks.flatMap(({ type, text }, block) => {
		if (type !== 'paragraph') return []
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
	return blocks.flatMap(({ type, text }, block) => {
		if (type !== 'paragraph' || block < from.block || block > to.block) return []
		const part = text
			.slice(block === from.block ? from.offset : 0, block === to.block ? to.offset : undefined)
			.trim()
		return part === '' ? [] : [part]
	})
}

// A browser that looks for words takes "schon" for "Schön" and "Strasse" for "Straße".
function folded(text: string): string {
	return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replaceAll('ß', 'ss')
}

// The words that find a sentence on the page, or nothing if no words do. A browser takes the
// first place that has them, in the middle of a sentence too and in capitals or not, so an
// opening that stands earlier takes as many more words as it needs. The title of the Teil and, in
// its tree, every heading stand before the text, the later ones too. It finds no words across a
// break or a gap, so they end there.
function suchworteOf(
	blocks: readonly Block[],
	{ block, offset }: Place,
	opening: string,
	title: string,
): string | undefined {
	const { text, breaks } = blocks[block]
	const earlier = [
		title,
		...blocks
			.filter(({ type }, index) => index < block || type === 'heading')
			.map((item) => item.text),
		text.slice(0, offset),
	].join('\n')
	const foldedEarlier = folded(earlier)
	const [words] = text
		.slice(
			offset,
			breaks.find((end) => end > offset),
		)
		.trim()
		.split(GAP_MARK)
	const longer = [...words.matchAll(/\S+/g)]
		.map((word) => words.slice(0, word.index + word[0].length))
		.filter(({ length }) => length > opening.length)
	return [words.slice(0, opening.length), ...longer].find(
		(item) => !foldedEarlier.includes(folded(item)),
	)
}

// The sentences of a body, word for word, cut at the given openings (issue #368): each quote
// reaches from the sentence its words open to the next opening, the last one to the end of
// its section. A gap of the manuscript is a GAP_MARK in it. `file` is the file holding the
// body, `title` that of its page.
export function cutQuotes(
	file: string,
	body: string,
	openings: readonly string[],
	title: string,
): CutQuotes {
	const tree = parseBody(file, body)
	const outline = extractOutline(file, body)
	const headings: Headings = new Map(
		listNodes(tree)
			.filter(isOutlineHeading)
			.map((node, index) => [node, outline[index]]),
	)
	const blocks = blocksOf(tree, headings)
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

	const quotes = starts.map((start, index): Quote => {
		const sectionEnd = blocks.findIndex(
			({ type }, block) => type === 'heading' && block > start.block,
		)
		const end = sectionEnd === -1 ? blocks.length : sectionEnd
		return {
			saetze: textBetween(blocks, start, starts[index + 1] ?? { block: end, offset: 0 }),
			suchworte: suchworteOf(blocks, start, toLine(openings[index]), title),
			ueberschrift: blocks.slice(0, start.block).findLast(({ eintrag }) => eintrag)?.eintrag,
		}
	})
	return { quotes }
}
