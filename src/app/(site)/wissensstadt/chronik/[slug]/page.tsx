import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { EreignisDetail } from '@/components/ereignis/ereignis-detail'
import { contentGraph, findDocument, routeSegments } from '@/lib/content'
import { t } from '@/lib/dictionary'
import { documentMetadata } from '@/lib/utils/document-metadata'

export function generateStaticParams() {
	return contentGraph().ereignisse.map((ereignis) => {
		const [slug] = routeSegments('ereignis', ereignis.url)
		return { slug }
	})
}

export async function generateMetadata({
	params,
}: PageProps<'/wissensstadt/chronik/[slug]'>): Promise<Metadata> {
	const { slug } = await params
	return documentMetadata(findDocument('ereignis', slug) ?? notFound(), contentGraph().site.name)
}

export default async function EreignisPage({ params }: PageProps<'/wissensstadt/chronik/[slug]'>) {
	const { slug } = await params

	return (
		<main data-pagefind-meta={`type:${t('search.resultType.ereignis')}`}>
			<EreignisDetail ereignis={findDocument('ereignis', slug) ?? notFound()} />
		</main>
	)
}

export const dynamicParams = false
