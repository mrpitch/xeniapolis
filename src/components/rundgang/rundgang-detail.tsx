import Link from 'next/link'
import type * as React from 'react'

import { PageSection } from '@/components/layout/page-section'
import { Ortsleiste } from '@/components/navigation/ortsleiste'
import { RundgangAktionenStatus } from '@/components/reading-state/rundgang-aktionen-status'
import { RundgangBadgeStatus } from '@/components/reading-state/rundgang-badge-status'
import { RundgangFortschrittHinweisStatus } from '@/components/reading-state/rundgang-fortschritt-hinweis-status'
import { StationenListeStatus } from '@/components/reading-state/stationen-liste-status'
import { WegLeisteStatus } from '@/components/reading-state/weg-leiste-status'
import { BildHero } from '@/components/ui/bild-hero'
import { bildHeroIllustrationSize } from '@/components/ui/bild-hero-illustration-size'
import { Illustration } from '@/components/ui/illustration'
import { Item, ItemContent, ItemDescription, ItemMedia, ItemTitle } from '@/components/ui/item'
import type { Rundgang } from '@/lib/content'
import { contentGraph } from '@/lib/content'
import { t } from '@/lib/dictionary'
import { formatTwoDigits } from '@/lib/utils/format-two-digits'
import { bodyImageComponents } from '@/mdx-components'

interface RundgangDetailProps extends React.ComponentProps<'div'> {
	rundgang: Rundgang
	locale?: string
}

// A Rundgang's own page content (Figma T05, issue #118; Fortschritt,
// "✓ Besucht" and "Rundgang neu beginnen" issue #200): Bild-Hero, "Die
// Route" (the Weg-Leiste's own Rundgang mode), "Stationen im Detail" and
// "Nach dem Rundgang" — shared between its dedicated German route and the
// catch-all route's localized rendering (issue #36). Its Stationen are the
// German document's related list (content-layer.md).
async function RundgangDetail({ rundgang, locale, ...props }: RundgangDetailProps) {
	const graph = contentGraph()
	const Body = await graph.getBody(rundgang.id, locale)
	const stationen = graph.getStationenByRundgang(rundgang.id)
	const [firstStation] = stationen
	// The route's last Station number — Fortschritt's own segment count
	// (fortschritt.tsx), the same total the Bild-Hero's "Begonnen" Badge
	// counts its fraction against.
	const total = firstStation?.lastNumber ?? 0
	const next = graph.getNext(rundgang.id)
	const thema = rundgang.themaId ? graph.getThema(rundgang.themaId) : undefined
	// "Nach dem Rundgang" always names the Bibliothek (issue #189: one of the
	// two links the Rundgang epic left for the Bibliothek epic) — unlike the
	// Viertel's own "Mehr aus dem Viertel", the section never has nothing to
	// show, so it needs no gate (contrast ViertelDetail's own `hasWege`); next
	// and thema join it only when set.
	const bibliothek = graph.getSeite(graph.areaIds.bibliothek)
	if (!bibliothek) throw new Error(`RundgangDetail: unknown Seite ID: ${graph.areaIds.bibliothek}`)

	return (
		<div data-slot="rundgang-detail" {...props}>
			<Ortsleiste
				breadcrumbs={graph.getBreadcrumbs(rundgang.id)}
				previous={graph.getPrevious(rundgang.id)}
				next={next}
			/>
			<BildHero
				eyebrow={t('rundgang.heroEyebrow', {
					number: formatTwoDigits(rundgang.number),
					von: firstStation?.number ?? 0,
					bis: firstStation?.lastNumber ?? 0,
					minuten: rundgang.durationMinutes,
				})}
				badge={<RundgangBadgeStatus total={total} stationen={stationen} />}
				title={rundgang.title}
				zitat={rundgang.leitsatz}
				illustration={
					<Illustration
						id={rundgang.id}
						label={rundgang.title}
						className={bildHeroIllustrationSize}
					/>
				}
				fortschritt={<RundgangFortschrittHinweisStatus total={total} stationen={stationen} />}
				actions={<RundgangAktionenStatus stationen={stationen} firstStation={firstStation} />}
			>
				<Body components={bodyImageComponents(rundgang.id)} />
			</BildHero>

			{/* `id="route"` is the Rundgang-Leiste's own "Route" action's deep-link
			    target (issue #120). */}
			<PageSection id="route" data-slot="route-section">
				<div className="mb-10 flex flex-wrap items-center justify-between gap-3">
					<h2 className="heading-sm text-foreground">{t('rundgang.routeHeading')}</h2>
					{firstStation && (
						<p className="text-sm text-muted-foreground">
							{t('rundgang.routeHinweis', {
								von: firstStation.number,
								bis: firstStation.lastNumber,
							})}
						</p>
					)}
				</div>
				<WegLeisteStatus rundgang={rundgang} stationen={stationen} />
			</PageSection>

			<PageSection data-slot="stationen-section">
				<div className="mb-10 flex flex-wrap items-center justify-between gap-3">
					<h2 className="heading-sm text-foreground">{t('rundgang.stationenHeading')}</h2>
					<p className="text-sm text-muted-foreground">{t('rundgang.stationenHinweis')}</p>
				</div>
				<StationenListeStatus rundgang={rundgang} stationen={stationen} />
			</PageSection>

			<PageSection data-slot="nach-dem-rundgang-section">
				<h2 className="heading-sm mb-10 text-foreground">{t('rundgang.nachDemRundgangHeading')}</h2>
				<div className="flex flex-col gap-3 sm:flex-row">
					{next && (
						<Item render={<Link href={next.url} />} variant="outline" className="flex-1">
							<ItemMedia className="size-11">
								<Illustration id={next.id} label={next.title} />
							</ItemMedia>
							<ItemContent>
								<ItemTitle>{next.title}</ItemTitle>
								<ItemDescription>{t('rundgang.naechsterRundgang')}</ItemDescription>
							</ItemContent>
						</Item>
					)}
					{thema && (
						<Item render={<Link href={thema.url} />} variant="outline" className="flex-1">
							<ItemMedia className="size-11">
								<Illustration id={thema.id} label={thema.title} />
							</ItemMedia>
							<ItemContent>
								<ItemTitle>{thema.title}</ItemTitle>
								<ItemDescription>{t('rundgang.themaVertiefen')}</ItemDescription>
							</ItemContent>
						</Item>
					)}
					{/* Title and description are swapped from next/thema's own convention
					    (their target's own title in ItemTitle, the static role label in
					    ItemDescription) on purpose: Figma's own Karten node (36594:12824)
					    has "Aufsätze & Mosaik-Bausteine" as the title text and "Bibliothek"
					    as the description text, and no illustration override. */}
					<Item render={<Link href={bibliothek.url} />} variant="outline" className="flex-1">
						<ItemContent>
							<ItemTitle>{t('rundgang.bibliothekTitel')}</ItemTitle>
							<ItemDescription>{bibliothek.title}</ItemDescription>
						</ItemContent>
					</Item>
				</div>
			</PageSection>
		</div>
	)
}

export { RundgangDetail }
