import type * as React from 'react'

import { InhaltsseiteLayout } from '@/components/navigation/inhaltsseite-layout'
import { Ortsleiste } from '@/components/navigation/ortsleiste'
import { toBaumTeile } from '@/components/teil/baum-teile'
import { FussnotenListe } from '@/components/teil/fussnoten-liste'
import { InhaltsLeiste } from '@/components/teil/inhalts-leiste'
import { KlebendeLeiste } from '@/components/teil/klebende-leiste'
import { linkSchaubilder } from '@/components/teil/link-schaubilder'
import { numberedBody } from '@/components/teil/numbered-body'
import { StandVermerk } from '@/components/teil/stand-vermerk'
import { teilBezeichnung } from '@/components/teil/teil-bezeichnung'
import { teilKurztitel } from '@/components/teil/teil-kurztitel'
import { Weiterlesen } from '@/components/teil/weiterlesen'
import { ZustandVermerk } from '@/components/teil/zustand-vermerk'
import { RichText } from '@/components/ui/rich-text'
import type { NavigationLink, Teil, Werk } from '@/lib/content'
import { contentGraph } from '@/lib/content'
import { t } from '@/lib/dictionary'
import { bodyImageComponents, headingAnchorComponents } from '@/mdx-components'

interface TeilDetailProps extends React.ComponentProps<'div'> {
	teil: Teil
	locale?: string
}

function eyebrow(teil: Teil, werk: Werk, isOnlyTeil: boolean): string {
	if (isOnlyTeil) return t('teil.eyebrow.einzigerTeil')
	return t('teil.eyebrow.teil', { werk: werk.title, teil: teilBezeichnung(teil) })
}

