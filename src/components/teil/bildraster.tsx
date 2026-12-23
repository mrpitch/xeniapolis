import { cn } from 'cn'
import type * as React from 'react'

import { Abbildung } from '@/components/teil/abbildung'
import { picturesOf } from '@/components/teil/pictures-of'

interface BildrasterProps extends React.ComponentProps<'figure'> {
	titel?: string
}

// Xenia / Werk / Bildraster (Figma 37123:11379): pictures that belong together, in
// two columns, stacked below `md`. A Matrix that only arranges pictures is one too.
function Bildraster({ titel, className, children, ...props }: BildrasterProps) {
	const pictures = picturesOf(children)
	if (!pictures) throw new Error('A <Bildraster> holds only pictures, and at least one')

	return (
		<figure
			data-slot="bildraster"
			data-breite="weit"
			className={cn('flex min-w-0 flex-col gap-4', className)}
			{...props}
		>
			{titel && <figcaption className="font-sans text-sm font-medium">{titel}</figcaption>}
			<div className="grid gap-x-6 gap-y-8 md:grid-cols-2">
				{pictures.map((picture) =>
					picture.type === Abbildung ? picture : <Abbildung key={picture.key}>{picture}</Abbildung>,
				)}
			</div>
		</figure>
	)
}

export { Bildraster }
