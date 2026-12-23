import type { Teil } from '@/lib/content'
import { t } from '@/lib/dictionary'

// The lines under the title of a Teil on the page of its Werk (issue #314): that
// it is not worked in, and its own Vermerk. A Teil in the state "Lücke" with
// neither a Vermerk nor a mark at a chapter still says that text is missing.
function vermerkeOf({ zustand, vermerk, outline }: Teil): string[] {
	const vermerke = [
		zustand === 'nicht-eingearbeitet' ? t('werk.nichtEingearbeitet') : undefined,
		vermerk,
	].filter((line) => line !== undefined)
	const isUnmarkedGap =
		zustand === 'luecke' && vermerke.length === 0 && !outline.some(({ hasGap }) => hasGap)
	return isUnmarkedGap ? [t('werk.luecke')] : vermerke
}

export { vermerkeOf }
