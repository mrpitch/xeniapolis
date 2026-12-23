import type { Teil } from '@/lib/content'
import { t } from '@/lib/dictionary'

// The length of a Teil in words and reading time, over 60 minutes in hours (Figma
// Stand-Vermerk 37121:10972), after the date of the text if it is known.
function teilUmfang({
	stand,
	wordCount,
	readingTimeMinutes,
}: Pick<Teil, 'stand' | 'wordCount' | 'readingTimeMinutes'>): string {
	const words = wordCount.toLocaleString('de-DE')
	const hours = Math.floor(readingTimeMinutes / 60)
	const minutes = readingTimeMinutes % 60

	let umfang = t('teil.umfang.stunden', { words, hours, minutes })
	if (readingTimeMinutes <= 60) {
		umfang = t('teil.umfang.minuten', { words, minutes: readingTimeMinutes })
	} else if (minutes === 0) {
		umfang = t('teil.umfang.volleStunden', { words, hours })
	}
	return stand === undefined ? umfang : t('teil.stand', { stand, umfang })
}

export { teilUmfang }
