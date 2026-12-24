import { cn } from 'cn'
import type * as React from 'react'
import { Fragment } from 'react'

import { PanoramaWeg } from '@/components/landingpage/panorama-weg'
import { StrangTeaser } from '@/components/landingpage/strang-teaser'
import { PageSection } from '@/components/layout/page-section'
import type { Seite } from '@/lib/content'
import { contentGraph, LANDINGPAGE_ID } from '@/lib/content'

interface LandingpageDetailProps extends React.ComponentProps<typeof PageSection> {
	seite: Seite
}

// `/` (Figma page "0 · Landing page" 37181:57418, issue #328): the introduction,
// then the two Stränge with equal weight. From `md` their drawings stand side by
// side on one ground line, joined by a dashed path; below that each drawing stays
// with its own text. A Strang without published content is left out, and with it
// the path.
function LandingpageDetail({ seite, className, ...props }: LandingpageDetailProps) {
	const { straenge } = contentGraph().getHeader(LANDINGPAGE_ID)

	return (
		<PageSection
			data-slot="landingpage-detail"
			className={cn(
				'flex flex-col items-center gap-12 pt-12 pb-16 md:gap-16 md:pt-20 md:pb-24',
				className,
			)}
			{...props}
		>
			<div className="flex max-w-152 flex-col gap-6 text-center">
				<h1 className="heading-xl text-foreground">{seite.title}</h1>
				{seite.intro && (
					<p className="text-lg leading-relaxed text-muted-foreground">{seite.intro}</p>
				)}
			</div>
			<div
				data-slot="panorama"
				className={cn(
					'relative grid w-full gap-6 md:gap-8',
					straenge.length > 1 && 'md:grid-cols-2',
				)}
			>
				{straenge.map((link, index) => {
					const text = seite.strangTexte?.[link.strang]
					if (!text) throw new Error(`LandingpageDetail: no text for the Strang ${link.strang}`)
					return (
						<Fragment key={link.strang}>
							{index > 0 && <PanoramaWeg />}
							<StrangTeaser link={link} text={text} />
						</Fragment>
					)
				})}
			</div>
		</PageSection>
	)
}

export { LandingpageDetail }
