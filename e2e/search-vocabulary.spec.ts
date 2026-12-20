import { expect, type Locator, type Page, test } from 'playwright/test'

// Playwright check for the query-rewrite layer (issue #283) against the real
// built index, the same way e2e/search.spec.ts (#281) checks the dialog
// mechanics: served by `pnpm serve:out` (playwright.config.ts's webServer),
// after `pnpm build` has run `search:index`. `pnpm test:e2e` does both.
//
// Each case below was checked against the real index (`out/pagefind/`) before
// writing the assertion, because Pagefind's own `force_language: de` already
// folds ASCII ue/oe/ae/ss to ü/ö/ä/ß for matching — `für`/`fuer`, `müssen`/
// `muessen` and `Straße`/`strasse` already return identical result sets with
// no rewrite involved. So "umlaut and ß variants" below uses the vocabulary's
// own letter-insertion pair instead, where Pagefind does not fold: `Tür`
// alone (16 hits) never includes the one page Pagefind fuzzy-matches for the
// literal string `thür`, so the dialog only shows it once the rewrite's
// `thür` variant is in play.
//
// `Gesellschaft` → `Wissensgesellschaft` is the issue's own compound-root
// example; the one page in the corpus with `Wissensgesellschaft` also has
// the bare root `Gesellschaft` several times over, so it already ranks for
// "Gesellschaft" alone (rank 7 of 89) — the rewrite adds no further page
// here. It is still a real, real-content check of the pairing the issue
// names; a page with only the compound would make a stronger one, once the
// vocabulary is calibrated on one.

// The status text is "{count} Treffer für „{query}“" (src/lib/dictionary/de.ts)
// — it names the query typed, so two different queries never produce equal
// text even with the same hit count. Compare the leading count instead.
async function hitCount(status: Locator): Promise<number> {
	await expect(status).toHaveText(/^\d+ Treffer/)
	const text = await status.textContent()
	return Number(/^(\d+)\s/.exec(text ?? '')?.[1])
}

async function openSearch(page: Page) {
	await page.goto('/')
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
	const dialog = await openSearch(page)

	await dialog.getByRole('combobox').fill('Tür')
	const option = await revealOption(dialog, 'Halb voll oder halb leer')
	await expect(option).toBeVisible()
})

test('finds the compound Wissensgesellschaft when searching its root Gesellschaft', async ({
	page,
}) => {
	const dialog = await openSearch(page)

	await dialog.getByRole('combobox').fill('Gesellschaft')
	const option = await revealOption(dialog, 'Gefragt sind Visionen, keine Ideologien')

	await expect(option).toBeVisible()
})

test('finds the umlaut spelling ("Straße") when searching its ASCII fallback ("strasse")', async ({
	page,
}) => {
	const dialog = await openSearch(page)

	await dialog.getByRole('combobox').fill('Straße')
	const directCount = await hitCount(dialog.getByRole('status'))
	expect(directCount).toBeGreaterThan(0)

	// Pagefind's own German folding already unifies these (see the file
	// comment); the rewrite's ASCII-umlaut/ß rule reinforces the same result
	// rather than depending on that folding staying in place.
	await dialog.getByRole('combobox').fill('strasse')
	expect(await hitCount(dialog.getByRole('status'))).toBe(directCount)
	await expect(dialog.getByRole('option').first()).toBeVisible()
})
