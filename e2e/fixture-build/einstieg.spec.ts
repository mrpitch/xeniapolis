import { expect, test } from 'playwright/test'

// The Einstieg of the Atelier. It runs on the fixture
// Werke, whose invented text stays the same.
const ATELIER = '/atelier-fuer-innovationen'

test('lists every Werk in order, with its gaps in the meta line', async ({ page }) => {
	await page.goto(ATELIER)
	const zeilen = page.locator('[data-slot="werk-zeile"]')

	await expect(zeilen.getByRole('heading', { level: 3 })).toHaveText([
		'Das Haus am Hang',
		'Das kleine Heft',
		'Der Zaun',
		'Die Bank',
	])
	await expect(zeilen.nth(0)).toContainText('01')
	await expect(zeilen.nth(0)).toContainText('1990 bis 1991')
	await expect(zeilen.nth(0)).toContainText(
		/Stand:\s3\. Januar 1991, unvollendet · .* · \d+\sLücken/,
	)
	await expect(zeilen.nth(3)).not.toContainText('Lücke')
})

test('leads to the contents of a Werk, and into the text of a Werk with one Teil', async ({
	page,
}) => {
	await page.goto(ATELIER)
	await page.getByRole('link', { name: 'Inhalt ansehen' }).click()
	await expect(page).toHaveURL(new RegExp(`${ATELIER}/haus-am-hang$`))

	await page.goto(ATELIER)
	await page.getByRole('link', { name: 'Lesen', exact: true }).first().click()
	await expect(page).toHaveURL(new RegExp(`${ATELIER}/kleines-heft/das-heft$`))
})

test('draws a border around the buttons that are not filled', async ({ page }) => {
	await page.goto(ATELIER)

	await expect(page.getByRole('link', { name: 'Lesen', exact: true }).first()).not.toHaveCSS(
		'border-top-color',
		'rgba(0, 0, 0, 0)',
	)
})

test('links the note on the person to their page', async ({ page }) => {
	await page.goto(ATELIER)
	await page.getByRole('link', { name: 'Zu Erika Muster' }).click()

	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Erika Muster')
})

test('links to the related texts in the Bibliothek', async ({ page }) => {
	await page.goto(ATELIER)
	await page.getByRole('link', { name: 'Zur Bibliothek' }).click()

	await expect(page).toHaveURL(/\/wissensstadt\/bibliothek\?typ=aufsatz$/)
	await expect(page.getByText('Rede vor dem Haus')).toBeVisible()
})

test('moves nothing when the reader asked for less motion', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' })
	await page.goto(ATELIER)

	// Without the Ortsleiste, whose links fade their colour on every page.
	const moving = await page
		.locator('[data-slot="einstieg-detail"] > :not([data-slot="ortsleiste"]) a')
		.evaluateAll((links) =>
			links
				.flatMap((link) => [link, ...link.querySelectorAll('svg')])
				.map((element) => getComputedStyle(element))
				.filter(
					({ transitionProperty, transitionDuration, animationName }) =>
						animationName !== 'none' ||
						(transitionProperty !== 'none' && transitionDuration !== '0s'),
				)
				.map(({ transitionProperty }) => transitionProperty),
		)
	expect(moving).toEqual([])
})

test('follows the dark Darstellung', async ({ page }) => {
	await page.goto(ATELIER)
	const title = page.getByRole('heading', { level: 3 }).first()
	const light = await title.evaluate((element) => getComputedStyle(element).color)

	await page.emulateMedia({ colorScheme: 'dark' })
	await page.reload()
	await expect(page.locator('html')).toHaveClass(/dark/)
	expect(await title.evaluate((element) => getComputedStyle(element).color)).not.toBe(light)
})

for (const { width, inOneRow } of [
	{ width: 390, inOneRow: false },
	{ width: 1024, inOneRow: false },
	{ width: 1440, inOneRow: true },
]) {
	test(`fits ${width}, with title and subtitle ${inOneRow ? 'side by side' : 'stacked'}`, async ({
		page,
	}) => {
		await page.setViewportSize({ width, height: 900 })
		await page.goto(ATELIER)
		const zeile = page.locator('[data-slot="werk-zeile"]').first()
		const title = await zeile.getByRole('heading').boundingBox()
		const button = await zeile.getByRole('link', { name: 'Inhalt ansehen' }).boundingBox()
		if (!title || !button) throw new Error('the entry has no title or button')

		expect(button.y < title.y + title.height).toBe(inOneRow)
		expect(
			await page.evaluate(
				() => document.documentElement.scrollWidth - document.documentElement.clientWidth,
			),
		).toBe(0)
	})
}
