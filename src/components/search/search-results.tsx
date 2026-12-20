import Link from 'next/link'
import type * as React from 'react'

import { type ResultsState } from '@/components/search/results-state'
import { searchDialogHandle } from '@/components/search/search-dialog-handle'
import { layoutSearchOptions, searchOptionDomId } from '@/components/search/search-options'
import { SearchResultItem } from '@/components/search/search-result-item'
import { Button, buttonVariants } from '@/components/ui/button'
import { Icon } from '@/components/ui/icons'
import { t } from '@/lib/dictionary'

// The Keine Treffer actions' targets (ADR-0003: a Client Component can't read
// the content graph itself); a link is undefined only if its Seite were ever
// removed, in which case its action is just omitted.
interface SearchFallbackLinks {
	bibliothek: string | undefined
	stadtplan: string | undefined
}

interface SearchResultsProps {
	id: string
	results: ResultsState
	fallbackLinks: SearchFallbackLinks
	onExampleSelect: (example: string) => void
	onLoadMore: () => Promise<void>
}

const EXAMPLE_QUERIES = [
	'search.hint.example.netzwerk',
	'search.hint.example.rundgang',
	'search.hint.example.chronik',
	'search.hint.example.wissensstadt',
] as const

// The Ergebnisse region (Figma T18 · Suche): the Leer hint with example
// queries, a loading skeleton, the Treffer list with Mehr anzeigen, or the
// Keine Treffer / Fehler state. Always rendered (role="listbox"), even when
// it holds no options, so the input's aria-controls keeps resolving.
function SearchResults({
	id,
	results,
	fallbackLinks,
	onExampleSelect,
	onLoadMore: handleLoadMoreClick,
}: SearchResultsProps) {
	const { phase, hits, hasMore, total, activeIndex } = results
	const { hitStarts } = layoutSearchOptions(hits)

	function handleExampleClick(event: React.MouseEvent<HTMLButtonElement>) {
		const example = event.currentTarget.dataset.example
		if (example) onExampleSelect(example)
	}

	return (
		<div
			id={id}
			role="listbox"
			aria-label={t('search.resultsLabel')}
			className="min-h-0 flex-1 overflow-y-auto p-2"
		>
			{phase === 'hint' && (
				<div className="flex flex-col gap-3 p-3 text-sm text-muted-foreground">
					<p>{t('search.hint.intro')}</p>
					<div className="flex flex-col gap-2">
						<span className="text-xs text-muted-foreground">{t('search.hint.examplesLabel')}</span>
						<div className="flex flex-wrap gap-2">
							{EXAMPLE_QUERIES.map((key) => {
								const example = t(key)
								return (
									<Button
										key={key}
										type="button"
										variant="outline"
										size="sm"
										data-example={example}
										onClick={handleExampleClick}
									>
										{example}
										<Icon iconName="arrowRight" data-icon="inline-end" />
									</Button>
								)
							})}
						</div>
					</div>
				</div>
			)}

			{phase === 'loading' && (
				<div aria-hidden="true" className="flex flex-col gap-1">
					{Array.from({ length: 3 }, (_, index) => (
						<SearchResultSkeleton key={index} />
					))}
				</div>
			)}

			{phase === 'results' && (
				<>
					<ul className="flex flex-col gap-1">
						{hits.map((hit, index) => {
							const hitIndex = hitStarts[index] ?? 0
							const subResultDomIds = hit.subResults.map((_, i) =>
								searchOptionDomId(hitIndex + 1 + i),
							)
							return (
								<SearchResultItem
									key={hit.id}
									hit={hit}
									hitDomId={searchOptionDomId(hitIndex)}
									hitActive={activeIndex === hitIndex}
									subResultDomIds={subResultDomIds}
									activeSubResultIndex={activeIndex - hitIndex - 1}
								/>
							)
						})}
					</ul>
					{hasMore && (
						<div className="flex items-center justify-between gap-3 p-3">
							<span className="font-mono text-xs text-muted-foreground">
								{t('search.resultsShown', { shown: hits.length, total })}
							</span>
							<Button type="button" variant="outline" size="sm" onClick={handleLoadMoreClick}>
								{t('search.loadMore')}
								<Icon iconName="arrowRight" data-icon="inline-end" />
							</Button>
						</div>
					)}
				</>
			)}

			{(phase === 'empty' || phase === 'error') && (
				<SearchEmptyState fallbackLinks={fallbackLinks} />
			)}
		</div>
	)
}

// A loading row shaped like a Treffer — Badge and place, title, two excerpt
// lines — so the list doesn't jump when the results replace it.
function SearchResultSkeleton() {
	return (
		<div className="flex flex-col gap-2 px-3 py-2.5 motion-safe:animate-pulse">
			<div className="h-5 w-24 rounded-full bg-muted" />
			<div className="h-6 w-2/3 rounded-sm bg-muted" />
			<div className="h-4 w-full rounded-sm bg-muted" />
			<div className="h-4 w-4/5 rounded-sm bg-muted" />
		</div>
	)
}

interface SearchEmptyStateProps {
	fallbackLinks: SearchFallbackLinks
}

function SearchEmptyState({ fallbackLinks }: SearchEmptyStateProps): React.JSX.Element {
	function handleNavigate() {
		searchDialogHandle.close()
	}

	const actions = [
		{ url: fallbackLinks.bibliothek, label: t('search.noResults.toBibliothek') },
		{ url: fallbackLinks.stadtplan, label: t('search.noResults.toStadtplan') },
	]

	return (
		<div className="flex flex-col gap-3 p-3 text-sm text-muted-foreground">
			<p>{t('search.noResults.hint')}</p>
			<div className="flex flex-wrap gap-2">
				{actions.map(
					({ url, label }) =>
						url && (
							<Link
								key={url}
								href={url}
								onClick={handleNavigate}
								className={buttonVariants({ variant: 'outline', size: 'sm' })}
							>
								{label}
								<Icon iconName="arrowRight" data-icon="inline-end" />
							</Link>
						),
				)}
			</div>
		</div>
	)
}

export { type SearchFallbackLinks, SearchResults }
