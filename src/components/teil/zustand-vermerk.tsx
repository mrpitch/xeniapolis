import { Vermerk } from '@/components/teil/vermerk'
import { WerkLink } from '@/components/werk/werk-link'
import type { Teil } from '@/lib/content'
import { t } from '@/lib/dictionary'

interface ZustandVermerkProps {
	teil: Pick<Teil, 'zustand' | 'gapCount'>
	werkUrl: string
}

// The state of the manuscript under the title of the Leseseite, for every state but
// "vollständig" (ADR-0008; Figma 37129:19012). A gap that is marked in the text is
// told there (Figma 37129:17503), so only one without a mark is told here.
function ZustandVermerk({ teil, werkUrl }: ZustandVermerkProps) {
	if (teil.zustand === 'nicht-eingearbeitet') {
		return (
			<Vermerk
				data-pagefind-ignore=""
				kennzeichnung={t('werk.nichtEingearbeitet')}
				action={<WerkLink href={werkUrl}>{t('teil.zumWerk')}</WerkLink>}
			>
				{t('teil.zustand.nichtEingearbeitet')}
			</Vermerk>
		)
	}
	if (teil.zustand === 'luecke' && teil.gapCount === 0) {
		return (
			<Vermerk data-pagefind-ignore="" kennzeichnung={t('teil.vermerk.luecke')}>
				{t('teil.zustand.luecke')}
			</Vermerk>
		)
	}
	return null
}

export { ZustandVermerk }
