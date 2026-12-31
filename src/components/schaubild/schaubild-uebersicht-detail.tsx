import Link from 'next/link'
import type * as React from 'react'

import { PageSection } from '@/components/layout/page-section'
import { Ortsleiste } from '@/components/navigation/ortsleiste'
import { Zeichnung } from '@/components/schaubild/zeichnung'
import { Item, ItemContent, ItemTitle } from '@/components/ui/item'
import { MonoLabel } from '@/components/ui/mono-label'
import type { Schaubild, SchaubildUebersicht } from '@/lib/content'
import { contentAssetUrl, contentGraph, shortTitleOrTitle } from '@/lib/content'
import { withSmallImages } from '@/lib/schaubild'

import { stillScene } from './still-scene'

interface SchaubildUebersichtDetailProps extends React.ComponentProps<'div'> {
	uebersicht: SchaubildUebersicht
	locale?: string
}

// One Schaubild as a small still picture above its title. The title names the link, so the
// picture is hidden from a screen reader.
function SchaubildKachel({ schaubild }: { schaubild: Schaubild }) {
	const { id, url, title, scene } = schaubild
	return (
		<Item
			data-slot="schaubild-kachel"
			render={<Link href={url} />}
			variant="outline"
			className="h-full flex-col flex-nowrap items-stretch gap-0 overflow-hidden p-0"
		>
			<div data-slot="schaubild-standbild" className="relative aspect-video border-b bg-card">
				<Zeichnung
					scene={withSmallImages(stillScene(scene))}
					imageBase={contentAssetUrl(id)}
					className="absolute inset-0"
				/>
			</div>
			<ItemContent className="px-3 py-2.5">
				<ItemTitle className="line-clamp-none">{title}</ItemTitle>
			</ItemContent>
		</Item>
	)
}

// `/atelier-fuer-innovationen/<werk>/schaubilder` (issue #373): every Schaubild of a Werk in
// the order of its text. The search leaves out the list and the title of the Werk, because
// each Schaubild and the Werk are found by their own pages.
function SchaubildUebersichtDetail({
	uebersicht,
	locale,
	...props
}: SchaubildUebersichtDetailProps) {
	const graph = contentGraph()
	const schaubilder = graph
		.getSchaubilderByWerk(uebersicht.werkId)
		.map((item) => graph.getSchaubild(item.id, locale) ?? item)
	const werk = graph.getWerk(uebersicht.werkId, locale)
	return (
		<div data-slot="schaubild-uebersicht-detail" {...props}>
			<Ortsleiste breadcrumbs={graph.getBreadcrumbs(uebersicht.id)} showFrontPage />
			<PageSection className="flex flex-col gap-10 pt-8 pb-10 md:pt-12 md:pb-24">
				<div className="flex max-w-152 flex-col gap-5">
					<MonoLabel data-pagefind-ignore="">{werk?.title}</MonoLabel>
					<h1 className="heading-lg text-foreground">{shortTitleOrTitle(uebersicht)}</h1>
					<p className="text-lg leading-relaxed text-muted-foreground">{uebersicht.description}</p>
				</div>
				<ul data-pagefind-ignore="" className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
					{schaubilder.map((schaubild) => (
						<li key={schaubild.id}>
							<SchaubildKachel schaubild={schaubild} />
						</li>
					))}
				</ul>
			</PageSection>
		</div>
	)
}

export { SchaubildUebersichtDetail }
