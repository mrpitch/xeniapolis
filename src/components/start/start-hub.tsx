import { cn } from 'cn'
import Link from 'next/link'
import type * as React from 'react'

import { PageSection } from '@/components/layout/page-section'
import { SectionTitle } from '@/components/layout/section-title'
import { HeroSection7 } from '@/components/pro-blocks/landing-page/hero-sections/hero-section-7'
import { TestimonialsSection1 } from '@/components/pro-blocks/landing-page/testimonials-sections/testimonials-section-1'
import {
	resolveOrtTitelByStationId,
	resolveRundgaengeMitStationen,
} from '@/components/reading-state/rundgaenge-mit-stationen'
import { StartHeroFortsetzenStatus } from '@/components/reading-state/start-hero-fortsetzen-status'
import { RundgangKarte } from '@/components/rundgang/rundgang-karte'
import { Stadtplan } from '@/components/stadt/stadtplan'
import { StartBibliothek } from '@/components/start/start-bibliothek'
import { ThemaKarte } from '@/components/thema/thema-karte'
import { buttonVariants } from '@/components/ui/button'
import { fullBleedBackground } from '@/components/ui/full-bleed'
import { Icon } from '@/components/ui/icons'
import { Illustration } from '@/components/ui/illustration'
import type { Seite } from '@/lib/content'
import { contentGraph } from '@/lib/content'
import { t } from '@/lib/dictionary'
import { formatTwoDigits } from '@/lib/utils/format-two-digits'

interface StartHubProps extends React.ComponentProps<'div'> {
	seite: Seite
}

