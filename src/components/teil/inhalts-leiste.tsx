'use client'

import { cn } from 'cn'
import * as React from 'react'

import { InhaltsBaum, type WerkInhalt } from '@/components/teil/inhalts-baum'
import { ueberschriftIds } from '@/components/teil/ueberschrift-ids'
import { useCurrentHeading } from '@/lib/hooks/use-current-heading'

interface InhaltsLeisteProps extends React.ComponentProps<'div'>, WerkInhalt {}

// The gap the column keeps to the top edge once it sticks (`top-6`).
const STICKY_TOP = 24

// Xenia / Werk / Inhalts-Leiste (Figma 37123:11478, Form=Leiste): the left column
// of the Leseseite from 1024px. It is as high as the screen below it is free, and the
// tree scrolls in itself.
function InhaltsLeiste({
	werke,
	werk,
	teile,
	currentTeilId,
	className,
	...props
}: InhaltsLeisteProps) {
	const columnRef = React.useRef<HTMLDivElement>(null)
	const { currentId, jumpTo: handleJump } = useCurrentHeading(
		ueberschriftIds(teile, currentTeilId),
		keepFocus,
	)

	// The H3 of a chapter go once the reader leaves it. If one of them has the focus,
	// their H2 takes it, or the next Tab would start at the top of the page.
	function keepFocus(nextId: string | undefined) {
		const focused = columnRef.current?.querySelector(
			'[data-slot="baum-unterueberschriften"] a:focus',
		)
		const links = focused
			?.closest('[data-slot="baum-ueberschrift"]')
			?.querySelectorAll<HTMLAnchorElement>('a')
		if (!links || [...links].some(({ hash }) => hash === `#${nextId}`)) return
		links[0]?.focus({ preventScroll: true })
	}

	React.useEffect(() => {
		function fitHeight() {
			const column = columnRef.current
			if (!column) return
			const top = Math.max(column.getBoundingClientRect().top, STICKY_TOP)
			column.style.maxHeight = `${window.innerHeight - top}px`
		}

		// Reports once at the start, then whenever the text gets longer or shorter.
		const observer = new ResizeObserver(fitHeight)
		observer.observe(document.body)
		window.addEventListener('scroll', fitHeight, { passive: true })
		window.addEventListener('resize', fitHeight)
		return () => {
			observer.disconnect()
			window.removeEventListener('scroll', fitHeight)
			window.removeEventListener('resize', fitHeight)
		}
	}, [])

	return (
		<div
			ref={columnRef}
			data-slot="inhalts-leiste"
			data-pagefind-ignore=""
			className={cn(
				// Until the script knows the free height: the screen less the gap at the top.
				// eslint-disable-next-line restrictions/arbitrary-size-classes
				'sticky top-6 flex max-h-[calc(100dvh-1.5rem)] min-w-0 flex-col',
				className,
			)}
			{...props}
		>
			<InhaltsBaum
				werke={werke}
				werk={werk}
				teile={teile}
				currentTeilId={currentTeilId}
				currentUeberschriftId={currentId}
				onUeberschriftOpen={handleJump}
			/>
		</div>
	)
}

export { InhaltsLeiste }
