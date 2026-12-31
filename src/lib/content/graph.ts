import path from 'node:path'

import { orderAbschnitte } from './abschnitt'
import type { AtelierLinkTarget } from './atelier-links'
import { validateAtelierLinks } from './atelier-links'
import { resolveAufsaetze } from './aufsatz'
import type { LoadedBibliothekDocuments } from './bibliothek'
import {
	assertUniqueBibliothekSlugs,
	orderBibliothekEintraege,
	resolveStartBibliothekIds,
} from './bibliothek'
import { validateViertelTeaserReferences } from './body'
import { buildChronikTimeline, validateChronikEintraege } from './chronik'
import { resolveContentDir } from './content-dir'
import { flattenSet, lookupSet } from './documents'
import { orderDossiers, summarizeDossier } from './dossier'
import { orderDossierEintraege } from './dossier-eintrag'
import { resolveEreignisse } from './ereignis'
import {
	ABSCHNITT_ORDER_FIELD,
	BIBLIOTHEK_ORDER_FIELD,
	ContentValidationError,
	DOSSIER_EINTRAG_ORDER_FIELD,
	DOSSIER_ORDER_FIELD,
	MOSAIK_BAUSTEIN_ORDER_FIELD,
	RUNDGANG_ORDER_FIELD,
	STATION_ORDER_FIELD,
	TEIL_ORDER_FIELD,
	VIERTEL_ORDER_FIELD,
	WERK_ORDER_FIELD,
} from './errors'
import { validateFrontPages } from './front-page'
import { gruppeOf } from './gruppe'
import { resolveKapitel } from './kapitel'
import { validateLandingpage } from './landingpage'
import {
	listLoaded,
	loadDocuments,
	loadMenus,
	loadMeta,
	loadOptionalOrder,
	loadOrder,
	loadSchaubilder,
	loadSite,
	loadTranslations,
	validateAreaFolders,
	validateBodyImages,
} from './loader'
import type { Area, Strang, StrangOrShared } from './locations'
import {
	AREA_IDS,
	ATELIER_ID,
	BIBLIOTHEK_DOSSIERS_DIR,
	BIBLIOTHEK_MOSAIK_DIR,
	canBeRoot,
	documentFile,
	LANDINGPAGE_ID,
	parentId,
	STRAENGE,
	strangOfId,
	WERKGESCHICHTE_ID,
} from './locations'
import type { MenuLink, MenuName } from './menu'
import { headerMenuName, resolveMenus } from './menu'
import { resolveMosaikBausteine } from './mosaik-baustein'
import { buildNavigation, orderSeiten } from './navigation'
import { resolvePersonen, validateZurPerson } from './person'
import { shortTitleOrTitle } from './presentation'
import { orderRundgaenge, summarizeRundgang } from './rundgang'
import { resolveSchaubilder } from './schaubild'
import { resolveSchaubildUebersichten } from './schaubild-uebersicht'
import { verwandteOf } from './schaubild-verweis'
import { stationOrderSchema, teilOrderSchema } from './schemas'
import type { SitemapGroup } from './sitemap'
import { groupByStrang, listSitemap, SITEMAP_SEITE_ID } from './sitemap'
import { orderStationen } from './station'
import { findUnpublishedStraenge, holdBackSeiten } from './strang'
import { validateAtelierText, validateNoFussnote, validateTeilMarkup } from './teil-text'
import { resolveThemen } from './thema'
import { extractOutline } from './toc'
import { buildTrail } from './trail'
import { localizeSet } from './translation'
import type {
	Abschnitt,
	Aufsatz,
	BibliothekEintrag,
	ChronikTimelineItem,
	ContentKind,
	ContentSet,
	Dossier,
	DossierEintrag,
	Ereignis,
	Fassung,
	GruppenEintrag,
	Kapitel,
	KindMap,
	MdxKind,
	MosaikBaustein,
	NavigationLink,
	NavigationNode,
	Ort,
	Person,
	ResolvedDocument,
	Rundgang,
	Schaubild,
	SchaubildUebersicht,
	Seite,
	Site,
	Station,
	Teil,
	Thema,
	ThemenOrt,
	VerwandtesSchaubild,
	Viertel,
	ViertelVerweis,
	Werk,
	Zentrum,
} from './types'
import { bibliothekUrl, pathUrl, schaubildUebersichtUrl } from './urls'
import { orderViertel, resolveHinweise, resolveZentrum } from './viertel'
import { listViertelVerweise, validateViertelVerweise } from './viertel-verweis'
import { resolveWerke } from './werk'
import { listWerkAnchors, resolveFassungen } from './werkgeschichte'

// Compiles a document's MDX body through Next's MDX pipeline (ADR-0002) — the
// one place in the module that imports `@/content` dynamically, so pages
// never do (issue #55). With a locale, the body is its translation file's
// (issue #36); the caller only passes one that has such a file. One template
// covers every file, German or translated, at the root (issue #25) or in a
// folder: Turbopack fails the build for a template that matches no file, which
// one for the root alone does in a tree without a document at `/` (issue #331)
// and one for translations alone does while none ship. next.config.ts points
// the alias at the directory `CONTENT_DIR` names, if it is set.
async function importBody(id: string, locale?: string) {
	const name = documentFile(id, locale).replace(/\.mdx$/, '')
	return (await import(`@/content/${name}.mdx`)).default
}

// An Ort's Station and the Rundgang it stands on, together (issue #248):
// getSchauenGangart's result.
export interface SchauenGangart {
	readonly station: Station
	readonly rundgang: Rundgang
}

// A Viertel's Kapitel and the Leitthema, together (issue #248):
// getLesenGangart's result.
export interface LesenGangart {
	readonly kapitel: Kapitel
	readonly leitthema: Thema
}

// A link to the front page of a Strang, labelled with its tagline.
export interface StrangLink extends MenuLink {
	readonly strang: Strang
}

// A Strang's header Menu under its tagline: its column in the footer.
export interface StrangMenu {
	readonly strang: Strang
	readonly label: string
	readonly links: readonly MenuLink[]
}

// What a page's header shows (issue #301): the page's Strang and its tagline,
// both undefined outside the two Stränge, the page the logo links to, the
// header Menu, and the Stränge the switcher offers, with the address of the
// Landingpage as its overview, undefined without a document at `/`.
export interface StrangHeader {
	readonly strang: Strang | undefined
	readonly tagline: string | undefined
	readonly homeUrl: string
	readonly menu: readonly MenuLink[]
	readonly straenge: readonly StrangLink[]
	readonly overviewUrl: string | undefined
}

