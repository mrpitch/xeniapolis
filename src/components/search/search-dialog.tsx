'use client'

import { usePathname, useRouter } from 'next/navigation'
import type * as React from 'react'
import { useEffect, useId, useRef, useState } from 'react'

import {
	announcedStatus,
	appendPage,
	HINT_STATE,
	type ResultsState,
} from '@/components/search/results-state'
import { searchDialogHandle } from '@/components/search/search-dialog-handle'
import { layoutSearchOptions, searchOptionDomId } from '@/components/search/search-options'
import { type SearchFallbackLinks, SearchResults } from '@/components/search/search-results'
import {
	Dialog,
	DialogBackdrop,
	DialogClose,
	DialogPopup,
	DialogPortal,
} from '@/components/ui/dialog'
import { Icon } from '@/components/ui/icons'
import { t } from '@/lib/dictionary'
import { preloadSearch, search, type SearchPage } from '@/lib/search'

// Figma T18 · Suche · Entscheidung und Verhalten: "the search starts at 2
// letters, 150 ms after the last key".
const MIN_QUERY_LENGTH = 2
const DEBOUNCE_MS = 150

function isEditableElement(target: EventTarget | null): boolean {
	if (!(target instanceof HTMLElement)) return false
	return target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable
}

// Desktop and mobile Header each mount their own Suche button for this one
// dialog (search-dialog-handle.ts); only one is ever visible at a time via
// CSS. Returning focus to "the opener" (issue #282) means whichever of the
// two is on screen when the dialog closes, not necessarily the one that was
// focused before a keyboard shortcut opened it.
function visibleSearchTrigger(): HTMLElement | undefined {
	return Array.from(document.querySelectorAll<HTMLElement>('[data-search-trigger]')).find(
		(trigger) => trigger.offsetParent !== null,
	)
}

interface SearchDialogProps {
	fallbackLinks: SearchFallbackLinks
}

