import { formatWoerter } from '@/components/werk/umfang'
import type { Teil } from '@/lib/content'
import { t } from '@/lib/dictionary'
import { formatReadingTime } from '@/lib/utils/format-reading-time'

// The length of a Teil in words and reading time (Figma Stand-Vermerk 37121:10972),
// after the date of the text if it is known.
function teilUmfang({
	stand,
	wordCount,
	readingTimeMinutes,
}: Pick<Teil, 'stand' | 'wordCount' | 'readingTimeMinutes'>): string {
	const umfang = t('teil.umfang', {
		woerter: formatWoerter(wordCount),
		lesezeit: formatReadingTime(readingTimeMinutes),
	})
	return stand === undefined ? umfang : t('teil.stand', { stand, umfang })
}

export { teilUmfang }
