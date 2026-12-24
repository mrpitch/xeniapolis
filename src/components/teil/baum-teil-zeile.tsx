'use client'

import { cn } from 'cn'
import Link from 'next/link'
import * as React from 'react'

import type { BaumTeil } from '@/components/teil/baum-teile'
import { BaumUeberschriftenListe } from '@/components/teil/baum-ueberschriften-liste'
import { baumZiel } from '@/components/teil/baum-ziel'
import { Icon } from '@/components/ui/icons'
import { t } from '@/lib/dictionary'
import { jumpFromPlace } from '@/lib/reading-place'

interface BaumTeilZeileProps extends React.ComponentProps<'li'> {
	readonly teil: BaumTeil
	readonly isCurrent: boolean
	// The ID of the H2 or H3 the reader is at, in the current Teil.
	readonly currentUeberschriftId?: string
	readonly onUeberschriftOpen?: (id: string) => void
	readonly onTeilOpen?: () => void
}

// A Teil in the tree (Xenia / Werk / Baum-Teil, Figma 37162:12969): the title is
// the link to the Teil, the switch beside it only opens and closes its chapters.
// The current Teil starts open. A Teil without chapters has no switch. Below 1024px the
// tree is in a sheet, and both targets are 44px high for a finger.
function BaumTeilZeile({
	teil,
	isCurrent,
	currentUeberschriftId,
	onUeberschriftOpen,
	onTeilOpen,
	className,
	...props
}: BaumTeilZeileProps) {
	const [isOpen, setIsOpen] = React.useState(isCurrent)
	const listId = React.useId()

	function handleToggle() {
		setIsOpen(!isOpen)
	}

	function handleTeilOpen(event: { preventDefault: () => void }) {
		jumpFromPlace(teil.url, event)
		onTeilOpen?.()
	}

	// The chapters of another Teil are on another page, which marks its own.
	function handleUeberschriftOpen(id: string) {
		if (isCurrent) onUeberschriftOpen?.(id)
	}

	return (
		<li
			data-slot="baum-teil-zeile"
			className={cn('flex flex-col gap-1 text-sm', className)}
			{...props}
		>
			<div className="flex items-start">
				<Link
					href={teil.url}
					onNavigate={handleTeilOpen}
					aria-current={isCurrent ? 'page' : undefined}
					className={cn(
						baumZiel,
						'flex min-w-0 flex-1 gap-2 px-2 py-3 lg:py-1.5',
						isCurrent && 'font-medium text-secondary-foreground',
					)}
				>
					<span className={cn('min-w-5 shrink-0', !isCurrent && 'text-muted-foreground')}>
						{teil.number}
					</span>
					<span className="min-w-0 flex-1 wrap-break-word">{teil.title}</span>
				</Link>
				{teil.ueberschriften.length > 0 && (
					<button
						type="button"
						aria-expanded={isOpen}
						aria-controls={isOpen ? listId : undefined}
						aria-label={t('leseseite.ueberschriftenVon', { title: teil.title })}
						onClick={handleToggle}
						className={cn(
							baumZiel,
							'flex size-11 shrink-0 cursor-pointer items-center justify-center lg:size-8 noscript:hidden',
							isCurrent ? 'text-secondary-foreground' : 'text-muted-foreground',
						)}
					>
						<Icon
							iconName="chevronRight"
							className={cn('size-4 motion-safe:transition-transform', isOpen && 'rotate-90')}
						/>
					</button>
				)}
			</div>
			{isOpen && teil.ueberschriften.length > 0 && (
				<BaumUeberschriftenListe
					id={listId}
					ueberschriften={teil.ueberschriften}
					teilUrl={teil.url}
					currentId={isCurrent ? currentUeberschriftId : undefined}
					onOpen={handleUeberschriftOpen}
					className="pl-4"
				/>
			)}
		</li>
	)
}

export { BaumTeilZeile }
