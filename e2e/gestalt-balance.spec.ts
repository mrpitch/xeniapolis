import { expect, test } from 'playwright/test'

// Die Gestalt-Balance in the real content. The checks count and follow links, so that no
// text of the Werk stands in a test.
const WERK = '/atelier-fuer-innovationen/gestalt-balance'
const TEIL = `${WERK}/die-gestalt-balance`

test('leads from the header Menu to the Werk and on to its only Teil', async ({ page }) => {
	await page.goto('/atelier-fuer-innovationen')
	await page.locator('[data-slot="header"]').locator(`a[href="${WERK}"]`).click()
	await expect(page).toHaveURL(WERK)

	await page.getByRole('main').getByRole('link', { name: 'Lesen' }).click()
	await expect(page).toHaveURL(TEIL)
})

test('sets the Teil with its eight chapters and five matrices', async ({ page }) => {
	await page.goto(TEIL)
	const main = page.getByRole('main')

	await expect(main.getByRole('heading', { level: 2 })).toHaveCount(8)
	await expect(main.locator('table')).toHaveCount(5)
})

test('does not scroll sideways on a phone', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 })
	for (const address of [WERK, TEIL]) {
		await page.goto(address)
		const overflow = await page.evaluate(
			() => document.documentElement.scrollWidth - document.documentElement.clientWidth,
		)
		expect(overflow, address).toBe(0)
	}
})
