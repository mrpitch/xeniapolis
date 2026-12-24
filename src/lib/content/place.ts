import type { ContentGraph } from './graph'
import type { ContentDocument } from './types'

type PlaceGraph = Pick<
	ContentGraph,
	'getViertel' | 'getKapitel' | 'getDossier' | 'getViertelOfKapitel' | 'getWerk'
>

// The title of the Viertel a document belongs to — the place the Suche shows
// beside a result's type. For an Aufsatz without a Viertel it is the title of
// its Werk. A Viertel has none (its own title is the result's
// title already), nor do the documents that sit in no Viertel (Seite, Ereignis,
// Person, Thema, Rundgang, Station, Zentrum, a Dossier without one).
export function placeOf(graph: PlaceGraph, resolved: ContentDocument): string | undefined {
	switch (resolved.kind) {
		case 'aufsatz': {
			const { viertelId, werkId } = resolved.document
			if (viertelId !== undefined) return graph.getViertel(viertelId)?.title
			return werkId === undefined ? undefined : graph.getWerk(werkId)?.title
		}
		case 'mosaikBaustein':
			return graph.getViertel(resolved.document.viertelId)?.title
		case 'kapitel':
			return graph.getViertelOfKapitel(resolved.document).title
		case 'abschnitt': {
			const kapitel = graph.getKapitel(resolved.document.kapitelId)
			return kapitel ? graph.getViertelOfKapitel(kapitel).title : undefined
		}
		case 'dossier':
			return resolved.document.viertelId
				? graph.getViertel(resolved.document.viertelId)?.title
				: undefined
		case 'dossierEintrag': {
			const viertelId = graph.getDossier(resolved.document.dossierId)?.viertelId
			return viertelId ? graph.getViertel(viertelId)?.title : undefined
		}
		default:
			return undefined
	}
}
