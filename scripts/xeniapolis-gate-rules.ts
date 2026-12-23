// Pure rules for the Xeniapolis import's completion gate (issue #179): the
// approved mapping table and one loaded page go in, gate violations and
// placeholder findings come out. No file system access — xeniapolis-gate.mts
// does the reading and writing.

import type { BodyImage, ContentKind } from '../src/lib/content/index'
import { extractBodyImages, FRONTMATTER_SCHEMAS } from '../src/lib/content/index'
import type { MappingTable, Row as MappingRow, Status } from './import-xeniapolis-mapping'

export type { MappingRow, MappingTable }

// The rows of one or more statuses.
function rowsWithStatus(table: MappingTable, ...statuses: Status[]): readonly MappingRow[] {
	return table.rows.filter((row) => statuses.includes(row.status))
}

// A row the importer never found a rule for (#172) — the approved table must
// carry none.
export function unmappedRows(table: MappingTable): readonly MappingRow[] {
	return rowsWithStatus(table, 'unmapped')
}

// Any row still `deferred` (issue #239) — epic #228's own closing gate: once
// every blocking sub-issue has migrated its group, no row may be left
// deferred, written or not. unmappedRows above catches the same shape of
// row for `unmapped`; this is its `deferred` counterpart.
export function deferredRows(table: MappingTable): readonly MappingRow[] {
	return rowsWithStatus(table, 'deferred')
}

// The rows whose target page `writtenIds` — every document ID the gate
// script's own fs walk found in the content tree — already holds.
export function rowsWithWrittenTarget(
	rows: readonly MappingRow[],
	writtenIds: ReadonlySet<string>,
): readonly MappingRow[] {
	return rows.filter((row) => row.target !== null && writtenIds.has(row.target.id))
}

// A `deferred` or `excluded` row whose target page exists where #170's own
// sub-issues could have written it. Dossier and Mosaik targets used to sit
// out of this gate's scope (a separate content-model epic, #190 and its own
// siblings, predating #170) but issue #239 brings them in: epic #228's own
// sub-issues have since migrated every Dossier and Mosaik-Baustein, so
// nothing is left to exempt.
export function deferredOrExcludedWritten(
	table: MappingTable,
	writtenIds: ReadonlySet<string>,
): readonly MappingRow[] {
	return rowsWithWrittenTarget(rowsWithStatus(table, 'deferred', 'excluded'), writtenIds)
}

// The scaffolded Platzhalter marker, as a whole word: a hyphenated
// compound (`Platzhalter-Angabe`) or the bare noun (`ist ein Platzhalter.`)
// both match, but written prose that happens to use "Platzhalter" as a
// glued prefix (`Baustellen-Platzhaltersymbol`, MOSAIK's own description of
// the original site's under-construction icon, issue #236) does not — that
// text is finished, not scaffolding left behind.
const PLACEHOLDER_PATTERN = /\bPlatzhalter\b/
const containsPlaceholder = (text: string) => PLACEHOLDER_PATTERN.test(text)

// An image with no alt text at all. The epic leaves a missing alt text
// empty rather than scaffolding one, so an empty alt is its own finding,
// apart from a Platzhalter (placeholderAltTexts below).
export function missingAltTexts(images: readonly BodyImage[]): readonly string[] {
	return images.filter((image) => image.alt.trim() === '').map((image) => image.src)
}

// An image whose alt text is still the scaffolded Platzhalter value
// (`wissensstadt/stadt/kontexte/index.mdx`'s own `Platzhalter-Alt-Text für…` convention).
export function placeholderAltTexts(images: readonly BodyImage[]): readonly string[] {
	return images.filter((image) => containsPlaceholder(image.alt)).map((image) => image.src)
}

function valueAt(data: unknown, keys: readonly PropertyKey[]): unknown {
	return keys.reduce<unknown>(
		(value, key) =>
			value !== null && typeof value === 'object'
				? (value as Record<PropertyKey, unknown>)[key]
				: undefined,
		data,
	)
}

function isEmpty(value: unknown): boolean {
	return (
		value === undefined ||
		value === null ||
		(typeof value === 'string' && value.trim() === '') ||
		(Array.isArray(value) && value.length === 0)
	)
}

