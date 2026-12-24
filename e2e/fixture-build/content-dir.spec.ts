import { expect, test } from 'playwright/test'

// A build with CONTENT_DIR set takes everything from that directory. The documents of
// e2e/__fixtures__/content share folder names with real ones, so a body or an image from
// src/content would show up under the right address with the wrong text.

test('takes page data, body and body image from the fixture directory', async ({ page }) => {
	await page.goto('/wissensstadt/stadt/annaeherung')

	await expect(page.getByRole('heading', { level: 1 })).toContainText('Hafenviertel')
	await expect(page.getByText('legen jeden Morgen drei erfundene Schiffe an')).toBeVisible()

	const image = page.getByRole('img', { name: 'Testbild des Hafens' })
	await expect(image).toHaveAttribute('src', '/content/wissensstadt/stadt/annaeherung/hafen.svg')
	await image.scrollIntoViewIfNeeded()
	await expect
		.poll(() => image.evaluate((element: HTMLImageElement) => element.naturalWidth))
		.toBeGreaterThan(0)
})

test('serves no page and no body image of the real content', async ({ request }) => {
	const sitemap = await (await request.get('/sitemap.xml')).text()
	expect(sitemap).toContain('https://musterpolis.example/wissensstadt/stadt/kontexte')
	expect(sitemap).not.toContain('/wissensstadt/stadt/fuehrung')

	const realPage = await request.get('/wissensstadt/stadt/fuehrung')
	expect(realPage.status()).toBe(404)
	const realImage = await request.get(
		'/content/wissensstadt/stadt/kontexte/eine-welt-fuer-morgen.gif',
	)
	expect(realImage.status()).toBe(404)
})

// One address per dedicated route, plus the Seiten of the catch-all route.
for (const [address, title] of [
	['/', 'Musterpolis'],
	['/wissensstadt', 'Eine Stadt aus Testtexten.'],
	['/wissensstadt/stadt/zentrum', 'Zentrum'],
	['/wissensstadt/stadt/annaeherung/kapitel-1', 'Ankunft am Hafen'],
	['/wissensstadt/stadt/annaeherung/kapitel-1/1', 'Das erste Schiff'],
	['/wissensstadt/themen/futursysteme', 'Das Licht der Laternen'],
	['/wissensstadt/rundgaenge/erste-annaeherung', 'Vom Brunnen zum Hafen'],
	['/wissensstadt/rundgaenge/erste-annaeherung/1', 'Am Steg'],
	['/wissensstadt/bibliothek/vom-bau-der-bruecke', 'Vom Bau der Brücke'],
	['/wissensstadt/bibliothek/das-fest-am-fluss', 'Das Fest am Fluss'],
	['/wissensstadt/bibliothek/das-fest-am-fluss/1', 'Bericht vom Ufer'],
	['/wissensstadt/bibliothek/laterne-und-schiff', 'Laterne und Schiff'],
	['/wissensstadt/chronik/fest-am-fluss', 'Fest am Fluss'],
	['/wissensstadt/mitwirkende/erika-muster', 'Erika Muster'],
	['/atelier-fuer-innovationen', 'Atelier aus Testtexten'],
	['/atelier-fuer-innovationen/haus-am-hang', 'Das Haus am Hang'],
	['/atelier-fuer-innovationen/haus-am-hang/prolog', 'Vor dem Bau'],
	['/atelier-fuer-innovationen/werkgeschichte', 'Werkgeschichte'],
	['/impressum', 'Impressum'],
]) {
	test(`builds ${address}`, async ({ page }) => {
		const response = await page.goto(address)

		expect(response?.status()).toBe(200)
		await expect(page.getByRole('heading', { level: 1 })).toContainText(title)
	})
}

test('marks every page, so the deploy refuses the build', async ({ page }) => {
	for (const address of ['/wissensstadt', '/impressum', '/gibt-es-nicht']) {
		await page.goto(address)
		await expect(page.locator('meta[name="content-dir"]')).toHaveAttribute(
			'content',
			'e2e/__fixtures__/content',
		)
	}
})
