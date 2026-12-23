import { expect, test } from 'playwright/test'

// An address that never existed, at the root, inside each Strang, and at a
// Station number the Rundgang doesn't have. The local server answers an unknown path with 404.html, as the
// host does (`errorResponses` in cdk/lib/cdk-stack.ts).
for (const address of [
	'/gibt-es-nicht',
	'/wissensstadt/gibt-es-nicht',
	'/wissensstadt/stadt/gibt-es-nicht',
	'/wissensstadt/rundgaenge/besuch-im-zentrum/999',
	'/atelier-fuer-innovationen/gibt-es-nicht',
]) {
	test(`shows the 404 page at ${address}`, async ({ page }) => {
		const response = await page.goto(address)

		expect(response?.status()).toBe(404)
		await expect(
			page.getByRole('heading', { level: 1, name: 'Seite nicht gefunden' }),
		).toBeVisible()
		await expect(page.getByRole('link', { name: 'Zur Startseite' })).toHaveAttribute(
			'href',
			'/wissensstadt',
		)
	})
}
