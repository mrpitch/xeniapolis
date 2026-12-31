import { expect, test } from 'playwright/test'

import { runAxe } from '../run-axe'

// The overview of the Schaubilder of a Werk (issue #373). The Werk has two released ones
// and a Draft, "Der geheime Entwurf".
const ATELIER = '/atelier-fuer-innovationen'
const WERK = `${ATELIER}/haus-am-hang`
const UEBERSICHT = `${WERK}/schaubilder`
const DRAFT = 'Der geheime Entwurf'

test('the page of a Werk leads to the overview, which lists every released Schaubild', async ({
	page,
}) => {
	await page.goto(WERK)
	await page.getByRole('link', { name: /^Alle 2\sSchaubilder ansehen$/ }).click()
	await expect(page).toHaveURL(UEBERSICHT)
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Schaubilder')
	await expect(page).toHaveTitle(/^Schaubilder zu „Das Haus am Hang“/)

	const kacheln = page.locator('[data-slot="schaubild-kachel"]')
	await expect(kacheln).toHaveText([/Abbildung 1 Der große Plan$/, /Der Hammer im Plan$/])
	for (const kachel of await kacheln.all()) {
		await expect(kachel.locator('[data-slot="zeichnung"]')).toBeVisible()
	}

	await page.getByRole('link', { name: 'Der Hammer im Plan', exact: true }).click()
	await expect(page).toHaveURL(`${UEBERSICHT}/der-hammer-im-plan`)
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Der Hammer im Plan')
})

test('gives every still picture the same box, whatever the shape of its sheet', async ({
	page,
}) => {
	await page.setViewportSize({ width: 1440, height: 900 })
	await page.goto(UEBERSICHT)
	const heights = await page
		.locator('[data-slot="schaubild-standbild"]')
		.evaluateAll((boxes) => boxes.map((box) => box.getBoundingClientRect().height))
	expect(heights).toHaveLength(2)
	expect(heights[1]).toBeCloseTo(heights[0], 0)
})

test('a Werk without a Schaubild has neither entry nor overview', async ({ page, request }) => {
	await page.goto(`${ATELIER}/der-zaun`)
	await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
	await expect(page.locator('[data-slot="schaubilder-hinweis"]')).toHaveCount(0)
	expect((await request.get(`${ATELIER}/der-zaun/schaubilder`)).status()).toBe(404)
})

test('the entry stands beside the table of contents from 1280px, above it below', async ({
	page,
}) => {
	await page.goto(WERK)
	for (const { width, isBeside } of [
		{ width: 390, isBeside: false },
		{ width: 1024, isBeside: false },
		{ width: 1280, isBeside: true },
		{ width: 1440, isBeside: true },
	]) {
		await page.setViewportSize({ width, height: 900 })
		// Both boxes in one step: after a change of width the page still moves for a moment, and
		// two reads one after the other can fall on either side of that.
		const [entry, inhalt] = await page.evaluate(() =>
			['schaubilder-hinweis', 'werk-inhalt'].map((slot) =>
				document.querySelector(`[data-slot="${slot}"]`)?.getBoundingClientRect().toJSON(),
			),
		)
		if (!entry || !inhalt) throw new Error('the entry or the table of contents has no box')
		if (isBeside) {
			expect(entry.x).toBeGreaterThan(inhalt.x + inhalt.width)
			expect(entry.y).toBeCloseTo(inhalt.y, 0)
		} else {
			expect(entry.y + entry.height).toBeLessThan(inhalt.y)
		}
		expect(
			await page.evaluate(
				() => document.documentElement.scrollWidth - document.documentElement.clientWidth,
			),
		).toBe(0)
	}
})

test('the search finds a Schaubild by its title, and no Draft', async ({ page }) => {
	await page.goto('/wissensstadt')
	await page.getByRole('button', { name: 'Suche öffnen' }).click()
	const dialog = page.getByRole('dialog', { name: 'Suche' })
	const field = dialog.getByRole('combobox')

	// The words of its title may find other pages, but never the Draft itself.
	await field.fill(DRAFT)
	await expect(dialog.getByText(new RegExp(`Treffer für „${DRAFT}“`)).first()).toBeAttached()
	await expect(dialog.getByRole('option').filter({ hasText: DRAFT })).toHaveCount(0)
	await field.fill('Hammer im Plan')
	const first = dialog.getByRole('option').first()
	await expect(first).toContainText('Der Hammer im Plan')
	await expect(first).toContainText('Schaubild')
	await expect(first).toContainText('Das Haus am Hang')
	await first.click()
	await expect(page).toHaveURL(`${UEBERSICHT}/der-hammer-im-plan`)
})

test('the sitemap has the overview and no Draft', async ({ request }) => {
	const xml = await (await request.get('/sitemap.xml')).text()

	expect(xml).toContain(`${UEBERSICHT}</loc>`)
	expect(xml).toContain(`${UEBERSICHT}/der-hammer-im-plan</loc>`)
	expect(xml).not.toContain('der-entwurf')
	expect((await request.get(`${UEBERSICHT}/der-entwurf`)).status()).toBe(404)
})

for (const colorScheme of ['light', 'dark'] as const) {
	for (const width of [390, 1440]) {
		test(`axe finds no violations on overview and Werk, ${colorScheme}, ${width}px`, async ({
			page,
		}) => {
			await page.emulateMedia({ colorScheme })
			await page.setViewportSize({ width, height: 900 })
			for (const path of [UEBERSICHT, WERK]) {
				await page.goto(path)
				expect(await runAxe(page, 'html'), path).toEqual([])
			}
		})
	}
}
