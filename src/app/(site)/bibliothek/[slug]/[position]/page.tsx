import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { DossierEintragDetail } from '@/components/dossier-eintrag/dossier-eintrag-detail'
import { contentGraph, findDocument, urlSegments } from '@/lib/content'
import { t } from '@/lib/dictionary'
import { documentMetadata } from '@/lib/utils/document-metadata'

export function generateStaticParams() {
	const graph = contentGraph()
	return graph.dossiers.flatMap((dossier) =>
		graph.getDossierEintraegeByDossier(dossier.id).map((eintrag) => {
			const [, slug, position] = urlSegments(eintrag.url)
			return { slug, position }
		}),
	)
}

// The Dossier-Eintrag at `/bibliothek/{slug}/{position}`, or a 404.
function eintragOf(slug: string, position: string) {
	return findDocument('dossierEintrag', 'bibliothek', slug, position) ?? notFound()
}

export async function generateMetadata({
	params,
}: PageProps<'/bibliothek/[slug]/[position]'>): Promise<Metadata> {
	const { slug, position } = await params
	return documentMetadata(eintragOf(slug, position), contentGraph().site.name)
}

export default async function DossierEintragPage({
	params,
}: PageProps<'/bibliothek/[slug]/[position]'>) {
	const { slug, position } = await params

	return (
		<main data-pagefind-meta={`type:${t('search.resultType.dossierEintrag')}`}>
			<DossierEintragDetail eintrag={eintragOf(slug, position)} />
		</main>
	)
}

export const dynamicParams = false
