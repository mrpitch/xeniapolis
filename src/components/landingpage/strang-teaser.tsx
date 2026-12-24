import { cn } from 'cn'
import Link from 'next/link'
import type * as React from 'react'

import { buttonVariants } from '@/components/ui/button'
import { Icon } from '@/components/ui/icons'
import { VierWerke } from '@/components/ui/illustrations/vier-werke'
import { Zentrum } from '@/components/ui/illustrations/zentrum'
import type { StrangLink, StrangText } from '@/lib/content'
import { t } from '@/lib/dictionary'

interface StrangTeaserProps extends React.ComponentProps<'div'> {
	link: StrangLink
	text: StrangText
}

const drawings = {
	wissensstadt: { Drawing: Zentrum, labelKey: 'landingpage.stadtplatzLabel' },
	'atelier-fuer-innovationen': { Drawing: VierWerke, labelKey: 'landingpage.vierWerkeLabel' },
} as const satisfies Record<StrangLink['strang'], unknown>

// One Strang on the Landingpage (Figma 37181:57522, issue #328): drawing, name,
// sentence and link. Both links are secondary buttons, so neither Strang leads.
function StrangTeaser({ link, text, className, ...props }: StrangTeaserProps) {
	const { Drawing, labelKey } = drawings[link.strang]

	return (
		<div
			data-slot="strang-teaser"
			className={cn('flex flex-col items-center gap-5 text-center', className)}
			{...props}
		>
			{/* 240, 300 and 360px: PanoramaWeg is measured from these sizes. */}
			<Drawing label={t(labelKey)} className="size-60 md:mb-3 lg:size-75 xl:size-90" />
			<h2 className="font-heading text-3xl leading-normal tracking-tight text-foreground lg:text-4xl lg:leading-normal">
				{link.label}
			</h2>
			<p className="text-lg leading-relaxed text-muted-foreground">{text.text}</p>
			<Link href={link.url} className={buttonVariants({ variant: 'secondary' })}>
				{text.link}
				<Icon iconName="arrowRight" data-icon="inline-end" />
			</Link>
		</div>
	)
}

export { StrangTeaser }
