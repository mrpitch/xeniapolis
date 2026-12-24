import type { Teil, Werk } from '@/lib/content'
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

// The length of every published Teil together, the Anhang included.
function formatLaenge(teile: readonly Teil[]): string {
	return formatWoerter(teile.reduce((sum, { wordCount }) => sum + wordCount, 0))
}

// "Stand: 22. Januar 2025 · 8 Teile · 88.079 Wörter", on the page of the Werk.
// With one Teil it leaves the count out.
function formatStand(stand: string, teile: readonly Teil[]): string {
	const woerter = formatLaenge(teile)
	if (teile.length === 1) return t('werk.standEinTeil', { stand, woerter })
	return t('werk.stand', { stand, teile: formatAufbau(teile), woerter })
}

// A Teil in the state "luecke" without a mark in its text has a gap all the same,
// which `gapCount` can't see.
function countUnmarkedLuecken(teile: readonly Teil[]): number {
	return teile.filter(({ zustand, gapCount }) => zustand === 'luecke' && gapCount === 0).length
}

// The same line on the Einstieg (issue #313), as Figma draws it there: it also
// counts a single Teil ("1 Teil") and ends with the gaps, if there are any.
function formatUmfang(
	{ stand, gapCount }: Pick<Werk, 'stand' | 'gapCount'>,
	teile: readonly Teil[],
): string {
	const line = t('werk.stand', { stand, teile: formatAufbau(teile), woerter: formatLaenge(teile) })
	const luecken = gapCount + countUnmarkedLuecken(teile)
	if (luecken === 0) return line
	return t('werk.standMitLuecken', {
		stand: line,
		luecken: t(`werk.luecken.${pluralForm(luecken)}`, { n: luecken }),
	})
}

export { formatEyebrow, formatStand, formatUmfang, formatWoerter }
