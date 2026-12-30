import {
	ContentValidationError,
	PARENT_FIELD,
	TEIL_ORDER_FIELD,
	TEIL_SLUG_FIELD,
	WERK_SLUG_FIELD,
} from './errors'
import type { Loaded } from './loader'
import { documentFile, parentId, SCHAUBILDER_FOLDER, WERKGESCHICHTE_ID } from './locations'
import type { Meta } from './order'
import { reconcileOrder } from './order'
import { assertNotDraft } from './references'
import type { TeilRolle, WerkZaehlung } from './schemas'
import { measureTeilText } from './teil-text'
import type { Teil, Visibility, Werk } from './types'
import { ownSlug, pathUrl, teilUrl } from './urls'

const ROLLEN_ORDER: readonly TeilRolle[] = ['prolog', 'teil', 'anhang']

const ROMAN_NUMERALS = [
	[1000, 'M'],
	[900, 'CM'],
	[500, 'D'],
	[400, 'CD'],
	[100, 'C'],
	[90, 'XC'],
	[50, 'L'],
	[40, 'XL'],
	[10, 'X'],
	[9, 'IX'],
	[5, 'V'],
	[4, 'IV'],
	[1, 'I'],
] as const

function toRoman(number: number): string {
	let rest = number
	let roman = ''
	for (const [value, numeral] of ROMAN_NUMERALS) {
		while (rest >= value) {
			roman += numeral
			rest -= value
		}
	}
	return roman
}

function formatNumber(number: number, zaehlung: WerkZaehlung): string {
	return zaehlung === 'roemisch' ? toRoman(number) : String(number)
}

// A Teil belongs to the Werk whose folder it is in. In the folder of the
// Werkgeschichte there is none: that slug is reserved.
function assertEveryTeilHasWerk(
	werke: readonly Loaded<'werk'>[],
	teile: readonly Loaded<'teil'>[],
): void {
	const werkIds = new Set(werke.map((werk) => werk.id))
	for (const teil of teile) {
		const werkId = parentId(teil.id) ?? ''
		if (werkIds.has(werkId)) continue
		if (werkId === WERKGESCHICHTE_ID) {
			throw new ContentValidationError(
				teil.file,
				WERK_SLUG_FIELD,
				'this folder is the Werkgeschichte, so it holds no Teil: a Werk needs another slug',
			)
		}
		throw new ContentValidationError(
			teil.file,
			PARENT_FIELD,
			`belongs to no Werk: expected ${documentFile(werkId)}`,
		)
	}
}

// The overview of a Werk's Schaubilder has this address, whether the Werk has one or not.
function assertNoTeilIsUebersicht(teile: readonly Loaded<'teil'>[]): void {
	const teil = teile.find(({ id }) => ownSlug(id) === SCHAUBILDER_FOLDER)
	if (!teil) return
	throw new ContentValidationError(
		teil.file,
		TEIL_SLUG_FIELD,
		'this address belongs to the overview of the Schaubilder: a Teil needs another slug',
	)
}

// The order file has to agree with the roles: a Prolog before every Teil in the
// role Teil, an Anhang after.
function assertOrderFollowsRollen(meta: Meta, ordered: readonly Loaded<'teil'>[]): void {
	let last: TeilRolle = 'prolog'
	for (const { id, rolle } of ordered) {
		if (ROLLEN_ORDER.indexOf(rolle) < ROLLEN_ORDER.indexOf(last)) {
			throw new ContentValidationError(
				meta.file,
				id,
				`has the role "${rolle}" but is listed after the role "${last}"`,
			)
		}
		last = rolle
	}
}

// One Werk's published Teile, in the order of its own meta.json, checked and
// cut down like a Kapitel's Abschnitte (abschnitt.ts). The number is the
// position among the Teile with the role Teil.
function orderTeile(
	werk: Loaded<'werk'>,
	meta: Meta,
	documents: readonly Loaded<'teil'>[],
	isVisible: Visibility,
): Teil[] {
	const ordered = reconcileOrder(meta, documents, 'Teil')
	assertOrderFollowsRollen(meta, ordered)
	for (const document of ordered) assertNotDraft(document, PARENT_FIELD, werk, isVisible)
	if (!isVisible(werk)) return []

	const published = ordered.filter(isVisible)
	if (published.length === 0) {
		throw new ContentValidationError(
			werk.file,
			TEIL_ORDER_FIELD,
			'a published Werk needs a published Teil',
		)
	}
	const numbered = published.filter(({ rolle }) => rolle === 'teil')
	return published.map((teil) => {
		const { file, ...document } = teil
		const position = numbered.indexOf(teil) + 1
		return {
			...document,
			...measureTeilText(file, document.body),
			werkId: werk.id,
			url: teilUrl(pathUrl(werk.id), document.id),
			number: position === 0 ? undefined : formatNumber(position, werk.zaehlung),
		}
	})
}

export interface ResolvedWerke {
	readonly werke: readonly Werk[]
	readonly teileByWerk: ReadonlyMap<string, readonly Teil[]>
}

// Orders the Werke by the Atelier's meta.json and each Werk's Teile by its own.
// `werkOrder` is undefined only in a tree without a Werk (graph.ts).
export function resolveWerke(
	werkOrder: Meta | undefined,
	werke: readonly Loaded<'werk'>[],
	teile: readonly Loaded<'teil'>[],
	teilOrderOf: (werkId: string) => Meta,
	isVisible: Visibility,
): ResolvedWerke {
	assertEveryTeilHasWerk(werke, teile)
	assertNoTeilIsUebersicht(teile)
	const ordered = werkOrder ? reconcileOrder(werkOrder, werke, 'Werk') : werke

	const teileByWerk = new Map(
		ordered.map((werk) => [
			werk.id,
			orderTeile(
				werk,
				teilOrderOf(werk.id),
				teile.filter((teil) => parentId(teil.id) === werk.id),
				isVisible,
			),
		]),
	)
	return {
		teileByWerk,
		werke: ordered.filter(isVisible).map(({ file: _file, ...document }) => ({
			...document,
			url: pathUrl(document.id),
			gapCount: (teileByWerk.get(document.id) ?? []).reduce((sum, teil) => sum + teil.gapCount, 0),
		})),
	}
}
