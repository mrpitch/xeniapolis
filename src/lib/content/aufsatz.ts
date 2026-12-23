import type { Loaded } from './loader'
import { computeReadingTime } from './reading-time'
import { resolveReference } from './references'
import { extractToc } from './toc'
import type { Aufsatz, Visibility } from './types'
import { bibliothekUrl } from './urls'

const VIERTEL_ID_FIELD = 'viertelId'
const ENGLISCHE_FASSUNG_ID_FIELD = 'englischeFassungId'

// Resolves every Aufsatz's Viertel reference, its optional English-version
// reference (issue #190), computes its reading time (issue #29) and
// extracts its "Inhalt" table of contents from the body (toc.ts, issue
// #183). Both references are checked against every document of their own
// target
// collection, Drafts included, for every Aufsatz — a Draft Aufsatz is still
// fully validated — and a published Aufsatz naming a Draft target of either
// fails (issue #33). `englischeFassungId` names another Aufsatz, checked
// against the same `documents` list it's resolved from. Both reference
// checks reuse references.ts's one generic resolver. Its URL is the
// Bibliothek area's own plus its own folder slug (ADR-0007), not its
// `wissensstadt/bibliothek/aufsaetze/` location.
export function resolveAufsaetze(
	documents: readonly Loaded<'aufsatz'>[],
	viertel: readonly Loaded<'viertel'>[],
	isVisible: Visibility,
): Aufsatz[] {
	return documents
		.map((document) => {
			resolveReference(document, VIERTEL_ID_FIELD, document.viertelId, viertel, isVisible)
			if (document.englischeFassungId !== undefined) {
				resolveReference(
					document,
					ENGLISCHE_FASSUNG_ID_FIELD,
					document.englischeFassungId,
					documents,
					isVisible,
				)
			}
			return document
		})
		.filter(isVisible)
		.map(({ file: _file, ...document }) => ({
			...document,
			url: bibliothekUrl(document.id),
			readingTimeMinutes: computeReadingTime(document.body),
			toc: extractToc(document.body),
		}))
}
