import type { Page } from 'playwright/test'
import { expect, test } from 'playwright/test'

import { runAxe } from '../run-axe'

// The footnotes of a Teil: a popover from 1024px, a list at the end at every width.
const ADDRESS = '/atelier-fuer-innovationen/haus-am-hang/werkzeug'
const WIDE = { width: 1440, height: 900 }
const NARROW = { width: 390, height: 844 }

const liste = (page: Page) => page.getByRole('region', { name: 'Fußnoten' })
const eintrag = (page: Page, nummer: number) =>
	liste(page)
		.getByRole('listitem')
		.nth(nummer - 1)
const link = (page: Page, nummer: number) =>
	page.getByRole('link', { name: `Fußnote ${nummer}`, exact: true })
const button = (page: Page, nummer: number) =>
	page.getByRole('button', { name: `Fußnote ${nummer}`, exact: true })
const popover = (page: Page) => page.getByRole('dialog', { name: 'Fußnote' })
const scrollY = (page: Page) => page.evaluate(() => Math.round(window.scrollY))
const isTarget = (page: Page, id: string) =>
	page.evaluate((target) => document.getElementById(target)?.matches(':target'), id)

for (const width of [1024, 1440]) {
	test(`opens a footnote in place at ${width}px`, async ({ page }) => {
		await page.setViewportSize({ width, height: 900 })
		await page.goto(ADDRESS)
		await button(page, 1).click()

		await expect(popover(page)).toHaveAccessibleName('Fußnote 1')
		await expect(popover(page)).toHaveAccessibleDescription(
			'Der Hammer ist erfunden, siehe Das Dach.',
		)
		await expect(popover(page)).toHaveCSS('width', '320px')
		expect(await scrollY(page)).toBe(0)
		expect(page.url()).not.toContain('#')
		await expect(eintrag(page, 1)).toContainText('Der Hammer ist erfunden')

		await page.keyboard.press('Escape')
		await expect(popover(page)).toHaveCount(0)
		await expect(button(page, 1)).toBeFocused()
	})
}

