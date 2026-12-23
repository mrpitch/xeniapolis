import { cn } from 'cn'
import type * as React from 'react'

import { PageSection } from '@/components/layout/page-section'
import { SectionTitle } from '@/components/layout/section-title'
import { Ortsleiste } from '@/components/navigation/ortsleiste'
import { MonoLabel } from '@/components/ui/mono-label'
import { RichText } from '@/components/ui/rich-text'
import type { ChronikTimelineAction, ChronikTimelineItem, Seite } from '@/lib/content'
import { contentGraph } from '@/lib/content'
import { t } from '@/lib/dictionary'
import { bodyImageComponents } from '@/mdx-components'

import { ChronikZeitleistenEintrag } from './zeitleisten-eintrag'

interface ChronikDetailProps extends React.ComponentProps<'div'> {
	seite: Seite
	locale?: string
}

// A timeline item's button label (epic #180's Implementation Decisions):
// "Zur Ausstellung" for an Ereignis's own page, "Dossier: {typ}" for the
// Dossier a Chronik-Eintrag's `dossierId` names — the dictionary string, not
// the content layer, decides the wording (ChronikTimelineAction carries only
// which page it opens).
function actionLabel(action: ChronikTimelineAction, typ: string): string {
	return action.kind === 'ereignis'
		? t('chronik.timeline.zurAusstellung')
		: t('chronik.timeline.dossier', { typ })
}

function ChronikTimeline({ items }: { items: readonly ChronikTimelineItem[] }) {
	return (
		<ol className="flex flex-col">
			{items.map((item, index) => {
				const previous = items[index - 1]
				const showJahr = previous === undefined || previous.jahr !== item.jahr
				return (
					<ChronikZeitleistenEintrag
						key={`${item.jahr}-${item.title}`}
						jahr={showJahr ? item.jahr : undefined}
						typ={item.typ}
						meta={item.meta}
						title={item.title}
						text={item.text}
						action={
							item.action && { label: actionLabel(item.action, item.typ), href: item.action.href }
						}
						isLast={index === items.length - 1}
					/>
				)
			})}
		</ol>
	)
}

// `/wissensstadt/chronik`, the Chronik (Figma template C "Chronik", epic #180 issue
// #187): an Ortsleiste, a Seitenkopf (fixed eyebrow, since the epic's own
// "CHRONIK · 1991–1999" is the Figma string, not computed from the actual
// entries), the "Meilensteine" timeline (`graph.chronikTimeline`, issue
// #190) and "Arbeitsschwerpunkte", the Chronik Seite's own body — the
// Chronik area's landing Seite, replacing the plain Seite + MDX body every
// other landing Seite still gets.
async function ChronikDetail({ seite, locale, className, ...props }: ChronikDetailProps) {
	const graph = contentGraph()
	const Body = await graph.getBody(seite.id, locale)

	return (
		<div data-slot="chronik-detail" className={cn(className)} {...props}>
			<Ortsleiste
				breadcrumbs={graph.getBreadcrumbs(seite.id)}
				previous={graph.getPrevious(seite.id)}
				next={graph.getNext(seite.id)}
			/>
			<PageSection className="flex flex-col gap-14">
				<div className="flex flex-col gap-3">
					<MonoLabel>{t('chronik.eyebrow')}</MonoLabel>
					<h1 className="heading-xl text-foreground">{seite.title}</h1>
					{seite.intro && <p className="max-w-2xl text-lg text-muted-foreground">{seite.intro}</p>}
				</div>
				<section data-slot="meilensteine" className="flex flex-col gap-8">
					<SectionTitle tagline={t('chronik.meilensteine')} />
					<ChronikTimeline items={graph.chronikTimeline} />
				</section>
				<section data-slot="arbeitsschwerpunkte" className="flex flex-col gap-6">
					<SectionTitle tagline={t('chronik.arbeitsschwerpunkte')} />
					<RichText>
						<Body components={bodyImageComponents(seite.id)} />
					</RichText>
				</section>
			</PageSection>
		</div>
	)
}

export { ChronikDetail }
