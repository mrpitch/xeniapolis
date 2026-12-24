import { teilBezeichnung } from '@/components/teil/teil-bezeichnung'
import { ueberschriftTitel } from '@/components/teil/ueberschrift-titel'
import type { ContentGraph } from '@/lib/content'
import { t } from '@/lib/dictionary'

// One row of "Mehr aus dem Viertel" for a district in the text of a Werk.
interface VerweisZeile {
	readonly title: string
	readonly meta: string
	readonly href: string
}

// The districts in the Werke that link to a Viertel (issue #323), each with the
// address of its heading: "A. Viertel der Annäherung", "Information 2015 · Teil II".
function buildVerweisZeilen(graph: ContentGraph, viertelId: string): VerweisZeile[] {
	return graph.getVerweiseByViertel(viertelId).map(({ teil, ueberschrift }) => {
		const werk = graph.getWerk(teil.werkId)
		if (!werk) throw new Error(`buildVerweisZeilen: unknown Werk ID: ${teil.werkId}`)
		const isOnlyTeil = graph.getTeileByWerk(teil.werkId).length === 1
		return {
			title: ueberschriftTitel(ueberschrift.title),
			meta: isOnlyTeil
				? werk.title
				: t('teil.eyebrow.teil', { werk: werk.title, teil: teilBezeichnung(teil) }),
			href: `${teil.url}#${ueberschrift.id}`,
		}
	})
}

export { buildVerweisZeilen, type VerweisZeile }
