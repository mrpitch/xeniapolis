import type { StrangOrShared } from './locations'
import { AREA_IDS, ATELIER_ID, parentId, STRAENGE, strangOfId } from './locations'
import { toLink } from './presentation'
import type {
	Abschnitt,
	Aufsatz,
	Dossier,
	DossierEintrag,
	Ereignis,
	Kapitel,
	MosaikBaustein,
	NavigationLink,
	NavigationNode,
	Person,
	Rundgang,
	Schaubild,
	SchaubildUebersicht,
	Station,
	Teil,
	Thema,
	Viertel,
	Werk,
	Zentrum,
} from './types'

// The Sitemap area's own landing Seite. The page route and its full-page
// layout (SitemapHub) both address it by this ID.
export const SITEMAP_SEITE_ID = 'sitemap'

// Every content type the Sitemap lists besides Seite, with its published
// documents only (issue #60). Seite is the Navigation tree itself (issue
// #34); each other type hangs off the Seite of its own area.
export interface SitemapInput {
	// Built from the published Seiten alone, in or out of development. Only its
	// root may be a Draft, in development when no published Seite can be it.
	readonly tree: NavigationNode
	// Stadt: the Zentrum, then every Viertel in number order.
	readonly zentrum: Zentrum | undefined
	readonly viertel: readonly Viertel[]
	// Bibliothek: every Aufsatz, Dossier and Mosaik-Baustein (issue #190),
	// each Dossier followed by its own Dossier-Einträge (issue #230, number
	// order).
	readonly aufsaetze: readonly Aufsatz[]
	readonly dossiers: readonly Dossier[]
	readonly dossierEintraege: readonly DossierEintrag[]
	readonly mosaikBausteine: readonly MosaikBaustein[]
	// Leitthema: each Kapitel in Kapitel number order, with its own Abschnitte.
	readonly kapitel: readonly Kapitel[]
	readonly abschnitte: readonly Abschnitt[]
	// Themen: the Leitthema and every Themen-Ort.
	readonly themen: readonly Thema[]
	// Rundgänge: each Rundgang, with its own Stationen in Station number order.
	readonly rundgaenge: readonly Rundgang[]
	readonly stationen: readonly Station[]
	// Chronik: every Ereignis (issue #190).
	readonly ereignisse: readonly Ereignis[]
	// Mitwirkende: every Person.
	readonly personen: readonly Person[]
	// Atelier: each Werk in its order, with its own Teile.
	readonly werke: readonly Werk[]
	readonly teile: readonly Teil[]
	// Each Teil's Schaubilder, in the order of its text.
	readonly schaubilder: readonly Schaubild[]
	// The overview of each Werk with Schaubilder.
	readonly schaubildUebersichten: readonly SchaubildUebersicht[]
}

// Children are built before the node is returned, so a node's list is
// mutable only while listSitemap assembles it.
type MutableNode = { -readonly [K in keyof NavigationNode]: NavigationNode[K] } & {
	children: MutableNode[]
}

function node(document: Parameters<typeof toLink>[0], children: MutableNode[] = []): MutableNode {
	return { ...toLink(document), children }
}

