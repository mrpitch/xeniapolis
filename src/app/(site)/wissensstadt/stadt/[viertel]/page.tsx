import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { ViertelDetail } from '@/components/viertel/viertel-detail'
import { contentGraph, findDocument, routeSegments } from '@/lib/content'
import { t } from '@/lib/dictionary'
import { pagefindMeta } from '@/lib/search'
import { documentMetadata } from '@/lib/utils/document-metadata'

export function generateStaticParams() {
	return contentGraph().viertel.map((viertel) => {
		const [slug] = routeSegments('viertel', viertel.url)
		return { viertel: slug }
	})
}

export async function generateMetadata({
	params,
}: PageProps<'/wissensstadt/stadt/[viertel]'>): Promise<Metadata> {
	const { viertel: slug } = await params
	return documentMetadata(findDocument('viertel', slug) ?? notFound(), contentGraph().site.name)
}

export default async function ViertelPage({ params }: PageProps<'/wissensstadt/stadt/[viertel]'>) {
	const { viertel: slug } = await params
	const viertel = findDocument('viertel', slug) ?? notFound()

	return (
		<main data-pagefind-meta={pagefindMeta(t('search.resultType.viertel'))}>
			<ViertelDetail viertel={viertel} />
		</main>
	)
}

export const dynamicParams = false