export interface ContentGraph {
	// The extra locales configured for translation (issue #36, ADR-0001):
	// empty by default, since no extra locale ships — the prefixed routes
	// exist only once a locale is configured (graph.ts's CONFIGURED_LOCALES).
	readonly locales: readonly string[]

	// Every published Seite. A production graph (`development` false) exposes
	// no Draft of any type, here or in any list, getter, count, related list,
	// Menu, Navigation, the Sitemap, resolveUrl or localized document below
	// (issue #33); a development graph exposes Drafts like any document.
	readonly seiten: readonly Seite[]
	// Every getter below returns the German document, or with a configured
	// locale (issue #36) that locale's translated view: translatable fields
	// from its translation file when one sets them, the German document's
	// otherwise, and a `/<locale>`-prefixed URL (ADR-0001, ADR-0003) —
	// undefined for an unconfigured locale, the same as an unknown `id`.
	getSeite(id: string, locale?: string): Seite | undefined
	// Each area's folder, which is its landing Seite's ID where it has one
	// (locations.ts; the Kapitel's `leitthema` has none): how everything outside
	// the content layer names an area, instead of a literal
	// folder. `getSeite(areaIds.stadt)` is the Stadtplan-Hub's Seite.
	readonly areaIds: Readonly<Record<Area, string>>
	// The Strang (glossary) a document of any type belongs to, or 'shared' for
	// one in neither, such as the Impressum. The top folder decides (ADR-0007).
	// Undefined for an unknown or hidden ID.
	getStrang(id: string): StrangOrShared | undefined

	// Compiles a document's MDX body. With a configured locale whose
	// translation file for this document exists, that file's body; the German
	// body otherwise.
	getBody(id: string, locale?: string): ReturnType<typeof importBody>

	// Resolves a URL (the catch-all route's own joined `slug` param) back to
	// the document of any type it names, tagged by `kind`, and, for a
	// locale's own prefixed URL, that locale — the one place a URL is parsed
	// instead of built, so a route asks the graph rather than parsing a
	// locale prefix by hand (ADR-0001, ADR-0003).
	resolveUrl(url: string): ResolvedDocument | undefined
	// Every published document of every type translated into `locale`, in the
	// same shape as resolveUrl's result — the source for a prefixed route per
	// document once a locale is configured. Empty for an unconfigured locale.
	getLocalizedDocuments(locale: string): readonly ResolvedDocument[]

	// The Seite hierarchy (glossary: Navigation), rooted at the root Seite: the
	// one at `/`, or the one at the top folder of the Wissensstadt in a tree
	// without one (issue #331).
	readonly navigation: NavigationNode
	// What sitemap.xml and `sitemapGroups` read instead of re-deriving
	// it: every published document of every type as a tree rooted at the root
	// Seite, each type nested under its area's Seite (issue #34, #60);
	// `flattenNavigation` turns it into the depth-first list sitemap.xml needs.
	// Published only, in or out of development.
	readonly sitemap: NavigationNode
	// Every page of `sitemap` once, under its Strang: what the Sitemap page shows.
	// The shared pages come last. A Strang without published content has no group.
	readonly sitemapGroups: readonly SitemapGroup[]
	// The front page of a Strang: the Seite `site.json` configures, or the root
	// Seite for a Strang without one and for `'shared'`.
	getFrontPage(strang: StrangOrShared): NavigationLink
	// The header of the page of a document of any type, from its Strang. A shared
	// document, an unknown ID and `undefined` (the 404 page) have no Strang:
	// their header Menu lists the Stränge, and the logo links to the root
	// Seite.
	getHeader(documentId: string | undefined): StrangHeader
	// For a document of any type: its trail from the front page of its Strang (a
	// shared document's from the root Seite), Seite ancestors and type ancestors
	// alike (Start › Stadt › Viertel › Kapitel › Abschnitt; Start › Rundgänge ›
	// Rundgang › Station), the document itself last. Empty for an unknown or
	// hidden ID.
	getBreadcrumbs(id: string): readonly NavigationLink[]
	// Seiten walk Navigation, within their Strang or among the shared Seiten, a
	// front page excluded; Viertel their wissensstadt/stadt/meta.json number order (with
	// a neighbour's `number` set, issue #82); Abschnitte all Abschnitte in
	// Kapitel number order, across Kapitel; Kapitel all Kapitel in number
	// order; Stationen their own Rundgang's; Rundgänge and Themen their own
	// resolved list order. Undefined at either end of a sequence, for the
	// Zentrum, and for every other type.
	getPrevious(id: string): NavigationLink | undefined
	getNext(id: string): NavigationLink | undefined

	readonly site: Site
	// name is the Menu file's basename (footer-legal, header-wissensstadt, …). An
	// unlisted Menu returns an empty list rather than throwing. An entry's ID may
	// name a published document of any type.
	getMenu(name: MenuName): readonly MenuLink[]
	// The header Menu of each Strang in `getHeader`'s `straenge`; a link to its
	// front page for a Strang without one.
	readonly strangMenus: readonly StrangMenu[]

