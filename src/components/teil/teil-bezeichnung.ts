import type { Teil } from '@/lib/content'
import { t } from '@/lib/dictionary'

// Where a Teil stands in its Werk: its number, or its role for one without a
// number (ADR-0008). Callers leave it out for a Werk's only Teil.
function teilBezeichnung(teil: Teil): string {
	if (teil.number !== undefined) return t('teil.kurztitel.teil', { number: teil.number })
	return t(teil.rolle === 'prolog' ? 'teil.kurztitel.prolog' : 'werk.anhangLabel')
}

export { teilBezeichnung }
