// The raw Pagefind JS API (ADR-0006): generated into `out/pagefind/` at
// index time, so it ships no `.d.ts` — this is the ambient shape, hand-typed
// from https://pagefind.app/docs/api/ and the generated bundle. Nothing
// outside this file imports it: search.ts is the one caller.
export interface PagefindResultData {
	url: string
	excerpt: string
	meta: Readonly<Record<string, string>>
	filters: Readonly<Record<string, readonly string[]>>
	sub_results: readonly {
		title: string
		url: string
		excerpt: string
		weighted_locations: readonly { balanced_score: number }[]
	}[]
}

export interface PagefindResultRef {
	id: string
	data: () => Promise<PagefindResultData>
}

export interface PagefindSearchResponse {
	results: readonly PagefindResultRef[]
}

export interface PagefindSearchOptions {
	filters: Readonly<Record<string, string>>
}

export interface PagefindApi {
	search: (term: string, options?: PagefindSearchOptions) => Promise<PagefindSearchResponse>
	preload: (term: string) => Promise<void>
}

// A string literal here would make TS try to resolve this as an on-disk
// module, which it can never be: `out/pagefind/` only exists after
// `pnpm search:index` runs on a built export. Going through this variable
// keeps `import()`'s result untyped (cast back to `PagefindApi` below)
// instead of a "Cannot find module" error.
const PAGEFIND_SCRIPT_PATH = '/pagefind/pagefind.js'

let pagefindPromise: Promise<PagefindApi> | undefined

// Loaded from the static export's own `/pagefind/pagefind.js` (ADR-0006: "no
// search in `next dev`", built by `pnpm search:index`), never from
// `node_modules/pagefind` — that package is only the indexing CLI. The
// import is a runtime URL, not a module Next's bundler should resolve at
// build time, hence both ignore comments (webpack and Turbopack read a
// different one). Memoized: every caller shares the one load.
export function loadPagefind(): Promise<PagefindApi> {
	pagefindPromise ??= import(
		/* webpackIgnore: true */
		/* turbopackIgnore: true */
		PAGEFIND_SCRIPT_PATH
	) as Promise<PagefindApi>
	return pagefindPromise
}
