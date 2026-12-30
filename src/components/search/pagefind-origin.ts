import { teilBezeichnung } from '@/components/teil/teil-bezeichnung'
import type { ContentGraph } from '@/lib/content'

// Where a page belongs, as the attributes Pagefind indexes (ADR-0006): Strang and
// Werk as filters, which a result carries too, and the Teil as metadata. Each value
// has an attribute of its own, because Pagefind would cut an inline one at a comma.
interface PagefindOrigin {
	'data-pagefind-filter'?: string
	'data-pagefind-meta'?: string
	'data-search-strang'?: string
	'data-search-werk'?: string
	'data-search-teil'?: string
}

type OriginGraph = Pick<
	ContentGraph,
	'getHeader' | 'getSchaubild' | 'getSchaubildUebersicht' | 'getTeil' | 'getTeileByWerk' | 'getWerk'
>

// Empty for a page outside the Stränge. The titles are always the German ones, so a
// Werk is one filter value in every locale.
function pagefindOrigin(graph: OriginGraph, documentId: string | undefined): PagefindOrigin {
	const strang = graph.getHeader(documentId).tagline
	if (documentId === undefined || strang === undefined) return {}

	// A Schaubild belongs to the Teil it stands in (issue #359), one without an Abbildung only to
	// the Werk (issue #366).
	const schaubild = graph.getSchaubild(documentId)
	const teil = graph.getTeil(schaubild?.teilId ?? documentId)
	const uebersicht = graph.getSchaubildUebersicht(documentId)
	const werk = graph.getWerk((teil ?? schaubild ?? uebersicht)?.werkId ?? documentId)
	if (!werk) {
		return { 'data-pagefind-filter': 'strang[data-search-strang]', 'data-search-strang': strang }
	}

	const isOnlyTeil = graph.getTeileByWerk(werk.id).length === 1
	const teilLabel = teil && !isOnlyTeil && teilBezeichnung(teil)
	return {
		'data-pagefind-filter': 'strang[data-search-strang], werk[data-search-werk]',
		'data-search-strang': strang,
		'data-search-werk': werk.title,
		...(teilLabel && {
			'data-pagefind-meta': 'teil[data-search-teil]',
			'data-search-teil': teilLabel,
		}),
	}
}

export { pagefindOrigin }
