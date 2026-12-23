import { cn } from 'cn'
import type * as React from 'react'

interface KastenProps extends React.ComponentProps<'div'> {
	titel?: string
}

// Xenia / Werk / Kasten (Figma 37122:11026): a box of the manuscript. A box in a
// box has no second frame, only a line above it, and one below if the outer box
// goes on.
function Kasten({ titel, className, children, ...props }: KastenProps) {
	return (
		<div
			data-slot="kasten"
			className={cn(
				'flex flex-col gap-4 rounded-xl border bg-card px-4 py-5 md:p-6',
				'[&>[data-slot=kasten]+*]:border-t [&>[data-slot=kasten]+*]:pt-4',
				'in-data-[slot=kasten]:rounded-none in-data-[slot=kasten]:border-x-0 in-data-[slot=kasten]:border-b-0 in-data-[slot=kasten]:px-0 in-data-[slot=kasten]:pt-4 in-data-[slot=kasten]:pb-0 md:in-data-[slot=kasten]:px-0 md:in-data-[slot=kasten]:pt-4 md:in-data-[slot=kasten]:pb-0',
				className,
			)}
			{...props}
		>
			{titel && (
				<p data-slot="kasten-titel" className="font-sans text-base font-medium">
					{titel}
				</p>
			)}
			{children}
		</div>
	)
}

export { Kasten }
