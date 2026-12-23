import { cn } from 'cn'
import type * as React from 'react'

import { t } from '@/lib/dictionary'

// The mark where the manuscript of a Teil breaks off (ADR-0008). In a body it
// is `<Luecke />`, in a line or on one of its own. The sans face and the
// brackets set it apart from the original text around it, which is Literata.
function Luecke({ className, ...props }: Omit<React.ComponentProps<'span'>, 'children'>) {
	return (
		<span
			data-slot="luecke"
			className={cn('font-sans text-sm text-muted-foreground', className)}
			{...props}
		>
			{t('teil.luecke')}
		</span>
	)
}

export { Luecke }
