import { cn } from 'cn'
import Link from 'next/link'
import type * as React from 'react'

import { Icon } from '@/components/ui/icons'
import { WERK_LINK_CLASS } from '@/components/werk/werk-link-class'

// The text link with an arrow on the pages of the Atelier: between a Werk and the
// Werkgeschichte (Figma 37140:24409, 37181:62824) and from the Einstieg to the
// person (37140:20560). In the Bibliothek it leads from an Aufsatz to its Werk
// (issue #322), in the text of a Teil from a district to its Viertel (issue #323).
// 44px tall below md.
function WerkLink({ className, children, ...props }: React.ComponentProps<typeof Link>) {
	return (
		<Link data-slot="werk-link" className={cn(WERK_LINK_CLASS, className)} {...props}>
			{children}
			<Icon iconName="arrowRight" data-icon="inline-end" />
		</Link>
	)
}

export { WerkLink }
