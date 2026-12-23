import * as React from 'react'

import { ChronikZeitleistenEintrag } from '@/components/chronik/zeitleisten-eintrag'
import { formatWoerter } from '@/components/werk/umfang'
import { WerkLink } from '@/components/werk/werk-link'
import type { Fassung } from '@/lib/content'
import { t } from '@/lib/dictionary'
import { formatDatum } from '@/lib/utils/format-datum'

import { VorstufenSteckbrief } from './vorstufen-steckbrief'

interface FassungEintragProps extends React.ComponentProps<'li'> {
	fassung: Fassung
	// Off for a further Fassung of the same year.
	showJahr?: boolean
	isLast?: boolean
}

function formatMeta({ werk, datum, woerter }: Fassung): string {
	const params = { werk: werk.title, datum: formatDatum(datum) }
	return woerter === undefined
		? t('werkgeschichte.meta', params)
		: t('werkgeschichte.metaMitWoertern', { ...params, woerter: formatWoerter(woerter) })
}

// One Fassung in the timeline of the Werkgeschichte (Figma 37143:27218, issue
// #321). The current one is marked and linked, an earlier one can show its outline.
function FassungEintrag({ fassung, showJahr = true, isLast, ...props }: FassungEintragProps) {
	const titleId = React.useId()
	const { werk, jahr, titel, text, aktuell, gliederung, anchor } = fassung

	return (
		<ChronikZeitleistenEintrag
			data-slot="fassung-eintrag"
			id={anchor}
			variant="werkgeschichte"
			jahr={showJahr ? jahr : undefined}
			typ={aktuell ? t('werkgeschichte.aktuell') : undefined}
			meta={formatMeta(fassung)}
			title={titel}
			titleId={titleId}
			text={text}
			isLast={isLast}
			{...props}
		>
			{aktuell && (
				<WerkLink href={werk.url}>{t('werkgeschichte.zumWerk', { werk: werk.title })}</WerkLink>
			)}
			{gliederung && <VorstufenSteckbrief gliederung={gliederung} describedBy={titleId} />}
		</ChronikZeitleistenEintrag>
	)
}

export { FassungEintrag }
