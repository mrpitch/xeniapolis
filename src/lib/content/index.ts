// Marks this entry server-only (issue #55): a Client Component that imports it
// fails `next build` with Next's own error, instead of silently bundling the
// content graph's file reads into client JavaScript. Next implements this
// import itself — no package to install (About the architecture).
import 'server-only'

export type { BodyImage } from './body'
export {
	contentAssetUrl,
	extractBodyImages,
	isRelativeImagePath,
	resolveBodyAssetPath,
} from './body'
export type { BodyNode } from './body-tree'
export { isFussnote, listNodes, parseBody, stringProp } from './body-tree'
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
export {
	ATELIER_ID,
	deriveId,
	kindOfPath,
	LANDINGPAGE_ID,
	ROOT_STRANG,
	STRAENGE,
	WERKGESCHICHTE_ID,
} from './locations'
export type { MenuLink, MenuName } from './menu'
export { sortPersonen } from './mitwirkende'
export { placeOf } from './place'
export type { ShortTitled } from './presentation'
export { shortTitleOrTitle } from './presentation'
export { sceneSchema } from './scene'
export { flattenNavigation, SITEMAP_SEITE_ID } from './sitemap'
export type {
	Abschnitt,
	Aufsatz,
	BaseDocument,
	BibliothekEintrag,
	Blickpunkt,
	ChronikEintrag,
	ChronikTimelineAction,
	ChronikTimelineItem,
	ContentDocument,
	ContentKind,
	Dossier,
	DossierEintrag,
	Ereignis,
	Fassung,
	GruppenEintrag,
	Hinweis,
	Kapitel,
	MdxKind,
	MosaikBaustein,
	NavigationLink,
	NavigationNode,
	Ort,
	OutlineEintrag,
	Person,
	PersonGruppe,
	ResolvedDocument,
	Rundgang,
	Scene,
	SceneNode,
	SceneText,
	Schaubild,
	SchaubildLage,
	SchaubildUebersicht,
	SchaubildVerweis,
	Seite,
	SheetBox,
	Site,
	Station,
	StrangText,
	Teil,
	TeilZustand,
	Thema,
	ThemenOrt,
	TocEintrag,
	VerwandtesSchaubild,
	Viertel,
	ViertelSteckbrief,
	ViertelVerweis,
	Werk,
	Zentrum,
	ZentrumSteckbrief,
	Zitat,
} from './types'
