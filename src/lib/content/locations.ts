import path from 'node:path'

import type { MdxKind } from './types'

// Where a content type's files sit under src/content, and how a file path
// turns into a document ID (content-layer.md, "Content types"). A content
// type is decided by where its file sits, never by a frontmatter field. This
// module is pure: no file system access.

// German, the default locale, has no file suffix of its own (ADR-0001); a
// document's ID drops a trailing one, so a later translation shares its
// non-localised ID. "de" sits here only so the ID of a stray file literally
// named *.de.mdx (there shouldn't be one) still collapses correctly — it is
// NOT the configured-locales list (buildContentGraph's own `locales`
// option, issue #36), which is empty by default; the two lists happen to
// share vocabulary but answer different questions.
const ID_SUFFIX_LOCALES = ['de']
const LOCALE_SUFFIX_PATTERN = new RegExp(`\\.(${ID_SUFFIX_LOCALES.join('|')})$`)

// The ID is the path under the content directory, without extension or locale
// suffix. An `index.mdx` file represents the folder it sits in (ADR-0003: a
// Seite's URL is its folder path), so its own "index" segment is dropped too.
export function deriveId(relativePath: string): string {
	const posixPath = relativePath.split(path.sep).join('/')
	const withoutExtension = posixPath.replace(/\.mdx$/, '')
	const withoutLocale = withoutExtension.replace(LOCALE_SUFFIX_PATTERN, '')
	const segments = withoutLocale.split('/')
	if (segments.at(-1) === 'index') segments.pop()
	return segments.join('/')
}

// The content file a document's ID derives from — the inverse of deriveId —
// or, with `locale`, its translation file's (index.<locale>.mdx, issue #36).
// For the error messages a body-level check or a reference check throws,
// since by then the original relativePath is out of scope. graph.ts also
// builds the module path of a page's body from it.
export function documentFile(id: string, locale?: string): string {
	const name = locale === undefined ? 'index.mdx' : `index.${locale}.mdx`
	return id === '' ? name : path.join(id, name)
}

// A folder's ID is the ID of the folder that contains it; the root ('') has
// none.
export function parentId(id: string): string | undefined {
	if (id === '') return undefined
	return id.split('/').slice(0, -1).join('/')
}

// A relative path's directory, POSIX-separated regardless of platform — every
// location rule below tests this against its own pattern.
function relativeDir(relativePath: string): string {
	return path.dirname(relativePath).split(path.sep).join('/')
}

const WISSENSSTADT = 'wissensstadt'
// The folder of the Atelier, which is also the ID of its Einstieg.
export const ATELIER_ID = 'atelier-fuer-innovationen'

// The ID of the document at `/`, the Landingpage (issue #328).
export const LANDINGPAGE_ID = ''

// The top folder of each Strang (ADR-0007), which is also its name in code.
export const STRAENGE = [WISSENSSTADT, ATELIER_ID] as const

export type Strang = (typeof STRAENGE)[number]
export type StrangOrShared = Strang | 'shared'

// The Strang whose top folder holds the root Seite in a tree without a document
// at `/`, and whose front page the 404 page links to.
export const ROOT_STRANG: Strang = WISSENSSTADT

// The Strang a document belongs to, by the top folder of its ID; a document in
// neither folder is shared. Everything outside src/lib/content/ asks
// `graph.getStrang`.
export function strangOfId(id: string): StrangOrShared {
	const [topFolder] = id.split('/')
	return STRAENGE.find((folder) => folder === topFolder) ?? 'shared'
}

// Whether a Seite can be the root of Navigation (navigation.ts).
export function canBeRoot(id: string): boolean {
	return id === LANDINGPAGE_ID || id === ROOT_STRANG
}

// Where each area of the Wissensstadt lives: the one place that knows its
// folder. An area's folder is also the ID of its landing Seite (ADR-0003: a
// Seite's URL is its folder path); `start` is the Startseite, the Strang's own
// folder with every other area in it, and `leitthema`, the Kapitel's, has no
// landing Seite.
// The location rules below, the URL rules (urls.ts) and the Sitemap are built
// from this map, and everything outside src/lib/content/ reads it
// as `graph.areaIds`.
export const AREA_IDS = {
	start: WISSENSSTADT,
	stadt: `${WISSENSSTADT}/stadt`,
	leitthema: `${WISSENSSTADT}/leitthema`,
	themen: `${WISSENSSTADT}/themen`,
	rundgaenge: `${WISSENSSTADT}/rundgaenge`,
	bibliothek: `${WISSENSSTADT}/bibliothek`,
	chronik: `${WISSENSSTADT}/chronik`,
	mitwirkende: `${WISSENSSTADT}/mitwirkende`,
} as const

export type Area = keyof typeof AREA_IDS

// Where an area folder of the Wissensstadt belongs when `folder` is one outside
// its Strang: at the top of the content directory, or directly in another
// Strang. No location rule covers its documents there, so they would all turn
// into Seiten.
export function areaFolderOutsideStrang(folder: string): string | undefined {
	const parent = parentId(folder)
	const isInOtherStrang = STRAENGE.some((strang) => strang !== WISSENSSTADT && strang === parent)
	if (parent !== '' && !isInOtherStrang) return undefined
	const areaId = `${WISSENSSTADT}/${folder.split('/').at(-1)}`
	return Object.values(AREA_IDS).find((id) => id === areaId)
}

