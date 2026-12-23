// Marks this entry server-only (issue #55): a Client Component that imports it
// fails `next build` with Next's own error, instead of silently bundling the
// content graph's file reads into client JavaScript. Next implements this
// import itself — no package to install (About the architecture).
import 'server-only'

export type { BodyImage } from './body'
export { extractBodyImages, isRelativeImagePath, resolveBodyAssetPath } from './body'
export {
	CONTENT_DIR_META_NAME,
	REAL_CONTENT_DIR,
	rejectContentDirInEnvFile,
	resolveContentDir,
} from './content-dir'
export {
	findDocument,
	resolveInAreaOf,
	routeSegments,
	urlFromSegments,
	urlSegments,
} from './document-route'
export { ContentValidationError } from './errors'
export type { SplitDocument } from './frontmatter'
export { splitDocument } from './frontmatter'
export type {
	ContentGraph,
	ContentGraphOptions,
	LesenGangart,
	SchauenGangart,
	StrangHeader,
	StrangLink,
} from './graph'
export { buildContentGraph, contentGraph } from './graph'
export { FRONTMATTER_SCHEMAS } from './loader'
export type { Strang } from './locations'
export { deriveId, kindOfPath, WERKGESCHICHTE_ID } from './locations'
export type { FlatMenuName, GroupedMenuName, MenuGroupLink, MenuLink, ResolvedMenu } from './menu'
export { sortPersonen } from './mitwirkende'
export { placeOf } from './place'
export type { ShortTitled } from './presentation'
export { shortTitleOrTitle } from './presentation'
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
	Fassung,
	Hinweis,
	Kapitel,
	MosaikBaustein,
	NavigationLink,
	NavigationNode,
	Ort,
	OutlineEintrag,
	Person,
	PersonGruppe,
	ResolvedDocument,
	Rundgang,
	Seite,
	Site,
	Station,
	Teil,
	TeilZustand,
	Thema,
	ThemenOrt,
	TocEintrag,
	Viertel,
	ViertelSteckbrief,
	Werk,
	Zentrum,
	ZentrumSteckbrief,
	Zitat,
} from './types'
