import { cn } from 'cn'
import type * as React from 'react'

import { teilUmfang } from '@/components/teil/teil-umfang'
import { WerkLink } from '@/components/werk/werk-link'
import { t } from '@/lib/dictionary'

interface StandVermerkProps extends React.ComponentProps<'div'> {
	stand: string
	wordCount: number
	readingTimeMinutes: number
	werkgeschichteUrl?: string
}

// Xenia / Werk / Stand-Vermerk (Figma 37121:10972): the date of the text, its length
// and reading time, and the way to the earlier versions.
function StandVermerk({
	stand,
	wordCount,
	readingTimeMinutes,
	werkgeschichteUrl,
	className,
	...props
}: StandVermerkProps) {
	return (
		<div data-slot="stand-vermerk" className={cn('flex flex-col gap-1', className)} {...props}>
			<p data-pagefind-ignore="" className="font-mono text-xs text-muted-foreground">
				{teilUmfang({ stand, wordCount, readingTimeMinutes })}
			</p>
			{werkgeschichteUrl && (
				<WerkLink href={werkgeschichteUrl} data-pagefind-ignore="">
					{t('teil.zurWerkgeschichte')}
				</WerkLink>
			)}
		</div>
	)
}

export { StandVermerk }