	// The Viertel (glossary), ordered and numbered by wissensstadt/stadt/meta.json.
	readonly viertel: readonly Viertel[]
	getViertel(id: string, locale?: string): Viertel | undefined
	// The Zentrum (glossary): its own type, exactly one per site — undefined
	// only in a production graph while it is a Draft.
	readonly zentrum: Zentrum | undefined
	// An Ort (glossary) by id, Viertel or Zentrum — the one lookup a Station's
	// `ortId` or any other Ort reference resolves through, instead of a call
	// site comparing the id against `zentrum?.id` by hand (issue #140).
	// Undefined for an id naming neither.
	getOrt(id: string): Ort | undefined
	// Every Aufsatz (glossary), each with its Viertel and Werk references checked.
	readonly aufsaetze: readonly Aufsatz[]
	getAufsatz(id: string, locale?: string): Aufsatz | undefined
	// A Viertel's related Aufsätze ("Mehr aus dem Viertel") — derived from
	// each Aufsatz's Viertel reference, never listed by hand.
	getAufsaetzeByViertel(viertelId: string): readonly Aufsatz[]
	// A Werk's related texts ("Begleittexte", ADR-0008), derived the same way
	// from each Aufsatz's Werk reference.
	getAufsaetzeByWerk(werkId: string): readonly Aufsatz[]
	// Every Dossier (glossary, issue #190), each with its Ereignis references
	// checked and its Umfang line computed.
	readonly dossiers: readonly Dossier[]
	getDossier(id: string, locale?: string): Dossier | undefined
	// An Ereignis's Dossier (issue #186, epic #180's own "the Dossier when one
	// points at it"): the Dossier whose `ereignisId` names it, derived from
	// the reverse of that reference — never listed by hand on the Ereignis.
	getDossierByEreignis(ereignisId: string): Dossier | undefined
	// A Viertel's related Dossiers ("Mehr aus dem Viertel", issue #185) —
	// derived from each Dossier's optional Viertel reference, the same way
	// getAufsaetzeByViertel is.
	getDossiersByViertel(viertelId: string): readonly Dossier[]
	// A Dossier's published Dossier-Einträge, ordered by its own meta.json
	// when it sets one, or the loader's own read order otherwise (issue
	// #230) — "Inhalt des Dossiers" is this list, never listed by hand on the
	// Dossier itself.
	getDossierEintraegeByDossier(dossierId: string): readonly DossierEintrag[]
	getDossierEintrag(id: string, locale?: string): DossierEintrag | undefined
	// Every Mosaik-Baustein (glossary, issue #190), each with its Abschnitt
	// references checked and its label and Viertel derived from them.
	readonly mosaikBausteine: readonly MosaikBaustein[]
	getMosaikBaustein(id: string, locale?: string): MosaikBaustein | undefined
	// A Viertel's related Mosaik-Bausteine ("Mehr aus dem Viertel", issue
	// #185) — derived from each Mosaik-Baustein's own derived `viertelId`, the
	// same way getAufsaetzeByViertel is.
	getMosaikBausteineByViertel(viertelId: string): readonly MosaikBaustein[]
	// The Bibliothek-Liste's rows (issue #182): every published Aufsatz,
	// Dossier and Mosaik-Baustein together, in wissensstadt/bibliothek/meta.json order (or
	// natural order without one) and numbered over what remains once Drafts
	// are hidden — the one source for `/wissensstadt/bibliothek`, never re-sorted by a page.
	readonly bibliothekEintraege: readonly BibliothekEintrag[]
	// Every Kapitel of the Leitthema (issue #30), in Kapitel number order
	// (ADR-0003: "Kapitel n = Viertel n"). A Viertel has at most one.
	readonly kapitel: readonly Kapitel[]
	getKapitel(id: string, locale?: string): Kapitel | undefined
	getKapitelByViertel(viertelId: string): Kapitel | undefined
	// A Kapitel's own Viertel (its `viertelId`, checked while the graph is
	// built); throws if it is missing instead of returning undefined, so a
	// caller never carries its own lookup and throw.
	getViertelOfKapitel(kapitel: Kapitel): Viertel
	// A Kapitel's published Abschnitte, ordered by its own meta.json — never
	// listed by hand on the Kapitel itself; "N Abschnitte" is this list's
	// length.
	getAbschnitteByKapitel(kapitelId: string): readonly Abschnitt[]
	getAbschnitt(id: string, locale?: string): Abschnitt | undefined
	// Every Rundgang (issue #32), each with its Stationen count and duration
	// derived from its own published Stationen — never written by hand.
	readonly rundgaenge: readonly Rundgang[]
	getRundgang(id: string, locale?: string): Rundgang | undefined
	// A Rundgang's published Stationen, ordered by its own meta.json; "N
	// Stationen" is this list's length.
	getStationenByRundgang(rundgangId: string): readonly Station[]
	getStation(id: string, locale?: string): Station | undefined
	// The Stationen set at a Viertel or the Zentrum — derived from each
	// Station's Ort reference, never listed by hand on the Viertel/Zentrum.
	getStationenByOrt(ortId: string): readonly Station[]
	// The Schauen Rundgang (glossary: Gangart) of a Viertel or the Zentrum
	// (issue #95): the first Rundgang, in `rundgaenge`' own order, with a
	// published Station at that Ort — undefined when no Rundgang visits it.
	// An Ort can stand in several Rundgänge; this is the one the Stadtplan
	// Übersicht shows alongside the Ort's Kapitel in the Leitthema.
	getSchauenRundgang(ortId: string): Rundgang | undefined
	// The Ort's own Station on its Schauen Rundgang (issue #97) — undefined
	// alongside getSchauenRundgang whenever no Rundgang visits it. Shares
	// getSchauenRundgang's lookup; the Viertel page and the Stadtplan-Hub
	// use it.
	getSchauenStation(ortId: string): Station | undefined
	// getSchauenStation and getSchauenRundgang for the same Ort, together,
	// each undefined under the same condition as the other (issue #248): the
	// Schauen Gangart-Karte (viertel/gangarten.ts) and the Stadtplan
	// Übersicht table (stadt-tabelle-rows.ts) each called the pair and
	// checked both before this method existed.
	getSchauenGangart(ortId: string): SchauenGangart | undefined
	// A Viertel's Kapitel (getKapitelByViertel) and `leitthema`, together
	// (issue #248): undefined when the Viertel has no Kapitel, or the graph
	// has no Leitthema — the Lesen Gangart-Karte (viertel/gangarten.ts) and
	// the Stadtplan Übersicht table (stadt-tabelle-rows.ts) each checked both
	// before this method existed.
	getLesenGangart(viertelId: string): LesenGangart | undefined
	// The three Themen (issue #31, ADR-0003): the Leitthema and each
	// Themen-Ort, both documents at src/content/wissensstadt/themen/<slug>/. The Leitthema
	// has no kapitelId and lists every Kapitel on its own landing page; a
	// Themen-Ort's kapitelId names the one Kapitel it branches off from.
	readonly themen: readonly Thema[]
	getThema(id: string, locale?: string): Thema | undefined
	// A Kapitel's Themen-Ort(e), derived from each Thema's Kapitel reference
	// — never listed by hand on the Kapitel itself.
	getThemenByKapitel(kapitelId: string): readonly Thema[]
	// The Themen-Orte in Ortsleiste order — by branch Kapitel number, the
	// Leitthema excluded: the one source for every list that follows the
	// Ortsleiste (getPrevious/getNext) instead of re-sorting `themen`.
	readonly themenOrte: readonly ThemenOrt[]
	// The Leitthema itself (the one Thema with no kapitelId), looked up once
	// instead of each caller re-deriving it from `themen` (issue #95's
	// zentrumRow/headings did; issue #96's Viertel Bild-Hero badge is the
	// third). Undefined only while no Leitthema is published.
	readonly leitthema: Thema | undefined

	// Every Ereignis (glossary, issue #190), each with its own page.
	readonly ereignisse: readonly Ereignis[]
	getEreignis(id: string, locale?: string): Ereignis | undefined
	// The Chronik's merged timeline (issue #190): every Ereignis and the
	// Chronik Seite's own `eintraege`, together in `jahr` order.
	readonly chronikTimeline: readonly ChronikTimelineItem[]

