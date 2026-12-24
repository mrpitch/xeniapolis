import { expect, test } from 'playwright/test'

// The Werkgeschichte. It runs on the fixture
// entries, whose invented text stays the same.
const ATELIER = '/atelier-fuer-innovationen'
const WERKGESCHICHTE = `${ATELIER}/werkgeschichte`

test('leads from the end of a Werk page to the place of the Werk', async ({ page }) => {
	await page.setViewportSize({ width: 1280, height: 500 })
	await page.goto(`${ATELIER}/der-zaun`)
	await page
		.locator('[data-slot="werkgeschichte-hinweis"]')
		.getByRole('link', { name: 'Zur Werkgeschichte' })
		.click()

	await expect(page).toHaveURL(new RegExp(`${WERKGESCHICHTE}#der-zaun$`))
	await expect(page.locator('#der-zaun')).toBeInViewport()
	await expect(page.locator('#der-zaun')).toContainText('Der Zaun')
	await expect(page.getByRole('heading', { level: 1 })).not.toBeInViewport()
})

test('opens at the anchor from an address, too', async ({ page }) => {
	await page.goto(`${WERKGESCHICHTE}#der-zaun`)

	await expect(page.locator(':target')).toContainText('Zum Werk Der Zaun')
})

test('has no link on a Werk without an entry', async ({ page }) => {
	await page.goto(`${ATELIER}/die-bank`)

	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Die Bank')
	await expect(page.getByRole('link', { name: 'Zur Werkgeschichte' })).toHaveCount(0)
})

test('unfolds the outline of an earlier Fassung and folds it again', async ({ page }) => {
	await page.goto(WERKGESCHICHTE)
	const steckbrief = page.locator('[data-slot="vorstufen-steckbrief"]')
	const keller = steckbrief.getByText('Der Keller')

	await expect(steckbrief).toContainText('Der Text dieser Fassung ist nicht veröffentlicht.')
	await expect(keller).toBeHidden()
	await steckbrief.getByRole('button', { name: 'Gliederung zeigen' }).click()
	await expect(keller).toBeVisible()
	await steckbrief.getByRole('button', { name: 'Gliederung ausblenden' }).click()
	await expect(keller).toBeHidden()
})

test('links the current Fassung to its Werk', async ({ page }) => {
	await page.goto(WERKGESCHICHTE)
	await expect(page.getByText('Aktueller Stand')).toHaveCount(2)
	await page.getByRole('link', { name: 'Zum Werk Das Haus am Hang' }).click()

	await expect(page).toHaveURL(new RegExp(`${ATELIER}/haus-am-hang$`))
})

test('moves nothing when the reader asked for less motion', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' })
	await page.goto(WERKGESCHICHTE)

	const moving = await page
		.locator('[data-slot="werkgeschichte-detail"]')
		.locator('button, a, svg')
		.evaluateAll((elements) =>
			elements
				.filter((element) => !element.closest('[data-slot="ortsleiste"]'))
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
	function colorsOf(selector: string) {
		return page
			.locator(selector)
			.evaluateAll((elements) => elements.map((element) => getComputedStyle(element).color))
	}
	const texts = '[data-slot="fassungen"] p, [data-slot="fassungen"] a'
	await page.goto(WERKGESCHICHTE)
	const light = await colorsOf(texts)

	await page.emulateMedia({ colorScheme: 'dark' })
	await page.reload()
	await expect(page.locator('html')).toHaveClass(/dark/)
	const dark = await colorsOf(texts)
	expect(dark).toHaveLength(light.length)
	dark.forEach((color, index) => expect(color).not.toBe(light[index]))
})

for (const width of [390, 768, 1024, 1440]) {
	test(`fits the screen at ${width}`, async ({ page }) => {
		await page.setViewportSize({ width, height: 900 })
		await page.goto(WERKGESCHICHTE)
		await page.getByRole('button', { name: 'Gliederung zeigen' }).click()

		const overflow = await page.evaluate(
			() => document.documentElement.scrollWidth - document.documentElement.clientWidth,
		)
		expect(overflow).toBe(0)
	})
}
