'use client'

import { cn } from 'cn'
import Link from 'next/link'
import * as React from 'react'

import { BaumTeilZeile } from '@/components/teil/baum-teil-zeile'
import type { BaumTeil } from '@/components/teil/baum-teile'
import { BaumUeberschriftenListe } from '@/components/teil/baum-ueberschriften-liste'
import { baumZiel } from '@/components/teil/baum-ziel'
import { type AuswahlWerk, WerkAuswahl } from '@/components/teil/werk-auswahl'
import { t } from '@/lib/dictionary'
import { findCurrentHeading } from '@/lib/utils/find-current-heading'
import { isAtLanding } from '@/lib/utils/is-at-landing'

interface InhaltsLeisteProps extends React.ComponentProps<'div'> {
	readonly werke: readonly AuswahlWerk[]
	readonly werk: { readonly id: string; readonly title: string; readonly url: string }
	readonly teile: readonly BaumTeil[]
	readonly currentTeilId: string
}

// The gap the column keeps to the top edge once it sticks (`top-6`).
const STICKY_TOP = 24

// Xenia / Werk / Inhalts-Leiste (Figma 37123:11478, Form=Leiste): the left column
// of the Leseseite from 1024px, with the Werk selector, the link to the page of the
// Werk and the tree of its Teile. A Werk with one Teil shows the chapters alone.
//
// The column is as high as the screen below it is free, and the tree scrolls in
// itself. Which chapter the reader is at follows the scroll position; until the
// page has run its script it is the first.
function InhaltsLeiste({
	werke,
	werk,
	teile,
	currentTeilId,
	className,
	...props
}: InhaltsLeisteProps) {
	const columnRef = React.useRef<HTMLDivElement>(null)
	const treeRef = React.useRef<HTMLElement>(null)
	// The last jump to a chapter. It is over once the reader scrolls away from where it
	// landed; the address keeps naming the chapter long after that.
	const jumpRef = React.useRef({ hash: '', isOver: false })
	const ueberschriften = teile.find(({ id }) => id === currentTeilId)?.ueberschriften
	const [currentUeberschriftId, setCurrentUeberschriftId] = React.useState(ueberschriften?.[0]?.id)
	const [onlyTeil] = teile.length === 1 ? teile : []

	React.useEffect(() => {
		const column = columnRef.current
		if (!column) return
		const headings = (ueberschriften ?? [])
			.flatMap(({ id, unterueberschriften }) => [id, ...unterueberschriften.map((item) => item.id)])
			.flatMap((id) => document.getElementById(id) ?? [])

		function fitHeight() {
			if (!column) return
			const top = Math.max(column.getBoundingClientRect().top, STICKY_TOP)
			column.style.maxHeight = `${window.innerHeight - top}px`
		}

		// The H3 of a chapter go once the reader leaves it. If one of them has the focus,
		// their H2 takes it, or the next Tab would start at the top of the page.
		function keepFocus(nextId: string | undefined) {
			const focused = treeRef.current?.querySelector(
				'[data-slot="baum-unterueberschriften"] a:focus',
			)
			const links = focused
				?.closest('[data-slot="baum-ueberschrift"]')
				?.querySelectorAll<HTMLAnchorElement>('a')
			if (!links || [...links].some(({ hash }) => hash === `#${nextId}`)) return
			links[0]?.focus({ preventScroll: true })
		}

		function handleMove() {
			fitHeight()
			const { innerHeight, scrollY, location } = window
			const positions = headings.map((heading) => ({
				id: heading.id,
				top: heading.getBoundingClientRect().top,
			}))
			const scroll = {
				viewportHeight: innerHeight,
				scrolled: scrollY,
				remaining: document.documentElement.scrollHeight - innerHeight - scrollY,
			}
			if (jumpRef.current.hash !== location.hash) {
				jumpRef.current = { hash: location.hash, isOver: false }
			}
			const jump = jumpRef.current
			const targetId = jump.isOver ? undefined : jump.hash.slice(1)
			const currentId = findCurrentHeading(positions, { ...scroll, targetId })
			keepFocus(currentId)
			setCurrentUeberschriftId(currentId)
			return { target: positions.find(({ id }) => id === targetId), scroll }
		}

		// Only scrolling ends a jump: a resize also moves the text, but not the reader.
		function handleScroll() {
			const { target, scroll } = handleMove()
			if (target && !isAtLanding({ ...scroll, top: target.top })) jumpRef.current.isOver = true
		}

		fitHeight()
		// Reports once at the start, then whenever the text gets longer or shorter.
		const observer = new ResizeObserver(handleMove)
		observer.observe(document.body)
		window.addEventListener('scroll', handleScroll, { passive: true })
		window.addEventListener('resize', handleMove)
		window.addEventListener('hashchange', handleMove)
		return () => {
			observer.disconnect()
			window.removeEventListener('scroll', handleScroll)
			window.removeEventListener('resize', handleMove)
			window.removeEventListener('hashchange', handleMove)
		}
	}, [ueberschriften])

	// Keeps the current chapter in view in the tree, or the Teil if it has none. Not
	// `scrollIntoView`: that would scroll the page as well.
	React.useEffect(() => {
		const tree = treeRef.current
		const current =
			tree?.querySelector('[aria-current="location"]') ??
			tree?.querySelector('[aria-current="page"]')
		if (!tree || !current) return
		const frame = tree.getBoundingClientRect()
		const item = current.getBoundingClientRect()
		const fade = Number.parseFloat(getComputedStyle(tree).scrollPaddingBottom) || 0
		if (item.top >= frame.top && item.bottom <= frame.bottom - fade) return
		tree.scrollTop += item.top - frame.top - (frame.height - item.height) / 2
	}, [currentUeberschriftId])

	function handleUeberschriftOpen(id: string) {
		jumpRef.current = { hash: `#${id}`, isOver: false }
		setCurrentUeberschriftId(id)
	}

	return (
		<div
			ref={columnRef}
			data-slot="inhalts-leiste"
			data-pagefind-ignore=""
			className={cn(
				// Until the script knows the free height: the screen less the gap at the top.
				// eslint-disable-next-line restrictions/arbitrary-size-classes
				'sticky top-6 flex max-h-[calc(100dvh-1.5rem)] min-w-0 flex-col gap-4',
				className,
			)}
			{...props}
		>
			<div className="flex flex-col gap-2">
				<WerkAuswahl werke={werke} currentWerkId={werk.id} />
				<Link href={werk.url} className={cn(baumZiel, 'px-2 py-1.5 text-sm')}>
					{t('leseseite.zurWerkseite')}
				</Link>
			</div>
			{/* The lower edge fades out; the padding lets the last title scroll clear of it. */}
			<nav
				ref={treeRef}
				data-slot="inhalts-baum"
				aria-label={t('leseseite.inhaltVon', { werk: werk.title })}
				// The scrollbar takes the border token; no utility covers its colour.
				// eslint-disable-next-line restrictions/arbitrary-color-classes
				className="min-h-0 scroll-pb-24 [scrollbar-width:thin] [scrollbar-color:var(--border)_transparent] overflow-y-auto mask-b-from-[calc(100%-6rem)] pr-1 pb-24"
			>
				{onlyTeil ? (
					<BaumUeberschriftenListe
						ueberschriften={onlyTeil.ueberschriften}
						teilUrl={onlyTeil.url}
						currentId={currentUeberschriftId}
						onOpen={handleUeberschriftOpen}
					/>
				) : (
					<ul className="flex flex-col gap-1">
						{teile.map((teil, index) => (
							<React.Fragment key={teil.id}>
								{teil.isAnhang && !teile[index - 1]?.isAnhang && (
									<li className="px-2 pt-4 pb-1 text-sm font-medium">{t('leseseite.anhang')}</li>
								)}
								<BaumTeilZeile
									teil={teil}
									isCurrent={teil.id === currentTeilId}
									currentUeberschriftId={currentUeberschriftId}
									onUeberschriftOpen={handleUeberschriftOpen}
								/>
							</React.Fragment>
						))}
					</ul>
				)}
			</nav>
		</div>
	)
}

export { InhaltsLeiste }