// The Sitemap (glossary: Sitemap): a published-only tree of every content
// type, nested by area (issue #60). The Sitemap page renders it nested, one
// group per Strang (`groupByStrang`);
// sitemap.xml flattens it depth-first with `flattenNavigation`:
//
//   Seite tree (Navigation order), where each area's Seite is followed by —
//   after its own Seite children — its type's documents:
//     Stadt       → Zentrum, then Viertel (number order)
//     Bibliothek  → Aufsätze, then Dossiers (each with its Dossier-Einträge,
//                   number order, issue #230), then Mosaik-Bausteine (issue #190)
//     Leitthema   → Kapitel (number order), each followed by its Abschnitte
//     Themen      → Themen
//     Rundgänge   → Rundgänge, each followed by its Stationen (number order)
//     Chronik     → Ereignisse (issue #190)
//     Mitwirkende → Personen
//     Atelier     → Werke, each followed by its Teile (order files, issue #312),
//                   each Teil by its Schaubilder (issue #359), one without an
//                   Abbildung under the one it lies in (issue #366), then
//                   the overview of the Schaubilder (issue #373)
//
// An area is the folder its type's documents sit in (AREA_IDS, locations.ts).
// With no published Seite at that folder — real content has none for the
// Leitthema — the documents attach to the nearest published ancestor folder's
// Seite, the root at worst.
export function listSitemap(input: SitemapInput): NavigationNode {
	const nodesById = new Map<string, MutableNode>()

	function fromTree({ children, ...link }: NavigationNode): MutableNode {
		const sitemapNode: MutableNode = { ...link, children: children.map(fromTree) }
		nodesById.set(link.id, sitemapNode)
		return sitemapNode
	}

	const root = fromTree(input.tree)

	// Attaches an area's documents to the Seite at the area's folder, or, when
	// none is published there, to the nearest published ancestor folder's.
	function attach(areaId: string, children: MutableNode[]) {
		let current: string | undefined = areaId
		while (current !== undefined) {
			const target = nodesById.get(current)
			if (target) {
				target.children.push(...children)
				return
			}
			current = parentId(current)
		}
		root.children.push(...children)
	}

	attach(AREA_IDS.stadt, [
		...(input.zentrum ? [node(input.zentrum)] : []),
		...input.viertel.map((item) => node(item)),
	])
	attach(AREA_IDS.bibliothek, [
		...input.aufsaetze.map((item) => node(item)),
		...input.dossiers.map((dossier) =>
			node(
				dossier,
				input.dossierEintraege
					.filter((eintrag) => eintrag.dossierId === dossier.id)
					.map((eintrag) => node(eintrag)),
			),
		),
		...input.mosaikBausteine.map((item) => node(item)),
	])
	attach(
		AREA_IDS.leitthema,
		input.kapitel.map((kapitel) =>
			node(
				kapitel,
				input.abschnitte
					.filter((abschnitt) => abschnitt.kapitelId === kapitel.id)
					.map((abschnitt) => node(abschnitt)),
			),
		),
	)
	attach(
		AREA_IDS.themen,
		input.themen.map((item) => node(item)),
	)
	attach(
		AREA_IDS.rundgaenge,
		input.rundgaenge.map((rundgang) =>
			node(
				rundgang,
				input.stationen
					.filter((station) => station.rundgangId === rundgang.id)
					.map((station) => node(station)),
			),
		),
	)
	attach(
		AREA_IDS.chronik,
		input.ereignisse.map((item) => node(item)),
	)
	attach(
		AREA_IDS.mitwirkende,
		input.personen.map((item) => node(item)),
	)
	attach(
		ATELIER_ID,
		input.werke.map((werk) =>
			node(werk, [
				...input.teile
					.filter((teil) => teil.werkId === werk.id)
					.map((teil) =>
						node(
							teil,
							input.schaubilder
								.filter((schaubild) => schaubild.teilId === teil.id)
								.map((schaubild) =>
									node(
										schaubild,
										// Those without an Abbildung, and so without a Teil.
										input.schaubilder
											.filter((item) => item.gruppeId === schaubild.id)
											.map((item) => node(item)),
									),
								),
						),
					),
				...input.schaubildUebersichten
					.filter((uebersicht) => uebersicht.werkId === werk.id)
					.map((uebersicht) => node(uebersicht)),
			]),
		),
	)

	return root
}

// A navigation tree as one list, depth-first and parent before children —
// the order sitemap.xml lists it in.
export function flattenNavigation(root: NavigationNode): readonly NavigationLink[] {
	const { children, ...link } = root
	return [link, ...children.flatMap(flattenNavigation)]
}

// The pages of one Strang, or the shared ones, for the Sitemap page.
export interface SitemapGroup {
	readonly strang: StrangOrShared
	readonly nodes: readonly NavigationNode[]
}

// The Sitemap tree as one group per Strang, then the shared pages; a group
// without a page is left out. The root and the top page of each Strang stand
// before their children instead of above them. The root has to, since the
// pages below it belong to every group.
export function groupByStrang(root: NavigationNode): readonly SitemapGroup[] {
	function unnest({ children, ...link }: NavigationNode): NavigationNode[] {
		return [{ ...link, children: [] }, ...children]
	}
	const [rootNode, ...topNodes] = unnest(root)
	const nodes = [
		rootNode,
		...topNodes.flatMap((item) =>
			STRAENGE.some((strang) => strang === item.id) ? unnest(item) : [item],
		),
	]
	return [...STRAENGE, 'shared' as const]
		.map((strang) => ({ strang, nodes: nodes.filter(({ id }) => strangOfId(id) === strang) }))
		.filter((group) => group.nodes.length > 0)
}
