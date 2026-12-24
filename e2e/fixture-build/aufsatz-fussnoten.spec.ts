import type { Page } from 'playwright/test'
import { expect, test } from 'playwright/test'

import { runAxe } from '../run-axe'

// An Aufsatz takes the footnotes of a Teil (issue #352): fussnoten.spec.ts has
// their details.
const ADDRESS = '/wissensstadt/bibliothek/das-licht-im-haus'
const WIDE = { width: 1440, height: 900 }
const NARROW = { width: 390, height: 844 }

const liste = (page: Page) => page.getByRole('region', { name: 'Fußnoten' })
const eintrag = (page: Page, nummer: number) =>
	liste(page)
		.getByRole('listitem')
		.nth(nummer - 1)
const link = (page: Page, nummer: number) =>
	page.getByRole('link', { name: `Fußnote ${nummer}`, exact: true })
const sticksOut = (page: Page) =>
	page.evaluate(() => document.documentElement.scrollWidth - innerWidth)

test('opens a footnote in place on a wide screen', async ({ page }) => {
	await page.setViewportSize(WIDE)
	await page.goto(ADDRESS)
	await page.getByRole('button', { name: 'Fußnote 2', exact: true }).click()

	await expect(page.getByRole('dialog', { name: 'Fußnote' })).toHaveAccessibleDescription(
		'Eine zweite erfundene Anmerkung.',
	)
	await expect(eintrag(page, 2)).toContainText('Eine zweite erfundene Anmerkung.')
	expect(await runAxe(page)).toEqual([])
})

test('leads to the list and back at 390px, without sticking out', async ({ page }) => {
	await page.setViewportSize(NARROW)
	await page.goto(ADDRESS)
	await link(page, 1).click()
	await expect(eintrag(page, 1)).toBeInViewport({ ratio: 1 })

	await liste(page).getByRole('link', { name: 'Zurück zum Text, Fußnote 1' }).click()
	await expect(link(page, 1)).toBeInViewport({ ratio: 1 })
	expect(await sticksOut(page)).toBeLessThanOrEqual(0)
})

test.describe('without JavaScript', () => {
	test.use({ javaScriptEnabled: false, viewport: WIDE })

	test('leads to the list and back', async ({ page }) => {
		await page.goto(ADDRESS)
		await expect(page.getByRole('button', { name: 'Fußnote 1', exact: true })).toHaveCount(0)
		await link(page, 1).click()
		await expect(page).toHaveURL(/#fussnote_1$/)
		await expect(eintrag(page, 1)).toBeInViewport({ ratio: 1 })

		await liste(page).getByRole('link', { name: 'Zurück zum Text, Fußnote 1' }).click()
		await expect(page).toHaveURL(/#fussnote_1_ziffer$/)
		await expect(link(page, 1)).toBeInViewport({ ratio: 1 })
	})
})

for (const colorScheme of ['light', 'dark'] as const) {
	test(`has no accessibility violations in ${colorScheme} mode`, async ({ page }) => {
		await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' })
		await page.setViewportSize(WIDE)
		await page.goto(`${ADDRESS}#fussnote_1`)
		expect(await runAxe(page, '[data-slot="rich-text"]')).toEqual([])
		expect(await runAxe(page, '[data-slot="fussnoten-liste"]')).toEqual([])
	})
}
