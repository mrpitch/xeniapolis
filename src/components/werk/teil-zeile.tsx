import { cn } from 'cn'
import Link from 'next/link'
import * as React from 'react'

import { MonoLabel } from '@/components/ui/mono-label'
import { Gliederung } from '@/components/werk/gliederung'
import { TeilVermerke } from '@/components/werk/teil-vermerke'
import { formatWoerter } from '@/components/werk/umfang'
import type { Teil } from '@/lib/content'
import { t } from '@/lib/dictionary'
import { formatReadingTime } from '@/lib/utils/format-reading-time'

interface TeilZeileProps extends React.ComponentProps<'li'> {
	teil: Teil
}

// One Teil in the table of contents of its Werk (Figma "Teil-Zeile" 37123:12712,
// issue #314): its number or role, title, length, reading time and chapters. The
// length stands under the title, and from lg on in a column of its own.
function TeilZeile({ teil, className, ...props }: TeilZeileProps) {
	const titleId = React.useId()

	return (
		<li
			data-slot="teil-zeile"
			className={cn(
				'relative flex flex-col gap-3 border-b border-border py-6 md:flex-row md:gap-8',
				className,
			)}
			{...props}
		>
			<div className="shrink-0 md:w-16">
				{teil.number === undefined ? (
					<MonoLabel tone="muted">
						{t(teil.rolle === 'prolog' ? 'werk.prolog' : 'werk.anhangLabel')}
					</MonoLabel>
				) : (
					<p className="font-heading text-4xl leading-normal text-foreground">{teil.number}</p>
				)}
			</div>
			<div className="flex min-w-0 flex-1 flex-col gap-3 lg:pr-38">
				<h3 id={titleId} className="font-heading text-2xl text-foreground">
					<Link
						href={teil.url}
						className="rounded-sm underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
					>
						{teil.title}
					</Link>
				</h3>
				<TeilVermerke teil={teil} />
				<div
					data-slot="teil-umfang"
					className="flex flex-wrap gap-x-3 gap-y-1 font-mono text-xs text-muted-foreground lg:absolute lg:top-6 lg:right-0 lg:flex-col lg:items-end"
				>
					<span>{formatWoerter(teil.wordCount)}</span>
					<span>{formatReadingTime(teil.readingTimeMinutes)}</span>
				</div>
				{teil.outline.length > 0 && (
					<Gliederung teilUrl={teil.url} outline={teil.outline} describedBy={titleId} />
				)}
			</div>
		</li>
	)
}

export { TeilZeile }
