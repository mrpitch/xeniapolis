import { parentId, strangOfId } from './locations'
import type { Navigation } from './navigation'
import { toLink } from './presentation'
import type { ContentDocument, ContentSet, NavigationLink, ThemenOrt } from './types'

// Breadcrumbs and previous/next for a document of any type (issue #23),
// derived from the published documents alone: nothing here is written down
// per page.
export interface Trail {
	getBreadcrumbs(id: string): readonly NavigationLink[]
	getPrevious(id: string): NavigationLink | undefined
	getNext(id: string): NavigationLink | undefined
	// The Themen-Orte in Ortsleiste order (below), without the Leitthema.
	readonly themenOrte: readonly ThemenOrt[]
}

// The document a breadcrumb trail continues with above this one: where the
// reader reaches it from (ADR-0003). A Kapitel is read inside its Viertel, an
// Abschnitt inside its Kapitel, a Station inside its Rundgang, a
// Dossier-Eintrag inside its Dossier (issue #230), a Schaubild inside its Teil or, without
// an Abbildung, inside the Schaubild it lies in (issue #366); every other type
// continues with its folder, whose own Seite (Stadt, Themen, Rundgänge, …)
// joins the trail if there is a published one.
function logicalParent(entry: ContentDocument): string | undefined {
	switch (entry.kind) {
		case 'kapitel':
			return entry.document.viertelId
		case 'abschnitt':
			return entry.document.kapitelId
		case 'station':
			return entry.document.rundgangId
		case 'dossierEintrag':
			return entry.document.dossierId
		case 'schaubild':
			return entry.document.gruppeId ?? entry.document.teilId
		default:
			return parentId(entry.document.id)
	}
}

// The Themen order for the Ortsleiste (issue #124): the Leitthema (no
// `kapitelId`), then every Themen-Ort by its own branch Kapitel's number —
// not `set.thema`'s own order, which stays the order their files are read in
// (issue #82) for `graph.themen`, the Sitemap and every other caller. No
// wrap-around: `neighbour` below already stops at either end of any sequence.
function ortsleisteThemenOrder(set: ContentSet): ContentSet['thema'] {
	const kapitelNumberById = new Map(set.kapitel.map((kapitel) => [kapitel.id, kapitel.number]))
	function kapitelNumber(kapitelId: string): number {
		const number = kapitelNumberById.get(kapitelId)
		if (number === undefined) throw new Error(`Unknown Kapitel ID in Themen order: ${kapitelId}`)
		return number
	}
	return [...set.thema].sort((a, b) => {
		if (a.kapitelId === undefined) return -1
		if (b.kapitelId === undefined) return 1
		return kapitelNumber(a.kapitelId) - kapitelNumber(b.kapitelId)
	})
}

