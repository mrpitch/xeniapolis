'use client'

import { cn } from 'cn'
import type * as React from 'react'

import { announcedStatus, type ResultsState } from '@/components/search/results-state'
import { baumZiel } from '@/components/teil/baum-ziel'
import { Icon } from '@/components/ui/icons'
import { t } from '@/lib/dictionary'

interface WerkSuchfeldProps extends Omit<React.ComponentProps<'search'>, 'results'> {
	readonly werkTitle: string
	readonly query: string
	readonly results: ResultsState
	readonly inputRef: React.Ref<HTMLInputElement>
	readonly onQueryChange: (query: string) => void
	readonly onQueryClear: () => void
	readonly onSearchStart: () => void
}

// The search field above the tree of the Leseseite (Figma 37123:11478, "Suchfeld") and
// the line that says what it found. 32px high in the column, 44px in the sheet.
function WerkSuchfeld({
	werkTitle,
	query,
	results,
	inputRef,
	onQueryChange,
	onQueryClear: handleQueryClear,
	onSearchStart: handleSearchStart,
	className,
	...props
}: WerkSuchfeldProps) {
	function handleChange(event: React.ChangeEvent<HTMLInputElement>) {
		onQueryChange(event.target.value)
	}

	return (
		<search data-slot="werk-suchfeld" className={cn('text-sm', className)} {...props}>
			<div
				data-slot="werk-suchfeld-eingabe"
				className="flex h-11 items-center gap-1.5 rounded-lg border border-input pl-2.5 has-[input:focus-visible]:border-ring has-[input:focus-visible]:ring-3 has-[input:focus-visible]:ring-ring/50 lg:h-8"
			>
				<Icon iconName="search" className="size-4 shrink-0 text-muted-foreground" />
				{/* Typed text is 16px below 1024px: iOS zooms the page into a smaller field. */}
				<input
					ref={inputRef}
					type="search"
					enterKeyHint="search"
					autoComplete="off"
					aria-label={t('leseseite.imWerkSuchen', { werk: werkTitle })}
					placeholder={t('leseseite.suchen')}
					value={query}
					onChange={handleChange}
					onFocus={handleSearchStart}
					className="h-full min-w-0 flex-1 bg-transparent pr-2.5 text-base outline-none placeholder:text-sm placeholder:text-muted-foreground lg:text-sm [&::-webkit-search-cancel-button]:hidden"
				/>
				{query !== '' && (
					<button
						type="button"
						aria-label={t('search.clear')}
						onClick={handleQueryClear}
						className={cn(
							baumZiel,
							'-my-px -mr-px flex size-11 shrink-0 cursor-pointer items-center justify-center text-muted-foreground hover:text-foreground lg:size-8',
						)}
					>
						<Icon iconName="x" className="size-4" />
					</button>
				)}
			</div>
			<noscript>
				<p className="px-2 pt-2 text-muted-foreground">{t('search.needsJavaScript')}</p>
			</noscript>
			<p className="px-2 wrap-break-word text-muted-foreground">
				<span role="status" className="block not-empty:pt-2">
					{query !== '' && announcedStatus(results, query)}
				</span>
				{results.phase === 'loading' && (
					<span aria-hidden="true" className="block pt-2">
						{t('search.status.loading')}
					</span>
				)}
			</p>
		</search>
	)
}

export { WerkSuchfeld }
