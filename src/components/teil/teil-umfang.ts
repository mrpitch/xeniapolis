import { formatWoerter } from '@/components/werk/umfang'
import type { Teil } from '@/lib/content'
import { t } from '@/lib/dictionary'
import { formatReadingTime } from '@/lib/utils/format-reading-time'

interface TeilUmfang extends Pick<Teil, 'wordCount' | 'readingTimeMinutes'> {
	readonly stand: string
}

// The date of a Teil's text and its length in words and reading time (Figma
// Stand-Vermerk 37121:10972).
function teilUmfang({ stand, wordCount, readingTimeMinutes }: TeilUmfang): string {
	return t('teil.stand', {
		stand,
		woerter: formatWoerter(wordCount),
		lesezeit: formatReadingTime(readingTimeMinutes),
	})
}

export { teilUmfang }
