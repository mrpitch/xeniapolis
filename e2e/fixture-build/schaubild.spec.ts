import { expect, type Page, test } from 'playwright/test'

import { runAxe } from '../run-axe'

// The Schaubild of the first Abbildung of a Teil (issue #359). The second has none.
const TEIL = '/atelier-fuer-innovationen/haus-am-hang/werkzeug'
const SCHAUBILD = '/atelier-fuer-innovationen/haus-am-hang/schaubilder/abbildung-1-der-gro-e-plan'

const figure = (page: Page, name: string) =>
	page.locator('[data-slot="abbildung"]').filter({ hasText: name })
const drawing = (page: Page) => page.getByRole('img', { name: 'Testbild des Plans' })

test('an Abbildung with a Schaubild has a link to its page, one without has none', async ({
	page,
}) => {
	await page.goto(TEIL)
	const withOne = figure(page, 'Abbildung 1 Der große Plan')
	await expect(withOne.getByRole('img', { name: 'Testbild des Plans' })).toBeVisible()
	await expect(withOne.getByRole('button', { name: /^Vergrößern/ })).toHaveCount(1)
	await expect(withOne.getByRole('link')).toHaveCount(1)

	const without = figure(page, 'Abbildung 2 Der Stift')
	await expect(without.getByRole('button', { name: /^Vergrößern/ })).toHaveCount(1)
	await expect(without.getByRole('link')).toHaveCount(0)

	await withOne.getByRole('link', { name: 'Schaubild öffnen: Abbildung 1 Der große Plan' }).click()
	await expect(page).toHaveURL(SCHAUBILD)
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Abbildung 1 Der große Plan')
})

for (const [width, height] of [
	[390, 844],
	[1024, 768],
	[1440, 900],
	[1920, 1080],
]) {
	test(`fits the drawing without scrolling at ${width} × ${height}`, async ({ page }) => {
		await page.setViewportSize({ width, height })
		await page.goto(SCHAUBILD)

		const overflow = await page.evaluate(() => {
			const { scrollWidth, scrollHeight, clientWidth, clientHeight } = document.documentElement
			return [scrollWidth - clientWidth, scrollHeight - clientHeight]
		})
		expect(overflow).toEqual([0, 0])

		const stage = await page.locator('[data-slot="buehne"]').boundingBox()
		const sheet = await drawing(page).locator('svg > rect').first().boundingBox()
		if (!stage || !sheet) throw new Error('the stage or the sheet has no box')
		expect(stage.width).toBeLessThanOrEqual(1440)
		expect(stage.y + stage.height).toBeLessThanOrEqual(height + 0.5)
		expect(sheet.width / sheet.height).toBeCloseTo(1280 / 720, 1)
		expect(sheet.width).toBeLessThanOrEqual(stage.width + 0.5)
		expect(sheet.height).toBeLessThanOrEqual(stage.height + 0.5)
		// Fitted: one of the two sides fills the stage.
		expect(Math.min(stage.width - sheet.width, stage.height - sheet.height)).toBeLessThan(1)
	})
}

test("draws the scene in the author's colours, with its words and picture", async ({ page }) => {
	const failed: string[] = []
	page.on('response', (response) => {
		if (!response.ok()) failed.push(response.url())
	})
	await page.goto(SCHAUBILD, { waitUntil: 'networkidle' })

	await expect(drawing(page).locator('[data-node="haus"] path')).toHaveAttribute('fill', '#aa3322')
	await expect(drawing(page).getByText('Das Haus')).toBeVisible()
	await expect(drawing(page).locator('[data-node="stift"] image')).toBeVisible()
	expect(failed.filter((url) => url.includes('/schaubilder/'))).toEqual([])
})

test('leads back to the section that holds the Abbildung', async ({ page }) => {
	await page.goto(SCHAUBILD)
	await page.getByRole('link', { name: /^Zurück zum Abschnitt/ }).click()

	await expect(page).toHaveURL(new RegExp(`${TEIL}#`))
	const target = decodeURIComponent(new URL(page.url()).hash.slice(1))
	await expect(page.locator(`[id="${target}"]`)).toBeInViewport()
})

for (const colorScheme of ['light', 'dark'] as const) {
	test(`axe finds no violations on the page and its Teil, ${colorScheme}`, async ({ page }) => {
		await page.emulateMedia({ colorScheme })
		for (const path of [SCHAUBILD, TEIL]) {
			await page.goto(path)
			expect(await runAxe(page, 'html'), path).toEqual([])
		}
	})
}
