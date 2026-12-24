import { cn } from 'cn'
import type * as React from 'react'

// Xenia / Werk / Formel (Figma 37122:11955): a formula, one paragraph per line, in
// the words and signs of the source. A line of nothing but text and fractions is
// a row, so a fraction that wraps stays beside its "1 +"; the number of a footnote
// can stand in it too, with 24px of its own for a finger. What still doesn't fit scrolls in here.
function Formel({ className, ...props }: React.ComponentProps<'div'>) {
	return (
		<div
			data-slot="formel"
			className={cn(
				'flex flex-col items-start gap-4 overflow-x-auto',
				'[&>p:has(>[data-slot=bruch]):not(:has(>:not([data-slot=bruch],[data-slot=fussnote])))]:flex [&>p:has(>[data-slot=bruch]):not(:has(>:not([data-slot=bruch],[data-slot=fussnote])))]:items-center [&>p:has(>[data-slot=bruch])>[data-slot=fussnote]]:top-0 [&>p:has(>[data-slot=bruch])>[data-slot=fussnote]]:self-start',
				'[&>p:has(>[data-slot=bruch])>[data-slot=fussnote]>*]:inline-flex [&>p:has(>[data-slot=bruch])>[data-slot=fussnote]>*]:min-h-6 [&>p:has(>[data-slot=bruch])>[data-slot=fussnote]>*]:min-w-6 [&>p:has(>[data-slot=bruch])>[data-slot=fussnote]>*]:items-center [&>p:has(>[data-slot=bruch])>[data-slot=fussnote]>*]:justify-center',
				className,
			)}
			{...props}
		/>
	)
}

export { Formel }
