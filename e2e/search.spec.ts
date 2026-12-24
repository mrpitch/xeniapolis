import { expect, test } from 'playwright/test'

// Playwright check for the Suche dialog (issue #281, after #279's Pagefind
// index and #278's design): open, query, results. Against the static export
// served by `pnpm serve:out` (playwright.config.ts starts it as the
// webServer). Run with `pnpm build && npx pagefind --site out` done first —
// `pnpm test:e2e` does both. The real content graph, not a fixture: a static
// export has only the one content tree, the same other e2e specs rely on.

test('opens from the header button, and the query and results survive closing and reopening', async ({
	page,
}) => {
	await page.goto('/wissensstadt')

	await page.getByRole('button', { name: 'Suche öffnen' }).click()
	const dialog = page.getByRole('dialog', { name: 'Suche' })
	await expect(dialog).toBeVisible()

	const input = dialog.getByRole('combobox')
	await input.fill('Satori')
	const status = dialog.getByRole('status')
	await expect(status).toHaveText(/^\d+ Treffer für „Satori“$/)
	await expect(dialog.getByRole('option').first()).toBeVisible()
	const count = await status.innerText()

	await page.keyboard.press('Escape')
	await expect(dialog).not.toBeVisible()

	await page.getByRole('button', { name: 'Suche öffnen' }).click()
	await expect(dialog).toBeVisible()
	await expect(input).toHaveValue('Satori')
	await expect(status).toHaveText(count)
})

test('opens from the Ctrl/Cmd+K shortcut', async ({ page }) => {
	await page.goto('/wissensstadt/stadt')
	const dialog = page.getByRole('dialog', { name: 'Suche' })
	await expect(dialog).not.toBeVisible()

	await page.keyboard.press('ControlOrMeta+k')

	await expect(dialog).toBeVisible()
	await expect(dialog.getByRole('combobox')).toBeFocused()
})

test('matches on a prefix while typing, ranks results and shows their type, title and highlighted excerpt', async ({
	page,
}) => {
	await page.goto('/wissensstadt')
	await page.getByRole('button', { name: 'Suche öffnen' }).click()
	const dialog = page.getByRole('dialog', { name: 'Suche' })

	// "Sator" is a prefix of "Satori", every one of whose own hits it matches.
	const status = dialog.getByRole('status')
	await dialog.getByRole('combobox').fill('Satori')
	await expect(status).toHaveText(/^[1-9]\d* Treffer für „Satori“$/)
	const count = await status.innerText()

	await dialog.getByRole('combobox').fill('Sator')
	await expect(status).toHaveText(count.replace('Satori', 'Sator'))

	const firstOption = dialog.getByRole('option').first()
	await expect(firstOption).toContainText('Abschnitt')
	await expect(firstOption).toContainText('Städte des Wissens · ')
	await expect(firstOption).toContainText('Das SATORI-Konzept')
	await expect(firstOption.locator('mark').first()).toBeVisible()
})

test('shows the count and "Mehr anzeigen", which loads the next page of results', async ({
	page,
}) => {
	await page.goto('/wissensstadt')
	await page.getByRole('button', { name: 'Suche öffnen' }).click()
	const dialog = page.getByRole('dialog', { name: 'Suche' })

	await dialog.getByRole('combobox').fill('Begegnung')
	await expect(dialog.getByRole('status')).toHaveText(/^\d+ Treffer für „Begegnung“$/)
	await expect(dialog.getByText(/^5 von \d+ angezeigt$/)).toBeVisible()

	await dialog.getByRole('button', { name: 'Mehr anzeigen' }).click()
	await expect(dialog.getByText(/^10 von \d+ angezeigt$/)).toBeVisible()
})

test('follows a result to its page, to the heading anchor when the hit is under one, and clears the query', async ({
	page,
}) => {
	await page.goto('/wissensstadt')
	await page.getByRole('button', { name: 'Suche öffnen' }).click()
	const dialog = page.getByRole('dialog', { name: 'Suche' })

	await dialog.getByRole('combobox').fill('Satori')
	const headingHit = dialog.getByRole('option', { name: '# Das SATORI-Konzept' })
	await expect(headingHit).toBeVisible()
	await headingHit.click()

	await expect(page).toHaveURL('/wissensstadt/stadt/kontexte/kapitel-3/1')
	await expect(dialog).not.toBeVisible()

	await page.getByRole('button', { name: 'Suche öffnen' }).click()
	await expect(dialog.getByRole('combobox')).toHaveValue('')
	await expect(dialog.getByRole('status')).toHaveText('Mindestens 2 Buchstaben eingeben')
})

test('shows the empty state, with the old-spelling hint, for a query with no hits', async ({
	page,
}) => {
	await page.goto('/wissensstadt')
	await page.getByRole('button', { name: 'Suche öffnen' }).click()
	const dialog = page.getByRole('dialog', { name: 'Suche' })

	await dialog.getByRole('combobox').fill('qqzzxxnonexistentgibberish')

	await expect(dialog.getByRole('status')).toHaveText(
		'Keine Treffer für „qqzzxxnonexistentgibberish“',
	)
	await expect(dialog.getByText('Thür')).toBeVisible()
	await expect(dialog.getByRole('link', { name: 'Zur Bibliothek' })).toBeVisible()
	await expect(dialog.getByRole('link', { name: 'Zum Stadtplan' })).toBeVisible()
})
