import Link from 'next/link'
import type * as React from 'react'

import { PageSection } from '@/components/layout/page-section'
import { SectionTitle } from '@/components/layout/section-title'
import { Ortsleiste } from '@/components/navigation/ortsleiste'
import { VisitRecorder } from '@/components/reading-state/visit-recorder'
import { WegeSection } from '@/components/stadt/wege-section'
import { WeiterImStadtplan } from '@/components/stadt/weiter-im-stadtplan'
import { Badge } from '@/components/ui/badge'
import { BildHero } from '@/components/ui/bild-hero'
import { bildHeroIllustrationSize } from '@/components/ui/bild-hero-illustration-size'
import { buttonVariants } from '@/components/ui/button'
import { Icon } from '@/components/ui/icons'
import { Illustration } from '@/components/ui/illustration'
import type { Viertel } from '@/lib/content'
import { contentGraph } from '@/lib/content'
import { t } from '@/lib/dictionary'
import { formatTwoDigits } from '@/lib/utils/format-two-digits'
import { bodyImageComponents } from '@/mdx-components'

import { buildLesenGangart, buildSchauenGangart } from './gangarten'
import { MehrAusDemViertel } from './mehr-aus-dem-viertel'
import { Steckbrief } from './steckbrief'
import { buildVerweisZeilen } from './verweis-zeilen'

interface ViertelDetailProps extends React.ComponentProps<'div'> {
	viertel: Viertel
	locale?: string
}

// Where "Wege durch dieses Viertel ↓" in the Bild-Hero scrolls to: the Wege
// section below (issue #96's own notes), matched by that section's own `id`.
const WEGE_ANCHOR = 'wege-durch-dieses-viertel'

// A Viertel's own page content (Figma T02, issues #96, #97): Bild-Hero,
// Steckbrief, "Mehr aus dem Viertel" (its Aufsätze, Dossiers and
// Mosaik-Bausteine together, epic #180 issue #185, and the districts in the
// Werke that link to it, issue #323), "Wege durch dieses
// Viertel" and "Weiter im Stadtplan", shared between its dedicated German
// route (src/app/(site)/wissensstadt/stadt/[viertel]/page.tsx) and the catch-all route's
// prefixed, localized rendering (issue #36). Its Kapitel and its three
// related Bibliothek lists are the German document's own (content-layer.md).
async function ViertelDetail({ viertel, locale, ...props }: ViertelDetailProps) {
	const graph = contentGraph()
	const Body = await graph.getBody(viertel.id, locale)
	const kapitel = graph.getKapitelByViertel(viertel.id)
	const { leitthema } = graph
	const previous = graph.getPrevious(viertel.id)
	const next = graph.getNext(viertel.id)
	const schauenGangart = buildSchauenGangart(graph, viertel)
	const lesenGangart = buildLesenGangart(graph, viertel)
	const hasWege = Boolean(schauenGangart || lesenGangart)
	const schauenRundgang = graph.getSchauenRundgang(viertel.id)
	const schauenStationen = schauenRundgang
		? graph.getStationenByRundgang(schauenRundgang.id)
		: undefined

	return (
		<div data-slot="viertel-detail" {...props}>
			<VisitRecorder pageId={viertel.id} />
			<Ortsleiste breadcrumbs={graph.getBreadcrumbs(viertel.id)} previous={previous} next={next} />
			<BildHero
				eyebrow={t('viertel.kachelNummer', { number: formatTwoDigits(viertel.number) })}
				badge={
					kapitel &&
					leitthema && (
						<Badge variant="secondary">{t('viertel.heroBadge', { title: leitthema.title })}</Badge>
					)
				}
				title={viertel.title}
				zitat={viertel.leitsatz}
				illustration={
					<Illustration
						id={viertel.id}
						label={viertel.title}
						className={bildHeroIllustrationSize}
					/>
				}
				actions={
					<>
						{kapitel && (
							<Link href={kapitel.url} className={buttonVariants({ variant: 'default' })}>
								{t('viertel.heroKapitelAction', { number: kapitel.number })}
								<Icon iconName="arrowRight" data-icon="inline-end" />
							</Link>
						)}
						{hasWege && (
							<Link href={`#${WEGE_ANCHOR}`} className={buttonVariants({ variant: 'ghost' })}>
								{t('viertel.heroWegeAction')}
								<Icon iconName="arrowDown" data-icon="inline-end" />
							</Link>
						)}
					</>
				}
			>
				<Body components={bodyImageComponents(viertel.id)} />
			</BildHero>

			<PageSection data-slot="steckbrief-section">
				<SectionTitle
					tagline={t('viertel.steckbriefTagline')}
					srOnlyTitle={t('viertel.steckbriefTagline')}
					className="mb-10"
				/>
				<Steckbrief steckbrief={viertel.steckbrief} />
			</PageSection>

			<MehrAusDemViertel
				aufsaetze={graph.getAufsaetzeByViertel(viertel.id)}
				dossiers={graph.getDossiersByViertel(viertel.id)}
				mosaikBausteine={graph.getMosaikBausteineByViertel(viertel.id)}
				verweise={buildVerweisZeilen(graph, viertel.id)}
			/>

			{hasWege && (
				<WegeSection
					anchor={WEGE_ANCHOR}
					tagline={t('viertel.wegeTagline')}
					viertel={graph.viertel}
					zentrum={graph.zentrum}
					aktuellId={viertel.id}
					schauenGangart={schauenGangart}
					schauenStationen={schauenStationen}
					lesenGangart={lesenGangart}
					kapitel={graph.kapitel}
				/>
			)}

			<WeiterImStadtplan
				viertel={graph.viertel}
				zentrum={graph.zentrum}
				aktuellId={viertel.id}
				title={t('viertel.weiterTitle', { number: formatTwoDigits(viertel.number) })}
				previous={previous}
				next={next}
			/>
		</div>
	)
}

export { ViertelDetail }
