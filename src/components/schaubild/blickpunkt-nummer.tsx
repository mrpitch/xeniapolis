import { cn } from 'cn'
import type * as React from 'react'

// The number of a Blickpunkt (issue #369). The card and the frame on the picture carry the same.
// Its size is NUMMER_SIZE in place-blickpunkte.ts too.
function BlickpunktNummer({ className, ...props }: React.ComponentProps<'span'>) {
	return (
		<span
			data-slot="blickpunkt-nummer"
			className={cn(
				'flex size-7 shrink-0 items-center justify-center rounded-xs bg-primary font-mono text-xs font-medium text-primary-foreground',
				className,
			)}
			{...props}
		/>
	)
}

export { BlickpunktNummer }