// `entries` is every published document, one list across the types;
// `getSiblings` and `getFrontPage` are Navigation's own sibling sequence for a
// Seite and front page of a Strang (navigation.ts).
//
// Previous/next walk a sequence per type: Seiten their Navigation siblings
// within their Strang, a front page excluded;
// Viertel their wissensstadt/stadt/meta.json number order; Rundgänge their own
// wissensstadt/rundgaenge/meta.json order (issue #116); Kapitel all Kapitel in number
// order; Abschnitte every Abschnitt in Kapitel number order, crossing from
// the last of one Kapitel to the first of the next; Stationen only their own
// Rundgang's; Themen their own Ortsleiste order (issue #124, above);
// Mosaik-Bausteine their own resolved order, i.e. `number` order (issue
// #185) — the Ortsleiste's "← Gesellschaft"/"Lernen →" buttons on a
// Mosaik-Baustein page walk this. Aufsätze walk `set.aufsatz`'s own order,
// the natural, alphabetical-by-path order `loadDocuments` reads them in —
// an Aufsatz carries no `number` of its own to sort by (issue #183's own
// "← Vorheriger Aufsatz"/"Nächster Aufsatz →" buttons walk this). Dossiers
// walk their resolved `number` order (wissensstadt/bibliothek/dossiers/meta.json, issue
// #184) — the Ortsleiste's "Xenia in Telepolis ’95 →" button on a Dossier
// page walks this. Dossier-Einträge only their own Dossier's, the same split
// Stationen make for their own Rundgang (issue #230). Teile only their own
// Werk's (issue #312), from Prolog to Anhang; a Teil that isn't worked in
// stands outside the sequence and has neither neighbour. The Zentrum and every
// other type have none: a one-document "sequence" never has a previous or a
// next.
export function buildTrail(
	set: ContentSet,
	entries: readonly ContentDocument[],
	{ getSiblings, getFrontPage }: Pick<Navigation, 'getSiblings' | 'getFrontPage'>,
): Trail {
	const byId = new Map(entries.map((entry) => [entry.document.id, entry]))

	const sequenceById = new Map<string, readonly NavigationLink[]>()
	function addSequence(documents: readonly { readonly id: string }[], links: NavigationLink[]) {
		for (const { id } of documents) sequenceById.set(id, links)
	}

	addSequence(
		set.viertel,
		set.viertel.map((viertel) => ({ ...toLink(viertel), number: viertel.number })),
	)
	addSequence(set.kapitel, set.kapitel.map(toLink))
	addSequence(set.abschnitt, set.abschnitt.map(toLink))
	for (const rundgang of set.rundgang) {
		const stationen = set.station.filter((station) => station.rundgangId === rundgang.id)
		addSequence(stationen, stationen.map(toLink))
	}
	addSequence(set.rundgang, set.rundgang.map(toLink))
	const themenOrder = ortsleisteThemenOrder(set)
	addSequence(themenOrder, themenOrder.map(toLink))
	addSequence(set.mosaikBaustein, set.mosaikBaustein.map(toLink))
	addSequence(set.aufsatz, set.aufsatz.map(toLink))
	addSequence(set.dossier, set.dossier.map(toLink))
	for (const dossier of set.dossier) {
		const eintraege = set.dossierEintrag.filter((eintrag) => eintrag.dossierId === dossier.id)
		addSequence(eintraege, eintraege.map(toLink))
	}

	for (const werk of set.werk) {
		const teile = set.teil.filter(
			(teil) => teil.werkId === werk.id && teil.zustand !== 'nicht-eingearbeitet',
		)
		addSequence(teile, teile.map(toLink))
	}

	function sequenceFor(id: string): readonly NavigationLink[] | undefined {
		return byId.get(id)?.kind === 'seite' ? getSiblings(id) : sequenceById.get(id)
	}

	// Walks up through hidden or folder-only ancestors (a Draft Seite, the
	// wissensstadt/bibliothek/aufsaetze folder) to the next published document, and ends at
	// the front page, which every trail starts with.
	function trailFor(id: string | undefined, frontPage: NavigationLink): NavigationLink[] {
		if (id === undefined || id === frontPage.id) return [frontPage]
		const entry = byId.get(id)
		const above = trailFor(entry ? logicalParent(entry) : parentId(id), frontPage)
		return entry ? [...above, toLink(entry.document)] : above
	}

	function neighbour(id: string, step: -1 | 1): NavigationLink | undefined {
		const sequence = sequenceFor(id)
		const index = sequence?.findIndex((link) => link.id === id) ?? -1
		return index === -1 ? undefined : sequence?.[index + step]
	}

	return {
		getBreadcrumbs(id) {
			return byId.has(id) ? trailFor(id, getFrontPage(strangOfId(id))) : []
		},
		getPrevious(id) {
			return neighbour(id, -1)
		},
		getNext(id) {
			return neighbour(id, 1)
		},
		themenOrte: themenOrder.filter((thema): thema is ThemenOrt => thema.kapitelId !== undefined),
	}
}
