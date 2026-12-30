import type { BodyNode } from './body-tree'
import { isGap, listNodes, parseBody, textOf } from './body-tree'

export interface TocEintrag {
	readonly id: string
	readonly title: string
}

// One entry of a Teil's outline (issue #312): its chapters are H2, their parts H3.
// `hasGap` says that a gap is marked between this heading and the next one.
export interface OutlineEintrag extends TocEintrag {
	readonly level: 2 | 3
	readonly hasGap: boolean
}

// A slug good enough for an in-page `#fragment` jump link, not a URL
// (ADR-0003 doesn't govern this): strips diacritics via NFKD rather than a
// German ae/oe/ue transliteration table.
export function slugify(text: string): string {
	const slug = text
		.normalize('NFKD')
		.replace(/[\u0300-\u036f]/g, '')
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '')
	return slug === '' ? 'abschnitt' : slug
}

// The first heading with a text keeps the plain slug, the next ones count up
// ("-2", "-3", …). A counted slug can be another heading's own ("Teil" twice,
// then "Teil 2"), so it counts on until the ID is free.
export function uniqueId(base: string, used: Set<string>): string {
	let id = base
	for (let count = 2; used.has(id); count += 1) id = `${base}-${count}`
	used.add(id)
	return id
}

type Levels = readonly OutlineEintrag['level'][]

// A Teil's chapters and their parts.
const OUTLINE_LEVELS: Levels = [2, 3]

function levelIn(levels: Levels, node: BodyNode) {
	return levels.find((item) => node.type === 'heading' && node.depth === item)
}

// Whether a node is a heading that a Teil's outline lists.
export function isOutlineHeading(node: BodyNode): boolean {
	return levelIn(OUTLINE_LEVELS, node) !== undefined
}

// Whether a gap is marked in `nodes` before their first heading of these levels.
function gapBeforeHeading(nodes: readonly BodyNode[], levels: Levels): boolean {
	const end = nodes.findIndex((node) => levelIn(levels, node) !== undefined)
	return (end === -1 ? nodes : nodes.slice(0, end)).some(isGap)
}

function extractHeadings(file: string, body: string, levels: Levels): OutlineEintrag[] {
	const used = new Set<string>()
	const nodes = listNodes(parseBody(file, body))
	return nodes.flatMap((node, index) => {
		const level = levelIn(levels, node)
		if (level === undefined) return []
		const title = textOf(node).replace(/\s+/g, ' ').trim()
		const hasGap = gapBeforeHeading(nodes.slice(index + 1), levels)
		return [{ id: uniqueId(slugify(title), used), title, level, hasGap }]
	})
}

// An Aufsatz's own table of contents (issue #183): one entry per H2 heading
// in its body, in document order. The page gives each rendered heading its ID
// by position (headingAnchorComponents), so the order has to be the body's.
// `file` is the file holding the body.
export function extractToc(file: string, body: string): TocEintrag[] {
	return extractHeadings(file, body, [2]).map(({ id, title }) => ({ id, title }))
}

// A Teil's outline (issue #312): every H2 and H3, in document order.
export function extractOutline(file: string, body: string): OutlineEintrag[] {
	return extractHeadings(file, body, OUTLINE_LEVELS)
}

// Whether a gap is marked before the first entry of a Teil's outline, where no
// entry can carry it (issue #314). Without a heading, that is the whole text.
export function hasOpeningGap(file: string, body: string): boolean {
	return gapBeforeHeading(listNodes(parseBody(file, body)), OUTLINE_LEVELS)
}
