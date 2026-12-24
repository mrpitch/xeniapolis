import { extractRelativeImages, isRelativeImagePath } from './body'
import type { BodyNode } from './body-tree'
import { hidesMarkup, isGap, listNodes, parseBody, stringProp, textOf } from './body-tree'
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

// The words a reader sees in a body, the ones in the props of its text components included.
export function countWords(file: string, body: string): number {
	const tree = parseBody(file, body)
	return [textOf(tree), ...listNodes(tree).map(propText)]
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
	const pictures = listNodes(node).filter((child) => child.type === 'image')
	if (name === 'Abbildung' && (pictures.length > 1 || textOf(node).trim() !== '')) {
		return [
			BODY_IMAGE_FIELD,
			'has an <Abbildung> with more in it than its one picture: write it as ![alt](path) alone, and several pictures as <Bildraster>',
		]
	}
	if (type === 'image' && !node.alt?.trim()) {
		return [
			BODY_IMAGE_FIELD,
			'has a picture without a description, which a screen reader needs: write it as ![alt](path)',
		]
	}
	const isUnchecked = type === 'image' && isRelativeImagePath(url) && !checkedImages.has(url)
	if (name === 'img' || type === 'imageReference' || isUnchecked) {
		return [BODY_IMAGE_FIELD, 'has an image the build would not copy: write it as ![alt](path)']
	}
	return undefined
}

export function validateTeilMarkup(file: string, body: string): void {
	const checkedImages = new Set(extractRelativeImages(body))
	for (const node of listNodes(parseBody(file, body))) {
		const problem = markupProblem(node, checkedImages)
		if (problem) throw new ContentValidationError(file, ...problem)
	}
}
