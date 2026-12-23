import { BIBLIOTHEK_SLUG_FIELD, ContentValidationError } from './errors'
import type { Loaded } from './loader'
import { documentFile } from './locations'
import type { Meta } from './order'
import { reconcileOrder } from './order'
import type { Referenceable, Referrer } from './references'
import type { Aufsatz, BibliothekEintrag, Dossier, MosaikBaustein, Visibility } from './types'

const BIBLIOTHEK_IDS_FIELD = 'bibliothekIds'

// Every Bibliothek document, Draft included (issue #192): the one shape
// `resolveStartBibliothekIds` checks a Startseite reference against, and
// `orderEntries`/`orderBibliothekEintraege` below build their order from —
// three loaded arrays bundled once instead of each function taking them as
// three more positional parameters (the Bibliothek-Liste's own
// `orderBibliothekEintraege` already carried six before this; a fourth kind
// would have made that worse).
export interface LoadedBibliothekDocuments {
	readonly aufsatz: readonly Loaded<'aufsatz'>[]
	readonly dossier: readonly Loaded<'dossier'>[]
	readonly mosaikBaustein: readonly Loaded<'mosaikBaustein'>[]
}

// Every published Bibliothek document, by kind: what `orderBibliothekEintraege`
// below numbers and tags, bundled the same way as `LoadedBibliothekDocuments`.
export interface ResolvedBibliothekDocuments {
	readonly aufsaetze: readonly Aufsatz[]
	readonly dossiers: readonly Dossier[]
	readonly mosaikBausteine: readonly MosaikBaustein[]
}

// Aufsatz, Dossier and Mosaik-Baustein all resolve to `/wissensstadt/bibliothek/{slug}`
// (issue #190, ADR-0007): their folder subfolder (aufsaetze/, dossiers/,
// mosaik-bausteine/) only disambiguates the type on disk, not in the URL, so
// two of them sharing a slug would resolve to the same page — checked once,
// across all three published lists together, after each resolves its own
// URL.
export function assertUniqueBibliothekSlugs(
	documents: readonly { readonly id: string; readonly url: string }[],
): void {
	const idByUrl = new Map<string, string>()
	for (const document of documents) {
		const existing = idByUrl.get(document.url)
		if (existing) {
			throw new ContentValidationError(
				documentFile(document.id),
				BIBLIOTHEK_SLUG_FIELD,
				`shares its Bibliothek slug with ${documentFile(existing)}: ${document.url}`,
			)
		}
		idByUrl.set(document.url, document.id)
	}
}

type BibliothekOrderEntry =
	| { readonly id: string; readonly kind: 'aufsatz' }
	| { readonly id: string; readonly kind: 'dossier' }
	| { readonly id: string; readonly kind: 'mosaikBaustein' }

// The Bibliothek's curated order (wissensstadt/bibliothek/meta.json, issue #182) across
// all three kinds together — Aufsätze, Dossiers and Mosaik-Bausteine
// interleaved in one list, the shape `reconcileOrder` (order.ts) already
// enforces for the Viertel: every raw loaded document, Drafts included, is
// listed exactly once. Without a meta.json (loadOptionalOrder's `meta`
// `undefined`, every fixture that predates this issue), the natural order
// is Aufsätze, then Dossiers, then Mosaik-Bausteine, each in `loadDocuments`'
// own alphabetical-by-path order — the same natural-key fallback a Seite
// folder without its own meta.json gets from Navigation.
function orderEntries(
	meta: Meta | undefined,
	loaded: LoadedBibliothekDocuments,
): readonly BibliothekOrderEntry[] {
	const combined: BibliothekOrderEntry[] = [
		...loaded.aufsatz.map((document) => ({ id: document.id, kind: 'aufsatz' as const })),
		...loaded.dossier.map((document) => ({ id: document.id, kind: 'dossier' as const })),
		...loaded.mosaikBaustein.map((document) => ({
			id: document.id,
			kind: 'mosaikBaustein' as const,
		})),
	]
	return meta ? reconcileOrder(meta, combined, 'Bibliothek') : combined
}

