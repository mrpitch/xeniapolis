import type { Teil } from '@/lib/content'
import { shortTitleOrTitle } from '@/lib/content'
import { t } from '@/lib/dictionary'

// What a Teil is called where a neighbour or a breadcrumb names it: its number, if
// it has one, because the titles are too long for the Ortsleiste.
function teilKurztitel(teil: Teil): string {
	if (teil.number !== undefined) return t('teil.kurztitel.teil', { number: teil.number })
	return teil.rolle === 'prolog' ? t('teil.kurztitel.prolog') : shortTitleOrTitle(teil)
}

export { teilKurztitel }
