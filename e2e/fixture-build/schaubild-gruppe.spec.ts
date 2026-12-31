import { expect, type Page, test } from 'playwright/test'

import { runAxe } from '../run-axe'

// The group of "Abbildung 1" (issue #366): "Der Hammer im Plan" lies in it and has no Abbildung.
// "Der geheime Entwurf" lies in it too, as a Draft.
const TEIL = '/atelier-fuer-innovationen/haus-am-hang/werkzeug'
const SCHAUBILDER = '/atelier-fuer-innovationen/haus-am-hang/schaubilder'
const PLAN = `${SCHAUBILDER}/abbildung-1-der-gro-e-plan`
const HAMMER = `${SCHAUBILDER}/der-hammer-im-plan`

const line = (page: Page) => page.getByRole('navigation', { name: 'Zusammengehörige Schaubilder' })
const tabs = (page: Page) => line(page).getByRole('link')
const toggle = (page: Page) => line(page).getByRole('button', { name: 'Bilder' })
const tag = (page: Page) =>
	page.getByRole('link', { name: 'Schaubild 2 öffnen: Der Hammer im Plan', exact: true })

async function open(page: Page, path: string) {
	await page.goto(path)
	await expect(page.locator('[data-slot="buehne"]')).toHaveAttribute('tabindex', '0')
}

test('the line names every Schaubild of the group and marks the current one', async ({ page }) => {
	await open(page, PLAN)
	await expect(tabs(page)).toHaveText([
		/^1Abbildung 1 Der große PlanSie sind hier$/,
		/^2Der Hammer im Planliegt in diesem Schaubild · 2\u00a0Verweise$/,
	])
	await expect(tabs(page).nth(0)).toHaveAttribute('aria-current', 'page')
	await expect(tabs(page).nth(1)).not.toHaveAttribute('aria-current')

	await tabs(page).nth(1).click()
	await expect(page).toHaveURL(HAMMER)
	await expect(tabs(page)).toHaveText([
		/enthält dieses Schaubild · 2\u00a0Verweise$/,
		/Sie sind hier$/,
	])
	await expect(tabs(page).nth(1)).toHaveAttribute('aria-current', 'page')
})

test('the line unfolds into the strip of pictures and folds again', async ({ page }) => {
	await open(page, PLAN)
	const pictures = line(page).locator('[data-slot="zeichnung"]')
	await expect(toggle(page)).toHaveAttribute('aria-expanded', 'false')
	await expect(pictures).toHaveCount(0)

	await toggle(page).focus()
	await page.keyboard.press('Enter')
	await expect(toggle(page)).toHaveAttribute('aria-expanded', 'true')
	await expect(pictures).toHaveCount(2)
	for (const picture of await pictures.all()) await expect(picture).toBeVisible()

	await page.keyboard.press('Enter')
	await expect(toggle(page)).toHaveAttribute('aria-expanded', 'false')
	await expect(pictures).toHaveCount(0)
})

test('the tag on a miniature opens its Schaubild, a Draft has none', async ({ page }) => {
	await page.setViewportSize({ width: 1440, height: 900 })
	await open(page, PLAN)
	await expect(page.locator('[data-slot="miniatur-marken"] a')).toHaveCount(1)
	const [corner, box] = await page.evaluate(() =>
		['[data-node="hammer-folie"] rect', '[data-slot="miniatur-marken"] a'].map((selector) =>
			document.querySelector(selector)?.getBoundingClientRect().toJSON(),
		),
	)
	expect(box.x).toBeCloseTo(corner.x, 0)
	expect(box.y + box.height).toBeCloseTo(corner.y, 0)

	await tag(page).click()
	await expect(page).toHaveURL(HAMMER)
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Der Hammer im Plan')
	await expect(page.locator('[data-slot="miniatur-marken"]')).toHaveCount(0)
})

test('one without an Abbildung leads to the Schaubild it lies in, not to the Werk', async ({
	page,
}) => {
	await open(page, HAMMER)
	// The Lesekarte leads to the sentences of its Blickpunkte.
	const links = page.getByRole('main').locator(`a[href^="${TEIL}"]:not([data-slot="satz-link"])`)
	await expect(links).toHaveCount(0)
	await expect(page.getByRole('link', { name: /^Zurück zum Abschnitt/ })).toHaveCount(0)
	await page
		.getByRole('link', { name: 'Zurück zum Schaubild: Abbildung 1 Der große Plan', exact: true })
		.click()
	await expect(page).toHaveURL(PLAN)
})

test('in a narrow window the line starts at the current tab, and the page has no overflow', async ({
	page,
}) => {
	await page.setViewportSize({ width: 390, height: 844 })
	await open(page, HAMMER)
	await expect(tabs(page).nth(1)).toBeInViewport({ ratio: 0.9 })
	expect(
		await page.evaluate(
			() => document.documentElement.scrollWidth - document.documentElement.clientWidth,
		),
	).toBe(0)
})

test.describe('without JavaScript', () => {
	test.use({ javaScriptEnabled: false })

	test('the line leads to the other Schaubild and has no button', async ({ page }) => {
		await page.goto(PLAN)
		await expect(toggle(page)).toHaveCount(0)
		await tabs(page).nth(1).click()
		await expect(page).toHaveURL(HAMMER)
	})
})

for (const colorScheme of ['light', 'dark'] as const) {
	for (const width of [390, 1440]) {
		test(`axe finds no violations, folded and unfolded, ${colorScheme}, ${width}px`, async ({
			page,
		}) => {
			await page.emulateMedia({ colorScheme })
			await page.setViewportSize({ width, height: 900 })
			for (const path of [PLAN, HAMMER]) {
				await open(page, path)
				expect(await runAxe(page, 'html'), path).toEqual([])
				await toggle(page).click()
				await expect(toggle(page)).toHaveAttribute('aria-expanded', 'true')
				expect(await runAxe(page, 'html'), `${path}, unfolded`).toEqual([])
			}
		})
	}
}