// The Leseseite of a Teil (Figma page 8, section 37129:8266): the whole text on one
// page, with an anchor on every H2 and H3. From 1024px the Inhalts-Leiste stands to
// the left of the text (issue #318), below that a sticky bar opens it on a sheet
// (issue #319).
async function TeilDetail({ teil, locale, ...props }: TeilDetailProps) {
	const graph = contentGraph()
	const werk = graph.getWerk(teil.werkId, locale)
	if (!werk) throw new Error(`TeilDetail: unknown Werk ID: ${teil.werkId}`)
	const renderBody = await graph.getBody(teil.id, locale)
	const schaubilder = graph
		.getSchaubilderByTeil(teil.id)
		.map((item) => graph.getSchaubild(item.id, locale) ?? item)
	const text = renderBody({
		components: {
			...bodyImageComponents(teil.id),
			...headingAnchorComponents({
				h2: teil.outline.filter(({ level }) => level === 2),
				h3: teil.outline.filter(({ level }) => level === 3),
			}),
		},
	})
	const { body, fussnoten } = numberedBody(linkSchaubilder(text, schaubilder))

	function getTeileOf(werkId: string): Teil[] {
		return graph.getTeileByWerk(werkId).map((item) => graph.getTeil(item.id, locale) ?? item)
	}

	const teile = getTeileOf(werk.id)
	const isOnlyTeil = teile.length === 1
	// A single Fassung is the text on this page, so there is nothing more to tell.
	const werkgeschichteUrl =
		graph.getFassungenByWerk(werk.id).length > 1
			? graph.getWerkgeschichteUrl(werk.id, locale)
			: undefined

	// The Ortsleiste names a Teil by its number or its role, a single one "Lesen".
	const kurztitelById = new Map(
		teile.map((item) => [
			item.id,
			isOnlyTeil ? t('teil.kurztitel.einzigerTeil') : teilKurztitel(item),
		]),
	)
	function withKurztitel(link: NavigationLink): NavigationLink {
		return { ...link, title: kurztitelById.get(link.id) ?? link.title }
	}
	const previous = graph.getPrevious(teil.id)
	const next = graph.getNext(teil.id)
	const neighbours = teile.filter(({ id }) => id === previous?.id || id === next?.id)

	const inhalt = {
		werke: graph.werke.map((item) => ({
			id: item.id,
			title: (graph.getWerk(item.id, locale) ?? item).title,
			lesenUrl: getTeileOf(item.id)[0]?.url ?? item.url,
		})),
		werk: {
			id: werk.id,
			title: werk.title,
			url: werk.url,
			// The index has the German title in every locale (pagefindOrigin).
			indexTitle: graph.getWerk(werk.id)?.title ?? werk.title,
		},
		teile: toBaumTeile(teile, teil.id),
		currentTeilId: teil.id,
	}

	return (
		<div data-slot="teil-detail" {...props}>
			<Ortsleiste
				breadcrumbs={graph.getBreadcrumbs(teil.id).map(withKurztitel)}
				showFrontPage
				previous={previous && withKurztitel(previous)}
				next={next && withKurztitel(next)}
			/>
			<KlebendeLeiste
				key={teil.id}
				{...inhalt}
				previousTeilId={previous?.id}
				nextTeilId={next?.id}
				className="lg:hidden"
			/>
			{/* Figma draws the column 240px wide at 1024 and 268px at 1440. At xl the page
			    pads its sides like the Ortsleiste, so a Matrix gets its 896px. */}
			<div className="px-5 py-10 md:px-6 lg:grid lg:grid-cols-[240px_minmax(0,1fr)] lg:items-start lg:gap-x-12 lg:px-12 lg:py-12 xl:grid-cols-[268px_minmax(0,1fr)] xl:gap-x-14 xl:px-6">
				<InhaltsLeiste key={teil.id} {...inhalt} className="hidden lg:flex" />
				<InhaltsseiteLayout
					eyebrow={eyebrow(teil, werk, isOnlyTeil)}
					title={teil.title}
					titleSize="lg"
					meta={
						<div className="flex w-full flex-col gap-6">
							<ZustandVermerk teil={teil} werkUrl={werk.url} />
							<StandVermerk
								stand={teil.stand ?? werk.stand}
								wordCount={teil.wordCount}
								readingTimeMinutes={teil.readingTimeMinutes}
								werkgeschichteUrl={werkgeschichteUrl}
							/>
						</div>
					}
					className="p-0 *:data-[slot=inhaltsseite-content]:*:data-[slot=inhaltsseite-head]:max-w-152 *:data-[slot=inhaltsseite-content]:*:data-[slot=inhaltsseite-head]:gap-6 md:px-0 lg:p-0 xl:*:data-[slot=inhaltsseite-content]:*:data-[slot=inhaltsseite-head]:max-w-190"
				>
					{/* Text is at most 608px wide, from `xl` 760px (the Source Text Rule), a Matrix and a large
					    picture 896px. Below `xl` it stays at 608px, so that the text does not wrap anew
					    and lose the reader's place when the column appears at `lg`. A jump to a heading or a footnote stops 24px below the top edge, below
					    1024px 27px below the sticky bar. A heading that opens the text has no space
					    of its own, so it stands 40px below the head; an H2 after an Übersicht
					    stands 40px below it too. */}
					<RichText className="gap-4 wrap-break-word *:max-w-152 *:first:mt-0 *:data-[breite=weit]:max-w-4xl xl:*:max-w-190 [&_::target-text]:bg-secondary [&_::target-text]:text-secondary-foreground [&_:is(h2,h3,sup)]:scroll-mt-24 lg:[&_:is(h2,h3,sup)]:scroll-mt-6 [&_h2]:mt-8 [&_h3]:mt-4 [&_h4]:mt-2 [&_h4]:font-sans [&_h4]:text-base [&_h4]:font-medium [&>[data-slot=uebersicht]+h2]:mt-6">
						{body}
					</RichText>
					{fussnoten.length > 0 && (
						<FussnotenListe
							fussnoten={fussnoten}
							className="max-w-152 xl:max-w-190 [&_li]:scroll-mt-24 lg:[&_li]:scroll-mt-6"
						/>
					)}
					{neighbours.length > 0 && (
						<Weiterlesen teile={neighbours} className="max-w-152 xl:max-w-190" />
					)}
				</InhaltsseiteLayout>
			</div>
		</div>
	)
}

export { TeilDetail }
