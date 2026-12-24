import { cn } from 'cn'
import type * as React from 'react'

import { Icon } from '@/components/ui/icons'
import { t } from '@/lib/dictionary'

// Xenia / Werk / Übersicht des Autors (Figma 37122:11936): the overview the author
// put before a chapter, folded away. Each of its points is a bold line and,
// below it, a paragraph.
function Uebersicht({ className, children, ...props }: React.ComponentProps<'details'>) {
	return (
		<details
			data-slot="uebersicht"
			className={cn('group/uebersicht rounded-lg border font-sans text-sm', className)}
			{...props}
		>
			<summary
				data-pagefind-ignore=""
				className="flex cursor-pointer list-none items-center justify-between gap-3 rounded-lg px-4 py-3 font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50 [&::-webkit-details-marker]:hidden"
			>
				{t('teil.uebersicht')}
				<Icon
					iconName="chevronDown"
					className="size-5 shrink-0 group-open/uebersicht:rotate-180 motion-safe:transition-transform"
				/>
			</summary>
			<div className="flex flex-col gap-1 px-4 pt-1 pb-4 text-muted-foreground md:pb-5 [&_strong]:font-medium [&_strong]:text-foreground [&>p+p:has(>strong)]:mt-3">
				{children}
			</div>
		</details>
	)
}

export { Uebersicht }
