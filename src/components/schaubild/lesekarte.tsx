import { cn } from 'cn'
import type * as React from 'react'

import { t } from '@/lib/dictionary'

// The card on a Schaubild that holds what there is to read (glossary, issue #367). It stands beside
// the stage, below it in a narrow window, so it never covers the label it speaks of.
function Lesekarte({ className, children, ...props }: React.ComponentProps<'aside'>) {
	return (
		<aside
			data-slot="lesekarte"
			data-pagefind-ignore=""
			aria-label={t('schaubild.lesekarte')}
			className={cn(
				'relative shrink-0 border-t bg-card text-sm text-card-foreground lg:w-80 lg:border-t-0 lg:border-l',
				className,
			)}
			{...props}
		>
			{/* Out of the flow beside the stage, or a long list would make the page taller. */}
			<div className="max-h-64 overflow-y-auto overscroll-contain lg:absolute lg:inset-0 lg:max-h-none">
				{children}
			</div>
		</aside>
	)
}

export { Lesekarte }
