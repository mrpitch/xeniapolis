import { expect, test } from 'playwright/test'

// The Werkgeschichte and the order of the Werke in the real content. The checks follow
// addresses, so that no text of the content stands in a test.
const ATELIER = '/atelier-fuer-innovationen'
const WERKGESCHICHTE = `${ATELIER}/werkgeschichte`
const SLUGS = ['vitafutur', 'xenia', 'information-2015', 'gestalt-balance']
const WERKE = SLUGS.map((slug) => `${ATELIER}/${slug}`)

test('ends the Menu of the Atelier with the Werkgeschichte, after the Werke', async ({ page }) => {
	await page.setViewportSize({ width: 1280, height: 800 })
	await page.goto(ATELIER)

	const links = page.locator('[data-slot="header"] nav a')
	await expect
		.poll(() => links.evaluateAll((all) => all.map((a) => a.getAttribute('href'))))
		.toEqual([...WERKE, WERKGESCHICHTE])
})

test('lists the Werke in the same order on the Einstieg and in the tree', async ({ page }) => {
	await page.setViewportSize({ width: 1280, height: 800 })
	await page.goto(ATELIER)
	const zeilen = page.locator('[data-slot="werk-zeile"]').getByRole('heading', { level: 3 })
	await expect(zeilen).toHaveCount(WERKE.length)
	const titles = await zeilen.allInnerTexts()
	const listed = await zeilen
		.locator('a')
		.evaluateAll((all) => all.map((a) => a.getAttribute('href')))
	expect(listed).toEqual(WERKE)

	await page.goto(`${ATELIER}/gestalt-balance/die-gestalt-balance`)
	await page.getByRole('combobox', { name: 'Werk wechseln' }).click()
	await expect(page.getByRole('option')).toHaveText(titles)
})

for (const slug of SLUGS) {
	test(`leads from the Werk page of ${slug} to its place in the Werkgeschichte`, async ({
		page,
	}) => {
		await page.goto(`${ATELIER}/${slug}`)
		await page.locator('[data-slot="werkgeschichte-hinweis"] a').click()

		await expect(page).toHaveURL(new RegExp(`${WERKGESCHICHTE}#${slug}$`))
		await expect(page.locator(`#${slug}`)).toBeInViewport()
	})
}

test('leads from the Werkgeschichte to each Werk', async ({ page }) => {
	await page.goto(WERKGESCHICHTE)

	for (const werk of WERKE) {
		await expect(page.getByRole('main').locator(`a[href="${werk}"]`)).toHaveCount(1)
	}
})

test('does not scroll sideways on a phone', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 })
	await page.goto(WERKGESCHICHTE)

	const overflow = await page.evaluate(
		() => document.documentElement.scrollWidth - document.documentElement.clientWidth,
	)
	expect(overflow).toBe(0)
})
