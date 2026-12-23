import { expect, test } from 'playwright/test'

// The footer and the Sitemap page of the real content. It has no published Werk yet, so
// neither names the Atelier. The first Werk (issue #335) changes this spec.
test('the footer has no Atelier column', async ({ page }) => {
	await page.goto('/wissensstadt')

	await expect(page.locator('[data-slot="footer-column"] > p')).toHaveText([
		'Städte des Wissens',
		'Rechtliches',
	])
})

test('the Sitemap has no Atelier group and lists every page once', async ({ page, request }) => {
	await page.goto('/sitemap')
	const list = page.locator('[data-slot="sitemap-list"]')

	await expect(list.getByRole('heading', { level: 2 })).toHaveText([
		'Städte des Wissens',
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
