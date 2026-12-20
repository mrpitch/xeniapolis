// Marks this entry server-only (issue #55): a Client Component that imports it
// fails `next build` with Next's own error, instead of silently bundling the
// content graph's file reads into client JavaScript. Next implements this
// import itself — no package to install (About the architecture).
import 'server-only'

export { BIBLIOTHEK_SEITE_ID } from './bibliothek'
export type { BodyImage } from './body'
export { extractBodyImages, isRelativeImagePath, resolveBodyAssetPath } from './body'
export { CHRONIK_SEITE_ID } from './chronik'
export { findDocument, urlFromSegments, urlSegments } from './document-route'
export { ContentValidationError } from './errors'
export type { SplitDocument } from './frontmatter'
export { splitDocument } from './frontmatter'
export type { ContentGraph, ContentGraphOptions, LesenGangart, SchauenGangart } from './graph'
export { buildContentGraph, contentGraph } from './graph'
export { FRONTMATTER_SCHEMAS } from './loader'
export { deriveId, kindOfPath } from './locations'
export type { FlatMenuName, GroupedMenuName, MenuGroupLink, MenuLink, ResolvedMenu } from './menu'
export { MITWIRKENDE_SEITE_ID, sortPersonen } from './mitwirkende'
export { placeOf } from './place'
export type { ShortTitled } from './presentation'
export { shortTitleOrTitle, siteWordmark } from './presentation'
export { RUNDGAENGE_SEITE_ID, STADT_SEITE_ID, THEMEN_SEITE_ID } from './rundgang'
export { flattenNavigation, SITEMAP_SEITE_ID } from './sitemap'
export type {
	Abschnitt,
	Aufsatz,
	BaseDocument,
	BibliothekEintrag,
	ChronikEintrag,
	ChronikTimelineAction,
	ChronikTimelineItem,
	ContentDocument,
	ContentKind,
	Dossier,
	DossierEintrag,
	Ereignis,
	Hinweis,
	Kapitel,
	MosaikBaustein,
	NavigationLink,
	NavigationNode,
	Ort,
	Person,
	PersonGruppe,
	ResolvedDocument,
	Rundgang,
	Seite,
	Site,
	Station,
	Thema,
	ThemenOrt,
	TocEintrag,
	Viertel,
	ViertelSteckbrief,
	Zentrum,
	ZentrumSteckbrief,
	Zitat,
} from './types'
