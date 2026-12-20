import Link from 'next/link'
import type * as React from 'react'

import { searchDialogHandle } from '@/components/search/search-dialog-handle'
import { hitStartIndices, searchOptionDomId } from '@/components/search/search-options'
import { SearchResultItem } from '@/components/search/search-result-item'
import { Button, buttonVariants } from '@/components/ui/button'
import { Icon } from '@/components/ui/icons'
import { t } from '@/lib/dictionary'
import type { SearchHit } from '@/lib/search'

type SearchPhase = 'hint' | 'loading' | 'results' | 'empty' | 'error'

interface SearchResultsProps {
	id: string
	phase: SearchPhase
	hits: readonly SearchHit[]
	hasMore: boolean
	shownCount: number
	total: number
	activeIndex: number
	bibliothekUrl: string | undefined
	stadtplanUrl: string | undefined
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
	phase,
	hits,
	hasMore,
	shownCount,
	total,
	activeIndex,
	bibliothekUrl,
	stadtplanUrl,
	onExampleSelect,
	onLoadMore: handleLoadMoreClick,
}: SearchResultsProps) {
	const hitIndices = hitStartIndices(hits)

	function handleExampleClick(event: React.MouseEvent<HTMLButtonElement>) {
		const example = event.currentTarget.dataset.example
		if (example) onExampleSelect(example)
	}

	return (
		<div id={id} role="listbox" className="min-h-0 flex-1 overflow-y-auto p-2">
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

			{phase === 'loading' &&
				Array.from({ length: 3 }, (_, index) => (
					<div
						key={index}
						aria-hidden="true"
						className="m-1 h-16 rounded-lg bg-muted motion-safe:animate-pulse"
					/>
				))}

			{phase === 'results' && (
				<>
					<ul className="flex flex-col gap-1">
						{hits.map((hit, index) => {
							const hitIndex = hitIndices[index] ?? 0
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
								{t('search.resultsShown', { shown: shownCount, total })}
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
				<SearchEmptyState bibliothekUrl={bibliothekUrl} stadtplanUrl={stadtplanUrl} />
			)}
		</div>
	)
}

interface SearchEmptyStateProps {
	bibliothekUrl: string | undefined
	stadtplanUrl: string | undefined
}

function SearchEmptyState({
	bibliothekUrl,
	stadtplanUrl,
}: SearchEmptyStateProps): React.JSX.Element {
	function handleNavigate() {
		searchDialogHandle.close()
	}

	return (
		<div className="flex flex-col gap-3 p-3 text-sm text-muted-foreground">
			<p>{t('search.noResults.hint')}</p>
			<div className="flex flex-wrap gap-2">
				{bibliothekUrl && (
					<Link
						href={bibliothekUrl}
						onClick={handleNavigate}
						className={buttonVariants({ variant: 'outline', size: 'sm' })}
					>
						{t('search.noResults.toBibliothek')}
						<Icon iconName="arrowRight" data-icon="inline-end" />
					</Link>
				)}
				{stadtplanUrl && (
					<Link
						href={stadtplanUrl}
						onClick={handleNavigate}
						className={buttonVariants({ variant: 'outline', size: 'sm' })}
					>
						{t('search.noResults.toStadtplan')}
						<Icon iconName="arrowRight" data-icon="inline-end" />
					</Link>
				)}
			</div>
		</div>
	)
}

export { type SearchPhase, SearchResults }
