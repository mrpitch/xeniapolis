import type * as React from 'react'

import { InhaltsseiteLayout } from '@/components/navigation/inhaltsseite-layout'
import { Ortsleiste } from '@/components/navigation/ortsleiste'
import { RichText } from '@/components/ui/rich-text'
import type { Teil, Werk } from '@/lib/content'
import { contentGraph } from '@/lib/content'
import { t } from '@/lib/dictionary'
import { bodyImageComponents, headingAnchorComponents } from '@/mdx-components'

interface TeilDetailProps extends React.ComponentProps<'div'> {
	teil: Teil
	locale?: string
}

function eyebrow(teil: Teil, werk: Werk): string {
	const params = { werk: werk.title, n: teil.readingTimeMinutes }
	if (teil.number !== undefined) {
		return t('teil.eyebrow.teil', { ...params, number: teil.number })
	}
	return t(teil.rolle === 'prolog' ? 'teil.eyebrow.prolog' : 'teil.eyebrow.anhang', params)
}

// The state of the manuscript, for every state but "vollständig" (ADR-0008).
function zustandNotice(teil: Teil): string | undefined {
	if (teil.zustand === 'luecke') return t('teil.zustand.luecke')
	if (teil.zustand === 'nicht-eingearbeitet') return t('teil.zustand.nichtEingearbeitet')
	return undefined
}

// The Leseseite of a Teil (issue #312), still plain: the whole text on one
// page, with an anchor on every H2 and H3.
async function TeilDetail({ teil, locale, ...props }: TeilDetailProps) {
	const graph = contentGraph()
	const werk = graph.getWerk(teil.werkId, locale)
	if (!werk) throw new Error(`TeilDetail: unknown Werk ID: ${teil.werkId}`)
	const Body = await graph.getBody(teil.id, locale)

	return (
		<div data-slot="teil-detail" {...props}>
			<Ortsleiste
				breadcrumbs={graph.getBreadcrumbs(teil.id)}
				previous={graph.getPrevious(teil.id)}
				next={graph.getNext(teil.id)}
			/>
			<InhaltsseiteLayout
				eyebrow={eyebrow(teil, werk)}
				title={teil.title}
				meta={zustandNotice(teil)}
			>
				{/* Text is at most 608px wide (the Source Text Rule), a Matrix and a large
				    picture 896px. */}
				<RichText className="wrap-break-word *:max-w-152 *:data-[breite=weit]:max-w-4xl">
					<Body
						components={{
							...bodyImageComponents(teil.id),
							...headingAnchorComponents({
								h2: teil.outline.filter(({ level }) => level === 2),
								h3: teil.outline.filter(({ level }) => level === 3),
							}),
						}}
					/>
				</RichText>
			</InhaltsseiteLayout>
		</div>
	)
}

export { TeilDetail }