// The directories exactly `depth` levels below a folder, the last segment
// captured.
function below(folder: string, depth: 1 | 2 = 1): RegExp {
	return new RegExp(`^${folder}/${'[^/]+/'.repeat(depth - 1)}([^/]+)$`)
}

// Stadt area (ADR-0003): a document directly inside src/content/wissensstadt/stadt/<slug>/
// is the Zentrum if slug is "zentrum", a Viertel otherwise. wissensstadt/stadt/index.mdx
// itself (no further segment) is a plain Seite, the Stadt area's landing
// page.
const ZENTRUM_SLUG = 'zentrum'
export const ZENTRUM_ID = `${AREA_IDS.stadt}/${ZENTRUM_SLUG}`
const STADT_CHILD_PATTERN = below(AREA_IDS.stadt)

// Aufsatz (issue #29): directly inside src/content/wissensstadt/bibliothek/aufsaetze/<slug>/.
// Dossier and Mosaik-Baustein (issue #190) sit the same way, in their own
// Bibliothek subfolder — a location detail only, since their URL rule
// (ADR-0007) drops the subfolder and uses the Bibliothek area plus their own
// slug, the same as Aufsatz's.
const AUFSATZ_CHILD_PATTERN = below(`${AREA_IDS.bibliothek}/aufsaetze`)
// Exported for loader.ts's loadOptionalOrder (issue #184): the one folder
// whose own meta.json gives Dossier its number (content-layer.md).
export const BIBLIOTHEK_DOSSIERS_DIR = `${AREA_IDS.bibliothek}/dossiers`
const DOSSIER_CHILD_PATTERN = below(BIBLIOTHEK_DOSSIERS_DIR)
// A Dossier-Eintrag (issue #230): one level deeper than its Dossier, the
// same shape Abschnitt and Station take under their own parent.
const DOSSIER_EINTRAG_CHILD_PATTERN = below(BIBLIOTHEK_DOSSIERS_DIR, 2)
// Exported for loader.ts's loadOptionalOrder (issue #185): the one folder
// whose own meta.json gives Mosaik-Baustein its number, the same optional
// fallback the Dossiers' own gives them (content-layer.md).
export const BIBLIOTHEK_MOSAIK_DIR = `${AREA_IDS.bibliothek}/mosaik-bausteine`
const MOSAIK_BAUSTEIN_CHILD_PATTERN = below(BIBLIOTHEK_MOSAIK_DIR)

// Kapitel and Abschnitt (issue #30): a Kapitel belongs to the Leitthema, not
// to the Viertel it's set in, so it sits directly inside
// src/content/wissensstadt/leitthema/<slug>/. An Abschnitt sits one level deeper, inside
// its Kapitel's own folder.
const KAPITEL_CHILD_PATTERN = below(AREA_IDS.leitthema)
const ABSCHNITT_CHILD_PATTERN = below(AREA_IDS.leitthema, 2)

// Rundgang and Station (issue #32): the same shape as Kapitel/Abschnitt,
// under src/content/wissensstadt/rundgaenge/.
const RUNDGANG_CHILD_PATTERN = below(AREA_IDS.rundgaenge)
const STATION_CHILD_PATTERN = below(AREA_IDS.rundgaenge, 2)

// Thema and Themen-Ort (issue #31): both kinds sit directly inside
// src/content/wissensstadt/themen/<slug>/, at the same level. Which kind a document is
// comes from whether its frontmatter carries a Kapitel reference, not from a
// further location rule.
const THEMA_CHILD_PATTERN = below(AREA_IDS.themen)

// Ereignis (issue #190): directly inside src/content/wissensstadt/chronik/<slug>/. The
// Chronik area's own landing Seite is wissensstadt/chronik/index.mdx, with no further
// segment, so it falls through to 'seite' below, the same way wissensstadt/stadt/index.mdx
// does for the Stadt area.
const EREIGNIS_CHILD_PATTERN = below(AREA_IDS.chronik)

// Person: directly inside src/content/wissensstadt/mitwirkende/<slug>/. The Mitwirkende
// credits Seite is wissensstadt/mitwirkende/index.mdx, with no further segment, so it
// falls through to 'seite' below, the same way wissensstadt/chronik/index.mdx does.
const PERSON_CHILD_PATTERN = below(AREA_IDS.mitwirkende)

// Werk and Teil (ADR-0008): a Werk directly inside src/content/atelier-fuer-innovationen/,
// its Teile one level deeper. `werkgeschichte` is reserved: that folder is the
// Werkgeschichte, a Seite with its own `fassungen` (issue #321), and never a Werk.
const WERK_CHILD_PATTERN = below(ATELIER_ID)
const TEIL_CHILD_PATTERN = below(ATELIER_ID, 2)
export const WERKGESCHICHTE_ID = `${ATELIER_ID}/werkgeschichte`

