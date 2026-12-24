'use client'

import { cn } from 'cn'
import Link from 'next/link'
import * as React from 'react'

import { useSearch } from '@/components/search/use-search'
import { baumFenster } from '@/components/teil/baum-fenster'
import { BaumTeilZeile } from '@/components/teil/baum-teil-zeile'
import type { BaumTeil } from '@/components/teil/baum-teile'
import { BaumUeberschriftenListe } from '@/components/teil/baum-ueberschriften-liste'
import { baumZiel } from '@/components/teil/baum-ziel'
import { type AuswahlWerk, WerkAuswahl } from '@/components/teil/werk-auswahl'
import { WerkSuchfeld } from '@/components/teil/werk-suchfeld'
import { WerkTreffer } from '@/components/teil/werk-treffer'
import { t } from '@/lib/dictionary'
import { rememberPlace } from '@/lib/reading-place'

// What the Leseseite knows of the Werk around its Teil.
interface WerkInhalt {
	readonly werke: readonly AuswahlWerk[]
	readonly werk: {
		readonly id: string
		readonly title: string
		readonly url: string
		// The title the search index has for it.
		readonly indexTitle: string
	}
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

// The Werk selector, the search field, the link to the page of the Werk and the tree
// of its Teile, in the column of the Leseseite (InhaltsLeiste) and in the sheet below
// 1024px (InhaltsSheet). A Werk with one Teil shows the chapters alone. The tree
// scrolls in itself, in the height its parent leaves it. During a search the hits take
// its place; it stays mounted, so that the opened Teile stay open.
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
	const {
		query,
		results,
		setQuery: handleQueryChange,
		loadMore: handleLoadMore,
		preload: handleSearchStart,
	} = useSearch({ werk: werk.indexTitle })
	const inputRef = React.useRef<HTMLInputElement>(null)
	const isSearching = results.phase !== 'hint'
	const [onlyTeil] = teile.length === 1 ? teile : []

	React.useEffect(() => {
		if (treeRef.current) showCurrent(treeRef.current)
	}, [currentUeberschriftId])

	// The tree is hidden during a search, and in the column below 1024px. Nothing can
	// scroll it then: it catches up once it shows again.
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

	function handleQueryClear() {
		handleQueryChange('')
		inputRef.current?.focus()
	}

	// Escape first empties the field, also from a hit or the link
	// above the hits. Only the next one reaches the
	// sheet and closes it.
	function handleSearchKeyDown(event: React.KeyboardEvent) {
		if (event.key !== 'Escape' || query === '') return
		event.preventDefault()
		event.stopPropagation()
		handleQueryClear()
	}

	// A hit on another page takes the whole tree with it; one on this page is a jump.
	function handleHitOpen(url: string) {
		const [path, ueberschriftId] = url.split('#')
		if (path !== teile.find(({ id }) => id === currentTeilId)?.url) return
		if (ueberschriftId) handleUeberschriftOpen?.(ueberschriftId)
		else handleTeilOpen?.()
	}

	return (
		<div
			data-slot="inhalts-baum"
			className={cn('flex min-h-0 flex-1 flex-col gap-4', className)}
			{...props}
		>
			<div className="flex flex-col gap-2">
				<WerkAuswahl werke={werke} currentWerkId={werk.id} />
				<WerkSuchfeld
					werkTitle={werk.title}
					query={query}
					results={results}
					inputRef={inputRef}
					onKeyDown={handleSearchKeyDown}
					onQueryClear={handleQueryClear}
					onQueryChange={handleQueryChange}
					onSearchStart={handleSearchStart}
				/>
				<Link
					href={werk.url}
					onNavigate={handleWerkOpen}
					onKeyDown={handleSearchKeyDown}
					className={cn(baumZiel, 'px-2 py-3 text-sm lg:py-1.5')}
				>
					{t('leseseite.zurWerkseite')}
				</Link>
			</div>
			{isSearching && (
				<WerkTreffer
					onKeyDown={handleSearchKeyDown}
					results={results}
					onLoadMore={handleLoadMore}
					onHitOpen={handleHitOpen}
				/>
			)}
			<nav
				ref={treeRef}
				aria-label={t('leseseite.inhaltVon', { werk: werk.title })}
				hidden={isSearching}
				className={baumFenster}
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
