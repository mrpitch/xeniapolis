import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { KapitelDetail } from '@/components/kapitel/kapitel-detail'
import { contentGraph, findDocument, placeOf, routeSegments } from '@/lib/content'
import { t } from '@/lib/dictionary'
import { pagefindMeta } from '@/lib/search'
import { documentMetadata } from '@/lib/utils/document-metadata'

export function generateStaticParams() {
	return contentGraph().kapitel.map((kapitel) => {
		const [viertel, kapitelSlug] = routeSegments('kapitel', kapitel.url)
		return { viertel, kapitelSlug }
	})
}

export async function generateMetadata({
	params,
}: PageProps<'/wissensstadt/stadt/[viertel]/[kapitelSlug]'>): Promise<Metadata> {
	const { viertel, kapitelSlug } = await params
	return documentMetadata(
		findDocument('kapitel', viertel, kapitelSlug) ?? notFound(),
		contentGraph().site.name,
	)
}

export default async function KapitelPage({
	params,
}: PageProps<'/wissensstadt/stadt/[viertel]/[kapitelSlug]'>) {
	const { viertel, kapitelSlug } = await params
	const kapitel = findDocument('kapitel', viertel, kapitelSlug) ?? notFound()
	const place = placeOf(contentGraph(), { kind: 'kapitel', document: kapitel })

	return (
		<main data-pagefind-meta={pagefindMeta(t('search.resultType.kapitel'), place)}>
			<KapitelDetail kapitel={kapitel} />
		</main>
	)
}

export const dynamicParams = false
