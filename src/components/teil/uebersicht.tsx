import { cn } from 'cn'
import type * as React from 'react'

import { Icon } from '@/components/ui/icons'
import { t } from '@/lib/dictionary'

// Xenia / Werk / Übersicht des Autors (Figma 37122:11936): the overview the author
// put before a chapter, folded away. Each of its points is a bold line and,
// below it, a paragraph.
interface UebersichtProps extends React.ComponentProps<'details'> {
	// Its position in a Teil with several, from numberUebersichten. A body never
	// writes it.
	nummer?: number
}

function Uebersicht({ nummer, className, children, ...props }: UebersichtProps) {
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
				{nummer === undefined ? t('teil.uebersicht') : t('teil.uebersichtNummer', { nummer })}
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
