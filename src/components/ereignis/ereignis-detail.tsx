import Link from 'next/link'
import type * as React from 'react'

import { SectionTitle } from '@/components/layout/section-title'
import { InhaltsseiteLayout } from '@/components/navigation/inhaltsseite-layout'
import { Ortsleiste } from '@/components/navigation/ortsleiste'
import { RailCard } from '@/components/navigation/rail-card'
import { Item, ItemTitle } from '@/components/ui/item'
import { Lead } from '@/components/ui/lead'
import { RichText } from '@/components/ui/rich-text'
import { SteckbriefFakt } from '@/components/ui/steckbrief-fakt'
import type { Ereignis, NavigationLink } from '@/lib/content'
import { contentGraph, shortTitleOrTitle } from '@/lib/content'
import type { DictionaryKey } from '@/lib/dictionary'
import { pluralForm, t } from '@/lib/dictionary'
import { displayUrl } from '@/lib/utils/display-url'
import { formatTwoDigits } from '@/lib/utils/format-two-digits'
import { bodyImageComponents } from '@/mdx-components'

interface EreignisDetailProps extends React.ComponentProps<'div'> {
	ereignis: Ereignis
	locale?: string
}

// The pluralized left-rail heading for a known `typ` (issue #186): `typ` is
// its own open Badge label (content-layer.md), so this only covers the one
// value the epic's three Ereignisse actually use ("Ausstellung") — an
// unlisted `typ` falls back to its own text, verbatim, the same way a
// Dossier's Umfang line groups by `typ` without pluralizing it
// (dossier.ts).
const TYP_LABEL_KEYS: Record<string, { one: DictionaryKey; other: DictionaryKey }> = {
	Ausstellung: {
		one: 'ereignis.leftRail.ausstellung.one',
		other: 'ereignis.leftRail.ausstellung.other',
	},
}

function typLabel(typ: string, n: number): string {
	const keys = TYP_LABEL_KEYS[typ]
	return keys ? t(pluralForm(n) === 'one' ? keys.one : keys.other) : typ
}

function toNavigationLink(document: Ereignis): NavigationLink {
	return { id: document.id, url: document.url, title: shortTitleOrTitle(document) }
}

function LeftRail({ siblings, aktuellId }: { siblings: readonly Ereignis[]; aktuellId: string }) {
	return (
		<ul className="flex flex-col gap-1">
			{siblings.map((sibling) => (
				<li key={sibling.id}>
					<Item
						render={<Link href={sibling.url} />}
						variant={sibling.id === aktuellId ? 'muted' : 'default'}
						size="xs"
					>
						<ItemTitle>{shortTitleOrTitle(sibling)}</ItemTitle>
					</Item>
				</li>
			))}
		</ul>
	)
}

