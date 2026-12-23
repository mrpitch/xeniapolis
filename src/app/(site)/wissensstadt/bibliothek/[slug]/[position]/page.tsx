import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { DossierEintragDetail } from '@/components/dossier-eintrag/dossier-eintrag-detail'
import { contentGraph, findDocument, placeOf, routeSegments } from '@/lib/content'
import { t } from '@/lib/dictionary'
import { pagefindMeta } from '@/lib/search'
import { documentMetadata } from '@/lib/utils/document-metadata'

export function generateStaticParams() {
	const graph = contentGraph()
	return graph.dossiers.flatMap((dossier) =>
		graph.getDossierEintraegeByDossier(dossier.id).map((eintrag) => {
			const [slug, position] = routeSegments('dossierEintrag', eintrag.url)
			return { slug, position }
		}),
	)
}

// The Dossier-Eintrag at `/wissensstadt/bibliothek/{slug}/{position}`, or a 404.
function eintragOf(slug: string, position: string) {
	return findDocument('dossierEintrag', slug, position) ?? notFound()
}

export async function generateMetadata({
	params,
}: PageProps<'/wissensstadt/bibliothek/[slug]/[position]'>): Promise<Metadata> {
	const { slug, position } = await params
	return documentMetadata(eintragOf(slug, position), contentGraph().site.name)
}

export default async function DossierEintragPage({
	params,
}: PageProps<'/wissensstadt/bibliothek/[slug]/[position]'>) {
	const { slug, position } = await params
	const eintrag = eintragOf(slug, position)
	const place = placeOf(contentGraph(), { kind: 'dossierEintrag', document: eintrag })

	return (
		<main data-pagefind-meta={pagefindMeta(t('search.resultType.dossierEintrag'), place)}>
			<DossierEintragDetail eintrag={eintrag} />
		</main>
	)
}

export const dynamicParams = false
