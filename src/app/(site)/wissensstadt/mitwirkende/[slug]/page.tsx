import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { PersonDetail } from '@/components/person/person-detail'
import { contentGraph, findDocument, routeSegments } from '@/lib/content'
import { t } from '@/lib/dictionary'
import { documentMetadata } from '@/lib/utils/document-metadata'

export function generateStaticParams() {
	return contentGraph().personen.map((person) => {
		const [slug] = routeSegments('person', person.url)
		return { slug }
	})
}

export async function generateMetadata({
	params,
}: PageProps<'/wissensstadt/mitwirkende/[slug]'>): Promise<Metadata> {
	const { slug } = await params
	return documentMetadata(findDocument('person', slug) ?? notFound(), contentGraph().site.name)
}

export default async function PersonPage({
	params,
}: PageProps<'/wissensstadt/mitwirkende/[slug]'>) {
	const { slug } = await params

	return (
		<main data-pagefind-meta={`type:${t('search.resultType.person')}`}>
			<PersonDetail person={findDocument('person', slug) ?? notFound()} />
		</main>
	)
}

export const dynamicParams = false
