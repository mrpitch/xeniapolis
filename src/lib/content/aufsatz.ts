import type { Loaded } from './loader'
import { computeReadingTime } from './reading-time'
import { resolveReference } from './references'
import { countWords } from './teil-text'
import { extractToc } from './toc'
import type { Aufsatz, Visibility } from './types'
import { bibliothekUrl } from './urls'

const VIERTEL_ID_FIELD = 'viertelId'
const WERK_ID_FIELD = 'werkId'
const ENGLISCHE_FASSUNG_ID_FIELD = 'englischeFassungId'

// Resolves every Aufsatz's Viertel and Werk references (the schema makes sure
// it has at least one of them, ADR-0008), its optional English-version
// reference (issue #190), computes its length and its reading time (issue #29)
// and extracts its "Inhalt" table of contents from the body (toc.ts, issue
// #183). Every reference is checked against every document of their own
// target
// collection, Drafts included, for every Aufsatz — a Draft Aufsatz is still
// fully validated — and a published Aufsatz naming a Draft target of any of them
// fails (issue #33). `englischeFassungId` names another Aufsatz, checked
// against the same `documents` list it's resolved from. All reference
// checks reuse references.ts's one generic resolver. Its URL is the
// Bibliothek area's own plus its own folder slug (ADR-0007), not its
// `wissensstadt/bibliothek/aufsaetze/` location.
export function resolveAufsaetze(
	documents: readonly Loaded<'aufsatz'>[],
	viertel: readonly Loaded<'viertel'>[],
	werke: readonly Loaded<'werk'>[],
	isVisible: Visibility,
): Aufsatz[] {
	return documents
		.map((document) => {
			if (document.viertelId !== undefined) {
				resolveReference(document, VIERTEL_ID_FIELD, document.viertelId, viertel, isVisible)
			}
			if (document.werkId !== undefined) {
				resolveReference(document, WERK_ID_FIELD, document.werkId, werke, isVisible)
			}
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
		.map(({ file, ...document }) => ({
			...document,
			url: bibliothekUrl(document.id),
			wordCount: countWords(file, document.body),
			readingTimeMinutes: computeReadingTime(document.body),
			toc: extractToc(file, document.body),
		}))
}
