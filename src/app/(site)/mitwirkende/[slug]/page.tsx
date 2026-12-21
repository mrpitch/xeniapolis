import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { PersonDetail } from '@/components/person/person-detail'
import { contentGraph, findDocument, urlSegments } from '@/lib/content'
import { t } from '@/lib/dictionary'
import { documentMetadata } from '@/lib/utils/document-metadata'

export function generateStaticParams() {
	return contentGraph().personen.map((person) => {
		const [, slug] = urlSegments(person.url)
		return { slug }
	})
}

export async function generateMetadata({
	params,
}: PageProps<'/mitwirkende/[slug]'>): Promise<Metadata> {
	const { slug } = await params
	return documentMetadata(
		findDocument('person', 'mitwirkende', slug) ?? notFound(),
		contentGraph().site.name,
	)
}

export default async function PersonPage({ params }: PageProps<'/mitwirkende/[slug]'>) {
	const { slug } = await params

	return (
		<main data-pagefind-meta={`type:${t('search.resultType.person')}`}>
			<PersonDetail person={findDocument('person', 'mitwirkende', slug) ?? notFound()} />
		</main>
	)
}

export const dynamicParams = false
