import { cn } from 'cn'
import type * as React from 'react'

// Xenia / Werk / Formel (Figma 37122:11955): a formula, one paragraph per line, in
// the words and signs of the source. A line of nothing but text and fractions is
// a row, so a fraction that wraps stays beside its "1 +". What still doesn't fit scrolls in here.
function Formel({ className, ...props }: React.ComponentProps<'div'>) {
	return (
		<div
			data-slot="formel"
			className={cn(
				'flex flex-col items-start gap-4 overflow-x-auto',
				'[&>p:has(>[data-slot=bruch]):not(:has(>:not([data-slot=bruch])))]:flex [&>p:has(>[data-slot=bruch]):not(:has(>:not([data-slot=bruch])))]:items-center',
				className,
			)}
			{...props}
		/>
	)
}

export { Formel }