	// Every Person (glossary), each with its own page under /wissensstadt/mitwirkende.
	readonly personen: readonly Person[]
	getPerson(id: string, locale?: string): Person | undefined

	// Every Werk (ADR-0008), in the order of atelier-fuer-innovationen/meta.json.
	readonly werke: readonly Werk[]
	getWerk(id: string, locale?: string): Werk | undefined
	// Every Teil, Werk by Werk, and one Werk's own, both in the order of the
	// Werk's meta.json.
	readonly teile: readonly Teil[]
	getTeileByWerk(werkId: string): readonly Teil[]
	getTeil(id: string, locale?: string): Teil | undefined
	// Every Schaubild (issue #359), Teil by Teil in the order of the text, one without an
	// Abbildung after the one it lies in, and one Teil's or one Werk's own. One without an
	// Abbildung belongs to no Teil.
	readonly schaubilder: readonly Schaubild[]
	getSchaubilderByTeil(teilId: string): readonly Schaubild[]
	getSchaubilderByWerk(werkId: string): readonly Schaubild[]
	getSchaubild(id: string, locale?: string): Schaubild | undefined
	// The Schaubilder of its group (issue #366), itself included; empty without a group.
	getSchaubildGruppe(id: string, locale?: string): readonly GruppenEintrag[]
	// The Schaubilder that share a label with this one (issue #367), each with those labels.
	getVerwandteSchaubilder(id: string, locale?: string): readonly VerwandtesSchaubild[]
	// The page that lists a Werk's Schaubilder (issue #373), one per Werk that has any:
	// derived from them, never written as a file.
	readonly schaubildUebersichten: readonly SchaubildUebersicht[]
	getSchaubildUebersicht(id: string, locale?: string): SchaubildUebersicht | undefined
	getSchaubildUebersichtByWerk(werkId: string, locale?: string): SchaubildUebersicht | undefined
	// The districts in the text of the Teile that link to a Viertel (issue #323),
	// in the order of `teile` — derived from each `<ViertelVerweis id>` in their
	// bodies, never listed by hand on the Viertel. Of the German text only.
	getVerweiseByViertel(viertelId: string): readonly ViertelVerweis[]
	// The timeline of the Werkgeschichte (issue #321), by date, and one Werk's own
	// part of it. Empty without a published Werkgeschichte.
	readonly fassungen: readonly Fassung[]
	getFassungenByWerk(werkId: string): readonly Fassung[]
	// The Werk's place in the Werkgeschichte, undefined for a Werk it doesn't name.
	getWerkgeschichteUrl(werkId: string, locale?: string): string | undefined

	// Every relative image a published document's body references (translations
	// included) or a published Schaubild draws, resolved to its path under the content directory (body.ts) —
	// content-images.mts copies each one into public/content/ before next
	// build, so the static export can serve it (issue #35).
	readonly bodyImages: readonly string[]
}

export interface ContentGraphOptions {
	// Next assigns NODE_ENV 'development' only for `next dev`, 'production'
	// for every other command (`next build` included) — the exact dev/build
	// split issue #33 wants: in dev a Draft (glossary) of any type renders
	// like any other document, including in lists, Navigation and Menus; by
	// default (every other caller, content:check included) it's hidden from
	// all of them, has no page, and a published document, Menu entry or body
	// component naming it fails instead of resolving.
	readonly development?: boolean
	readonly locales?: readonly string[]
}

function groupByParent<T extends { readonly id: string }>(documents: readonly T[]) {
	const groups = new Map<string, T[]>()
	for (const document of documents) {
		const parent = parentId(document.id) ?? ''
		groups.set(parent, [...(groups.get(parent) ?? []), document])
	}
	return groups
}

