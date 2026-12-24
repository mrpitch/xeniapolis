import { t } from '@/lib/dictionary'

// "4.", "4.1", "IV.". At most two digits a step, so that a year is a title.
const ONLY_NUMBER = /^(?:\d{1,2}|[IVX]+)(?:\.\d{1,2})*\.?$/

// A heading as the lists of chapters name it. The manuscripts leave some chapters
// with a number and no title (ADR-0008): the lists say so, the text stays as it is.
function ueberschriftTitel(title: string): string {
	return ONLY_NUMBER.test(title) ? t('teil.ohneTitel', { number: title }) : title
}

export { ueberschriftTitel }
