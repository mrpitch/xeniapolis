import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { RundgangDetail } from '@/components/rundgang/rundgang-detail'
import { contentGraph, findDocument, routeSegments } from '@/lib/content'
import { t } from '@/lib/dictionary'
import { documentMetadata } from '@/lib/utils/document-metadata'

export function generateStaticParams() {
	return contentGraph().rundgaenge.map((rundgang) => {
		const [slug] = routeSegments('rundgang', rundgang.url)
		return { rundgang: slug }
	})
}

export async function generateMetadata({
	params,
}: PageProps<'/wissensstadt/rundgaenge/[rundgang]'>): Promise<Metadata> {
	const { rundgang } = await params
	return documentMetadata(
		findDocument('rundgang', rundgang) ?? notFound(),
		contentGraph().site.name,
	)
}

export default async function RundgangPage({
	params,
}: PageProps<'/wissensstadt/rundgaenge/[rundgang]'>) {
	const { rundgang } = await params

	return (
		<main data-pagefind-meta={`type:${t('search.resultType.rundgang')}`}>
			<RundgangDetail rundgang={findDocument('rundgang', rundgang) ?? notFound()} />
		</main>
	)
}

export const dynamicParams = false
