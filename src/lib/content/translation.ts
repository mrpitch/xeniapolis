import type { Translation } from './loader'
import { teilIdOfSchaubild } from './locations'
import { resolveSchaubildUebersichten } from './schaubild-uebersicht'
import { stelleOf } from './stelle'
import { measureTeilText } from './teil-text'
import type {
	Abschnitt,
	BaseDocument,
	ContentSet,
	Kapitel,
	SchaubildStelle,
	Teil,
	Thema,
	Viertel,
	Werk,
} from './types'
import type { UrlScope } from './urls'
import {
	abschnittUrl,
	bibliothekUrl,
	chronikUrl,
	dossierEintragUrl,
	kapitelUrl,
	mitwirkendeUrl,
	pathUrl,
	schaubildUrl,
	stationUrl,
	teilUrl,
} from './urls'

// A document translated into a locale (issue #36): title, Short title,
// description and body come from the translation when it sets them, the
// German document otherwise — a missing translation (`translation` is
// undefined) falls back to the German document entirely. Every other field
// (Draft state, numbers, references) is always the German document's;
// loader.ts's translation schemas keep a translation file from setting one
// in the first place. The URL is the caller's: it depends on the type's URL
// rule.
function localizeBase<T extends BaseDocument>(
	document: T,
	translation: Translation | undefined,
	url: string,
): T {
	return {
		...document,
		title: translation?.frontmatter.title ?? document.title,
		shortTitle: translation?.frontmatter.shortTitle ?? document.shortTitle,
		description: translation?.frontmatter.description ?? document.description,
		body: translation?.body ?? document.body,
		url,
	}
}

// A document's own extra translatable fields beyond localizeBase's,
// `undefined` falling back to the German document's value the same way
// (issue #248): the single implementation localizeViertel, localizeKapitel,
// localizeThema and localizeAbschnitt each called their own copy of before.
function localize<T extends BaseDocument, Extra extends object>(
	document: T,
	translation: Translation | undefined,
	url: string,
	extraFields: (frontmatter: Translation['frontmatter'] | undefined, document: T) => Extra,
): T & Extra {
	return {
		...localizeBase(document, translation, url),
		...extraFields(translation?.frontmatter, document),
	}
}

// A Viertel additionally translates its own Leitsatz, Steckbrief and
// Untertitel (content-layer.md). Its number, `hinweisId` and resolved
// `hinweis` always stay the German document's (issue #93): a reference is
// never translatable, and `hinweis` is derived from it, before translation
// ever runs (graph.ts).
export function localizeViertel(
	viertel: Viertel,
	translation: Translation | undefined,
	url: string,
) {
	return localize(viertel, translation, url, (frontmatter, document) => ({
		leitsatz: frontmatter?.leitsatz ?? document.leitsatz,
		steckbrief: frontmatter?.steckbrief ?? document.steckbrief,
		untertitel: frontmatter?.untertitel ?? document.untertitel,
	}))
}

// A Kapitel additionally translates its own Untertitel (issue #93).
export function localizeKapitel(
	kapitel: Kapitel,
	translation: Translation | undefined,
	url: string,
) {
	return localize(kapitel, translation, url, (frontmatter, document) => ({
		untertitel: frontmatter?.untertitel ?? document.untertitel,
	}))
}

// A Thema additionally translates its own Teaser (issue #149).
export function localizeThema(thema: Thema, translation: Translation | undefined, url: string) {
	return localize(thema, translation, url, (frontmatter, document) => ({
		teaser: frontmatter?.teaser ?? document.teaser,
	}))
}

// A Werk additionally translates its subtitle, years and Stand (issue #314).
export function localizeWerk(werk: Werk, translation: Translation | undefined, url: string) {
	return localize(werk, translation, url, (frontmatter, document) => ({
		untertitel: frontmatter?.untertitel ?? document.untertitel,
		entstehung: frontmatter?.entstehung ?? document.entstehung,
		jahre: frontmatter?.jahre ?? document.jahre,
		stand: frontmatter?.stand ?? document.stand,
	}))
}

