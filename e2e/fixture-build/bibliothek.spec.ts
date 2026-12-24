import { expect, test } from 'playwright/test'

// Aufsätze that belong to a Werk (issue #322). These run on
// the fixture Werke, whose invented text stays the same.
const BIBLIOTHEK = '/wissensstadt/bibliothek'
const HAUS = '/atelier-fuer-innovationen/haus-am-hang'

test('names and links the Werk of a related text, and of no other', async ({ page }) => {
	await page.goto(BIBLIOTHEK)
	const eintraege = page.locator('[data-slot="bibliothek-listen-eintrag"]')
	const link = page.getByRole('link', { name: 'Zum Werk Das Haus am Hang' })

	await expect(link).toHaveCount(2)
	await expect(
		eintraege.filter({ hasText: 'Vom Bau der Brücke' }).getByRole('link', { name: 'Zum Werk' }),
	).toHaveCount(0)

	await link.first().click()
	await expect(page).toHaveURL(new RegExp(`${HAUS}$`))
})

test('leaves the earlier versions of a Werk out', async ({ page }) => {
	await page.goto(BIBLIOTHEK)

	await expect(page.getByText('Rede vor dem Haus')).toBeVisible()
	for (const vorstufe of ['Notizen zum Hang', 'Vorstufe 1990', 'Fassung mit zwei Dächern']) {
		await expect(page.getByText(vorstufe)).toHaveCount(0)
	}
})

test('links the Werk on the page of a related text without a Viertel', async ({ page }) => {
	await page.goto(`${BIBLIOTHEK}/das-licht-im-haus`)

	await expect(page.getByText('Werk Das Haus am Hang')).toBeVisible()
	await page.getByRole('link', { name: 'Der Aufsatz gehört zu diesem Werk' }).click()
	await expect(page).toHaveURL(new RegExp(`${HAUS}$`))
})

test('the link to the Werk follows the dark Darstellung and moves nothing', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' })
	await page.goto(BIBLIOTHEK)
	const link = page.getByRole('link', { name: 'Zum Werk' }).first()
	const light = await link.evaluate((element) => getComputedStyle(element).color)
	expect(await link.evaluate((element) => getComputedStyle(element).transitionProperty)).toMatch(
		/^(all|none)$/,
	)
	expect(await link.evaluate((element) => getComputedStyle(element).transitionDuration)).toBe('0s')

	await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' })
	await page.reload()
	await expect(page.locator('html')).toHaveClass(/dark/)
	expect(await link.evaluate((element) => getComputedStyle(element).color)).not.toBe(light)
})

// The previous and next links carry the whole title of the neighbour (issue #352).
test('wraps a long title in the links to the neighbours at 390px', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 })
	for (const slug of ['das-licht-im-haus', 'rede-vor-dem-haus', 'vom-bau-der-bruecke']) {
		await page.goto(`${BIBLIOTHEK}/${slug}`)
		const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
		expect(overflow, slug).toBeLessThanOrEqual(0)
	}
})
