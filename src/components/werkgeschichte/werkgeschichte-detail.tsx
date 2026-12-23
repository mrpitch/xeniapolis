import type * as React from 'react'

import { PageSection } from '@/components/layout/page-section'
import { Ortsleiste } from '@/components/navigation/ortsleiste'
import { Tagline } from '@/components/pro-blocks/landing-page/tagline'
import { MonoLabel } from '@/components/ui/mono-label'
import { RichText } from '@/components/ui/rich-text'
import type { Seite } from '@/lib/content'
import { contentGraph } from '@/lib/content'
import { t } from '@/lib/dictionary'
import { bodyImageComponents } from '@/mdx-components'

import { FassungEintrag } from './fassung-eintrag'

interface WerkgeschichteDetailProps extends React.ComponentProps<'div'> {
	seite: Seite
	locale?: string
}

// `/atelier-fuer-innovationen/werkgeschichte` (Figma page 8, section "5 ·
// Werkgeschichte" 37143:26697, issue #321): one timeline over the Fassungen of
// every Werk. The Seite's own body, if it has one, stands above it.
async function WerkgeschichteDetail({ seite, locale, ...props }: WerkgeschichteDetailProps) {
	const graph = contentGraph()
	const Body = await graph.getBody(seite.id, locale)
	const fassungen = graph.fassungen.map((fassung) => ({
		...fassung,
		werk: graph.getWerk(fassung.werk.id, locale) ?? fassung.werk,
	}))

	return (
		<div data-slot="werkgeschichte-detail" {...props}>
			<Ortsleiste breadcrumbs={graph.getBreadcrumbs(seite.id)} showFrontPage />
			<PageSection className="flex flex-col gap-14 pt-8 pb-10 md:pt-12 md:pb-24">
				<div data-slot="werkgeschichte-kopf" className="flex max-w-152 flex-col gap-6">
					{seite.tagline && <MonoLabel>{seite.tagline}</MonoLabel>}
					<div className="flex flex-col gap-5">
						<h1 className="heading-lg text-foreground">{seite.title}</h1>
						{seite.intro && (
							<p className="text-lg leading-relaxed text-muted-foreground">{seite.intro}</p>
						)}
					</div>
				</div>
				{seite.body.trim() !== '' && (
					<RichText>
						<Body components={bodyImageComponents(seite.id)} />
					</RichText>
				)}
				{fassungen.length > 0 && (
					<section data-slot="fassungen" className="flex max-w-220 flex-col gap-6">
						{/* eslint-disable-next-line jsx-a11y/heading-has-content */}
						<Tagline render={<h2 />}>{t('werkgeschichte.fassungen')}</Tagline>
						<ol className="flex flex-col">
							{fassungen.map((fassung, index) => (
								<FassungEintrag
									key={`${fassung.werk.id}-${fassung.datum}-${fassung.titel}`}
									fassung={fassung}
									showJahr={fassung.jahr !== fassungen[index - 1]?.jahr}
									isLast={index === fassungen.length - 1}
								/>
							))}
						</ol>
					</section>
				)}
			</PageSection>
		</div>
	)
}

export { WerkgeschichteDetail }
