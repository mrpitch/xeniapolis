import { t } from '@/lib/dictionary'

// The reading time of a long text, in hours and minutes: 101 → "1 Std. 41 Min.". A
// number stays on the line of its unit.
export function formatReadingTime(totalMinutes: number): string {
	const stunden = Math.floor(totalMinutes / 60)
	const minuten = totalMinutes % 60
	if (stunden === 0) return t('lesezeit.minuten', { minuten })
	if (minuten === 0) return t('lesezeit.stunden', { stunden })
	return t('lesezeit.stundenMinuten', { stunden, minuten })
}