// Every field the page's own content type requires (its frontmatter schema)
// that the page leaves empty or absent, as a dotted path. A Platzhalter value
// is not empty — placeholderFields reports that. Other schema violations
// (wrong type, a failed reference) belong to content:check, not this gate.
export function emptyRequiredFields(kind: ContentKind, frontmatter: unknown): readonly string[] {
	const result = FRONTMATTER_SCHEMAS[kind].safeParse(frontmatter)
	if (result.success) return []
	const paths = result.error.issues
		.filter((issue) => isEmpty(valueAt(frontmatter, issue.path)))
		.map((issue) =>
			issue.path.reduce<string>(
				(dotted, key) =>
					typeof key === 'number'
						? `${dotted}[${key}]`
						: dotted === ''
							? String(key)
							: `${dotted}.${String(key)}`,
				'',
			),
		)
	return [...new Set(paths)]
}

// Every frontmatter field still holding its scaffolded Platzhalter value, as
// a dotted path (`steckbrief.imStadtzentrum`) — the written-pages log's own
// "Missing fields" convention (xeniapolis-written-pages.md), made mechanical.
export function placeholderFields(frontmatter: unknown, prefix = ''): readonly string[] {
	if (typeof frontmatter === 'string') {
		return containsPlaceholder(frontmatter) ? [prefix] : []
	}
	if (Array.isArray(frontmatter)) {
		return frontmatter.flatMap((item, index) => placeholderFields(item, `${prefix}[${index}]`))
	}
	if (frontmatter !== null && typeof frontmatter === 'object') {
		return Object.entries(frontmatter).flatMap(([key, value]) =>
			placeholderFields(value, prefix === '' ? key : `${prefix}.${key}`),
		)
	}
	return []
}

// The body's own prose, with each image's own alt text (reported by
// missingAltTexts on its own) taken out first — so a placeholder alt text
// doesn't also count as a placeholder body.
function proseWithoutAltText(body: string, images: readonly BodyImage[]): string {
	return images.reduce((prose, image) => prose.replaceAll(`[${image.alt}]`, ''), body)
}

export interface PageFindings {
	readonly id: string
	readonly kind: ContentKind
	readonly draft: boolean
	// Required fields the page leaves empty or absent.
	readonly missingFields: readonly string[]
	// Fields (and `body`) still holding their scaffolded Platzhalter value.
	readonly placeholderFields: readonly string[]
	// Images with an empty alt text.
	readonly missingAltTexts: readonly string[]
	// Images whose alt text is a Platzhalter.
	readonly placeholderAltTexts: readonly string[]
}

// A page's empty or absent required fields, Platzhalter fields and body,
// missing alt texts and Platzhalter alt texts, or undefined once it holds
// none of them — the Gesamtreport lists only the former ("jeden Entwurf",
// #179).
export function findPageFindings(
	id: string,
	kind: ContentKind,
	frontmatter: unknown,
	body: string,
): PageFindings | undefined {
	const data =
		frontmatter !== null && typeof frontmatter === 'object'
			? (frontmatter as Record<string, unknown>)
			: {}
	const draft = data.draft === true

	const images = extractBodyImages(body)
	const bodyIsPlaceholder = containsPlaceholder(proseWithoutAltText(body, images))
	const findings: PageFindings = {
		id,
		kind,
		draft,
		missingFields: emptyRequiredFields(kind, frontmatter),
		placeholderFields: bodyIsPlaceholder
			? [...placeholderFields(frontmatter), 'body']
			: placeholderFields(frontmatter),
		missingAltTexts: missingAltTexts(images),
		placeholderAltTexts: placeholderAltTexts(images),
	}

	const hasFinding =
		findings.missingFields.length > 0 ||
		findings.placeholderFields.length > 0 ||
		findings.missingAltTexts.length > 0 ||
		findings.placeholderAltTexts.length > 0
	return hasFinding ? findings : undefined
}

// A `migrated` row whose target page still holds Platzhalter (issue #239) —
// the epic's own "jede Quellseite hat eine Zielseite mit vollständigem Text"
// closing bar, mechanical: a target `findPageFindings` marked with any
// Platzhalter, in its `body`, in a frontmatter field (a Viertel's
// `steckbrief.imStadtzentrum`) or in an image's alt text. A field or alt text
// the source never carried is no exception: the page drops it (an optional
// field) or takes its alt text from the page's own wording, instead of
// keeping a Platzhalter the gate would have to look past.
export function migratedPlaceholderFindings(
	table: MappingTable,
	findings: readonly PageFindings[],
): readonly PageFindings[] {
	const migratedTargetIds = new Set(
		table.rows
			.filter((row) => row.status === 'migrated' && row.target !== null)
			.map((row) => row.target?.id),
	)
	return findings.filter(
		(finding) =>
			migratedTargetIds.has(finding.id) &&
			(finding.placeholderFields.length > 0 || finding.placeholderAltTexts.length > 0),
	)
}
