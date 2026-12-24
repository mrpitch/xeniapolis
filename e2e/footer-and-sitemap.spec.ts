import { expect, test } from 'playwright/test'

// The footer and the Sitemap page of the real content, with a published Werk in the Atelier.
test('the footer has a column for each Strang', async ({ page }) => {
	await page.goto('/wissensstadt')

	await expect(page.locator('[data-slot="footer-column"] > p')).toHaveText([
		'Städte des Wissens',
		'Atelier für Innovationen',
		'Rechtliches',
	])
})

test('the Sitemap groups by Strang and lists every page once', async ({ page, request }) => {
	await page.goto('/sitemap')
	const list = page.locator('[data-slot="sitemap-list"]')

	await expect(list.getByRole('heading', { level: 2 })).toHaveText([
		'Städte des Wissens',
		'Atelier für Innovationen',
		'Service',
	])
	const xml = await (await request.get('/sitemap.xml')).text()
	const published = [...xml.matchAll(/<loc>([^<]*)<\/loc>/g)].map(
		([, url]) => new URL(url).pathname,
	)
	const listed = await list
		.getByRole('link')
		.evaluateAll((links) => links.map((link) => (link as HTMLAnchorElement).pathname))
	expect(listed.toSorted()).toEqual(published.toSorted())
})
