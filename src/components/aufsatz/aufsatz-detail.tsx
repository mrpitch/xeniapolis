import type * as React from 'react'

import { InhaltsseiteLayout } from '@/components/navigation/inhaltsseite-layout'
import { Ortsleiste } from '@/components/navigation/ortsleiste'
import { RailCard } from '@/components/navigation/rail-card'
import { FussnotenListe } from '@/components/teil/fussnoten-liste'
import { fussnotenOf } from '@/components/teil/fussnoten-of'
import { numberMatrizen, numberUebersichten } from '@/components/teil/number-by-position'
import { Illustration } from '@/components/ui/illustration'
import { Item, ItemTitle } from '@/components/ui/item'
import { Lead } from '@/components/ui/lead'
import { RichText } from '@/components/ui/rich-text'
import type { Aufsatz, TocEintrag } from '@/lib/content'
import { contentGraph, shortTitleOrTitle } from '@/lib/content'
import { t } from '@/lib/dictionary'
import { displayUrl } from '@/lib/utils/display-url'
import { formatTwoDigits } from '@/lib/utils/format-two-digits'
import { bodyImageComponents, headingAnchorComponents } from '@/mdx-components'

interface AufsatzDetailProps extends React.ComponentProps<'div'> {
	aufsatz: Aufsatz
	locale?: string
}

// The left "Inhalt" rail (issue #183): a plain jump-link list to the body's
// own H2 headings, in `toc` order — no "currently reading" highlight (Figma
// shades the first entry as if a scroll position had already selected it),
// since that needs a Client Component to track scroll position, beyond
// what "jump links to the text's H2 headings" (epic #180 user story 11)
// asks for.
function InhaltRail({ toc }: { toc: readonly TocEintrag[] }) {
	return (
		<ul className="flex flex-col gap-1">
			{toc.map((entry) => (
				<li key={entry.id}>
					<Item render={<a href={`#${entry.id}`} />} size="xs">
						<ItemTitle>{entry.title}</ItemTitle>
					</Item>
				</li>
			))}
		</ul>
	)
}

// The Aufsatz page (Figma template B, Inhaltsseite; epic #180 issue #183):
// InhaltsseiteLayout filled with an Aufsatz's own Seitenkopf (eyebrow, title,
// its author byline in `meta` instead of the Lead subtitle —
// InhaltsseiteLayout's own comment on this), body, a left "Inhalt" rail of
// jump links to the body's H2 headings (left out entirely without one,
// InhaltsseiteLayout's "both together, or neither" rule) and a right "Zum
// Aufsatz" rail: the Viertel and the Werk it belongs to (at least one
// of them, ADR-0008), its English version and its original address, each only
// when set. The eyebrow names one place: the Viertel, or the Werk without one. Shared between its
// dedicated German route (src/app/(site)/wissensstadt/bibliothek/[slug]/page.tsx) and the
// catch-all route's prefixed, localized rendering (issue #36), the same
// split the Dossier and Mosaik-Baustein pages make.
async function AufsatzDetail({ aufsatz, locale, ...props }: AufsatzDetailProps) {
	const graph = contentGraph()
	const renderBody = await graph.getBody(aufsatz.id, locale)
	// Called, not rendered as an element, as for a Teil, so that both can read
	// what it returns.
	const { body, fussnoten } = fussnotenOf(
		numberUebersichten(
			numberMatrizen(
				renderBody({
					components: {
						...bodyImageComponents(aufsatz.id),
						...headingAnchorComponents({ h2: aufsatz.toc }),
					},
				}),
			),
		),
	)

	const viertel = aufsatz.viertelId ? graph.getViertel(aufsatz.viertelId) : undefined
	const werk = aufsatz.werkId ? graph.getWerk(aufsatz.werkId, locale) : undefined
	const englischeFassung = aufsatz.englischeFassungId
		? graph.getAufsatz(aufsatz.englischeFassungId)
		: undefined

	// One key holds the whole eyebrow phrase, jahr included or not (dictionary.md:
	// "A component never joins two strings with a literal colon or · in its
	// JSX; the key holds the whole phrase and `t` fills the placeholders") —
	// two keys, not one template with an optional segment, since the
	// dictionary has no syntax of its own for an omittable placeholder.
	const eyebrowParams = {
		n: aufsatz.readingTimeMinutes,
		ort: viertel
			? t('aufsatz.eyebrow.viertel', {
					number: formatTwoDigits(viertel.number),
					title: viertel.title,
				})
			: t('aufsatz.eyebrow.werk', { title: werk?.title ?? '' }),
	}
	const eyebrow =
		aufsatz.jahr !== undefined
			? t('aufsatz.eyebrowMitJahr', { ...eyebrowParams, jahr: aufsatz.jahr })
			: t('aufsatz.eyebrowOhneJahr', eyebrowParams)

	return (
		<div data-slot="aufsatz-detail" {...props}>
			<Ortsleiste
				breadcrumbs={graph.getBreadcrumbs(aufsatz.id)}
				previous={graph.getPrevious(aufsatz.id)}
				next={graph.getNext(aufsatz.id)}
			/>
			<InhaltsseiteLayout
				eyebrow={eyebrow}
				title={aufsatz.title}
				meta={aufsatz.autor && <Lead>{aufsatz.autor}</Lead>}
				leftRailLabel={aufsatz.toc.length > 0 ? t('aufsatz.leftRailLabel') : undefined}
				leftRail={aufsatz.toc.length > 0 ? <InhaltRail toc={aufsatz.toc} /> : undefined}
				rightRailLabel={t('aufsatz.rightRailLabel')}
				rightRail={
					<ul className="flex flex-col gap-2">
						{viertel && (
							<RailCard
								href={viertel.url}
								// Every other Illustration caller sets its own size-* class
								// (illustration.tsx's own SVG has no intrinsic one); without
								// it, the SVG renders at 0×0.
								media={
									<Illustration
										id={viertel.id}
										label={viertel.title}
										className="size-10 shrink-0"
									/>
								}
								title={t('aufsatz.rightRail.viertelTitle', {
									number: formatTwoDigits(viertel.number),
									title: viertel.title,
								})}
								description={t('aufsatz.rightRail.viertelDescription')}
							/>
						)}
						{werk && (
							<RailCard
								href={werk.url}
								title={werk.title}
								description={t('aufsatz.rightRail.werkDescription')}
							/>
						)}
						{englischeFassung && (
							<RailCard
								href={englischeFassung.url}
								title={shortTitleOrTitle(englischeFassung)}
								description={t('aufsatz.rightRail.englischeFassung')}
							/>
						)}
						{aufsatz.originalUrl && (
							<RailCard
								href={aufsatz.originalUrl}
								title={t('aufsatz.rightRail.original')}
								description={displayUrl(aufsatz.originalUrl)}
							/>
						)}
					</ul>
				}
			>
				{/* A jump to a footnote stops 24px below the top edge. */}
				<RichText className="wrap-break-word [&_h4]:font-sans [&_h4]:text-base [&_h4]:font-medium [&_sup]:scroll-mt-6">
					{body}
				</RichText>
				{fussnoten.length > 0 && (
					<FussnotenListe fussnoten={fussnoten} className="[&_li]:scroll-mt-6" />
				)}
			</InhaltsseiteLayout>
		</div>
	)
}

export { AufsatzDetail }