// The Bibliothek-Liste's rows (issue #182): `orderEntries`' combined order,
// cut down to the published documents (a Draft's ID isn't in the resolved
// maps below, the same visibility rule every other list follows) and
// numbered 1..n over what remains, so a production list has no gaps where a
// Draft was ordered in.
export function orderBibliothekEintraege(
	meta: Meta | undefined,
	loaded: LoadedBibliothekDocuments,
	resolved: ResolvedBibliothekDocuments,
): BibliothekEintrag[] {
	const aufsatzById = new Map(resolved.aufsaetze.map((document) => [document.id, document]))
	const dossierById = new Map(resolved.dossiers.map((document) => [document.id, document]))
	const mosaikBausteinById = new Map(
		resolved.mosaikBausteine.map((document) => [document.id, document]),
	)

	const result: BibliothekEintrag[] = []
	for (const entry of orderEntries(meta, loaded)) {
		if (entry.kind === 'aufsatz') {
			const document = aufsatzById.get(entry.id)
			if (document) result.push({ nummer: result.length + 1, kind: 'aufsatz', document })
		} else if (entry.kind === 'dossier') {
			const document = dossierById.get(entry.id)
			if (document) result.push({ nummer: result.length + 1, kind: 'dossier', document })
		} else {
			const document = mosaikBausteinById.get(entry.id)
			if (document) result.push({ nummer: result.length + 1, kind: 'mosaikBaustein', document })
		}
	}
	return result
}

// The Startseite's own `bibliothekIds` (issue #192, up to three, schemas.ts):
// each ID is checked against every loaded Bibliothek document, Drafts
// included — a missing or Draft target fails the build unconditionally
// (unlike a same-type reference field's `resolveReference`, which lets a
// Draft referrer name a Draft target: the Startseite's section only ever
// shows published entries, so there is no "Draft referencing Draft" case to
// allow here, and the Startseite itself may be Draft). `bibliothekIds` may
// name an Aufsatz, a Dossier or a Mosaik-Baustein, so there is no single
// target collection to call that generic resolver against. `bibliothekById`
// is `bibliothekEintraege`'s own entries, keyed by document ID (graph.ts):
// every published Bibliothek document already carries its number and kind
// there, so a resolved ID's `BibliothekEintrag` comes from that lookup
// rather than being rebuilt here — and, since the Draft check above already
// requires the target to be published, that lookup can't actually miss.
export function resolveStartBibliothekIds(
	referrer: Referrer,
	ids: readonly string[],
	loaded: LoadedBibliothekDocuments,
	bibliothekById: ReadonlyMap<string, BibliothekEintrag>,
	isVisible: Visibility,
): readonly BibliothekEintrag[] {
	const loadedById = new Map<string, Referenceable>([
		...loaded.aufsatz.map((document): [string, Referenceable] => [document.id, document]),
		...loaded.dossier.map((document): [string, Referenceable] => [document.id, document]),
		...loaded.mosaikBaustein.map((document): [string, Referenceable] => [document.id, document]),
	])
	return ids.map((id) => {
		const target = loadedById.get(id)
		if (!target) {
			throw new ContentValidationError(
				referrer.file,
				BIBLIOTHEK_IDS_FIELD,
				`references an unknown ID: ${id}`,
			)
		}
		if (!isVisible(target)) {
			throw new ContentValidationError(
				referrer.file,
				BIBLIOTHEK_IDS_FIELD,
				`references a Draft: ${documentFile(target.id)}`,
			)
		}
		const entry = bibliothekById.get(id)
		if (!entry) {
			throw new Error(`resolveStartBibliothekIds: resolved target has no Bibliothek entry: ${id}`)
		}
		return entry
	})
}
