import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { expect, type Locator, type Page, test } from 'playwright/test'

declare global {
	interface Window {
		__pagefindCalls?: { term: string; total: number }[]
	}
}

// Playwright check for the query-rewrite layer (issue #283) against the real
// built index, the same way e2e/search.spec.ts (#281) checks the dialog
// mechanics: served by `pnpm serve:out` (playwright.config.ts's webServer),
// after `pnpm build` has run `search:index`.
//
// A result-count or ranking difference alone is not reliable evidence that
// the rewrite ran it: checked directly against the real index, Pagefind's
// own `force_language: de` already folds ASCII ue/oe/ae/ss to ü/ö/ä/ß for
// matching (`für`/`fuer`, `Straße`/`strasse` return the identical result set
// with no rewrite involved), and the one page with `Wissensgesellschaft`
// also contains the bare word `Gesellschaft` several times over, so plain
// `Gesellschaft` alone already ranks it without any rewrite. A test that
// only compares final result counts or rankings for those two cases would
// pass identically with `rewriteQuery` deleted.
//
// So instead, each test below intercepts the real `pagefind.js` the browser
// loads and records every term `search()` (src/lib/search/search.ts) sends
// on to Pagefind — the real wasm index still does the real search, nothing
// is stubbed, only observed. A term that reaches Pagefind only because
// `rewriteQuery` added it (`wissensgesellschaft`, `straße`) is then asserted
// directly: that term, run for real against `out/pagefind/`, finds the page
// the issue names. Delete `rewriteQuery` and that term is never sent, so
// these assertions fail where a result-count check alone would not.
const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const PAGEFIND_JS = readFileSync(path.join(repoRoot, 'out/pagefind/pagefind.js'), 'utf8')

async function interceptPagefindCalls(page: Page): Promise<void> {
	// Served under a different name so the wrapper below can import the real
	// module's exports under aliases; `options({ basePath })` below replaces
	// the base-path detection the real module would otherwise do from its own
	// script URL (which would resolve wrongly once it is not served as
	// `pagefind.js` itself).
	await page.route('**/pagefind/_original/pagefind.js', (route) =>
		route.fulfill({ body: PAGEFIND_JS, contentType: 'text/javascript' }),
	)
	await page.route('**/pagefind/pagefind.js', (route) =>
		route.fulfill({
			contentType: 'text/javascript',
			body: `
				import { options as realOptions, search as realSearch, preload as realPreload } from '/pagefind/_original/pagefind.js'
				await realOptions({ basePath: '/pagefind/' })
				window.__pagefindCalls = []
				export async function search(term, opts) {
					const result = await realSearch(term, opts)
					window.__pagefindCalls.push({ term, total: result.results.length })
					return result
				}
				export const preload = realPreload
			`,
		}),
	)
}

async function pagefindCalls(page: Page): Promise<readonly { term: string; total: number }[]> {
	return page.evaluate(() => window.__pagefindCalls ?? [])
}

// The status text is "{count} Treffer für „{query}“" (src/lib/dictionary/de.ts)
// — it names the query typed, so two different queries never produce equal
// text even with the same hit count. Compare the leading count instead.
async function hitCount(status: Locator): Promise<number> {
	await expect(status).toHaveText(/^\d+ Treffer/)
	const text = await status.textContent()
	return Number(/^(\d+)\s/.exec(text ?? '')?.[1])
}

async function openSearch(page: Page) {
	await page.goto('/wissensstadt')
	await page.getByRole('button', { name: 'Suche öffnen' }).click()
	return page.getByRole('dialog', { name: 'Suche' })
}

// Pagefind ranks are not something this rewrite controls, so a target hit a
// handful of pages down needs "Mehr anzeigen" clicked until it loads. Each
// click is itself awaited (not raced against the option appearing) so a
// slow render never gets read as "not there yet, click again".
async function revealOption(dialog: Locator, name: string, maxClicks = 10) {
	await hitCount(dialog.getByRole('status'))
	const option = dialog.getByRole('option', { name }).first()
	const moreButton = dialog.getByRole('button', { name: 'Mehr anzeigen' })
	const allOptions = dialog.getByRole('option')
	for (let clicks = 0; clicks < maxClicks; clicks++) {
		if (await option.count()) return option
		if (!(await moreButton.count())) break
		const countBeforeClick = await allOptions.count()
		await moreButton.click()
		await expect.poll(() => allOptions.count()).toBeGreaterThan(countBeforeClick)
	}
	return option
}

test('finds the old-spelling-only page for "Tür" that plain "Tür" alone does not rank', async ({
	page,
}) => {
	await interceptPagefindCalls(page)
	const dialog = await openSearch(page)

	await dialog.getByRole('combobox').fill('Tür')
	const option = await revealOption(dialog, 'Halb voll oder halb leer')
	await expect(option).toBeVisible()

	const calls = await pagefindCalls(page)
	expect(calls).toContainEqual({ term: 'thür', total: 1 })
})

test('sends the real index a Wissensgesellschaft query when searching the root Gesellschaft', async ({
	page,
}) => {
	await interceptPagefindCalls(page)
	const dialog = await openSearch(page)

	await dialog.getByRole('combobox').fill('Gesellschaft')
	const option = await revealOption(dialog, 'Gefragt sind Visionen, keine Ideologien')
	await expect(option).toBeVisible()

	// `wissensgesellschaft` only reaches Pagefind because rewriteQuery adds it
	// (vocabulary.ts's compound-root group); its result, from the real index,
	// is the one page in the corpus with that compound word — the same page
	// `revealOption` above just confirmed actually renders in the dialog.
	const calls = await pagefindCalls(page)
	expect(calls).toContainEqual({ term: 'Gesellschaft', total: 89 })
	expect(calls).toContainEqual({ term: 'wissensgesellschaft', total: 1 })
})

test('sends the real index an umlaut variant query when searching its ASCII fallback', async ({
	page,
}) => {
	await interceptPagefindCalls(page)
	const dialog = await openSearch(page)

	await dialog.getByRole('combobox').fill('strasse')
	await hitCount(dialog.getByRole('status'))
	await expect(dialog.getByRole('option').first()).toBeVisible()

	// `straße` only reaches Pagefind because rewrite-query.ts's ASCII-umlaut/ß
	// rule adds it; it finds real matches in the real index (Pagefind's own
	// `force_language: de` folding happens to unify the two result sets here,
	// which is why a result-count comparison alone would not prove this).
	const calls = await pagefindCalls(page)
	const strasse = calls.find((call) => call.term === 'strasse')
	const straße = calls.find((call) => call.term === 'straße')
	expect(strasse?.total).toBeGreaterThan(0)
	expect(straße?.total).toBeGreaterThan(0)
})
