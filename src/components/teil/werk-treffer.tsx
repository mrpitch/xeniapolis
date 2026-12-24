'use client'

import { cn } from 'cn'
import Link from 'next/link'
import * as React from 'react'

import type { ResultsState } from '@/components/search/results-state'
import { SearchExcerpt } from '@/components/search/search-excerpt'
import { baumFenster } from '@/components/teil/baum-fenster'
import { baumZiel } from '@/components/teil/baum-ziel'
import { ueberschriftTitel } from '@/components/teil/ueberschrift-titel'
import { Button } from '@/components/ui/button'
import { Icon } from '@/components/ui/icons'
import { t } from '@/lib/dictionary'
import { jumpFromPlace } from '@/lib/reading-place'
import type { SearchHit } from '@/lib/search'

interface WerkTrefferProps extends Omit<React.ComponentProps<'section'>, 'results'> {
	readonly results: ResultsState
	readonly onLoadMore: () => Promise<void>
	// Reports the address of a hit opened in this tab.
	readonly onHitOpen: (url: string) => void
}

interface TrefferLinkProps extends React.ComponentProps<typeof Link> {
	readonly href: string
	readonly onHitOpen: (url: string) => void
}

function TrefferLink({ href, onHitOpen, className, ...props }: TrefferLinkProps) {
	function handleNavigate(event: { preventDefault: () => void }) {
		jumpFromPlace(href, event)
		onHitOpen(href)
	}

	return (
		<Link
			href={href}
			onNavigate={handleNavigate}
			className={cn(baumZiel, 'px-2 py-3 text-sm wrap-break-word lg:py-1.5', className)}
			{...props}
		/>
	)
}

// A long Teil can match under dozens of headings, so a hit lists this many and
// folds the rest away (issue #337). A rest of one would save nothing.
const LISTED = 5

function ChapterLinks({
	items,
	onHitOpen: handleHitOpen,
}: {
	readonly items: SearchHit['subResults']
	readonly onHitOpen: (url: string) => void
}) {
	return (
		<ul className="ml-2 border-l border-border pl-1">
			{items.map((item) => (
				<li key={item.url}>
					<TrefferLink href={item.url} onHitOpen={handleHitOpen} className="block">
						{ueberschriftTitel(item.title)}
					</TrefferLink>
				</li>
			))}
		</ul>
	)
}

// The page with its best chapter and the text found there, then the other chapters
// that match, by title alone: the column is only 240px wide.
function Treffer({
	hit: { url, title, teil, type, excerpt, subResults },
	onHitOpen: handleHitOpen,
}: {
	readonly hit: SearchHit
	readonly onHitOpen: (url: string) => void
}) {
	const chapters = subResults.filter((item) => item.url.includes('#'))
	const best = chapters.find((item) => item.url === url)
	const others = chapters.filter((item) => item !== best)
	const listed = others.length > LISTED + 1 ? LISTED : others.length
	const folded = others.slice(listed)

	return (
		<li data-slot="werk-treffer-eintrag" className="flex flex-col">
			<TrefferLink href={url} onHitOpen={handleHitOpen} className="flex flex-col gap-1">
				<span className="font-mono text-xs text-muted-foreground">{teil ?? type}</span>
				<span className="font-medium">{title}</span>
				{best && <span>{ueberschriftTitel(best.title)}</span>}
				<SearchExcerpt html={excerpt} />
			</TrefferLink>
			{listed > 0 && <ChapterLinks items={others.slice(0, listed)} onHitOpen={handleHitOpen} />}
			{folded.length > 0 && (
				<details className="group/weitere">
					<summary
						className={cn(
							baumZiel,
							'flex cursor-pointer list-none items-center gap-1 px-2 py-3 text-sm font-medium lg:py-1.5 [&::-webkit-details-marker]:hidden',
						)}
					>
						{t('werk.weitereUeberschriften', { count: folded.length })}
						<Icon
							iconName="chevronDown"
							className="size-4 shrink-0 group-open/weitere:rotate-180 motion-safe:transition-transform"
						/>
					</summary>
					<ChapterLinks items={folded} onHitOpen={handleHitOpen} />
				</details>
			)}
		</li>
	)
}

// What the search field of the Leseseite found, in the place of the tree (issue #325).
function WerkTreffer({
	results: { phase, hits, total, hasMore },
	onLoadMore,
	onHitOpen: handleHitOpen,
	className,
	...props
}: WerkTrefferProps) {
	const fensterRef = React.useRef<HTMLElement>(null)
	const listRef = React.useRef<HTMLUListElement>(null)
	const firstNewRef = React.useRef<number | undefined>(undefined)

	// The best hits of a new query are at the top, wherever the reader had scrolled to.
	React.useEffect(() => {
		if (phase === 'loading' && fensterRef.current) fensterRef.current.scrollTop = 0
	}, [phase])

	// "Mehr anzeigen" moves down or goes, so the first new hit takes the focus.
	React.useEffect(() => {
		// A new query ends the wait: its hits must not take the focus from the field.
		if (phase === 'results' && firstNewRef.current !== undefined) {
			listRef.current?.children[firstNewRef.current]?.querySelector('a')?.focus()
		}
		firstNewRef.current = undefined
	}, [hits, phase])

	// A reader who moves on while the hits load keeps their place. When the button itself
	// goes, the focus goes nowhere.
	function handleLoadMoreBlur(event: React.FocusEvent) {
		if (event.relatedTarget) firstNewRef.current = undefined
	}

	async function handleLoadMore() {
		firstNewRef.current = hits.length
		await onLoadMore()
	}

	return (
		<section
			ref={fensterRef}
			data-slot="werk-treffer"
			aria-label={t('search.resultsLabel')}
			className={cn(baumFenster, className)}
			{...props}
		>
			{hits.length > 0 && phase !== 'error' && (
				<ul ref={listRef} className="flex flex-col gap-2">
					{hits.map((hit) => (
						<Treffer key={hit.id} hit={hit} onHitOpen={handleHitOpen} />
					))}
				</ul>
			)}
			{phase === 'results' && hasMore && (
				<div className="flex flex-col items-start gap-2 px-2 pt-4">
					<span className="font-mono text-xs text-muted-foreground">
						{t('search.resultsShown', { shown: hits.length, total })}
					</span>
					<Button
						type="button"
						variant="outline"
						size="sm"
						onClick={handleLoadMore}
						onBlur={handleLoadMoreBlur}
						className="h-11 lg:h-7"
					>
						{t('search.loadMore')}
						<Icon iconName="arrowRight" data-icon="inline-end" />
					</Button>
				</div>
			)}
			{phase === 'empty' && (
				<p className="px-2 text-sm text-muted-foreground">{t('search.noResults.hint')}</p>
			)}
		</section>
	)
}

export { WerkTreffer }
