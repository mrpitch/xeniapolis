import type { Page } from 'playwright/test'
import { expect, test } from 'playwright/test'

import { runAxe } from '../run-axe'

// The Suche over both Stränge (issue #324): every hit names where it belongs and opens at the
// matching chapter. No Werk is released yet, so only the fixture build has hits in the Atelier.
const DAS_DACH = '/atelier-fuer-innovationen/haus-am-hang/das-dach'

async function searchFor(page: Page, startUrl: string, query: string) {
	await page.goto(startUrl)
	await page.getByRole('button', { name: 'Suche öffnen' }).click()
	const dialog = page.getByRole('dialog', { name: 'Suche' })
	await dialog.getByRole('combobox').fill(query)
	await expect(dialog.getByRole('option').first()).toBeVisible()
	return dialog
}

test('finds pages of both Stränge from either one and names the Strang on each hit', async ({
	page,
}) => {
	for (const startUrl of ['/wissensstadt', '/atelier-fuer-innovationen']) {
		const dialog = await searchFor(page, startUrl, 'erfunden')
		const more = dialog.getByRole('button', { name: 'Mehr anzeigen' })
		while (await more.isVisible()) {
			const options = await dialog.getByRole('option').count()
			await more.click()
			await expect.poll(() => dialog.getByRole('option').count()).toBeGreaterThan(options)
		}

		await expect(
			dialog.getByRole('option').filter({ hasText: 'Stadt aus Testtexten' }).first(),
		).toBeAttached()
		await expect(
			dialog.getByRole('option').filter({ hasText: 'Atelier aus Testtexten' }).first(),
		).toBeAttached()
	}
})

test('names Strang, Werk and Teil of a hit in the Atelier', async ({ page }) => {
	const dialog = await searchFor(page, '/wissensstadt', 'Vogel')

	await expect(dialog.getByRole('option').first()).toContainText(
		'Atelier aus Testtexten · Das Haus am Hang · Teil II',
	)
})

test('finds a word in the header row of a Matrix', async ({ page }) => {
	const dialog = await searchFor(page, '/wissensstadt', 'Aufbewahrungsort')

	await expect(dialog.getByRole('option').first().locator('mark').first()).toHaveText(
		'Aufbewahrungsort',
	)
})

test('breaks a word that is longer than the row at 390px', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 })
	const dialog = await searchFor(page, '/wissensstadt', 'Werkzeugkastenwerkstatt')

	for (const option of await dialog.getByRole('option').all()) {
		expect(await option.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0)
	}
})

test('opens a hit at the matching chapter', async ({ page }) => {
	const dialog = await searchFor(page, '/wissensstadt', 'Schornstein')
	await dialog.getByRole('option').first().click()

	await expect(page).toHaveURL(`${DAS_DACH}#der-schornstein`)
	await expect(dialog).not.toBeVisible()
	await expect(page.getByRole('heading', { name: 'Der Schornstein' })).toBeInViewport()
})

test('opens a hit in the Teil being read at the matching chapter', async ({ page }) => {
	const dialog = await searchFor(page, DAS_DACH, 'Schornstein')
	await page.keyboard.press('Enter')

	await expect(page).toHaveURL(`${DAS_DACH}#der-schornstein`)
	await expect(dialog).not.toBeVisible()
	await expect(page.getByRole('heading', { name: 'Der Schornstein' })).toBeInViewport()
})

test('jumps to the chapter without animation under prefers-reduced-motion', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' })
	const dialog = await searchFor(page, '/wissensstadt', 'Schornstein')

	expect(await dialog.evaluate((el) => getComputedStyle(el).transitionDuration)).toBe('0s')
	await dialog.getByRole('option').first().click()
	await expect(page.getByRole('heading', { name: 'Der Schornstein' })).toBeInViewport()
	expect(await page.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior)).toBe(
		'auto',
	)
})

for (const colorScheme of ['light', 'dark'] as const) {
	for (const width of [390, 1440]) {
		test(`axe finds no violations in hits of the Atelier, ${colorScheme}, ${width}px`, async ({
			page,
		}) => {
			await page.emulateMedia({ colorScheme })
			await page.setViewportSize({ width, height: 844 })
			const dialog = await searchFor(page, '/wissensstadt', 'Vogel')
			// The settled dialog, not a frame of its fade-in.
			await expect.poll(() => dialog.evaluate((el) => getComputedStyle(el).opacity)).toBe('1')

			const violations = await runAxe(page)
			expect(violations, JSON.stringify(violations, null, 2)).toEqual([])
		})
	}
}

test('puts no date, length or overview label into an excerpt of the search within a Werk', async ({
	page,
}) => {
	await page.goto(DAS_DACH)
	const field = page.locator('[data-slot="inhalts-leiste"]').getByRole('searchbox')
	const excerpts = page.locator('[data-slot="werk-treffer-eintrag"] > a:first-child > :last-child')

	// The title of the Teil and of the Werk, and words of the Stand line and the overview label.
	for (const query of ['Dach', 'Haus', 'Stand', 'Übersicht']) {
		await field.fill(query)
		await expect(page.getByText(new RegExp(`Treffer für „${query}“`)).first()).toBeAttached()
		for (const excerpt of await excerpts.allInnerTexts()) {
			expect(excerpt).not.toMatch(/Stand:|Wörter|Übersicht des Autors/)
		}
	}
})
