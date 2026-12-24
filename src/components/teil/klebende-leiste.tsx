'use client'

import { cn } from 'cn'
import Link from 'next/link'
import type * as React from 'react'

import type { WerkInhalt } from '@/components/teil/inhalts-baum'
import { InhaltsSheet } from '@/components/teil/inhalts-sheet'
import {
	nachbarUeberschriften,
	type UeberschriftZiel,
} from '@/components/teil/nachbar-ueberschriften'
import { ueberschriftIds } from '@/components/teil/ueberschrift-ids'
import { buttonVariants } from '@/components/ui/button'
import { Icon } from '@/components/ui/icons'
import { t } from '@/lib/dictionary'
import { useCurrentHeading } from '@/lib/hooks/use-current-heading'
import { useReturnToPlace } from '@/lib/hooks/use-return-to-place'
import { jumpFromPlace } from '@/lib/reading-place'

interface KlebendeLeisteProps extends React.ComponentProps<'nav'>, WerkInhalt {
	// The Teile before and after this one in the Werk (graph.getPrevious, getNext).
	readonly previousTeilId?: string
	readonly nextTeilId?: string
}

interface PfeilProps {
	readonly ziel?: UeberschriftZiel
	readonly direction: 'previous' | 'next'
	readonly onUeberschriftOpen: (id: string) => void
}

// At either end of the Werk the place of the arrow stays empty.
function Pfeil({ ziel, direction, onUeberschriftOpen: handleOpen }: PfeilProps) {
	if (!ziel) return <span className="size-11" />
	const { url, title, ueberschriftId } = ziel

	function handleNavigate(event: { preventDefault: () => void }) {
		jumpFromPlace(url, event)
		if (ueberschriftId !== undefined) handleOpen(ueberschriftId)
	}

	return (
		<Link
			href={url}
			onNavigate={handleNavigate}
			aria-label={
				direction === 'previous'
					? t('leseseite.vorigeUeberschrift', { title })
					: t('leseseite.naechsteUeberschrift', { title })
			}
			className={cn(buttonVariants({ variant: 'ghost', size: 'icon' }), 'size-11')}
		>
			<Icon iconName={direction === 'previous' ? 'chevronLeft' : 'chevronRight'} />
		</Link>
	)
}

// Xenia / Werk / Inhalts-Leiste (Figma 37123:11478, Form=Klebende Leiste): below
// 1024px, where the column has no room, the Leseseite keeps this bar at the top edge.
// It names the chapter the reader is at, leads to the one before and after it, also in
// another Teil, and opens the tree on a sheet. The bar is 69px high; the headings of
// the text keep clear of it with their scroll margin (TeilDetail).
function KlebendeLeiste({
	werke,
	werk,
	teile,
	currentTeilId,
	previousTeilId,
	nextTeilId,
	className,
	...props
}: KlebendeLeisteProps) {
	const { currentId, jumpTo: handleJump } = useCurrentHeading(ueberschriftIds(teile, currentTeilId))
	// The bar is hidden from 1024px on but still there, so this covers the column as well.
	useReturnToPlace(teile.find(({ id }) => id === currentTeilId)?.url)
	const { currentTitle, previous, next } = nachbarUeberschriften({
		teile,
		currentTeilId,
		previousTeilId,
		nextTeilId,
		currentUeberschriftId: currentId,
	})

	return (
		<nav
			data-slot="klebende-leiste"
			data-pagefind-ignore=""
			aria-label={t('leseseite.imTextBlaettern')}
			className={cn(
				'sticky top-0 z-40 flex items-center gap-3 border-b border-border bg-background px-5 py-3 md:px-6',
				className,
			)}
			{...props}
		>
			<InhaltsSheet
				werke={werke}
				werk={werk}
				teile={teile}
				currentTeilId={currentTeilId}
				currentUeberschriftId={currentId}
				onUeberschriftOpen={handleJump}
			/>
			<p className="min-w-0 flex-1 truncate text-sm text-muted-foreground">{currentTitle}</p>
			<div className="flex shrink-0">
				<Pfeil ziel={previous} direction="previous" onUeberschriftOpen={handleJump} />
				<Pfeil ziel={next} direction="next" onUeberschriftOpen={handleJump} />
			</div>
		</nav>
	)
}

export { KlebendeLeiste }