// An Ereignis's own page content (Figma template B, Ereignis; issue #186):
// Seitenkopf, "Auf einen Blick" (its set Steckbrief-Fakten), "Zum Thema" (its
// Themen-Ort, when it has one), a left rail of every Ereignis of its own
// `typ` and a right "Zur Ausstellung" rail — shared between its dedicated
// German route (src/app/(site)/wissensstadt/chronik/[slug]/page.tsx) and the catch-all route's
// prefixed, localized rendering (issue #36), the same split the Aufsatz page
// makes.
async function EreignisDetail({ ereignis, locale, ...props }: EreignisDetailProps) {
	const graph = contentGraph()
	const Body = await graph.getBody(ereignis.id, locale)
	// The right rail's "{jahr} in der Chronik" card links to it.
	const chronik = graph.getSeite(graph.areaIds.chronik)

	// "All Ereignisse of its type" (issue #186): every Ereignis sharing this
	// one's `typ`, sorted by `jahr` — the same list the left rail and the
	// Ortsleiste's previous/next walk, so the two always agree. No type names
	// this sequence in trail.ts (unlike a Viertel's or a Thema's own), since
	// it only needs to be derived once, here, for the one page that reads it.
	const siblings = [...graph.ereignisse]
		.filter((candidate) => candidate.typ === ereignis.typ)
		.sort((a, b) => a.jahr - b.jahr)
	const index = siblings.findIndex((candidate) => candidate.id === ereignis.id)
	const previous = index > 0 ? siblings[index - 1] : undefined
	const next = index !== -1 && index < siblings.length - 1 ? siblings[index + 1] : undefined

	const themaOrt = ereignis.themaId ? graph.getThema(ereignis.themaId) : undefined
	const themaKapitel = themaOrt?.kapitelId ? graph.getKapitel(themaOrt.kapitelId) : undefined
	const themaViertel = themaKapitel ? graph.getViertelOfKapitel(themaKapitel) : undefined
	const dossier = graph.getDossierByEreignis(ereignis.id)

	// Only the Steckbrief-Fakten this Ereignis actually sets (issue #186's own
	// "unset Steckbrief fields ... left out"): Zeitraum and Ort always, since
	// the schema requires them; Veranstalter and Anlass only when set.
	const steckbriefFakten: { label: string; wert: string }[] = [
		{ label: t('ereignis.steckbrief.zeitraum'), wert: ereignis.zeitraum },
		{ label: t('ereignis.steckbrief.ort'), wert: ereignis.ort },
		...(ereignis.veranstalter
			? [{ label: t('ereignis.steckbrief.veranstalter'), wert: ereignis.veranstalter }]
			: []),
		...(ereignis.anlass ? [{ label: t('ereignis.steckbrief.anlass'), wert: ereignis.anlass }] : []),
	]

	return (
		<div data-slot="ereignis-detail" {...props}>
			<Ortsleiste
				breadcrumbs={graph.getBreadcrumbs(ereignis.id)}
				previous={previous && toNavigationLink(previous)}
				next={next && toNavigationLink(next)}
			/>
			<InhaltsseiteLayout
				eyebrow={t('ereignis.eyebrow', {
					typ: ereignis.typ,
					zeitraum: ereignis.zeitraum,
					ort: ereignis.ort,
				})}
				title={ereignis.title}
				lead={ereignis.description}
				leftRailLabel={t('ereignis.leftRail.heading', {
					typ: typLabel(ereignis.typ, siblings.length),
					n: siblings.length,
				})}
				leftRail={<LeftRail siblings={siblings} aktuellId={ereignis.id} />}
				rightRailLabel={t('ereignis.rightRail.label')}
				rightRail={
					<ul className="flex flex-col gap-2">
						{themaOrt && (
							<RailCard
								href={themaOrt.url}
								title={shortTitleOrTitle(themaOrt)}
								description={
									themaViertel &&
									t('ereignis.rightRail.thema', {
										number: formatTwoDigits(themaViertel.number),
										title: themaViertel.title,
									})
								}
							/>
						)}
						{chronik && (
							<RailCard
								href={chronik.url}
								title={t('ereignis.rightRail.chronikTitle', { jahr: ereignis.jahr })}
								description={t('ereignis.rightRail.chronikLabel')}
							/>
						)}
						{dossier && (
							<RailCard
								href={dossier.url}
								title={shortTitleOrTitle(dossier)}
								description={t('ereignis.rightRail.dossierLabel')}
							/>
						)}
						{ereignis.originalUrl && (
							<RailCard
								href={ereignis.originalUrl}
								title={t('ereignis.rightRail.original')}
								description={displayUrl(ereignis.originalUrl)}
							/>
						)}
					</ul>
				}
			>
				<section data-slot="auf-einen-blick">
					<SectionTitle tagline={t('ereignis.aufEinenBlick')} className="mb-6" />
					<dl className="grid grid-cols-1 gap-6 sm:grid-cols-2 sm:gap-x-10 sm:gap-y-8">
						{steckbriefFakten.map((fakt) => (
							<SteckbriefFakt key={fakt.label} label={fakt.label} wert={fakt.wert} />
						))}
					</dl>
				</section>
				{themaOrt && (
					<section data-slot="zum-thema">
						<SectionTitle
							tagline={t('ereignis.zumThema', { title: shortTitleOrTitle(themaOrt) })}
							className="mb-6"
						/>
						{themaOrt.leitsatz && <Lead className="mb-5">{themaOrt.leitsatz}</Lead>}
						<RichText>
							<Body components={bodyImageComponents(ereignis.id)} />
						</RichText>
					</section>
				)}
			</InhaltsseiteLayout>
		</div>
	)
}

export { EreignisDetail }
