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
function slugify(text: string): string {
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
function uniqueId(base: string, used: Set<string>): string {
	let id = base
	for (let count = 2; used.has(id); count += 1) id = `${base}-${count}`
	used.add(id)
	return id
}

// Whether a gap is marked after the heading, or in it, before the next one of
// the outline. `rest` starts at the first node after the heading's own.
function gapFollows(rest: readonly BodyNode[], isHeading: (node: BodyNode) => boolean): boolean {
	const end = rest.findIndex(isHeading)
	return (end === -1 ? rest : rest.slice(0, end)).some(isGap)
}

function extractHeadings(
	file: string,
	body: string,
	levels: readonly OutlineEintrag['level'][],
): OutlineEintrag[] {
	const used = new Set<string>()
	const nodes = listNodes(parseBody(file, body))
	function levelOf(node: BodyNode) {
		return levels.find((item) => node.type === 'heading' && node.depth === item)
	}
	return nodes.flatMap((node, index) => {
		const level = levelOf(node)
		if (level === undefined) return []
		const title = textOf(node).replace(/\s+/g, ' ').trim()
		const hasGap = gapFollows(nodes.slice(index + 1), (next) => levelOf(next) !== undefined)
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
	return extractHeadings(file, body, [2, 3])
}