test('opens a footnote in a Matrix with the keyboard, and keeps a long address in the popover', async ({
	page,
}) => {
	await page.setViewportSize(WIDE)
	await page.goto(ADDRESS)
	await button(page, 2).press('Enter')

	await expect(popover(page)).toContainText('eigene Messung')
	expect(await popover(page).evaluate((e) => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(0)
})

test('leads to the list and back at 390px', async ({ page }) => {
	await page.setViewportSize(NARROW)
	await page.goto(ADDRESS)
	await expect(button(page, 1)).toHaveCount(0)
	await link(page, 1).click()

	await expect(eintrag(page, 1)).toBeInViewport({ ratio: 1 })
	await expect(popover(page)).toHaveCount(0)
	expect(await isTarget(page, 'fussnote_1')).toBe(true)
	// Below the sticky bar, which is 69px high.
	const top = (await eintrag(page, 1).boundingBox())?.y ?? 0
	expect(top).toBeGreaterThanOrEqual(69)

	await liste(page).getByRole('link', { name: 'Zurück zum Text, Fußnote 1' }).click()
	await expect(link(page, 1)).toBeInViewport({ ratio: 1 })
	expect(await isTarget(page, 'fussnote_1_ziffer')).toBe(true)
	// The next Tab goes on from the number.
	await page.keyboard.press('Tab')
	await expect(link(page, 1)).toBeFocused()
})

test('jumps again after the reader has scrolled away', async ({ page }) => {
	await page.setViewportSize(NARROW)
	await page.goto(ADDRESS)
	await link(page, 1).click()
	await expect(eintrag(page, 1)).toBeInViewport()
	await page.evaluate(() => window.scrollTo(0, 0))
	await link(page, 1).click()
	await expect(eintrag(page, 1)).toBeInViewport({ ratio: 1 })
})

test('comes back with Back, also after a visit to another page', async ({ page }) => {
	await page.setViewportSize(NARROW)
	await page.goto(ADDRESS)
	await link(page, 1).scrollIntoViewIfNeeded()
	const before = await scrollY(page)
	await link(page, 1).click()
	await expect(eintrag(page, 1)).toBeInViewport()
	await eintrag(page, 1).getByRole('link', { name: 'Das Dach' }).click()
	await expect(page).toHaveURL(/das-dach$/)
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Das Dach')

	await page.goBack()
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Das Werkzeug')
	await expect(eintrag(page, 1)).toBeInViewport()
	await page.goBack()
	await expect.poll(() => scrollY(page)).toBe(before)
})

test('lets the tree lead to the same chapter again after a jump to a footnote', async ({
	page,
}) => {
	await page.setViewportSize({ width: 1440, height: 400 })
	await page.goto('/atelier-fuer-innovationen/der-zaun/der-text')
	const chapter = page.getByRole('link', { name: 'Das Tor', exact: true })
	const heading = page.getByRole('heading', { name: 'Das Tor' })
	await chapter.click()
	await expect(heading).toBeInViewport({ ratio: 1 })
	await liste(page).getByRole('link', { name: 'Zurück zum Text, Fußnote 1' }).click()
	await expect(page).toHaveURL(/#fussnote_1_ziffer$/)

	await page.evaluate(() => window.scrollTo(0, 0))
	await expect(heading).not.toBeInViewport()
	await chapter.click()
	await expect(heading).toBeInViewport({ ratio: 1 })
})

test('opens the overview around a number again when jumping back to it twice', async ({ page }) => {
	await page.setViewportSize(NARROW)
	await page.goto('/atelier-fuer-innovationen/der-zaun/der-text')
	const back = liste(page).getByRole('link', { name: 'Zurück zum Text, Fußnote 2' })
	await back.click()
	await expect(link(page, 2)).toBeInViewport()
	await page.getByText('Übersicht des Autors').click()
	await expect(link(page, 2)).toBeHidden()

	await back.click()
	await expect(link(page, 2)).toBeInViewport()
})

test('keeps a line of a formula in a row with its footnote', async ({ page }) => {
	await page.setViewportSize(NARROW)
	await page.goto('/atelier-fuer-innovationen/der-zaun/der-text')
	const line = page.locator('[data-slot="formel"] > p', { has: page.locator('#fussnote_3_ziffer') })
	await expect(line).toHaveCSS('display', 'flex')

	const formula = await page.locator('[data-slot="formel"]').boundingBox()
	const number = await link(page, 3).boundingBox()
	expect(number?.height).toBeGreaterThanOrEqual(24)
	expect(number?.width).toBeGreaterThanOrEqual(24)
	expect(number?.y).toBeGreaterThanOrEqual(formula?.y ?? Number.NaN)
})

test('leaves the footnote of a heading out of the tree', async ({ page }) => {
	await page.setViewportSize(WIDE)
	await page.goto('/atelier-fuer-innovationen/der-zaun/der-text')
	await expect(button(page, 1)).toBeVisible()
	await expect(page.getByRole('link', { name: 'Das Tor', exact: true })).toBeVisible()
})

test('fits the list at 390px', async ({ page }) => {
	await page.setViewportSize(NARROW)
	await page.goto(ADDRESS)
	const sticksOut = await liste(page)
		.locator('*')
		.evaluateAll((all) => all.filter((e) => e.getBoundingClientRect().right > innerWidth).length)
	expect(sticksOut).toBe(0)
})

test.describe('without JavaScript', () => {
	test.use({ javaScriptEnabled: false, viewport: WIDE })

	test('leads to the list and back on a wide screen too', async ({ page }) => {
		await page.goto(ADDRESS)
		await expect(button(page, 1)).toHaveCount(0)
		await link(page, 1).click()
		await expect(page).toHaveURL(/#fussnote_1$/)
		await expect(eintrag(page, 1)).toBeInViewport({ ratio: 1 })

		await liste(page).getByRole('link', { name: 'Zurück zum Text, Fußnote 1' }).click()
		await expect(page).toHaveURL(/#fussnote_1_ziffer$/)
		await expect(link(page, 1)).toBeInViewport({ ratio: 1 })
	})
})

for (const colorScheme of ['light', 'dark'] as const) {
	test(`has no accessibility violations in ${colorScheme} mode`, async ({ page }) => {
		await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' })
		await page.setViewportSize(WIDE)
		await page.goto(`${ADDRESS}#fussnote_1`)
		expect(await isTarget(page, 'fussnote_1')).toBe(true)
		expect(await runAxe(page, '[data-slot="fussnoten-liste"]')).toEqual([])
		await button(page, 1).click()
		await expect(popover(page)).toBeVisible()
		expect(await runAxe(page)).toEqual([])
	})
}

test('follows dark mode, and opens without an animation on request', async ({ page }) => {
	await page.setViewportSize(WIDE)
	const open = async () => {
		await page.goto(ADDRESS)
		await button(page, 1).click()
		return popover(page).evaluate((element) => {
			const { animationName, backgroundColor } = getComputedStyle(element)
			return { animationName, backgroundColor }
		})
	}

	await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'no-preference' })
	const light = await open()
	expect(light.animationName).toBe('enter')

	await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' })
	const dark = await open()
	expect(dark.animationName).toBe('none')
	expect(dark.backgroundColor).not.toBe(light.backgroundColor)
})
