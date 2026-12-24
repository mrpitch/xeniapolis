import { extractRelativeImages, isRelativeImagePath } from './body'
import type { BodyNode } from './body-tree'
import {
	hidesMarkup,
	isFussnote,
	isGap,
	listNodes,
	parseBody,
	stringProp,
	textOf,
} from './body-tree'
import { BODY_FIELD, BODY_IMAGE_FIELD, ContentValidationError } from './errors'
import { readingTimeOf } from './reading-time'
import { extractOutline, hasOpeningGap } from './toc'
import type { TeilText } from './types'

// The props of the text components (src/components/teil/) whose words a reader
// sees. A new one there belongs here too.
const TEXT_PROPS = ['titel', 'unterschrift', 'zaehler', 'nenner']

function propText(node: BodyNode): string {
	return TEXT_PROPS.map((name) => stringProp(node, name) ?? '').join(' ')
}

function fussnoteText(node: BodyNode): string {
	return isFussnote(node) ? (node.children ?? []).map(textOf).join('') : ''
}

// The words a reader sees in a body, the ones in the props of its text components
// and in its footnotes included.
export function countWords(file: string, body: string): number {
	const tree = parseBody(file, body)
	const nodes = listNodes(tree)
	return [textOf(tree), ...nodes.map(propText), ...nodes.map(fussnoteText)]
		.join(' ')
		.split(/\s+/)
		.filter((word) => /[\p{L}\p{N}]/u.test(word)).length
}

// What a Teil's text says about itself (ADR-0008), never written in
// frontmatter. A translation has its own (translation.ts). `file` is the file holding the text.
export function measureTeilText(file: string, body: string): TeilText {
	const wordCount = countWords(file, body)
	return {
		wordCount,
		readingTimeMinutes: readingTimeOf(wordCount),
		outline: extractOutline(file, body),
		hasOpeningGap: hasOpeningGap(file, body),
		gapCount: listNodes(parseBody(file, body)).filter(isGap).length,
	}
}

// Where the number of a footnote, a link or a button, can't stand: in a link, in
// another footnote, and with a picture, which its full screen shows a second time.
const HOLDS_NO_FUSSNOTE = new Set(['a', 'Abbildung', 'Bildraster', 'Fussnote'])

function fussnoteProblem(node: BodyNode): string | undefined {
	const { type, name, children = [] } = node
	const isContainer =
		type === 'link' || type === 'linkReference' || HOLDS_NO_FUSSNOTE.has(name ?? '')
	if (isContainer && children.flatMap(listNodes).some(isFussnote)) {
		return 'has a <Fussnote> inside a link, a picture or another <Fussnote>: write it as part of the text next to it'
	}
	const isAlone =
		type === 'paragraph' &&
		children.some(isFussnote) &&
		children.every((child) => isFussnote(child) || (child.type === 'text' && !child.value?.trim()))
	if (isAlone || (isFussnote(node) && type === 'mdxJsxFlowElement')) {
		return 'has a <Fussnote> on a line of its own: write it as part of the line it belongs to, right after the word'
	}
	if (isFussnote(node) && !children.some((child) => textOf(child).trim() || isGap(child))) {
		return 'has a <Fussnote> without a text: write it as <Fussnote>…</Fussnote>'
	}
	return undefined
}

