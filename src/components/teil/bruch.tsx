import { cn } from 'cn'
import type * as React from 'react'

interface BruchProps extends Omit<React.ComponentProps<'span'>, 'children'> {
	zaehler: string
	nenner: string
}

// A fraction in a Formel. The line between its parts can't be read aloud, copied
// or searched, so hidden signs say it: "(A) / (B)". In a row that is
// too narrow, it gives way before the text beside it, down to its longest word.
function Bruch({ zaehler, nenner, className, ...props }: BruchProps) {
	return (
		<span
			data-slot="bruch"
			className={cn(
				'relative mx-3 inline-flex min-w-min shrink-999 flex-col gap-2 text-center align-middle',
				className,
			)}
			{...props}
		>
			<span>
				<span className="sr-only">(</span>
				{zaehler}
				<span className="sr-only">) / (</span>
			</span>
			<span className="border-t border-foreground pt-2">
				{nenner}
				<span className="sr-only">)</span>
			</span>
		</span>
	)
}

export { Bruch }
