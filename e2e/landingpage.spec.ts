import { expect, test } from 'playwright/test'

// The Landingpage of the real content. It has no published Werk yet, so it shows
// only the Wissensstadt. The first Werk (issue #335) changes this spec.
test('answers at "/" without a redirect and leads to the Wissensstadt alone', async ({
	page,
	request,
}) => {
	const response = await request.get('/?a=1', { maxRedirects: 0 })
	expect(response.status()).toBe(200)

	await page.goto('/')
	await expect(page).toHaveTitle('Xeniapolis')
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Xeniapolis')
	const main = page.getByRole('main')
	await expect(main.getByRole('heading', { level: 2 })).toHaveText(['Städte des Wissens'])
	await expect(main.getByRole('img')).toHaveCount(1)
	await expect(page.locator('a[href^="/atelier-fuer-innovationen"]')).toHaveCount(0)

	await main.getByRole('link').click()
	await expect(page).toHaveURL('/wissensstadt')
})