// What the page or the build would get wrong about a node: the field it belongs
// to and the reason.
//
// MDX passes a literal tag by the page's own components, so an `<h2>` would get
// no anchor and an `<img>` no address. An image written in any way but
// `![alt](path)` would be neither checked nor copied (body.ts).
function markupProblem(
	node: BodyNode,
	checkedImages: ReadonlySet<string>,
): readonly [field: string, reason: string] | undefined {
	const { type, name, url = '' } = node
	if (hidesMarkup(node)) {
		return [BODY_FIELD, 'has a tag inside braces, which the build can not see: write it as a tag']
	}
	if (name === 'h2' || name === 'h3') {
		return [
			BODY_FIELD,
			`has a literal <${name}>, which gets no anchor: write it as "## …" or "### …"`,
		]
	}
	if (name === 'table') {
		return [
			BODY_FIELD,
			'has a literal <table>, which could be wider than the page: write it as <Matrix>',
		]
	}
	if (name === 'Luecke' && node.children?.length) {
		return [
			BODY_FIELD,
			'has a <Luecke> with text in it, which no reader would see: write it as <Luecke />',
		]
	}
	if (name === 'Bildraster' && textOf(node).trim() !== '') {
		return [
			BODY_FIELD,
			'has a <Bildraster> with text in it, but it holds only pictures: write it as <Matrix>',
		]
	}
	if (name === 'Abbildung' && node.children?.length && isGap(node)) {
		return [
			BODY_IMAGE_FIELD,
			'has an <Abbildung> without a picture in it: write it as ![alt](path), or as <Abbildung /> if the picture is missing',
		]
	}
	const fussnote = fussnoteProblem(node)
	if (fussnote) return [BODY_FIELD, fussnote]
	const pictures = listNodes(node).filter((child) => child.type === 'image')
	if (name === 'Abbildung' && (pictures.length > 1 || textOf(node).trim() !== '')) {
		return [
			BODY_IMAGE_FIELD,
			'has an <Abbildung> with more in it than its one picture: write it as ![alt](path) alone, and several pictures as <Bildraster>',
		]
	}
	const isUnchecked = type === 'image' && isRelativeImagePath(url) && !checkedImages.has(url)
	if (name === 'img' || type === 'imageReference' || isUnchecked) {
		return [BODY_IMAGE_FIELD, 'has an image the build would not copy: write it as ![alt](path)']
	}
	return undefined
}

// The level of a heading, in Markdown or as a literal tag.
function headingLevelOf({ type, name, depth }: BodyNode): number | undefined {
	if (type === 'heading') return depth
	const level = /^h([1-6])$/.exec(name ?? '')?.[1]
	return level === undefined ? undefined : Number(level)
}

// What a screen reader needs in the text of any page of the Atelier (issue #329): a
// description of every picture, and headings that skip no level, since it lists them by
// level and a skipped one looks like a missing chapter. The title of the page is the H1.
export function validateAtelierText(file: string, body: string): void {
	let previous = 1
	for (const node of listNodes(parseBody(file, body))) {
		if (node.type === 'image' && !node.alt?.trim()) {
			throw new ContentValidationError(
				file,
				BODY_IMAGE_FIELD,
				'has a picture without a description, which a screen reader needs: write it as ![alt](path)',
			)
		}
		const level = headingLevelOf(node)
		if (level === undefined) continue
		const title = textOf(node).trim()
		if (level === 1) {
			throw new ContentValidationError(
				file,
				BODY_FIELD,
				`has the H1 "${title}", but the title of the page is its only H1: write it as "## …"`,
			)
		}
		if (level > previous + 1) {
			throw new ContentValidationError(
				file,
				BODY_FIELD,
				`has the H${level} "${title}" right below an H${previous}, which skips a level: write it as "${'#'.repeat(previous + 1)} …"`,
			)
		}
		previous = level
	}
}

export function validateTeilMarkup(file: string, body: string): void {
	const checkedImages = new Set(extractRelativeImages(body))
	for (const node of listNodes(parseBody(file, body))) {
		const problem = markupProblem(node, checkedImages)
		if (problem) throw new ContentValidationError(file, ...problem)
	}
}

// Only a Teil and an Aufsatz have a list of footnotes at their end (TeilDetail,
// AufsatzDetail).
export function validateNoFussnote(file: string, body: string): void {
	if (!body.includes('<Fussnote')) return
	if (!listNodes(parseBody(file, body)).some(isFussnote)) return
	throw new ContentValidationError(
		file,
		BODY_FIELD,
		'has a <Fussnote> outside a Teil or an Aufsatz, where no page lists it',
	)
}
