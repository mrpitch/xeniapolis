import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { ThemaDetail } from '@/components/thema/thema-detail'
import { contentGraph, findDocument, routeSegments } from '@/lib/content'
import { t } from '@/lib/dictionary'
import { documentMetadata } from '@/lib/utils/document-metadata'

export function generateStaticParams() {
	return contentGraph().themen.map((thema) => {
		const [slug] = routeSegments('thema', thema.url)
		return { thema: slug }
	})
}

export async function generateMetadata({
	params,
}: PageProps<'/wissensstadt/themen/[thema]'>): Promise<Metadata> {
	const { thema } = await params
	return documentMetadata(findDocument('thema', thema) ?? notFound(), contentGraph().site.name)
}

export default async function ThemaPage({ params }: PageProps<'/wissensstadt/themen/[thema]'>) {
	const { thema } = await params

	return (
		<main data-pagefind-meta={`type:${t('search.resultType.thema')}`}>
			<ThemaDetail thema={findDocument('thema', thema) ?? notFound()} />
		</main>
	)
}

export const dynamicParams = false
