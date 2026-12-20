'use client'

import { Dialog } from '@base-ui/react/dialog'
import { usePathname, useRouter } from 'next/navigation'
import type * as React from 'react'
import { useEffect, useId, useRef, useState } from 'react'

import { searchDialogHandle } from '@/components/search/search-dialog-handle'
import { flattenSearchOptions, searchOptionDomId } from '@/components/search/search-options'
import { type SearchPhase, SearchResults } from '@/components/search/search-results'
import { Icon } from '@/components/ui/icons'
import { t } from '@/lib/dictionary'
import { preloadSearch, search, type SearchHit, type SearchPage } from '@/lib/search'

// Figma T18 · Suche · Entscheidung und Verhalten: "the search starts at 2
// letters, 150 ms after the last key".
const MIN_QUERY_LENGTH = 2
const DEBOUNCE_MS = 150

function isEditableElement(target: EventTarget | null): boolean {
	if (!(target instanceof HTMLElement)) return false
	return target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable
}

interface SearchDialogProps {
	// For the Keine Treffer actions (ADR-0003: a Client Component can't read
	// the content graph itself); undefined only if the Seite were ever
	// removed, in which case SearchResults just omits that action.
	bibliothekUrl: string | undefined
	stadtplanUrl: string | undefined
}

// The one Suche dialog, mounted once in SiteShell: query, hits and loadMore
// live in this component's own state, not in the Popup it renders, so they
// survive the Popup unmounting on close and reopening on the same page
// (ADR-0006, acceptance: "query and results survive close and reopen …
// navigating to a result clears them"). SiteShell itself doesn't remount on
// every navigation — most routes share one layout.tsx — so the pathname
// effect below is what actually clears them on navigating to a result.
function SearchDialog({ bibliothekUrl, stadtplanUrl }: SearchDialogProps) {
	const router = useRouter()
	const pathname = usePathname()
	const listboxId = useId()
	const inputRef = useRef<HTMLInputElement>(null)
	const requestIdRef = useRef(0)
	const loadMoreRef = useRef<(() => Promise<SearchPage>) | null>(null)
	const preloadedRef = useRef(false)
	const previousPathnameRef = useRef(pathname)

	const [query, setQuery] = useState('')
	const [phase, setPhase] = useState<SearchPhase>('hint')
	const [hits, setHits] = useState<readonly SearchHit[]>([])
	const [total, setTotal] = useState(0)
	const [hasMore, setHasMore] = useState(false)
	const [activeIndex, setActiveIndex] = useState(-1)

	useEffect(() => {
		function clearOnNavigate() {
			requestIdRef.current += 1
			setQuery('')
			setPhase('hint')
			setHits([])
			setTotal(0)
			setHasMore(false)
			setActiveIndex(-1)
		}
		if (previousPathnameRef.current === pathname) return
		previousPathnameRef.current = pathname
		clearOnNavigate()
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
			setPhase('hint')
			setHits([])
			setTotal(0)
			setHasMore(false)
			setActiveIndex(-1)
		}

		function startLoading() {
			requestIdRef.current += 1
			setPhase('loading')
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
					setHits(response.hits)
					setTotal(response.total)
					setHasMore(response.hasMore)
					setActiveIndex(response.hits.length > 0 ? 0 : -1)
					setPhase(response.total === 0 ? 'empty' : 'results')
				},
				() => {
					if (requestIdRef.current !== requestId) return
					setPhase('error')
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
		setHits((previous) => [...previous, ...page.hits])
		setHasMore(page.hasMore)
	}

	function handleInputKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
		if (phase !== 'results') return
		const options = flattenSearchOptions(hits)

		if (event.key === 'ArrowDown') {
			event.preventDefault()
			setActiveIndex((index) => Math.min(index + 1, options.length - 1))
		} else if (event.key === 'ArrowUp') {
			event.preventDefault()
			setActiveIndex((index) => (index <= 0 ? -1 : index - 1))
		} else if (event.key === 'Enter') {
			event.preventDefault()
			const target = options[activeIndex] ?? options[0]
			if (!target) return
			searchDialogHandle.close()
			router.push(target.url)
		}
	}

	// 640px and the 720px max height are the dialog's own measurements (Figma
	// T18 · Suche · Entscheidung und Verhalten, "Layout and tokens").

	const popupClassName =
		'fixed inset-0 z-50 flex h-dvh w-full flex-col bg-popover text-popover-foreground transition duration-150 data-ending-style:opacity-0 data-starting-style:opacity-0 sm:inset-x-0 sm:inset-y-auto sm:top-24 sm:bottom-auto sm:mx-auto sm:h-auto sm:max-h-[min(720px,calc(100dvh-9rem))] sm:w-[640px] sm:rounded-xl sm:border sm:border-border'

	const statusText =
		phase === 'hint'
			? t('search.status.minLength')
			: phase === 'loading'
				? t('search.status.loading')
				: phase === 'error'
					? t('search.status.error')
					: total === 0
						? t('search.status.noResults', { query })
						: t('search.status.results', { count: total, query })

	return (
		<Dialog.Root handle={searchDialogHandle} onOpenChange={handleOpenChange}>
			<Dialog.Portal>
				<Dialog.Backdrop className="fixed inset-0 z-50 bg-foreground/50 transition-opacity duration-150 data-ending-style:opacity-0 data-starting-style:opacity-0" />
				<Dialog.Popup
					aria-label={t('search.dialogTitle')}
					initialFocus={inputRef}
					className={popupClassName}
				>
					<div className="flex items-center gap-2 border-b border-border px-4 py-3">
						<Icon iconName="search" className="shrink-0 text-muted-foreground" />
						<input
							ref={inputRef}
							role="combobox"
							aria-autocomplete="list"
							aria-expanded={phase === 'results' || phase === 'empty'}
							aria-controls={listboxId}
							aria-activedescendant={activeIndex >= 0 ? searchOptionDomId(activeIndex) : undefined}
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
						<Dialog.Close
							aria-label={t('search.close')}
							className="shrink-0 text-muted-foreground hover:text-foreground sm:hidden"
						>
							<Icon iconName="x" className="size-5" />
						</Dialog.Close>
					</div>

					<div
						role="status"
						aria-live="polite"
						className="border-b border-border px-4 py-2 text-sm text-muted-foreground"
					>
						{statusText}
					</div>

					<SearchResults
						id={listboxId}
						phase={phase}
						hits={hits}
						hasMore={hasMore}
						shownCount={hits.length}
						total={total}
						activeIndex={activeIndex}
						bibliothekUrl={bibliothekUrl}
						stadtplanUrl={stadtplanUrl}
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
				</Dialog.Popup>
			</Dialog.Portal>
		</Dialog.Root>
	)
}

export { SearchDialog }
