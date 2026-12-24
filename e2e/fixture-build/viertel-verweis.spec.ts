import { expect, test } from 'playwright/test'

// The links between a district in the text of a Teil and its Viertel (issue #323).
// "Der Plan" stands twice in the Teil; the link is under the second one.
const TEIL = '/atelier-fuer-innovationen/haus-am-hang/das-fundament'
const VIERTEL = '/wissensstadt/stadt/kontexte'

for (const width of [390, 1440]) {
	test(`leads from the district to its Viertel and back at ${width}px`, async ({ page }) => {
		await page.setViewportSize({ width, height: 844 })
		await page.goto(TEIL)
		await page.getByRole('link', { name: 'Zum Viertel Marktviertel' }).click()

		await expect(page).toHaveURL(new RegExp(`${VIERTEL}$`))
		const zeile = page.locator('[data-slot="mehr-aus-dem-viertel"]').getByRole('link', {
			name: 'Der Plan',
		})
		await expect(zeile).toContainText('Das Haus am Hang · Teil I')
		await zeile.click()

		await expect(page).toHaveURL(new RegExp(`${TEIL}#der-plan-2$`))
		await expect(page.locator('#der-plan-2')).toBeInViewport()
	})
}

test('sets the link in the interface font, apart from the source text', async ({ page }) => {
	await page.goto(TEIL)
	const fontOf = (selector: string) =>
		page
			.locator(selector)
			.first()
			.evaluate((element) => getComputedStyle(element).fontFamily)

	expect(await fontOf('[data-slot="viertel-verweis"]')).not.toBe(
		await fontOf('[data-slot="rich-text"] p'),
	)
})
