import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { StationDetail } from '@/components/rundgang/station-detail'
import { contentGraph, findDocument, routeSegments } from '@/lib/content'
import { t } from '@/lib/dictionary'
import { documentMetadata } from '@/lib/utils/document-metadata'

export function generateStaticParams() {
	return contentGraph().rundgaenge.flatMap((rundgang) =>
		contentGraph()
			.getStationenByRundgang(rundgang.id)
			.map((station) => {
				const [rundgangSlug, position] = routeSegments('station', station.url)
				return { rundgang: rundgangSlug, position }
			}),
	)
}

export async function generateMetadata({
	params,
}: PageProps<'/wissensstadt/rundgaenge/[rundgang]/[position]'>): Promise<Metadata> {
	const { rundgang, position } = await params
	return documentMetadata(
		findDocument('station', rundgang, position) ?? notFound(),
		contentGraph().site.name,
	)
}

export default async function StationPage({
	params,
}: PageProps<'/wissensstadt/rundgaenge/[rundgang]/[position]'>) {
	const { rundgang, position } = await params

	return (
		<main data-pagefind-meta={`type:${t('search.resultType.station')}`}>
			<StationDetail station={findDocument('station', rundgang, position) ?? notFound()} />
		</main>
	)
}

export const dynamicParams = false