// Schaubilder (issue #359) lie in this folder of their Teil, one folder each. The
// folder's name is also a segment of their address (urls.ts).
export const SCHAUBILDER_FOLDER = 'schaubilder'

// The ID of the Teil whose Schaubild has this ID, by the place alone; undefined for
// a folder where no Schaubild can lie.
export function teilIdOfSchaubild(id: string): string | undefined {
	const folder = parentId(id) ?? ''
	const teilId = parentId(folder) ?? ''
	return folder.endsWith(`/${SCHAUBILDER_FOLDER}`) && TEIL_CHILD_PATTERN.test(teilId)
		? teilId
		: undefined
}

// Whether a document sits below a Teil, where none can: a Teil is one page.
export function isBelowTeil(id: string): boolean {
	return strangOfId(id) === ATELIER_ID && id.split('/').length > 3
}

function isWerkDir(dir: string): boolean {
	return WERK_CHILD_PATTERN.test(dir) && dir !== WERKGESCHICHTE_ID
}

// The content type a (non-translation) file under src/content belongs to.
export function kindOfPath(relativePath: string): MdxKind {
	const dir = relativeDir(relativePath)
	const stadtSlug = STADT_CHILD_PATTERN.exec(dir)?.[1]
	if (stadtSlug !== undefined) return stadtSlug === ZENTRUM_SLUG ? 'zentrum' : 'viertel'
	if (AUFSATZ_CHILD_PATTERN.test(dir)) return 'aufsatz'
	if (DOSSIER_EINTRAG_CHILD_PATTERN.test(dir)) return 'dossierEintrag'
	if (DOSSIER_CHILD_PATTERN.test(dir)) return 'dossier'
	if (MOSAIK_BAUSTEIN_CHILD_PATTERN.test(dir)) return 'mosaikBaustein'
	if (KAPITEL_CHILD_PATTERN.test(dir)) return 'kapitel'
	if (ABSCHNITT_CHILD_PATTERN.test(dir)) return 'abschnitt'
	if (RUNDGANG_CHILD_PATTERN.test(dir)) return 'rundgang'
	if (STATION_CHILD_PATTERN.test(dir)) return 'station'
	if (THEMA_CHILD_PATTERN.test(dir)) return 'thema'
	if (EREIGNIS_CHILD_PATTERN.test(dir)) return 'ereignis'
	if (PERSON_CHILD_PATTERN.test(dir)) return 'person'
	if (isWerkDir(dir)) return 'werk'
	if (TEIL_CHILD_PATTERN.test(dir)) return 'teil'
	return 'seite'
}

// A meta.json in one of these folders orders non-Seite children — the
// Viertel (wissensstadt/stadt/meta.json), the Rundgänge (wissensstadt/rundgaenge/meta.json, issue
// #116), the Bibliothek's Aufsätze, Dossiers and Mosaik-Bausteine together
// (wissensstadt/bibliothek/meta.json, issue #182, optional: loader.ts's loadOptionalOrder
// falls back to natural order when it's absent), the Dossiers' own number
// (wissensstadt/bibliothek/dossiers/meta.json, issue #184, same optional fallback), the
// Mosaik-Bausteine's own number (wissensstadt/bibliothek/mosaik-bausteine/meta.json, issue
// #185, same optional fallback), a Kapitel's Abschnitte, a Rundgang's
// Stationen, a Dossier's own Dossier-Einträge (issue #230, the same
// optional fallback its own number gets), the Werke
// (atelier-fuer-innovationen/meta.json) and a Werk's Teile — and is read by its own
// order loader (loader.ts's loadOrder/loadOptionalOrder). The generic
// Seite-order scan skips it, so Navigation's strict Seite-only validation
// never sees it.
export function isNonSeiteMetaDir(relativeMetaPath: string): boolean {
	const dir = relativeDir(relativeMetaPath)
	return (
		dir === AREA_IDS.stadt ||
		dir === AREA_IDS.rundgaenge ||
		dir === AREA_IDS.bibliothek ||
		dir === BIBLIOTHEK_DOSSIERS_DIR ||
		dir === BIBLIOTHEK_MOSAIK_DIR ||
		KAPITEL_CHILD_PATTERN.test(dir) ||
		RUNDGANG_CHILD_PATTERN.test(dir) ||
		DOSSIER_CHILD_PATTERN.test(dir) ||
		dir === ATELIER_ID ||
		isWerkDir(dir)
	)
}

// A document's translation file (issue #36), e.g. wissensstadt/idee/index.mdx's sibling
// wissensstadt/idee/index.xx.mdx for locale "xx" — excluded from the standalone-document
// listing by shape, so it's never mistaken for a separate document by any
// type's location rule, configured locale or not.
const TRANSLATION_FILE_PATTERN = /\.([a-z]{2,3})\.mdx$/

export function isTranslationPath(relativePath: string): boolean {
	return TRANSLATION_FILE_PATTERN.test(relativePath)
}

// The locale suffix of a translation file's path, e.g. "xx" for
// wissensstadt/idee/index.xx.mdx.
export function translationLocale(relativePath: string): string | undefined {
	return TRANSLATION_FILE_PATTERN.exec(relativePath)?.[1]
}
