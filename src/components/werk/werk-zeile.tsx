import { cn } from 'cn'
import Link from 'next/link'
import * as React from 'react'

import { buttonVariants } from '@/components/ui/button'
import { Icon } from '@/components/ui/icons'
import { formatUmfang } from '@/components/werk/umfang'
import type { Teil, Werk } from '@/lib/content'
import { t } from '@/lib/dictionary'
import { formatTwoDigits } from '@/lib/utils/format-two-digits'

interface WerkZeileProps extends React.ComponentProps<'li'> {
	werk: Werk
	teile: readonly Teil[]
	number: number
	// The one entry whose button is filled.
	isHighlighted?: boolean
}

// One Werk in the list of the Einstieg (Figma "Werk-Zeile" 37140:19915, issue
// #313): number, years, title, subtitle and the meta line with its gaps. One row
// from xl on. Below, the subtitle and the button stand under the title. A Werk
// with one Teil has no contents to choose from, so its button opens the text; the
// title always leads to the page of the Werk.
function WerkZeile({
	werk,
	teile,
	number,
	isHighlighted = false,
	className,
	...props
}: WerkZeileProps) {
	const titleId = React.useId()
	const hasOneTeil = teile.length === 1

	return (
		<li
			data-slot="werk-zeile"
			className={cn(
				'flex flex-col gap-3 border-b border-border py-6 xl:flex-row xl:gap-10 xl:py-8',
				className,
			)}
			{...props}
		>
			<div className="flex gap-4 xl:gap-10">
				{/* 40px: the number in Figma (37170:12357). */}
				<p className="w-9 shrink-0 font-heading text-[40px] leading-none text-muted-foreground">
					{formatTwoDigits(number)}
				</p>
				<div className="flex min-w-0 flex-1 flex-col gap-2.5 xl:w-105 xl:flex-none">
					<p className="font-mono text-xs text-muted-foreground">{werk.jahre}</p>
					<h3 id={titleId} className="font-heading text-4xl text-foreground">
						<Link
							href={werk.url}
							className="rounded-sm underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
						>
							{werk.title}
						</Link>
					</h3>
				</div>
			</div>
			<div className="flex min-w-0 flex-col gap-3.5 xl:flex-1">
				<p className="font-serif text-xl text-foreground">{werk.untertitel}</p>
				<p className="font-mono text-xs text-muted-foreground">{formatUmfang(werk, teile)}</p>
			</div>
			<Link
				href={hasOneTeil ? teile[0].url : werk.url}
				aria-describedby={titleId}
				className={cn(
					buttonVariants({ variant: isHighlighted ? 'default' : 'outline' }),
					'h-11 self-start md:h-8',
				)}
			>
				{t(hasOneTeil ? 'werk.lesen' : 'einstieg.inhaltAnsehen')}
				<Icon iconName="arrowRight" data-icon="inline-end" />
			</Link>
		</li>
	)
}

export { WerkZeile }
