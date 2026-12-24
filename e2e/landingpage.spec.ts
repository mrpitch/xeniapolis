import { expect, test } from 'playwright/test'

// The Landingpage of the real content.
test('answers at "/" without a redirect and leads to both Stränge', async ({ page, request }) => {
	const response = await request.get('/?a=1', { maxRedirects: 0 })
	expect(response.status()).toBe(200)

	await page.goto('/')
	await expect(page).toHaveTitle('Xeniapolis')
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Xeniapolis')
	const main = page.getByRole('main')
	await expect(main.getByRole('heading', { level: 2 })).toHaveText([
		'Städte des Wissens',
		'Atelier für Innovationen',
	])
	await expect(main.getByRole('img')).toHaveCount(2)
	await expect(main.locator('a[href="/atelier-fuer-innovationen"]')).toHaveCount(1)

	await main.locator('a[href="/wissensstadt"]').click()
	await expect(page).toHaveURL('/wissensstadt')
})
