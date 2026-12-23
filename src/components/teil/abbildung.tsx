import { cn } from 'cn'
import type * as React from 'react'

import { Vermerk } from '@/components/teil/vermerk'
import { t } from '@/lib/dictionary'

interface AbbildungProps extends React.ComponentProps<'figure'> {
	unterschrift?: string
	// A picture with too much detail for the text column: up to 896px wide.
	gross?: boolean
}

// Xenia / Werk / Abbildung (Figma 37122:11899): a picture of the manuscript, written
// in it as `![alt](path)`. It is never drawn larger than it is. With nothing in
// it, the picture is missing in the source. Its
// caption keeps to the width of text.
function Abbildung({ unterschrift, gross, className, children, ...props }: AbbildungProps) {
	return (
		<figure
			data-slot="abbildung"
			data-breite={gross ? 'weit' : undefined}
			className={cn('flex min-w-0 flex-col gap-3', className)}
			{...props}
		>
			{children ? (
				<div className="flex flex-col items-center overflow-hidden rounded-xl border bg-card">
					{children}
				</div>
			) : (
				<Vermerk
					kennzeichnung={t('teil.vermerk.luecke')}
					className="max-w-152"
					data-pagefind-ignore
				>
					{t('teil.vermerk.abbildungFehlt')}
				</Vermerk>
			)}
			{unterschrift && (
				<figcaption className="max-w-152 font-sans text-sm text-muted-foreground">
					{unterschrift}
				</figcaption>
			)}
		</figure>
	)
}

export { Abbildung }
