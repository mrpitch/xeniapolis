import type { MDXComponents } from 'mdx/types'
import type * as React from 'react'

import { InhaltsseiteLayout } from '@/components/navigation/inhaltsseite-layout'
import { Ortsleiste } from '@/components/navigation/ortsleiste'
import { RailCard } from '@/components/navigation/rail-card'
import { Illustration } from '@/components/ui/illustration'
import { Item, ItemTitle } from '@/components/ui/item'
import { Lead } from '@/components/ui/lead'
import { RichText } from '@/components/ui/rich-text'
import type { Aufsatz, TocEintrag } from '@/lib/content'
import { contentGraph, shortTitleOrTitle } from '@/lib/content'
import { t } from '@/lib/dictionary'
import { displayUrl } from '@/lib/utils/display-url'
import { formatTwoDigits } from '@/lib/utils/format-two-digits'
import { bodyImageComponents } from '@/mdx-components'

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

// Assigns each rendered H2 the matching `toc` entry's own `id`, by render
// order alone: toc.ts's extractToc already walked this same body, top to
// bottom, to build `toc`, so the Nth H2 MDX renders is always the Nth
// heading extractToc found — matching by position avoids re-deriving a
// slug from the rendered heading's own children, which inline markdown
// emphasis in a heading would otherwise have to match exactly. A local `h2`
// override, mdx-components.tsx's own documented way for a page to extend
// the globally registered set, merged with bodyImageComponents below.
function headingComponents(toc: readonly TocEintrag[]): MDXComponents {
	let index = 0
	function h2WithId(props: React.ComponentProps<'h2'>) {
		const entry = toc[index]
		index += 1
		// The heading's text is `props.children`, not a literal child of this
		// JSX element; jsx-a11y can't see past the spread.
		// eslint-disable-next-line jsx-a11y/heading-has-content
		return <h2 id={entry?.id} {...props} />
	}
	return { h2: h2WithId }
}

// The Aufsatz page (Figma template B, Inhaltsseite; epic #180 issue #183):
// InhaltsseiteLayout filled with an Aufsatz's own Seitenkopf (eyebrow, title,
// its author byline in `meta` instead of the Lead subtitle —
// InhaltsseiteLayout's own comment on this), body, a left "Inhalt" rail of
// jump links to the body's H2 headings (left out entirely without one,
// InhaltsseiteLayout's "both together, or neither" rule) and a right "Zum
// Aufsatz" rail: the Viertel it belongs to (always — `viertelId` is
// required, unlike the other two cards), its English version and its
// original address, the latter two only when set. Shared between its
// dedicated German route (src/app/(site)/wissensstadt/bibliothek/[slug]/page.tsx) and the
// catch-all route's prefixed, localized rendering (issue #36), the same
// split the Dossier and Mosaik-Baustein pages make.
async function AufsatzDetail({ aufsatz, locale, ...props }: AufsatzDetailProps) {
	const graph = contentGraph()
	const Body = await graph.getBody(aufsatz.id, locale)

	const viertel = graph.getViertel(aufsatz.viertelId)
	if (!viertel) {
		throw new Error(`AufsatzDetail: unknown Viertel ID: ${aufsatz.viertelId}`)
	}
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
		number: formatTwoDigits(viertel.number),
		title: viertel.title,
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
						<RailCard
							href={viertel.url}
							// Every other Illustration caller sets its own size-* class
							// (illustration.tsx's own SVG has no intrinsic one); without
							// it, the SVG renders at 0×0.
							media={
								<Illustration id={viertel.id} label={viertel.title} className="size-10 shrink-0" />
							}
							title={t('aufsatz.rightRail.viertelTitle', {
								number: formatTwoDigits(viertel.number),
								title: viertel.title,
							})}
							description={t('aufsatz.rightRail.viertelDescription')}
						/>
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
				<RichText>
					<Body
						components={{ ...bodyImageComponents(aufsatz.id), ...headingComponents(aufsatz.toc) }}
					/>
				</RichText>
			</InhaltsseiteLayout>
		</div>
	)
}

export { AufsatzDetail }
