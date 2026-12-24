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
import { rememberPlace } from '@/lib/reading-place'

// What the Leseseite knows of the Werk around its Teil.
interface WerkInhalt {
	readonly werke: readonly AuswahlWerk[]
	readonly werk: { readonly id: string; readonly title: string; readonly url: string }
	readonly teile: readonly BaumTeil[]
	readonly currentTeilId: string
}

interface InhaltsBaumProps extends React.ComponentProps<'div'>, WerkInhalt {
	// The H2 or H3 the reader is at.
	readonly currentUeberschriftId?: string
	readonly onUeberschriftOpen?: (id: string) => void
	readonly onTeilOpen?: () => void
}

// Scrolls the tree to the current chapter, or to the Teil if it has none. Not
// `scrollIntoView`: that would scroll the page as well.
function showCurrent(tree: HTMLElement) {
	const current =
		tree.querySelector('[aria-current="location"]') ?? tree.querySelector('[aria-current="page"]')
	if (!current) return
	const frame = tree.getBoundingClientRect()
	const item = current.getBoundingClientRect()
	const fade = Number.parseFloat(getComputedStyle(tree).scrollPaddingBottom) || 0
	if (item.top >= frame.top && item.bottom <= frame.bottom - fade) return
	tree.scrollTop += item.top - frame.top - (frame.height - item.height) / 2
}

// The Werk selector, the link to the page of the Werk and the tree of its Teile, in
// the column of the Leseseite (InhaltsLeiste) and in the sheet below 1024px
// (InhaltsSheet). A Werk with one Teil shows the chapters alone. The tree scrolls in
// itself, in the height its parent leaves it.
function InhaltsBaum({
	werke,
	werk,
	teile,
	currentTeilId,
	currentUeberschriftId,
	onUeberschriftOpen: handleUeberschriftOpen,
	onTeilOpen: handleTeilOpen,
	className,
	...props
}: InhaltsBaumProps) {
	const treeRef = React.useRef<HTMLElement>(null)
	const [onlyTeil] = teile.length === 1 ? teile : []

	React.useEffect(() => {
		if (treeRef.current) showCurrent(treeRef.current)
	}, [currentUeberschriftId])

	// The column is hidden below 1024px, where nothing can scroll it: it catches up
	// once the window gets wide enough.
	React.useEffect(() => {
		const tree = treeRef.current
		if (!tree) return
		let wasHidden = tree.clientHeight === 0
		const observer = new ResizeObserver(() => {
			const isHidden = tree.clientHeight === 0
			if (wasHidden && !isHidden) showCurrent(tree)
			wasHidden = isHidden
		})
		observer.observe(tree)
		return () => observer.disconnect()
	}, [])

	function handleWerkOpen() {
		rememberPlace()
	}

	return (
		<div
			data-slot="inhalts-baum"
			className={cn('flex min-h-0 flex-1 flex-col gap-4', className)}
			{...props}
		>
			<div className="flex flex-col gap-2">
				<WerkAuswahl werke={werke} currentWerkId={werk.id} />
				<Link
					href={werk.url}
					onNavigate={handleWerkOpen}
					className={cn(baumZiel, 'px-2 py-3 text-sm lg:py-1.5')}
				>
					{t('leseseite.zurWerkseite')}
				</Link>
			</div>
			{/* The lower edge fades out; the padding lets the last title scroll clear of it. */}
			<nav
				ref={treeRef}
				aria-label={t('leseseite.inhaltVon', { werk: werk.title })}
				// The scrollbar takes the border token; no utility covers its colour.
				// eslint-disable-next-line restrictions/arbitrary-color-classes
				className="min-h-0 scroll-pb-24 [scrollbar-width:thin] [scrollbar-color:var(--border)_transparent] overflow-y-auto overscroll-contain mask-b-from-[calc(100%-min(6rem,25%))] pr-1 pb-24"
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
									onTeilOpen={handleTeilOpen}
								/>
							</React.Fragment>
						))}
					</ul>
				)}
			</nav>
		</div>
	)
}

export { InhaltsBaum, type WerkInhalt }
