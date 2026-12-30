import { t } from '@/lib/dictionary'

import { SCHAUBILDER_FOLDER } from './locations'
import type { Schaubild, SchaubildUebersicht, Werk } from './types'
import { schaubildUebersichtUrl } from './urls'

// One overview for every Werk with a Schaubild (issue #373). No file stands behind it:
// it is there because the Schaubilder are, and is a Draft as long as each of them is one.
// Called with the documents a graph shows, so a release graph has none for a Werk whose
// Schaubilder are all Drafts, and with a locale's Werke for that locale.
export function resolveSchaubildUebersichten(
	werke: readonly Werk[],
	schaubilder: readonly Schaubild[],
): SchaubildUebersicht[] {
	return werke.flatMap((werk) => {
		const ofWerk = schaubilder.filter(({ werkId }) => werkId === werk.id)
		if (ofWerk.length === 0) return []
		return [
			{
				id: `${werk.id}/${SCHAUBILDER_FOLDER}`,
				url: schaubildUebersichtUrl(werk.url),
				title: t('schaubildUebersicht.title', { werk: werk.title }),
				shortTitle: t('schaubildUebersicht.shortTitle'),
				description: t('schaubildUebersicht.description'),
				draft: ofWerk.every(({ draft }) => draft),
				werkId: werk.id,
			},
		]
	})
}
