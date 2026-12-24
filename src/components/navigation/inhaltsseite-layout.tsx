import { cn } from 'cn'
import type * as React from 'react'

import { RailHeading } from '@/components/navigation/rail-heading'
import { Lead } from '@/components/ui/lead'
import { MonoLabel } from '@/components/ui/mono-label'

interface InhaltsseiteLayoutProps extends React.ComponentProps<'div'> {
	eyebrow: React.ReactNode
	title: string
	// Figma draws the title of the Leseseite one step smaller than the others.
	titleSize?: 'lg' | 'xl'
	// An Aufsatz sets none (its byline sits in `meta` instead); a Dossier,
	// Mosaik-Baustein and Ereignis set the Italic subtitle (Kartei design
	// system, Layout: "Seitenkopf … an Italic subtitle").
	lead?: React.ReactNode
	// The optional mono meta line (Kartei design system, Layout:
	// "Seitenkopf"), e.g. a Dossier's Badge-plus-Umfang row — fully the
	// caller's own composition, since it differs by content kind.
	meta?: React.ReactNode
	// The left rail's own short label: a sibling-list heading ("Alle
	// Dossiers · 4") or a TOC heading ("Inhalt"), reused as the `<summary>`
	// text when the rail collapses below `lg`. Unset when the page has no
	// left rail at all — an Aufsatz's own "Inhalt" TOC, when its body has no
	// H2 (issue #183) — the same "both together, or neither" rule
	// `rightRail` already follows below.
	leftRailLabel?: React.ReactNode
	leftRail?: React.ReactNode
	// Unset when the page has no "Zum …" rail at all (epic #180's own
	// "omitted sections" rule) — `rightRail` alone decides whether the
	// rail renders, so a caller always sets both together.
	rightRailLabel?: React.ReactNode
	rightRail?: React.ReactNode
	children: React.ReactNode
}

// The Inhaltsseite layout (Figma page 5, template B; epic #180 issue #181):
// one shared layout for the Aufsatz, Dossier, Mosaik-Baustein and Ereignis
// pages — a left rail (navigation: a TOC or a sibling list), the main
// column (Seitenkopf, then the page's own sections) and a right "Zum …"
// rail. From `xl` (1280) the three sit in a row, 240px rails either side of
// the text column — the same width this layout gives the Themen-Weg sidebar
// and Randspalte (ReadingLayout, issues #99, #109), not restated here as an
// arbitrary one-off. At `lg` (1024) the right rail drops below the main
// column (its own aside keeps `lg:col-start-2`, overridden to the third
// column at `xl`, when a left rail reserves the first track; with no left
// rail the content alone fills the first track, so the right rail's own
// `lg:col-start-2` override is dropped too — it already lands there by
// plain grid auto-flow). When `leftRail` or `rightRail` is unset, the grid
// drops that rail's own `240px` track, instead of reserving it for a rail
// that never renders (epic #180's "sections and rails left out when empty
// leave no gap" criterion) — the main column grows into the freed space
// instead. An Aufsatz's own "Inhalt" TOC is the one rail that can be unset
// this way on a published page (issue #183: a body with no H2 heading).
// Below `lg` a set left rail collapses into a `<details>`
// disclosure labelled `leftRailLabel`, since Figma draws only that closed
// bar at 768 and 390, not the full list — `<details>` keeps it reachable
// without a Client Component (the Kartei "flat paper" rule also has no
// shadow to spare for a Sheet overlay here, unlike ReadingLayout's
// Themen-Weg Sheet, which Figma draws as a slide-over instead).
function InhaltsseiteLayout({
	eyebrow,
	title,
	titleSize = 'xl',
	lead,
	meta,
	leftRailLabel,
	leftRail,
	rightRailLabel,
	rightRail,
	children,
	className,
	...props
}: InhaltsseiteLayoutProps) {
	return (
		<div
			data-slot="inhaltsseite-layout"
			className={cn(
				'flex flex-col gap-10 px-5 py-10 md:px-6 lg:grid lg:items-start lg:gap-x-12 lg:gap-y-10 lg:px-12 lg:py-14',
				leftRail
					? rightRail
						? 'lg:grid-cols-[240px_minmax(0,1fr)] xl:grid-cols-[240px_minmax(0,1fr)_240px]'
						: 'lg:grid-cols-[240px_minmax(0,1fr)] xl:grid-cols-[240px_minmax(0,1fr)]'
					: rightRail
						? 'lg:grid-cols-[minmax(0,1fr)] xl:grid-cols-[minmax(0,1fr)_240px]'
						: 'lg:grid-cols-[minmax(0,1fr)] xl:grid-cols-[minmax(0,1fr)]',
				className,
			)}
			{...props}
		>
			{leftRail && (
				<details
					data-slot="inhaltsseite-left-rail-details"
					className="group/rail rounded-lg border border-border lg:hidden"
				>
					<summary className="cursor-pointer list-none rounded-lg px-4 py-3 text-center text-sm font-medium text-foreground group-open/rail:border-b group-open/rail:border-border marker:hidden [&::-webkit-details-marker]:hidden">
						{leftRailLabel}
					</summary>
					<div className="p-4">{leftRail}</div>
				</details>
			)}
			{leftRail && (
				<aside
					data-slot="inhaltsseite-left-rail"
					// Sticky while the text scrolls; max-h + overflow keep a tall rail scrollable.
					// eslint-disable-next-line restrictions/arbitrary-size-classes
					className="hidden min-w-0 lg:sticky lg:top-6 lg:block lg:max-h-[calc(100dvh-3rem)] lg:overflow-y-auto"
				>
					<RailHeading>{leftRailLabel}</RailHeading>
					{leftRail}
				</aside>
			)}
			<div data-slot="inhaltsseite-content" className="flex min-w-0 flex-col gap-10">
				<div data-slot="inhaltsseite-head" className="flex flex-col gap-4">
					<MonoLabel>{eyebrow}</MonoLabel>
					<h1
						className={cn(
							titleSize === 'lg' ? 'heading-lg' : 'heading-xl',
							'wrap-break-word hyphens-auto text-foreground',
						)}
					>
						{title}
					</h1>
					{lead && <Lead>{lead}</Lead>}
					{meta && <div className="flex flex-wrap items-center gap-3">{meta}</div>}
				</div>
				{children}
			</div>
			{rightRail && (
				<aside
					data-slot="inhaltsseite-right-rail"
					// Below xl the rail sits under the text, so it only sticks beside it.
					className={cn(
						// eslint-disable-next-line restrictions/arbitrary-size-classes
						'min-w-0 xl:sticky xl:top-6 xl:max-h-[calc(100dvh-3rem)] xl:overflow-y-auto',
						leftRail ? 'lg:col-start-2 xl:col-start-3' : 'xl:col-start-2',
					)}
				>
					<RailHeading>{rightRailLabel}</RailHeading>
					{rightRail}
				</aside>
			)}
		</div>
	)
}

export { InhaltsseiteLayout }