// The one Suche dialog, mounted once in SiteShell: query, hits and loadMore
// live in this component's own state, not in the Popup it renders, so they
// survive the Popup unmounting on close and reopening on the same page
// (ADR-0006, acceptance: "query and results survive close and reopen …
// navigating to a result clears them"). SiteShell itself doesn't remount on
// every navigation — most routes share one layout.tsx — so the pathname
// effect below is what actually clears them on navigating to a result.
function SearchDialog({ fallbackLinks }: SearchDialogProps) {
	const router = useRouter()
	const pathname = usePathname()
	const listboxId = useId()
	const inputRef = useRef<HTMLInputElement>(null)
	const requestIdRef = useRef(0)
	const loadMoreRef = useRef<(() => Promise<SearchPage>) | null>(null)
	const preloadedRef = useRef(false)
	const previousPathnameRef = useRef(pathname)

	const [query, setQuery] = useState('')
	const [results, setResults] = useState<ResultsState>(HINT_STATE)

	useEffect(() => {
		if (previousPathnameRef.current === pathname) return
		previousPathnameRef.current = pathname
		requestIdRef.current += 1
		setQuery('')
		setResults(HINT_STATE)
	}, [pathname])

	useEffect(() => {
		function handleGlobalKeyDown(event: KeyboardEvent) {
			const isOpenShortcut = (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k'
			const isSlashShortcut = event.key === '/' && !isEditableElement(event.target)
			if (!isOpenShortcut && !isSlashShortcut) return
			event.preventDefault()
			searchDialogHandle.open(null)
		}
		document.addEventListener('keydown', handleGlobalKeyDown)
		return () => document.removeEventListener('keydown', handleGlobalKeyDown)
	}, [])

	useEffect(() => {
		function resetToHint() {
			requestIdRef.current += 1
			setResults(HINT_STATE)
		}

		function startLoading() {
			requestIdRef.current += 1
			setResults((previous) => ({ ...previous, phase: 'loading' }))
			return requestIdRef.current
		}

		if (query.trim().length < MIN_QUERY_LENGTH) {
			resetToHint()
			return
		}

		const requestId = startLoading()

		const timer = setTimeout(() => {
			void search(query).then(
				(response) => {
					if (requestIdRef.current !== requestId) return
					loadMoreRef.current = response.loadMore
					setResults({
						phase: response.total === 0 ? 'empty' : 'results',
						hits: response.hits,
						total: response.total,
						hasMore: response.hasMore,
						activeIndex: response.hits.length > 0 ? 0 : -1,
					})
				},
				() => {
					if (requestIdRef.current !== requestId) return
					setResults((previous) => ({ ...previous, phase: 'error' }))
				},
			)
		}, DEBOUNCE_MS)

		return () => clearTimeout(timer)
	}, [query])

	function handleOpenChange(open: boolean) {
		if (!open || preloadedRef.current) return
		preloadedRef.current = true
		void preloadSearch()
	}

	function handleClear() {
		setQuery('')
		inputRef.current?.focus()
	}

	function handleExampleSelect(example: string) {
		setQuery(example)
	}

	function handleQueryChange(event: React.ChangeEvent<HTMLInputElement>) {
		setQuery(event.target.value)
	}

	async function handleLoadMore() {
		const loadMore = loadMoreRef.current
		if (!loadMore) return
		const page = await loadMore()
		setResults((previous) => appendPage(previous, page))
	}

	function handleInputKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
		if (results.phase !== 'results') return
		const { urls } = layoutSearchOptions(results.hits)

		if (event.key === 'ArrowDown') {
			event.preventDefault()
			setResults((previous) => ({
				...previous,
				activeIndex: Math.min(previous.activeIndex + 1, urls.length - 1),
			}))
		} else if (event.key === 'ArrowUp') {
			event.preventDefault()
			setResults((previous) => ({
				...previous,
				activeIndex: previous.activeIndex <= 0 ? -1 : previous.activeIndex - 1,
			}))
		} else if (event.key === 'Enter') {
			event.preventDefault()
			const target = urls[results.activeIndex] ?? urls[0]
			if (!target) return
			searchDialogHandle.close()
			router.push(target)
		}
	}

	// 640px and the 720px max height are the dialog's own measurements (Figma
	// T18 · Suche · Entscheidung und Verhalten, "Layout and tokens"); the rest
	// of DialogPopup's own default className covers position, colour and
	// transition.
	const popupClassName =
		'relative inset-0 flex h-dvh w-full flex-col sm:inset-x-0 sm:inset-y-auto sm:top-24 sm:bottom-auto sm:mx-auto sm:h-auto sm:max-h-[min(720px,calc(100dvh-9rem))] sm:w-[640px] sm:rounded-xl sm:border sm:border-border'

	return (
		<Dialog handle={searchDialogHandle} onOpenChange={handleOpenChange}>
			<DialogPortal>
				<DialogBackdrop />
				<DialogPopup
					aria-label={t('search.dialogTitle')}
					initialFocus={inputRef}
					finalFocus={visibleSearchTrigger}
					className={popupClassName}
				>
					<div className="flex items-center gap-2 border-b border-border px-4 py-3 focus-within:border-b-2 focus-within:border-b-ring">
						<Icon iconName="search" className="shrink-0 text-muted-foreground" />
						<input
							ref={inputRef}
							role="combobox"
							aria-autocomplete="list"
							aria-label={t('search.inputLabel')}
							aria-expanded={results.phase === 'results' || results.phase === 'empty'}
							aria-controls={listboxId}
							aria-activedescendant={
								results.activeIndex >= 0 ? searchOptionDomId(results.activeIndex) : undefined
							}
							value={query}
							onChange={handleQueryChange}
							onKeyDown={handleInputKeyDown}
							placeholder={t('search.inputPlaceholder')}
							className="h-6 min-w-0 flex-1 bg-transparent text-base text-foreground outline-none placeholder:text-muted-foreground sm:text-sm"
						/>
						{query.length > 0 && (
							<button
								type="button"
								aria-label={t('search.clear')}
								onClick={handleClear}
								className="shrink-0 text-muted-foreground hover:text-foreground"
							>
								<Icon iconName="x" className="size-4" />
							</button>
						)}
						<kbd
							aria-hidden="true"
							className="hidden shrink-0 rounded-sm border border-border px-1.5 py-0.5 font-mono text-xs text-muted-foreground sm:inline-block"
						>
							{t('search.hints.escKey')}
						</kbd>
					</div>

					<div className="border-b border-border px-4 py-2 text-sm text-muted-foreground">
						<span role="status" aria-live="polite">
							{announcedStatus(results, query)}
						</span>
						{results.phase === 'loading' && (
							<span aria-hidden="true">{t('search.status.loading')}</span>
						)}
					</div>

					<SearchResults
						id={listboxId}
						results={results}
						fallbackLinks={fallbackLinks}
						onExampleSelect={handleExampleSelect}
						onLoadMore={handleLoadMore}
					/>

					<div className="hidden shrink-0 items-center gap-4 border-t border-border px-4 py-2 font-mono text-xs text-muted-foreground sm:flex">
						<span className="flex items-center gap-1.5">
							<kbd className="rounded-sm border border-border px-1 py-0.5">↑</kbd>
							<kbd className="rounded-sm border border-border px-1 py-0.5">↓</kbd>
							{t('search.hints.select')}
						</span>
						<span className="flex items-center gap-1.5">
							<kbd className="rounded-sm border border-border px-1 py-0.5">↵</kbd>
							{t('search.hints.open')}
						</span>
						<span className="flex items-center gap-1.5">
							<kbd className="rounded-sm border border-border px-1 py-0.5">
								{t('search.hints.escKey')}
							</kbd>
							{t('search.hints.close')}
						</span>
					</div>

					{/* Last in the markup, not in the input row with Leeren, so Tab reaches it
					    after Mehr anzeigen (Figma T18 · Suche · Entscheidung und Verhalten,
					    Focus: "Tab order: input, Leeren, Mehr anzeigen, Schließen, back to the
					    input"); absolutely positioned back into the input row's own spot
					    (sm:hidden — it only ever shows below 640, where the row's height and
					    padding are fixed). */}
					<DialogClose
						aria-label={t('search.close')}
						className="absolute top-3 right-4 flex size-9 items-center justify-center text-muted-foreground hover:text-foreground sm:hidden"
					>
						<Icon iconName="x" className="size-5" />
					</DialogClose>
				</DialogPopup>
			</DialogPortal>
		</Dialog>
	)
}

export { SearchDialog }
