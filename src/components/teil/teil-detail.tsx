import { cn } from 'cn'
import Link from 'next/link'
import type * as React from 'react'

import { InhaltsseiteLayout } from '@/components/navigation/inhaltsseite-layout'
import { Ortsleiste } from '@/components/navigation/ortsleiste'
import { toBaumTeile } from '@/components/teil/baum-teile'
import { InhaltsLeiste } from '@/components/teil/inhalts-leiste'
import { KlebendeLeiste } from '@/components/teil/klebende-leiste'
import { teilBezeichnung } from '@/components/teil/teil-bezeichnung'
import { teilKurztitel } from '@/components/teil/teil-kurztitel'
import { teilUmfang } from '@/components/teil/teil-umfang'
import { Weiterlesen } from '@/components/teil/weiterlesen'
import { buttonVariants } from '@/components/ui/button'
import { Icon } from '@/components/ui/icons'
import { RichText } from '@/components/ui/rich-text'
import type { NavigationLink, Teil, Werk } from '@/lib/content'
import { contentGraph, WERKGESCHICHTE_ID } from '@/lib/content'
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

// The state of the manuscript, for every state but "vollständig" (ADR-0008).
function zustandNotice(teil: Teil): string | undefined {
	if (teil.zustand === 'luecke') return t('teil.zustand.luecke')
	if (teil.zustand === 'nicht-eingearbeitet') return t('teil.zustand.nichtEingearbeitet')
	return undefined
}

// The Leseseite of a Teil (Figma page 8, section 37129:8266): the whole text on one
// page, with an anchor on every H2 and H3. From 1024px the Inhalts-Leiste stands to
// the left of the text (issue #318), below that a sticky bar opens it on a sheet
// (issue #319).
async function TeilDetail({ teil, locale, ...props }: TeilDetailProps) {
	const graph = contentGraph()
	const werk = graph.getWerk(teil.werkId, locale)
	if (!werk) throw new Error(`TeilDetail: unknown Werk ID: ${teil.werkId}`)
	const Body = await graph.getBody(teil.id, locale)

	function getTeileOf(werkId: string): Teil[] {
		return graph.getTeileByWerk(werkId).map((item) => graph.getTeil(item.id, locale) ?? item)
	}

	const teile = getTeileOf(werk.id)
	const isOnlyTeil = teile.length === 1
	const zustand = zustandNotice(teil)
	const werkgeschichte = werk.vorstufen ? graph.getSeite(WERKGESCHICHTE_ID, locale) : undefined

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
					meta={
						<>
							<p className="w-full font-mono text-xs text-muted-foreground">{teilUmfang(teil)}</p>
							{werkgeschichte && (
								<Link
									href={werkgeschichte.url}
									className={cn(buttonVariants({ variant: 'link', size: 'sm' }), 'px-0')}
								>
									{t('teil.zurWerkgeschichte')}
									<Icon iconName="arrowRight" data-icon="inline-end" />
								</Link>
							)}
							{zustand && <p className="w-full">{zustand}</p>}
						</>
					}
					className="p-0 *:data-[slot=inhaltsseite-content]:*:data-[slot=inhaltsseite-head]:max-w-152 md:px-0 lg:p-0"
				>
					{/* Text is at most 608px wide (the Source Text Rule), a Matrix and a large
					    picture 896px. A jump to a heading stops 24px below the top edge, below
					    1024px 27px below the sticky bar. */}
					<RichText className="wrap-break-word *:max-w-152 *:data-[breite=weit]:max-w-4xl [&_:is(h2,h3)]:scroll-mt-24 lg:[&_:is(h2,h3)]:scroll-mt-6">
						<Body
							components={{
								...bodyImageComponents(teil.id),
								...headingAnchorComponents({
									h2: teil.outline.filter(({ level }) => level === 2),
									h3: teil.outline.filter(({ level }) => level === 3),
								}),
							}}
						/>
					</RichText>
					{neighbours.length > 0 && <Weiterlesen teile={neighbours} className="max-w-152" />}
				</InhaltsseiteLayout>
			</div>
		</div>
	)
}

export { TeilDetail }
