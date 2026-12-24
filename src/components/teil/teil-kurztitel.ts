import { teilBezeichnung } from '@/components/teil/teil-bezeichnung'
import type { Teil } from '@/lib/content'
import { shortTitleOrTitle } from '@/lib/content'

// What a Teil is called where a neighbour or a breadcrumb names it: its number, if
// it has one, because the titles are too long for the Ortsleiste.
function teilKurztitel(teil: Teil): string {
	return teil.rolle === 'anhang' ? shortTitleOrTitle(teil) : teilBezeichnung(teil)
}

export { teilKurztitel }
