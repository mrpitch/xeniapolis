import { expect, test } from 'playwright/test'

// The local server answers `/` the way the host's URL function does
// (cdk/lib/url-function.ts): temporarily, with the query kept.
test('redirects "/" to the front page of the Wissensstadt', async ({ page, request }) => {
	const response = await request.get('/?a=1', { maxRedirects: 0 })
	expect(response.status()).toBe(302)
	expect(response.headers().location).toBe('/wissensstadt?a=1')

	await page.goto('/')
	await expect(page).toHaveURL('/wissensstadt')
})
