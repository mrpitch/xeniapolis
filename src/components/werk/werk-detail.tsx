import Link from 'next/link'
import type * as React from 'react'

import { InhaltsseiteLayout } from '@/components/navigation/inhaltsseite-layout'
import { Ortsleiste } from '@/components/navigation/ortsleiste'
import { RichText } from '@/components/ui/rich-text'
import type { Werk } from '@/lib/content'
import { contentGraph } from '@/lib/content'
import { t } from '@/lib/dictionary'
import { bodyImageComponents } from '@/mdx-components'

interface WerkDetailProps extends React.ComponentProps<'div'> {
	werk: Werk
	locale?: string
}

// A plain page at the address of a Werk, so links to it work (issue #312): its
// body and its Teile. Issue #314 builds the real one.
async function WerkDetail({ werk, locale, ...props }: WerkDetailProps) {
	const graph = contentGraph()
	const Body = await graph.getBody(werk.id, locale)
	const teile = graph.getTeileByWerk(werk.id).map((teil) => graph.getTeil(teil.id, locale) ?? teil)

	return (
		<div data-slot="werk-detail" {...props}>
			<Ortsleiste breadcrumbs={graph.getBreadcrumbs(werk.id)} />
			<InhaltsseiteLayout eyebrow={t('werk.eyebrow')} title={werk.title}>
				<RichText>
					<Body components={bodyImageComponents(werk.id)} />
				</RichText>
				<ul data-slot="werk-teile" className="flex flex-col gap-3">
					{teile.map((teil) => (
						<li key={teil.id}>
							<Link href={teil.url} className="text-primary underline">
								{teil.number === undefined
									? teil.title
									: t('teil.numberedTitle', { number: teil.number, title: teil.title })}
							</Link>
						</li>
					))}
				</ul>
			</InhaltsseiteLayout>
		</div>
	)
}

export { WerkDetail }
