import { listNodes, parseBody, stringProp } from './body-tree'
import { BODY_FIELD, ContentValidationError } from './errors'
import { documentFile } from './locations'
import type { Referenceable, Referrer } from './references'
import { resolveReference } from './references'
import { extractOutline, isOutlineHeading } from './toc'
import type { Teil, ViertelVerweis, Visibility } from './types'

const COMPONENT = 'ViertelVerweis'
const ID_FIELD = `${COMPONENT}.id`

// Every `<ViertelVerweis id="…" />` in a Teil's body, in document order, with the
// heading it stands under: it names the district and is where the Viertel links back
// to. `file` is the file holding the body.
export function extractViertelVerweise(file: string, body: string): Omit<ViertelVerweis, 'teil'>[] {
	if (!body.includes(COMPONENT)) return []
	const outline = extractOutline(file, body)
	const verweise: Omit<ViertelVerweis, 'teil'>[] = []
	let headingCount = 0
	for (const node of listNodes(parseBody(file, body))) {
		if (isOutlineHeading(node)) headingCount += 1
		if (node.name !== COMPONENT) continue

		const viertelId = stringProp(node, 'id')
		if (viertelId === undefined) {
			throw new ContentValidationError(
				file,
				ID_FIELD,
				'needs the ID of a Viertel as a plain string',
			)
		}
		if (headingCount === 0) {
			throw new ContentValidationError(
				file,
				ID_FIELD,
				`stands before the first heading, so ${viertelId} has no district to link back to`,
			)
		}
		const { id, title } = outline[headingCount - 1]
		if (verweise.some((item) => item.viertelId === viertelId && item.ueberschrift.id === id)) {
			throw new ContentValidationError(
				file,
				ID_FIELD,
				`links to ${viertelId} twice under the heading "${title}"`,
			)
		}
		verweise.push({ viertelId, ueberschrift: { id, title } })
	}
	return verweise
}

// Checks every `<ViertelVerweis>` in a body like a reference field (issue #323).
// Outside a Teil it fails, because no Viertel would link back.
export function validateViertelVerweise(
	referrer: Referrer & { readonly isTeil: boolean },
	body: string,
	viertel: readonly Referenceable[],
	isVisible: Visibility,
): void {
	const { file, isTeil } = referrer
	if (!isTeil) {
		if (!body.includes(COMPONENT)) return
		if (!listNodes(parseBody(file, body)).some(({ name }) => name === COMPONENT)) return
		throw new ContentValidationError(
			file,
			BODY_FIELD,
			`has a <${COMPONENT}>, which only the text of a Teil can have`,
		)
	}
	for (const { viertelId } of extractViertelVerweise(file, body)) {
		resolveReference(referrer, ID_FIELD, viertelId, viertel, isVisible)
	}
}

// The way back: every reference in the text of the given Teile, in their order.
export function listViertelVerweise(teile: readonly Teil[]): ViertelVerweis[] {
	return teile.flatMap((teil) =>
		extractViertelVerweise(documentFile(teil.id), teil.body).map((verweis) => ({
			...verweis,
			teil,
		})),
	)
}
