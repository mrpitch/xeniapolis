import { expect, test } from 'playwright/test'

// The Leseseite of a Teil. No Werk is released yet, so only the fixture build has one.
const WERK = '/atelier-fuer-innovationen/haus-am-hang'

test('shows a Teil with its number, its text, its gap and its image', async ({ page }) => {
	await page.goto(`${WERK}/das-fundament`)

	const main = page.getByRole('main')
	await expect(main.getByRole('heading', { level: 1 })).toHaveText('Das Fundament')
	await expect(main.getByText('Das Haus am Hang · Teil I', { exact: true })).toBeVisible()
	await expect(main.getByText('sieben erfundene Steine')).toBeVisible()
	await expect(main.getByText('[Lücke im Manuskript]')).toBeVisible()
	await expect(main.getByRole('img', { name: 'Testbild der Steine' })).toHaveAttribute(
		'src',
		`/content${WERK}/das-fundament/steine.svg`,
	)
})

test('links the Werkgeschichte from a Werk with earlier versions only', async ({ page }) => {
	const link = page.getByRole('main').getByRole('link', { name: 'Zur Werkgeschichte' })

	await page.goto('/atelier-fuer-innovationen/kleines-heft/das-heft')
	await expect(link).toHaveCount(0)

	await page.goto(`${WERK}/das-fundament`)
	await link.click()
	await expect(page).toHaveURL('/atelier-fuer-innovationen/werkgeschichte')
})

test('reaches every H2 and H3 by its own anchor', async ({ page }) => {
	await page.goto(`${WERK}/das-fundament`)

	const headings = page.locator('[data-slot="rich-text"]').locator('h2, h3')
	await expect(headings).toHaveText(['Der Plan', 'Der erste Stein', 'Der Plan'])
	expect(await headings.evaluateAll((elements) => elements.map(({ id }) => id))).toEqual([
		'der-plan',
		'der-erste-stein',
		'der-plan-2',
	])

	await page.goto(`${WERK}/das-fundament#der-plan-2`)
	await expect(page.locator(':target')).toHaveText('Der Plan')
})

test('gives a Teil that is not worked in no previous or next link', async ({ page }) => {
	const neighbours = page.locator('[data-slot="ortsleiste"]').getByRole('link', { name: /[←→]/ })

	await page.goto(`${WERK}/werkzeug`)
	await expect(neighbours).toHaveCount(1)

	await page.goto(`${WERK}/notizen`)
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Lose Notizen')
	await expect(neighbours).toHaveCount(0)
})
