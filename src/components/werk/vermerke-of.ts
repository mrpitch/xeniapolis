import type { Teil } from '@/lib/content'
import { t } from '@/lib/dictionary'

// The lines under the title of a Teil on the page of its Werk (issue #314): that
// it is not worked in, its own Vermerk, and a gap before its first chapter, which no
// chapter can carry. A Teil in the state "Lücke" with none of these and no mark at
// a chapter still says that text is missing.
function vermerkeOf({ zustand, vermerk, outline, hasOpeningGap }: Teil): string[] {
	const vermerke = [
		zustand === 'nicht-eingearbeitet' ? t('werk.nichtEingearbeitet') : undefined,
		vermerk,
		hasOpeningGap && vermerk !== t('werk.luecke') ? t('werk.luecke') : undefined,
	].filter((line) => line !== undefined)
	const isUnmarkedGap =
		zustand === 'luecke' && vermerke.length === 0 && !outline.some(({ hasGap }) => hasGap)
	return isUnmarkedGap ? [t('werk.luecke')] : vermerke
}

export { vermerkeOf }
