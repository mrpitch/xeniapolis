import { cn } from 'cn'
import Link from 'next/link'
import type * as React from 'react'

import { buttonVariants } from '@/components/ui/button'
import { Icon } from '@/components/ui/icons'

// The text link with an arrow on the pages of the Atelier: between a Werk and the
// Werkgeschichte (Figma 37140:24409, 37181:62824) and from the Einstieg to the
// person (37140:20560). In the Bibliothek it leads from an Aufsatz to its Werk
// (issue #322), in the text of a Teil from a district to its Viertel (issue #323).
// 44px tall below md.
function WerkLink({ className, children, ...props }: React.ComponentProps<typeof Link>) {
	return (
		<Link
			data-slot="werk-link"
			className={cn(
				buttonVariants({ variant: 'link', size: 'sm' }),
				'h-11 self-start border-x-0 px-0 text-sm has-data-[icon=inline-end]:pr-0 md:h-7',
				className,
			)}
			{...props}
		>
			{children}
			<Icon iconName="arrowRight" data-icon="inline-end" />
		</Link>
	)
}

export { WerkLink }