// The one public interface for content (ADR-0002): built from loader output,
// and able to load any content directory so tests and scripts can point it
// at fixtures. Routes and components call `contentGraph()` instead.
//
// Every document of every type is loaded and fully validated — references,
// order files, bodies, translations — Drafts included (issue #33). Only then
// is the exposed set cut down to the visible documents, with numbers
// assigned over what remains, so a production graph has no gaps in them.
// `locales` (issue #36, ADR-0001) is the extra locales configured for
// translation beyond German: empty for every real caller; a test passes a
// non-empty list to exercise this plumbing with a test-only locale.
export function buildContentGraph(
	contentDir: string,
	options: ContentGraphOptions = {},
): ContentGraph {
	const { development = false, locales = [] } = options
	function isVisible(document: { readonly draft: boolean }) {
		return development || !document.draft
	}

	validateAreaFolders(contentDir)
	const loadedDocuments = loadDocuments(contentDir)
	const unpublishedStraenge = findUnpublishedStraenge(loadedDocuments)
	const loaded = holdBackSeiten(loadedDocuments, unpublishedStraenge)

	const allSeiten: Seite[] = loaded.seite.map(({ file, ...document }) => {
		// The Sitemap Seite's own Seitenkopf (issue #136, SitemapHub) reads
		// `tagline` as its kicker, unlike every other Seite, which renders fine
		// without one (content-layer.md) — checked here, not just left to crash
		// at render, so a missing one fails `content:check` and the build with
		// the one shape every content problem fails in (ContentValidationError).
		if (document.id === SITEMAP_SEITE_ID && !document.tagline) {
			throw new ContentValidationError(
				file,
				'tagline',
				'the Sitemap Seite has no tagline, its Seitenkopf kicker',
			)
		}
		return { ...document, url: pathUrl(document.id) }
	})
	const seiten = allSeiten.filter(isVisible)
	const orderedSeiten = orderSeiten(allSeiten, loadMeta(contentDir))
	const site = loadSite(contentDir)

	const viertel = orderViertel(
		loadOrder(contentDir, AREA_IDS.stadt, VIERTEL_ORDER_FIELD),
		loaded.viertel,
		isVisible,
	)
	const zentrum = resolveZentrum(loaded.zentrum, isVisible)
	const aufsaetze = resolveAufsaetze(loaded.aufsatz, loaded.viertel, loaded.werk, isVisible)

	const kapitel = resolveKapitel(loaded.kapitel, loaded.viertel, viertel, isVisible)
	const kapitelById = new Map(kapitel.map((item) => [item.id, item]))
	// Shared by getKapitelByViertel and getLesenGangart below.
	function kapitelByViertelFor(viertelId: string) {
		return kapitel.find((item) => item.viertelId === viertelId)
	}
	const abschnittDocuments = groupByParent(loaded.abschnitt)
	// Every Kapitel document gets its Abschnitt order validated, a Draft one
	// included; only a published Kapitel exposes its Abschnitte.
	const abschnitteByKapitel = new Map(
		loaded.kapitel.map((document) => [
			document.id,
			orderAbschnitte(
				document,
				kapitelById.get(document.id),
				loadOrder(contentDir, document.id, ABSCHNITT_ORDER_FIELD),
				abschnittDocuments.get(document.id) ?? [],
				isVisible,
			),
		]),
	)
	const abschnitte = kapitel.flatMap((item) => abschnitteByKapitel.get(item.id) ?? [])
	const themen = resolveThemen(loaded.thema, loaded.kapitel, loaded.aufsatz, isVisible)
	const leitthema = themen.find((thema) => thema.kapitelId === undefined)

	// Bibliothek and Chronik (issue #190, ADR-0005): Ereignis's own
	// `themaId` only needs `themen`, already resolved above. Dossier's own
	// `ereignisId` and `viertelId` check against the raw loaded documents
	// (Drafts included), not the resolved `ereignisse` below, so the two
	// resolvers have no ordering dependency on each other either way.
	// Mosaik-Baustein's label and Viertel come from the already-resolved
	// Abschnitte and Kapitel above. Aufsatz, Dossier and Mosaik-Baustein all
	// resolve to `/wissensstadt/bibliothek/{slug}`, so their published slugs are checked
	// together for a collision once every one of them has its own URL.
	const ereignisse = resolveEreignisse(loaded.ereignis, loaded.thema, isVisible)
	const personen = resolvePersonen(loaded.person, isVisible)
	validateZurPerson(loaded.seite, loaded.person, isVisible)

	// The order of the Werke is required as soon as there is one. Without a Werk
	// the file may be missing, but what it lists still has to exist.
	const { werke, teileByWerk } = resolveWerke(
		(loaded.werk.length > 0 ? loadOrder : loadOptionalOrder)(
			contentDir,
			ATELIER_ID,
			WERK_ORDER_FIELD,
		),
		loaded.werk,
		loaded.teil,
		(werkId) => loadOrder(contentDir, werkId, TEIL_ORDER_FIELD, teilOrderSchema),
		isVisible,
	)
	const teile = werke.flatMap((werk) => teileByWerk.get(werk.id) ?? [])
	const loadedSchaubilder = loadSchaubilder(contentDir)
	const { schaubilder, addresses: schaubildAddresses } = resolveSchaubilder(
		loadedSchaubilder,
		loaded.teil,
		teile,
		isVisible,
	)
	const schaubildUebersichten = resolveSchaubildUebersichten(werke, schaubilder)
	const fassungen = resolveFassungen(loaded.seite, loaded.werk, werke, isVisible)

	// Dossier and Dossier-Eintrag (issue #230): the same two-step split
	// Rundgang/Station make below — a Dossier's own Dossier-Einträge need its
	// shell (id, draft, and, once visible, url) resolved first, since a
	// Dossier-Eintrag's URL and Draft-parent check both depend on it; only
	// then can summarizeDossier compute this Dossier's own Umfang from them.
	const orderedDossiers = orderDossiers(
		loadOptionalOrder(contentDir, BIBLIOTHEK_DOSSIERS_DIR, DOSSIER_ORDER_FIELD),
		loaded.dossier,
		loaded.ereignis,
		loaded.viertel,
		isVisible,
	)
	const dossierEintragDocuments = groupByParent(loaded.dossierEintrag)
	const eintraegeByDossier = new Map<string, readonly DossierEintrag[]>()
	const dossiers: Dossier[] = []
	let dossierNumber = 0
	for (const document of orderedDossiers) {
		const eintraege = orderDossierEintraege(
			document,
			isVisible(document) ? { id: document.id, url: bibliothekUrl(document.id) } : undefined,
			loadOptionalOrder(contentDir, document.id, DOSSIER_EINTRAG_ORDER_FIELD),
			dossierEintragDocuments.get(document.id) ?? [],
			isVisible,
		)
		if (!isVisible(document)) continue
		dossierNumber += 1
		eintraegeByDossier.set(document.id, eintraege)
		dossiers.push(summarizeDossier(document, eintraege, dossierNumber))
	}
	const dossierEintraege = dossiers.flatMap((item) => eintraegeByDossier.get(item.id) ?? [])
	const mosaikBausteine = resolveMosaikBausteine(
		loadOptionalOrder(contentDir, BIBLIOTHEK_MOSAIK_DIR, MOSAIK_BAUSTEIN_ORDER_FIELD),
		loaded.mosaikBaustein,
		loaded.abschnitt,
		abschnitte,
		kapitel,
		isVisible,
	)
	assertUniqueBibliothekSlugs([...aufsaetze, ...dossiers, ...mosaikBausteine])
	const loadedBibliothekDocuments: LoadedBibliothekDocuments = {
		aufsatz: loaded.aufsatz,
		dossier: loaded.dossier,
		mosaikBaustein: loaded.mosaikBaustein,
	}
	const bibliothekEintraege = orderBibliothekEintraege(
		loadOptionalOrder(contentDir, AREA_IDS.bibliothek, BIBLIOTHEK_ORDER_FIELD),
		loadedBibliothekDocuments,
		{ aufsaetze, dossiers, mosaikBausteine },
	)
	validateChronikEintraege(loaded.seite, loaded.dossier, isVisible)
	const chronikTimeline = buildChronikTimeline(
		ereignisse,
		seiten.find((seite) => seite.id === AREA_IDS.chronik)?.eintraege ?? [],
		dossiers,
	)

	// The Startseite's own "Aus der Bibliothek" section (issue #192):
	// `bibliothekIds` checked and resolved for whichever Seite sets it, the
	// same "whichever Seite sets this field" rule `validateChronikEintraege`
	// above follows for `eintraege`. `bibliothekById` is `bibliothekEintraege`'s
	// own entries keyed by document ID, reused rather than re-resolved.
	const bibliothekById = new Map(
		bibliothekEintraege.map((entry): [string, BibliothekEintrag] => [entry.document.id, entry]),
	)
	const startBibliothekBySeiteId = new Map(
		loaded.seite
			.filter((seite) => seite.bibliothekIds !== undefined)
			.map((seite): [string, readonly BibliothekEintrag[]] => [
				seite.id,
				resolveStartBibliothekIds(
					seite,
					seite.bibliothekIds ?? [],
					loadedBibliothekDocuments,
					bibliothekById,
					isVisible,
				),
			]),
	)
	const seitenMitBibliothek = seiten.map((seite) => ({
		...seite,
		bibliothek: startBibliothekBySeiteId.get(seite.id),
	}))

	const orte = [...loaded.viertel, ...loaded.zentrum]
	// A Rundgang's route (rundgang.ts's routeOrte) needs an Ort's title, not
	// just its id — built once here rather than per Rundgang.
	const ortTitleById = new Map(orte.map((ort) => [ort.id, shortTitleOrTitle(ort)]))
	const orderedRundgaenge = orderRundgaenge(
		loadOrder(contentDir, AREA_IDS.rundgaenge, RUNDGANG_ORDER_FIELD),
		loaded.rundgang,
		loaded.thema,
		isVisible,
	)
	const stationDocuments = groupByParent(loaded.station)
	const stationenByRundgang = new Map<string, readonly Station[]>()
	const rundgaenge: Rundgang[] = []
	let rundgangNumber = 0
	for (const document of orderedRundgaenge) {
		const stationen = orderStationen(
			document,
			isVisible(document) ? { id: document.id, url: pathUrl(document.id) } : undefined,
			loadOrder(contentDir, document.id, STATION_ORDER_FIELD, stationOrderSchema),
			stationDocuments.get(document.id) ?? [],
			orte,
			loaded.zentrum[0]?.id,
			isVisible,
		)
		if (!isVisible(document)) continue
		rundgangNumber += 1
		stationenByRundgang.set(document.id, stationen)
		rundgaenge.push(summarizeRundgang(document, stationen, rundgangNumber, ortTitleById))
	}
	const stationen = rundgaenge.flatMap((item) => stationenByRundgang.get(item.id) ?? [])
	// The Schauen Rundgang of a Viertel or the Zentrum (issue #95): the first
	// Rundgang, in `rundgaenge`'s own order, with a published Station there.
	// Shared by getSchauenRundgang and getSchauenStation below.
	function schauenRundgangFor(ortId: string) {
		return rundgaenge.find((rundgang) =>
			(stationenByRundgang.get(rundgang.id) ?? []).some((station) => station.ortId === ortId),
		)
	}
	// Shared by getSchauenStation and getSchauenGangart below, so both agree
	// on the same Station for a given Rundgang.
	function schauenStationFor(ortId: string, rundgang: ReturnType<typeof schauenRundgangFor>) {
		return (
			rundgang &&
			stationen.find((station) => station.ortId === ortId && station.rundgangId === rundgang.id)
		)
	}

	// The published documents of every type, Viertel not yet enriched with
	// their Hinweis: what resolveHinweise below resolves against, since a
	// Hinweis may name a document of any type, including one resolved above
	// this point (issue #93) — the same any-type reference Menus use.
	const setBeforeHinweise: ContentSet = {
		seite: seitenMitBibliothek,
		viertel,
		zentrum: zentrum ? [zentrum] : [],
		aufsatz: aufsaetze,
		kapitel,
		abschnitt: abschnitte,
		thema: themen,
		rundgang: rundgaenge,
		station: stationen,
		dossier: dossiers,
		dossierEintrag: dossierEintraege,
		mosaikBaustein: mosaikBausteine,
		ereignis: ereignisse,
		person: personen,
		werk: werke,
		teil: teile,
		schaubild: schaubilder,
		schaubildUebersicht: schaubildUebersichten,
	}
	const everyLoaded = listLoaded(loaded)
	const kindById = new Map<string, MdxKind>(
		everyLoaded.map((document) => [document.id, document.kind]),
	)
	const hinweise = resolveHinweise(
		loaded.viertel,
		{
			known: new Set(kindById.keys()),
			visible: new Map(flattenSet(setBeforeHinweise).map((entry) => [entry.document.id, entry])),
		},
		isVisible,
	)

	// The published documents of every type: what the graph exposes.
	const set: ContentSet = {
		...setBeforeHinweise,
		viertel: viertel.map((item) => ({ ...item, hinweis: hinweise.get(item.id) })),
	}
	const entries = flattenSet(set)
	const lookup = lookupSet(set)
	const strangById = new Map(entries.map(({ document: { id } }) => [id, strangOfId(id)]))
	// Every Ort (Viertel or Zentrum) by id, for graph.getOrt — built once from
	// the exposed set.viertel/zentrum above instead of each caller comparing
	// an id against `zentrum?.id` by hand (issue #140).
	const orteById = new Map<string, Ort>(set.viertel.map((item): [string, Ort] => [item.id, item]))
	if (zentrum) orteById.set(zentrum.id, zentrum)

	// Translations (issue #36): loaded for every document, Draft included, so
	// a translation file is validated whether or not its document is exposed.
	const translations = loadTranslations(contentDir, locales, kindById)
	const localized = new Map(
		locales.map((locale) => {
			const ofLocale = translations.get(locale) ?? new Map()
			const seiteSlugs = new Map(
				loaded.seite.flatMap(({ id }): [string, string][] => {
					const slug = ofLocale.get(id)?.frontmatter.slug
					return slug === undefined ? [] : [[id, slug]]
				}),
			)
			const localizedSet = localizeSet(set, locale, ofLocale, seiteSlugs)
			return [
				locale,
				{
					lookup: lookupSet(localizedSet),
					documents: flattenSet(localizedSet).map((entry) => ({ ...entry, locale })),
				},
			]
		}),
	)

	const urlIndex = new Map<string, ResolvedDocument>()
	for (const entry of entries) urlIndex.set(entry.document.url, entry)
	for (const { documents } of localized.values()) {
		for (const entry of documents) {
			if (!urlIndex.has(entry.document.url)) urlIndex.set(entry.document.url, entry)
		}
	}

	const menus = resolveMenus(loadMenus(contentDir), {
		known: new Set(kindById.keys()),
		visible: new Map(entries.map((entry) => [entry.document.id, entry])),
		unpublishedStraenge: development ? new Set() : unpublishedStraenge,
	})

	// Every body of every document, Draft included, is checked for
	// content-referencing components, links into the Atelier (issue #312) and
	// relative images (issue #35) — after
	// every type above is loaded, since a Viertel teaser can appear in any of
	// their bodies, not just a Seite's. A translation's body is checked like
	// the German one; only a published document's images are exposed.
	const bodyImages = new Set<string>()
	const werkAnchors = listWerkAnchors(loaded.seite.find(({ id }) => id === WERKGESCHICHTE_ID))
	function anchorsOf(id: string, file: string, body: string): readonly string[] {
		if (id === WERKGESCHICHTE_ID) return werkAnchors
		if (kindById.get(id) !== 'teil') return []
		return extractOutline(file, body).map((heading) => heading.id)
	}
	const atelierLinkTargets = new Map<string, AtelierLinkTarget>(
		everyLoaded
			.filter(({ id }) => strangOfId(id) === ATELIER_ID)
			.map(({ id, file, body, draft }) => [id, { id, draft, anchors: anchorsOf(id, file, body) }]),
	)
	// The types of the Atelier without an MDX file: a Schaubild, whose address isn't its
	// folder path, and the overview of a Werk's Schaubilder.
	for (const { id, file, draft, url } of schaubildAddresses) {
		atelierLinkTargets.set(url.slice(1), { id, file, draft, anchors: [] })
	}
	for (const { id } of loaded.werk) {
		const ofWerk = schaubildAddresses.filter(({ werkId }) => werkId === id)
		if (ofWerk.length === 0) continue
		const address = schaubildUebersichtUrl(pathUrl(id)).slice(1)
		atelierLinkTargets.set(address, {
			id: address,
			file: ofWerk[0].file,
			draft: ofWerk.every(({ draft }) => draft),
			anchors: [],
		})
	}
	// A text about a Werk is read like one of its own (issue #339).
	const werkTextIds = new Set(loaded.aufsatz.filter(({ werkId }) => werkId).map(({ id }) => id))
	function checkBody(id: string, file: string, body: string, draft: boolean) {
		// The pages that list footnotes at their end take the same markup.
		const kind = kindById.get(id)
		if (kind === 'teil' || kind === 'aufsatz') validateTeilMarkup(file, body)
		else validateNoFussnote(file, body)
		if (strangOfId(id) === ATELIER_ID || werkTextIds.has(id)) validateAtelierText(file, body)
		validateAtelierLinks(
			{ id, file, draft, body, anchors: anchorsOf(id, file, body) },
			atelierLinkTargets,
			isVisible,
		)
		validateViertelTeaserReferences({ file, draft }, body, loaded.viertel, isVisible)
		validateViertelVerweise(
			{ file, draft, isTeil: kindById.get(id) === 'teil' },
			body,
			loaded.viertel,
			isVisible,
		)
		const images = validateBodyImages(contentDir, id, file, body)
		if (isVisible({ draft })) images.forEach((image) => bodyImages.add(image))
	}
	for (const document of everyLoaded) {
		checkBody(document.id, document.file, document.body, document.draft)
		for (const ofLocale of translations.values()) {
			const translation = ofLocale.get(document.id)
			if (translation) checkBody(document.id, translation.file, translation.body, document.draft)
		}
	}

	const visibleSchaubildIds = new Set(schaubilder.map(({ id }) => id))
	for (const { id, images } of loadedSchaubilder.scenes) {
		if (visibleSchaubildIds.has(id)) images.forEach((image) => bodyImages.add(image))
	}

	const viertelVerweise = listViertelVerweise(teile)

	// After every document is validated, so a problem in one is reported before
	// a missing root Seite.
	const navigation = buildNavigation(allSeiten, orderedSeiten, site.straenge, isVisible)
	const publishedStraenge = new Set(
		entries.filter((entry) => !entry.document.draft).map((entry) => strangOfId(entry.document.id)),
	)
	validateFrontPages(site, allSeiten, publishedStraenge, isVisible)
	// The Sitemap stays published-only in development. Its root may still be a
	// Draft there, when no published Seite can be the root.
	const hasPublishedRoot = allSeiten.some((seite) => !seite.draft && canBeRoot(seite.id))
	const publishedNavigation = buildNavigation(
		allSeiten,
		orderedSeiten,
		site.straenge,
		(seite) => !seite.draft || (!hasPublishedRoot && seite.id === navigation.tree.id),
	)
	const trail = buildTrail(set, entries, navigation)

	function find<K extends ContentKind>(
		kind: K,
		id: string,
		locale?: string,
	): KindMap[K] | undefined {
		if (locale === undefined) return lookup[kind].get(id)
		return localized.get(locale)?.lookup[kind].get(id)
	}

	function published<T extends { readonly draft: boolean }>(documents: readonly T[]) {
		return documents.filter((document) => !document.draft)
	}

	// The Stränge a reader can go to: those with published content, and in
	// development also one of Drafts, once it has a front page to link to.
	const straenge = STRAENGE.filter(
		(strang) =>
			!unpublishedStraenge.has(strang) ||
			(development && site.straenge[strang].frontPageId !== undefined),
	).map((strang) => ({
		strang,
		url: navigation.getFrontPage(strang).url,
		label: site.straenge[strang].tagline,
	}))

	const landingpage = find('seite', LANDINGPAGE_ID)
	validateLandingpage(landingpage, straenge)

	const sitemap = listSitemap({
		tree: publishedNavigation.tree,
		zentrum: zentrum?.draft ? undefined : zentrum,
		viertel: published(viertel),
		aufsaetze: published(aufsaetze),
		dossiers: published(dossiers),
		dossierEintraege: published(dossierEintraege),
		mosaikBausteine: published(mosaikBausteine),
		kapitel: published(kapitel),
		abschnitte: published(abschnitte),
		themen: published(themen),
		rundgaenge: published(rundgaenge),
		stationen: published(stationen),
		ereignisse: published(ereignisse),
		personen: published(personen),
		werke: published(werke),
		teile: published(teile),
		schaubilder: published(schaubilder),
		schaubildUebersichten: published(schaubildUebersichten),
	})
	function getMenu(name: MenuName) {
		return menus.get(name) ?? []
	}
	const strangMenus = straenge.map(({ strang, label }) => {
		const menu = getMenu(headerMenuName(strang))
		const frontPage = navigation.getFrontPage(strang)
		return {
			strang,
			label,
			links: menu.length > 0 ? menu : [{ url: frontPage.url, label: frontPage.title }],
		}
	})

	return {
		locales,
		seiten: seitenMitBibliothek,
		getSeite: (id, locale) => find('seite', id, locale),
		areaIds: AREA_IDS,
		getStrang: (id) => strangById.get(id),
		getBody(id, locale) {
			const translated = locale !== undefined && translations.get(locale)?.has(id)
			return importBody(id, translated ? locale : undefined)
		},
		resolveUrl: (url) => urlIndex.get(url),
		getLocalizedDocuments: (locale) => localized.get(locale)?.documents ?? [],
		navigation: navigation.tree,
		sitemap,
		sitemapGroups: groupByStrang(sitemap),
		getFrontPage: navigation.getFrontPage,
		getHeader(documentId) {
			const ownStrang = documentId === undefined ? undefined : strangById.get(documentId)
			const strang = ownStrang === 'shared' ? undefined : ownStrang
			return {
				strang,
				tagline: strang && site.straenge[strang].tagline,
				homeUrl: navigation.getFrontPage(strang ?? 'shared').url,
				menu: strang ? getMenu(headerMenuName(strang)) : straenge,
				straenge,
				overviewUrl: landingpage?.url,
			}
		},
		getBreadcrumbs: trail.getBreadcrumbs,
		getPrevious: trail.getPrevious,
		getNext: trail.getNext,
		site,
		getMenu,
		strangMenus,
		viertel: set.viertel,
		getViertel: (id, locale) => find('viertel', id, locale),
		zentrum,
		getOrt: (id) => orteById.get(id),
		aufsaetze,
		getAufsatz: (id, locale) => find('aufsatz', id, locale),
		getAufsaetzeByViertel: (viertelId) =>
			aufsaetze.filter((aufsatz) => aufsatz.viertelId === viertelId),
		getAufsaetzeByWerk: (werkId) => aufsaetze.filter((aufsatz) => aufsatz.werkId === werkId),
		dossiers,
		getDossier: (id, locale) => find('dossier', id, locale),
		getDossierByEreignis: (ereignisId) =>
			dossiers.find((dossier) => dossier.ereignisId === ereignisId),
		getDossiersByViertel: (viertelId) =>
			dossiers.filter((dossier) => dossier.viertelId === viertelId),
		getDossierEintraegeByDossier: (dossierId) => eintraegeByDossier.get(dossierId) ?? [],
		getDossierEintrag: (id, locale) => find('dossierEintrag', id, locale),
		mosaikBausteine,
		getMosaikBaustein: (id, locale) => find('mosaikBaustein', id, locale),
		getMosaikBausteineByViertel: (viertelId) =>
			mosaikBausteine.filter((mosaikBaustein) => mosaikBaustein.viertelId === viertelId),
		bibliothekEintraege,
		kapitel,
		getKapitel: (id, locale) => find('kapitel', id, locale),
		getKapitelByViertel: kapitelByViertelFor,
		getViertelOfKapitel: (item) => {
			const viertelOfKapitel = find('viertel', item.viertelId)
			if (!viertelOfKapitel) {
				throw new Error(`Kapitel ${item.id} names an unknown Viertel: ${item.viertelId}`)
			}
			return viertelOfKapitel
		},
		getAbschnitteByKapitel: (kapitelId) => abschnitteByKapitel.get(kapitelId) ?? [],
		getAbschnitt: (id, locale) => find('abschnitt', id, locale),
		rundgaenge,
		getRundgang: (id, locale) => find('rundgang', id, locale),
		getStationenByRundgang: (rundgangId) => stationenByRundgang.get(rundgangId) ?? [],
		getStation: (id, locale) => find('station', id, locale),
		getStationenByOrt: (ortId) => stationen.filter((station) => station.ortId === ortId),
		getSchauenRundgang: schauenRundgangFor,
		getSchauenStation: (ortId) => schauenStationFor(ortId, schauenRundgangFor(ortId)),
		getSchauenGangart: (ortId) => {
			const rundgang = schauenRundgangFor(ortId)
			const station = schauenStationFor(ortId, rundgang)
			return station && rundgang && { station, rundgang }
		},
		getLesenGangart: (viertelId) => {
			const item = kapitelByViertelFor(viertelId)
			return item && leitthema && { kapitel: item, leitthema }
		},
		themen,
		getThema: (id, locale) => find('thema', id, locale),
		getThemenByKapitel: (kapitelId) => themen.filter((item) => item.kapitelId === kapitelId),
		themenOrte: trail.themenOrte,
		leitthema,
		ereignisse,
		getEreignis: (id, locale) => find('ereignis', id, locale),
		chronikTimeline,
		personen,
		getPerson: (id, locale) => find('person', id, locale),
		werke,
		getWerk: (id, locale) => find('werk', id, locale),
		teile,
		getTeileByWerk: (werkId) => teileByWerk.get(werkId) ?? [],
		getTeil: (id, locale) => find('teil', id, locale),
		schaubilder,
		getSchaubilderByTeil: (teilId) => schaubilder.filter((item) => item.teilId === teilId),
		getSchaubilderByWerk: (werkId) => schaubilder.filter((item) => item.werkId === werkId),
		getSchaubild: (id, locale) => find('schaubild', id, locale),
		getSchaubildGruppe: (id, locale) =>
			gruppeOf(id, schaubilder).flatMap((eintrag) => {
				const schaubild = find('schaubild', eintrag.schaubild.id, locale)
				return schaubild ? [{ ...eintrag, schaubild }] : []
			}),
		getVerwandteSchaubilder: (id, locale) =>
			verwandteOf(id, schaubilder).flatMap((verwandtes) => {
				const schaubild = find('schaubild', verwandtes.schaubild.id, locale)
				return schaubild ? [{ ...verwandtes, schaubild }] : []
			}),
		schaubildUebersichten,
		getSchaubildUebersicht: (id, locale) => find('schaubildUebersicht', id, locale),
		getSchaubildUebersichtByWerk: (werkId, locale) => {
			const uebersicht = schaubildUebersichten.find((item) => item.werkId === werkId)
			return uebersicht && find('schaubildUebersicht', uebersicht.id, locale)
		},
		getVerweiseByViertel: (viertelId) =>
			viertelVerweise.filter((verweis) => verweis.viertelId === viertelId),
		fassungen,
		getFassungenByWerk: (werkId) => fassungen.filter(({ werk }) => werk.id === werkId),
		getWerkgeschichteUrl: (werkId, locale) => {
			const anchor = fassungen.find(({ werk }) => werk.id === werkId)?.anchor
			const seite = find('seite', WERKGESCHICHTE_ID, locale)
			return anchor && seite && `${seite.url}#${anchor}`
		},
		bodyImages: [...bodyImages],
	}
}

// The extra locales configured for translation (ADR-0001, issue #36): none
// ships today, so no prefixed route and no translation lookup exists. Adding
// one here is the single switch that turns the plumbing on.
const CONFIGURED_LOCALES: readonly string[] = []

let memoized: ContentGraph | undefined

// The content graph of the build's content directory, `src/content` unless
// `CONTENT_DIR` names another (content-dir.ts), for routes and components
// (the one place they build it, instead of each passing a path): `development`
// follows `next dev` (see ContentGraphOptions), the locales are the
// configured ones. A production build or `next build` memoizes it, since
// content can't change under a running build; `next dev` rebuilds on every
// call so an edited file shows up on the next request.
export function contentGraph(): ContentGraph {
	const development = process.env.NODE_ENV === 'development'
	if (development) return buildSiteGraph(development)
	memoized ??= buildSiteGraph(development)
	return memoized
}

function buildSiteGraph(development: boolean): ContentGraph {
	const repoRoot = process.cwd()
	const contentDir = path.join(/* turbopackIgnore: true */ repoRoot, resolveContentDir(repoRoot))
	return buildContentGraph(contentDir, {
		development,
		locales: CONFIGURED_LOCALES,
	})
}
