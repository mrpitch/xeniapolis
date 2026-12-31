import { cn } from 'cn'
import type * as React from 'react'

import { Icon } from '@/components/ui/icons'
import { WERK_LINK_CLASS } from '@/components/werk/werk-link-class'

// The link to a sentence of a Teil (issue #372), in the look of a WerkLink. A browser looks for
// the text fragment of an address only when it loads the page, which next/link doesn't do.
function SatzLink({ className, children, ...props }: React.ComponentProps<'a'>) {
	return (
		<a data-slot="satz-link" className={cn(WERK_LINK_CLASS, className)} {...props}>
			{children}
			<Icon iconName="arrowRight" data-icon="inline-end" />
		</a>
	)
}

export { SatzLink }
