import { cn } from 'cn'
import type * as React from 'react'

import { ViertelKachel } from '@/components/ui/viertel-kachel'
import type { Viertel, Zentrum } from '@/lib/content'
import { shortTitleOrTitle } from '@/lib/content'
import { t } from '@/lib/dictionary'
import { formatTwoDigits } from '@/lib/utils/format-two-digits'

import { ortIsViertel, stadtplanOrdnung } from './stadtplan-ordnung'

interface StadtplanProps extends React.ComponentProps<'div'> {
	// The 8 Viertel, in `wissensstadt/stadt/meta.json` number order (ADR-0003).
	viertel: readonly Viertel[]
	zentrum: Zentrum | undefined
}

function zentrumKachel(zentrum: Zentrum) {
	return (
		<ViertelKachel
			key={zentrum.id}
			href={zentrum.url}
			nummer={t('zentrum.kachelNummer')}
			pointer={t('stadt.hub.zentrumPointer')}
			title={shortTitleOrTitle(zentrum)}
			illustrationId={zentrum.id}
			illustrationLabel={zentrum.title}
			variant="zentrum"
		/>
	)
}

function viertelKachel(viertel: Viertel) {
	return (
		<ViertelKachel
			key={viertel.id}
			href={viertel.url}
			nummer={t('viertel.kachelNummer', { number: formatTwoDigits(viertel.number) })}
			pointer={
				viertel.hinweis && t('stadt.hub.kachelHinweis', { title: viertel.hinweis.shortTitle })
			}
			title={shortTitleOrTitle(viertel)}
			untertitel={viertel.untertitel}
			illustrationId={viertel.id}
			illustrationLabel={viertel.title}
		/>
	)
}

// The Stadtplan (Figma T08 "Stadtplan" frame, issue #95): the 8 Viertel and
// the Zentrum as Viertel-Kacheln, read in the order the Kartei design system
// draws them — clockwise from Viertel 01, the Zentrum in the middle — which
// is also the order the tiles stack into on mobile ("rows stack at 390"):
// 01 02 03 / 08 Z 04 / 07 06 05. `viertel` is already in its own number
// order (ADR-0003), so this just rearranges it into that reading order; a
// CSS grid of 3 equal columns from `sm` up turns the same, single DOM order
// into the 3×3 map.
function Stadtplan({ viertel, zentrum, className, ...props }: StadtplanProps) {
	const tiles = stadtplanOrdnung(viertel, zentrum)
		.map((ort) => ort && (ortIsViertel(ort) ? viertelKachel(ort) : zentrumKachel(ort)))
		.filter(Boolean)

	return (
		<div
			data-slot="stadtplan"
			className={cn('grid grid-cols-1 gap-px bg-border sm:grid-cols-3', className)}
			{...props}
		>
			{tiles}
		</div>
	)
}

export { Stadtplan }
