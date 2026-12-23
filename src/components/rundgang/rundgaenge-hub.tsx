import { cn } from 'cn'
import type * as React from 'react'

import { bibliothekTypHref } from '@/components/bibliothek/bibliothek-typ'
import { PageSection } from '@/components/layout/page-section'
import { Banner3 } from '@/components/pro-blocks/landing-page/banners/banner-3'
import { Tagline } from '@/components/pro-blocks/landing-page/tagline'
import { RundgaengeLesezeichenStatus } from '@/components/reading-state/rundgaenge-lesezeichen-status'
import {
	resolveOrtTitelByStationId,
	resolveRundgaengeMitStationen,
} from '@/components/reading-state/rundgaenge-mit-stationen'
import { RundgaengeSchritteStatus } from '@/components/reading-state/rundgaenge-schritte-status'
import { RundgangEintragStatus } from '@/components/reading-state/rundgang-eintrag-status'
import { BildHero } from '@/components/ui/bild-hero'
import { fullBleedBackground } from '@/components/ui/full-bleed'
import { Illustration } from '@/components/ui/illustration'
import type { Seite } from '@/lib/content'
import { contentGraph } from '@/lib/content'
import { t } from '@/lib/dictionary'
import { bodyImageComponents } from '@/mdx-components'

interface RundgaengeHubProps extends React.ComponentProps<'div'> {
	seite: Seite
	locale?: string
}

// /wissensstadt/rundgaenge, the Rundgänge-Hub (Figma T07 "Rundgänge-Hub",
// issue #119; reading state issue #201): the Bild-Hero, a "Sie waren zuletzt hier" note
// and "Die Rundgänge des Stadtführers" (one Rundgang-Eintrag per Rundgang,
// each with its own reading state) and "So funktioniert ein Rundgang" — the
// Rundgänge area's landing Seite. The Lesezeichen note and the Rundgänge's
// own reading state (RundgaengeLesezeichenStatus, RundgangEintragStatus,
// RundgaengeSchritteStatus, all in components/reading-state/) render nothing
// until the reader's stored visits are known, after hydration — the
// server-rendered Erstbesuch default is the same markup epic #115 left this
// page at. The Banner "Zu den Dossiers" (Figma Pro Blocks Banner 3,
// 36698:55109, issue #189 — left out by epic #115 since the Dossiers banner
// belongs to the Bibliothek area) opens the Bibliothek's own Dossiers tab,
// `bibliothekTypHref(bibliothek.url, 'dossier')` — the same helper the
// Bibliothek-Liste's own tabs build their address with.
async function RundgaengeHub({ seite, locale, className, ...props }: RundgaengeHubProps) {
	const graph = contentGraph()
	const Body = await graph.getBody(seite.id, locale)
	const { rundgaenge } = graph
	const rundgaengeMitStationen = resolveRundgaengeMitStationen(graph)
	const ortTitelByStationId = resolveOrtTitelByStationId(graph, rundgaengeMitStationen)
	const bibliothek = graph.getSeite(graph.areaIds.bibliothek)
	if (!bibliothek) throw new Error(`RundgaengeHub: unknown Seite ID: ${graph.areaIds.bibliothek}`)

	return (
		<div data-slot="rundgaenge-hub" className={cn(className)} {...props}>
			<BildHero
				eyebrow={t('rundgaengeHub.eyebrow', { n: rundgaenge.length })}
				title={seite.title}
				illustration={
					// `[&>svg]:h-auto [&>svg]:max-w-full`: the same rule BildHero's own
					// media slot applies to a single Illustration (bild-hero.tsx), here
					// on this div instead, so it still reaches these three — nested one
					// level deeper — keeping them proportional instead of flex's default
					// shrink squeezing only their width below 1280 (the Bild-Hero's own
					// `xl` switch), as issue #110 already fixed for the single case.
					<div className="flex items-center [&>svg]:h-auto [&>svg]:max-w-full">
						{rundgaenge.map((rundgang, index) => (
							<Illustration
								key={rundgang.id}
								id={rundgang.id}
								label={rundgang.title}
								className={cn(
									// 200/240px: the Bild-Hero's three overlapping Rundgang
									// illustrations, the middle one larger (Figma Bild-Hero
									// 36584:15357 as used on T07 36893:19972).
									// eslint-disable-next-line restrictions/arbitrary-size-classes
									index === 1 ? 'size-[240px]' : 'size-[200px]',
									index > 0 && '-ml-6',
								)}
							/>
						))}
					</div>
				}
			>
				<Body components={bodyImageComponents(seite.id)} />
			</BildHero>

			<RundgaengeLesezeichenStatus
				rundgaenge={rundgaengeMitStationen}
				ortTitelByStationId={ortTitelByStationId}
			/>

			<PageSection data-slot="rundgaenge-section">
				{/* "Aus dem Original, neu aufbereitet" is its own text node beside the
				    Kopf's Tagline in Figma (T07 36893:19976), not part of the "Pro
				    Blocks / Section Title" instance it sits next to — kept as a
				    second, plain string rather than folded into SectionTitle's own
				    (unused here) description slot. */}
				<div className="mb-10 flex flex-wrap items-center justify-between gap-3">
					<Tagline>{t('rundgaengeHub.heading')}</Tagline>
					<p className="text-sm text-muted-foreground">{t('rundgaengeHub.herkunft')}</p>
				</div>
				<h2 className="sr-only">{t('rundgaengeHub.heading')}</h2>
				<div className="flex flex-col divide-y divide-border">
					{rundgaengeMitStationen.map(({ rundgang, stationen }) => (
						<RundgangEintragStatus
							key={rundgang.id}
							rundgang={rundgang}
							stationen={stationen}
							className="py-10 first:pt-0 last:pb-0"
						/>
					))}
				</div>
			</PageSection>

			<Banner3
				className={fullBleedBackground}
				description={t('rundgaengeHub.dossiersBannerText')}
				action={{
					label: t('rundgaengeHub.dossiersBannerCta'),
					href: bibliothekTypHref(bibliothek.url, 'dossier'),
				}}
			/>

			<RundgaengeSchritteStatus
				className={fullBleedBackground}
				rundgaenge={rundgaengeMitStationen}
			/>
		</div>
	)
}

export { RundgaengeHub }
