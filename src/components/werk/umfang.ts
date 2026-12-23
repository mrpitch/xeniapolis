import type { Teil } from '@/lib/content'
import { pluralForm, t } from '@/lib/dictionary'
import { formatNumber } from '@/lib/utils/format-number'

function formatWoerter(count: number): string {
	return t(`werk.woerter.${pluralForm(count)}`, { n: formatNumber(count) })
}

function countRollen(teile: readonly Teil[]) {
	function count(rolle: Teil['rolle']) {
		return teile.filter((teil) => teil.rolle === rolle).length
	}
	return { prologe: count('prolog'), numbered: count('teil'), anhaenge: count('anhang') }
}

function formatTeile(count: number): string {
	return t(`werk.teile.${pluralForm(count)}`, { n: count })
}

// "Werk · Prolog und 8 Teile". An Anhang is only named in the Stand line.
function formatEyebrow(teile: readonly Teil[]): string {
	const { prologe, numbered } = countRollen(teile)
	return t(prologe > 0 && numbered > 0 ? 'werk.eyebrow.mitProlog' : 'werk.eyebrow', {
		teile: formatTeile(numbered === 0 ? teile.length : numbered),
	})
}

// "Prolog, 8 Teile, Anhang"
function formatAufbau(teile: readonly Teil[]): string {
	const { prologe, numbered, anhaenge } = countRollen(teile)
	return [
		...(prologe > 0 ? [t('werk.prolog')] : []),
		...(numbered > 0 ? [formatTeile(numbered)] : []),
		...(anhaenge > 0 ? [t(`werk.anhang.${pluralForm(anhaenge)}`, { n: anhaenge })] : []),
	].reduce((liste, eintrag) => t('werk.aufzaehlung', { liste, eintrag }))
}

// "Stand: 22. Januar 2025 · 8 Teile · 88.079 Wörter". The length is that of
// every published Teil, the Anhang included.
function formatStand(stand: string, teile: readonly Teil[]): string {
	const woerter = formatWoerter(teile.reduce((sum, { wordCount }) => sum + wordCount, 0))
	if (teile.length === 1) return t('werk.standEinTeil', { stand, woerter })
	return t('werk.stand', { stand, teile: formatAufbau(teile), woerter })
}

export { formatEyebrow, formatStand, formatWoerter }
