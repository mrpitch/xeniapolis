import { cn } from 'cn'
import type * as React from 'react'

import { t } from '@/lib/dictionary'

// The part of the Lesekarte that holds the Verweise (issue #367); lesekarte.tsx holds the Lesegang.
// It stands beside the stage, below it in a narrow window, so it never covers the label it speaks of.
function VerweisKarte({ className, children, ...props }: React.ComponentProps<'aside'>) {
	return (
		<aside
			data-slot="verweis-karte"
			data-pagefind-ignore=""
			aria-label={t('schaubild.lesekarte')}
			className={cn(
				'relative min-h-0 flex-1 basis-44 border-t bg-card text-sm text-card-foreground lg:w-80 lg:flex-none lg:basis-auto lg:border-t-0 lg:border-l',
				className,
			)}
			{...props}
		>
			{/* Out of the flow, or a long list would make the page taller. */}
			<div className="absolute inset-0 overflow-y-auto overscroll-contain">{children}</div>
		</aside>
	)
}

export { VerweisKarte }