// The Startseite (issues #130, #131, epic #128): the Home / Hero built from
// `tagline`, `heading` and `intro` (Pro Blocks Hero Section 7, Figma T01
// 36579:8663), the Stadtplan section reusing the Stadt epic's own Stadtplan
// and Viertel-Kachel unchanged, the Rundgänge section (one Rundgang-Karte per
// Rundgang in wissensstadt/rundgaenge/meta.json order, Figma 36579:9420), an optional
// testimonial from `zitat` — the same shared Zitat shape the Leitthema's own
// reuses (TestimonialsSection1, issue #124) — the Drei Themen section (issue
// #132) and "Aus der Bibliothek" (issue #192, epic #180's own leftover of
// this epic), in Figma's own section order. All Hero/testimonial fields are
// optional; the page renders only what's set and never the MDX body.
function StartHub({ seite, className, ...props }: StartHubProps) {
	const graph = contentGraph()
	const stadt = graph.getSeite(graph.areaIds.stadt)
	const rundgaenge = graph.getSeite(graph.areaIds.rundgaenge)
	const themen = graph.getSeite(graph.areaIds.themen)
	const bibliothek = graph.getSeite(graph.areaIds.bibliothek)
	const { viertel, zentrum, leitthema } = graph
	// For "Aus der Bibliothek"'s own meta line (start-bibliothek.tsx), which
	// ties each row back to its Viertel's number — the same `viertel` list
	// above, by ID.
	const viertelById = new Map(viertel.map((item) => [item.id, item]))
	const werkById = new Map(graph.werke.map((item) => [item.id, item]))
	// "Als Rundgang ansehen" below goes to Station 0 of the Zentrum's Schauen
	// Rundgang — the same helper and destination the Leitthema page's own hero
	// and the Stadtplan-Hub use (leitthema-detail.tsx, stadtplan-hub.tsx).
	const ersteStation = zentrum && graph.getSchauenStation(zentrum.id)
	// The Hero's "Rundgang starten" opens the first Station of the first
	// Rundgang in wissensstadt/rundgaenge/meta.json, the same one the first Rundgang-Karte
	// starts.
	const [ersterRundgang] = graph.rundgaenge
	const [heroStation] = ersterRundgang ? graph.getStationenByRundgang(ersterRundgang.id) : []
	// "Themen-Weg beginnen" goes to Kapitel 1 (ADR-0003: "Kapitel n = Viertel n").
	const erstesKapitel = graph.kapitel.find((kapitel) => kapitel.number === 1)
	// The eight Viertel illustrations in Kapitel order, for the Leitthema
	// Thema-Karte's own "Weg K1–K8" strip (Figma Content slot 36581:7852).
	const themenWeg = graph.kapitel.map((kapitel) => ({
		kapitel,
		viertel: graph.getViertelOfKapitel(kapitel),
	}))
	// Every Themen-Ort in Ortsleiste order with its branch Kapitel and that
	// Kapitel's own Viertel resolved once, the same shape LeitthemaDetail's
	// own Abzweige section resolves (leitthema-detail.tsx).
	const themenOrte = graph.themenOrte.map((item) => {
		const kapitel = graph.getKapitel(item.kapitelId)
		if (!kapitel) throw new Error(`StartHub: unknown Kapitel ID: ${item.kapitelId}`)
		return { thema: item, kapitel, viertel: graph.getViertelOfKapitel(kapitel) }
	})
	const rundgaengeTagline = t('start.rundgaenge.tagline')
	// Resolved once for the hero's resume button (StartHeroFortsetzenStatus) — a
	// ContentGraph lookup that can't cross into that Client Component.
	const rundgaengeMitStationen = resolveRundgaengeMitStationen(graph)
	const ortTitelByStationId = resolveOrtTitelByStationId(graph, rundgaengeMitStationen)

	return (
		<div data-slot="start-hub" className={cn(className)} {...props}>
			<HeroSection7
				className={cn(fullBleedBackground, 'bg-secondary')}
				tagline={seite.tagline}
				heading={seite.heading ?? seite.title}
				intro={seite.intro}
				actions={
					<StartHeroFortsetzenStatus
						daten={{
							rundgaenge: rundgaengeMitStationen,
							ortTitelByStationId,
							kapitel: graph.kapitel,
							leitthema,
						}}
						stadtplanAction={
							stadt && (
								<Link href={stadt.url} className={buttonVariants({ variant: 'secondary' })}>
									{t('start.hero.stadtplanAction')}
								</Link>
							)
						}
						erstbesuchActions={
							<>
								{heroStation && (
									<Link href={heroStation.url} className={buttonVariants({ variant: 'default' })}>
										{t('start.hero.rundgangAction')}
									</Link>
								)}
								{stadt && (
									<Link href={stadt.url} className={buttonVariants({ variant: 'secondary' })}>
										{t('start.hero.stadtplanAction')}
									</Link>
								)}
							</>
						}
					/>
				}
			/>

			<PageSection data-slot="start-stadtplan-section">
				<div className="mb-10 flex flex-wrap items-end justify-between gap-4">
					<SectionTitle
						tagline={t('start.stadtplan.tagline')}
						title={t('start.stadtplan.heading')}
						description={t('start.stadtplan.description')}
					/>
					{stadt && (
						<Link href={stadt.url} className={buttonVariants({ variant: 'link', size: 'sm' })}>
							{t('start.stadtplan.cta')}
						</Link>
					)}
				</div>
				<nav aria-label={t('stadt.navigation')}>
					<Stadtplan viertel={viertel} zentrum={zentrum} />
				</nav>
			</PageSection>

			<PageSection
				data-slot="start-rundgaenge-section"
				className={cn(fullBleedBackground, 'bg-secondary')}
			>
				<div className="mb-10 flex flex-wrap items-end justify-between gap-4">
					<SectionTitle tagline={rundgaengeTagline} />
					{rundgaenge && (
						<Link href={rundgaenge.url} className={buttonVariants({ variant: 'link', size: 'sm' })}>
							{t('start.rundgaenge.cta')}
						</Link>
					)}
				</div>
				{/* The same tagline doubles as the section's own accessible heading
				    (Figma shows no visible one, "Show Heading: false" — the
				    Rundgänge-Hub's own Tagline does the same, rundgaenge-hub.tsx).
				    Not folded into SectionTitle's own srOnlyTitle (issue #247): that
				    would nest this heading before the CTA link above instead of
				    after it, reordering it for assistive tech. */}
				<h2 className="sr-only">{rundgaengeTagline}</h2>
				<div className="grid grid-cols-1 gap-12 lg:grid-cols-3">
					{graph.rundgaenge.map((rundgang) => (
						<RundgangKarte
							key={rundgang.id}
							rundgang={rundgang}
							stationen={graph.getStationenByRundgang(rundgang.id)}
						/>
					))}
				</div>
			</PageSection>

			{seite.zitat && <TestimonialsSection1 zitat={seite.zitat} />}

			{leitthema && (
				<PageSection data-slot="start-themen-section">
					<div className="flex flex-col gap-10">
						<div className="flex flex-wrap items-end justify-between gap-4">
							<SectionTitle
								tagline={t('start.themen.tagline')}
								title={t('start.themen.heading')}
								description={t('start.themen.description')}
							/>
							{themen && (
								<Link href={themen.url} className={buttonVariants({ variant: 'link', size: 'sm' })}>
									{t('start.themen.cta')}
								</Link>
							)}
						</div>

						<ThemaKarte
							variant="leitthema"
							label={t('thema.leitthemaKarteLabel')}
							illustration={
								<Illustration
									id={leitthema.id}
									label={leitthema.title}
									// 260px: the Leitthema Thema-Karte's own Illustration size
									// (Figma Media slot 36581:7851).
									// eslint-disable-next-line restrictions/arbitrary-size-classes
									className="size-[260px] shrink-0"
								/>
							}
							titel={leitthema.title}
							text={leitthema.description}
							weg={
								<ol
									aria-label={t('thema.weg.tagline')}
									className="flex flex-wrap items-center justify-center gap-2.5 lg:justify-start"
								>
									{themenWeg.map(({ kapitel, viertel: wegViertel }, index) => (
										<li key={kapitel.id} className="flex items-center gap-2.5">
											<span className="flex flex-col items-center gap-1">
												<Illustration
													id={wegViertel.id}
													label={wegViertel.title}
													className="size-8 shrink-0"
												/>
												{/* 11px: the K1–K8 chapter chips' own size, below the Legend
												    Rule's 12px floor for every other DM Mono label
												    (kartei-design-system.md, Typography). */}
												<span className="font-mono text-[11px] text-muted-foreground">
													{t('thema.weg.kapitelBadge', { number: kapitel.number })}
												</span>
											</span>
											{index < themenWeg.length - 1 && (
												<span aria-hidden="true" className="h-px w-4 shrink-0 bg-border" />
											)}
										</li>
									))}
								</ol>
							}
							action={
								<>
									{erstesKapitel && (
										<Link
											href={erstesKapitel.url}
											className={buttonVariants({ variant: 'default' })}
										>
											{t('themenWeg.beginnen')}
											<Icon iconName="arrowRight" data-icon="inline-end" />
										</Link>
									)}
									{ersteStation && (
										<Link
											href={ersteStation.url}
											className={buttonVariants({ variant: 'outline', className: 'bg-card' })}
										>
											{t('thema.leitthemaHeroRundgangAction')}
										</Link>
									)}
								</>
							}
						/>

						{themenOrte.length > 0 && (
							<div className="flex flex-col gap-6 lg:flex-row">
								{themenOrte.map(({ thema: themenOrt, kapitel, viertel: ortViertel }) => (
									<ThemaKarte
										key={themenOrt.id}
										label={t('thema.abzweige.karteLabel', {
											viertelNumber: formatTwoDigits(ortViertel.number),
											kapitelNumber: kapitel.number,
										})}
										illustration={
											<Illustration
												id={themenOrt.id}
												label={themenOrt.title}
												// 140px: the Thema-Karte's own Illustration size (Figma 36581:7874).
												// eslint-disable-next-line restrictions/arbitrary-size-classes
												className="size-[140px] shrink-0"
											/>
										}
										titel={themenOrt.title}
										text={themenOrt.description}
										action={
											<Link
												href={ortViertel.url}
												className={buttonVariants({ variant: 'outline', className: 'bg-card' })}
											>
												{t('thema.heroInsViertelAction', { title: ortViertel.title })}
											</Link>
										}
										className="flex-1"
									/>
								))}
							</div>
						)}
					</div>
				</PageSection>
			)}

			<StartBibliothek
				entries={seite.bibliothek ?? []}
				viertelById={viertelById}
				werkById={werkById}
				bibliothekUrl={bibliothek?.url}
				aufsaetzeCount={graph.aufsaetze.length}
				mosaikBausteineCount={graph.mosaikBausteine.length}
			/>
		</div>
	)
}

export { StartHub }