// A Teil additionally translates its Vermerk (issue #314).
export function localizeTeil(teil: Teil, translation: Translation | undefined, url: string) {
	return localize(teil, translation, url, (frontmatter, document) => ({
		vermerk: frontmatter?.vermerk ?? document.vermerk,
	}))
}

// An Abschnitt additionally translates its own Leitsatz and Jahr (issue
// #93).
export function localizeAbschnitt(
	abschnitt: Abschnitt,
	translation: Translation | undefined,
	url: string,
) {
	return localize(abschnitt, translation, url, (frontmatter, document) => ({
		leitsatz: frontmatter?.leitsatz ?? document.leitsatz,
		jahr: frontmatter?.jahr ?? document.jahr,
	}))
}

// Every published document of `set` translated into `locale` (issue #36,
// ADR-0001): German's set, with each document's own translation merged in and
// its URL replaced by the type's URL rule applied to the translated slugs —
// `/<locale>` + the German rule, a translation's `slug` replacing the
// document's own final segment, and, wherever a URL contains an ancestor
// Seite's folder name, that Seite's translated slug (`seiteSlugs`, from every
// Seite's translation, Draft or not). A Kapitel, Abschnitt or Station URL
// continues its translated parent's: Kapitel from its Viertel's, Abschnitt
// from its Kapitel's, Station from its Rundgang's, so the parents go first.
// A pure function, like the German resolvers.
export function localizeSet(
	set: ContentSet,
	locale: string,
	translations: ReadonlyMap<string, Translation>,
	seiteSlugs: ReadonlyMap<string, string>,
): ContentSet {
	const scope: UrlScope = { locale, slugOf: (seiteId) => seiteSlugs.get(seiteId) }
	function slugOf(id: string) {
		return translations.get(id)?.frontmatter.slug
	}

	function localizeAtPath<T extends BaseDocument>(documents: readonly T[]): T[] {
		return documents.map((document) =>
			localizeBase(
				document,
				translations.get(document.id),
				pathUrl(document.id, scope, slugOf(document.id)),
			),
		)
	}

	const viertel = set.viertel.map((document) =>
		localizeViertel(
			document,
			translations.get(document.id),
			pathUrl(document.id, scope, slugOf(document.id)),
		),
	)
	const viertelUrls = new Map(viertel.map((item) => [item.id, item.url]))

	const kapitel = set.kapitel.map((document) =>
		localizeKapitel(
			document,
			translations.get(document.id),
			kapitelUrl(viertelUrls.get(document.viertelId) ?? '', document.number, slugOf(document.id)),
		),
	)
	const kapitelUrls = new Map(kapitel.map((item) => [item.id, item.url]))

	const abschnitt = set.abschnitt.map((document) =>
		localizeAbschnitt(
			document,
			translations.get(document.id),
			abschnittUrl(
				kapitelUrls.get(document.kapitelId) ?? '',
				document.position,
				slugOf(document.id),
			),
		),
	)

	// Aufsatz, Dossier and Mosaik-Baustein (issue #190, ADR-0005): the
	// Bibliothek area's own URL plus the document's own slug, not
	// `localizeAtPath`'s folder path — the same split the German URL rule
	// makes (bibliothekUrl).
	function localizeInBibliothek<T extends BaseDocument>(documents: readonly T[]): T[] {
		return documents.map((document) =>
			localizeBase(
				document,
				translations.get(document.id),
				bibliothekUrl(document.id, scope, slugOf(document.id)),
			),
		)
	}

	const aufsatz = localizeInBibliothek(set.aufsatz)
	const dossier = localizeInBibliothek(set.dossier)
	const dossierUrls = new Map(dossier.map((item) => [item.id, item.url]))
	const mosaikBaustein = localizeInBibliothek(set.mosaikBaustein)

	// Dossier-Eintrag (issue #230): its Dossier's translated URL plus its own
	// number, the same split Station makes off its Rundgang's.
	const dossierEintrag = set.dossierEintrag.map((document) =>
		localizeBase(
			document,
			translations.get(document.id),
			dossierEintragUrl(
				dossierUrls.get(document.dossierId) ?? '',
				document.number,
				slugOf(document.id),
			),
		),
	)

	// Ereignis (issue #190, ADR-0005): the Chronik area's own URL plus the
	// document's own slug.
	const ereignis = set.ereignis.map((document) =>
		localizeBase(
			document,
			translations.get(document.id),
			chronikUrl(document.id, scope, slugOf(document.id)),
		),
	)

	// Person: the Mitwirkende area's own URL plus the document's own slug.
	const person = set.person.map((document) =>
		localizeBase(
			document,
			translations.get(document.id),
			mitwirkendeUrl(document.id, scope, slugOf(document.id)),
		),
	)

	const rundgang = localizeAtPath(set.rundgang)
	const rundgangUrls = new Map(rundgang.map((item) => [item.id, item.url]))

	const station = set.station.map((document) =>
		localizeBase(
			document,
			translations.get(document.id),
			stationUrl(rundgangUrls.get(document.rundgangId) ?? '', document.number, slugOf(document.id)),
		),
	)

	const thema = set.thema.map((document) =>
		localizeThema(
			document,
			translations.get(document.id),
			pathUrl(document.id, scope, slugOf(document.id)),
		),
	)

	// Teil: its Werk's translated URL plus its own slug, and the length, outline
	// and gaps of the text it shows.
	const werk = set.werk.map((document) =>
		localizeWerk(
			document,
			translations.get(document.id),
			pathUrl(document.id, scope, slugOf(document.id)),
		),
	)
	const werkUrls = new Map(werk.map((item) => [item.id, item.url]))
	const teil = set.teil.map((document) => {
		const translation = translations.get(document.id)
		const localized = localizeTeil(
			document,
			translation,
			teilUrl(werkUrls.get(document.werkId) ?? '', document.id, slugOf(document.id)),
		)
		if (!translation) return localized
		return { ...localized, ...measureTeilText(translation.file, localized.body) }
	})

	// Schaubild: its texts stay German, since its scene can't be translated. Its address
	// and its place in the Werk continue the translated ones.
	const teilById = new Map(teil.map((item) => [item.id, item]))
	const germanOutlines = new Map(set.teil.map(({ id, outline }) => [id, outline]))
	const schaubild = set.schaubild.map((document) => {
		const { werkId, stelle, lesegang } = document
		const url = schaubildUrl(werkUrls.get(werkId) ?? '', document.id)
		// The Teil its folder lies in: a Schaubild without an Abbildung has no `teilId`, but its
		// Lesegang reads that Teil too.
		const teilId = teilIdOfSchaubild(document.id) ?? ''
		const { url: urlOfTeil = '', outline = [] } = teilById.get(teilId) ?? {}
		// A translated heading has another anchor, so the section is the one at the same
		// position; index -1 has none.
		function sectionOf({ anchor }: SchaubildStelle) {
			return outline[germanOutlines.get(teilId)?.findIndex(({ id }) => id === anchor) ?? -1]
		}
		return {
			...document,
			url,
			stelle: stelle && stelleOf(urlOfTeil, sectionOf(stelle)),
			lesegang: lesegang && {
				...lesegang,
				blickpunkte: lesegang.blickpunkte.map((blickpunkt) => ({
					...blickpunkt,
					stelle: stelleOf(
						urlOfTeil,
						sectionOf(blickpunkt.stelle),
						// A translated Teil doesn't have the German words.
						translations.has(teilId) ? undefined : blickpunkt.suchworte,
					),
				})),
			},
		}
	})

	return {
		seite: localizeAtPath(set.seite),
		viertel,
		zentrum: localizeAtPath(set.zentrum),
		aufsatz,
		kapitel,
		abschnitt,
		thema,
		rundgang,
		station,
		dossier,
		dossierEintrag,
		mosaikBaustein,
		ereignis,
		person,
		werk,
		teil,
		schaubild,
		schaubildUebersicht: resolveSchaubildUebersichten(werk, set.schaubild),
	}
}
