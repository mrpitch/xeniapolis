import { isGap, listNodes, parseBody, stringProp } from './body-tree'
import type { TocEintrag } from './toc'
import { extractOutline, isOutlineHeading, slugify, uniqueId } from './toc'

// An `<Abbildung>` in the text of a Teil that has a caption and a picture.
export interface Abbildung {
	// A slug of the caption, by the rule of the headings and never one of theirs.
	readonly anchor: string
	// Counts every `<Abbildung>` of the text from 0.
	readonly position: number
	readonly unterschrift: string
	// What the picture shows: its `alt`.
	readonly beschreibung: string
	// The path of the picture as the text has it, against the folder of its Teil.
	readonly bild: string
	// The nearest H2 or H3 above it.
	readonly ueberschrift?: TocEintrag
}

// Every Abbildung that can have a Schaubild, in document order. `file` is the file
// holding the body.
export function extractAbbildungen(file: string, body: string): Abbildung[] {
	const outline = extractOutline(file, body)
	const used = new Set(outline.map(({ id }) => id))
	const abbildungen: Abbildung[] = []
	let headingCount = 0
	let position = -1
	for (const node of listNodes(parseBody(file, body))) {
		if (isOutlineHeading(node)) headingCount += 1
		if (node.name !== 'Abbildung') continue
		position += 1
		const unterschrift = stringProp(node, 'unterschrift')
		if (unterschrift === undefined || isGap(node)) continue
		const picture = listNodes(node).find(({ type }) => type === 'image')
		abbildungen.push({
			anchor: uniqueId(slugify(unterschrift), used),
			position,
			unterschrift,
			beschreibung: picture?.alt ?? '',
			bild: picture?.url ?? '',
			ueberschrift: outline[headingCount - 1],
		})
	}
	return abbildungen
}
