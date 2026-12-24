import type { Page } from 'playwright/test'
import { expect, test } from 'playwright/test'

// The header per Strang and its switcher. Only the fixture build has both Stränge:
// the real content has no published Werk yet.
const WISSENSSTADT = 'Stadt aus Testtexten'
const ATELIER = 'Atelier aus Testtexten'
const OVERVIEW = 'Musterpolis-Übersicht'

const button = (page: Page) => page.getByRole('button', { name: 'Strang wechseln' })
const entry = (page: Page, name: string) => page.getByRole('menuitem', { name })

test('works by keyboard: arrows move, Escape returns focus, Enter follows', async ({ page }) => {
	await page.goto('/atelier-fuer-innovationen/haus-am-hang')
	await expect(button(page)).toHaveAttribute('aria-expanded', 'false')

	await button(page).focus()
	await page.keyboard.press('ArrowDown')
	await expect(button(page)).toHaveAttribute('aria-expanded', 'true')
	await expect(entry(page, WISSENSSTADT)).toBeFocused()
	await expect(entry(page, WISSENSSTADT)).not.toHaveAttribute('aria-current')
	await expect(entry(page, ATELIER)).toHaveAttribute('aria-current', 'true')

	await page.keyboard.press('ArrowDown')
	await expect(entry(page, ATELIER)).toBeFocused()
	await page.keyboard.press('ArrowUp')
	await expect(entry(page, WISSENSSTADT)).toBeFocused()

	await page.keyboard.press('Escape')
	await expect(page.getByRole('menu')).toHaveCount(0)
	await expect(button(page)).toBeFocused()
	await expect(button(page)).toHaveAttribute('aria-expanded', 'false')

	await page.keyboard.press('Enter')
	await expect(entry(page, WISSENSSTADT)).toBeFocused()
	await page.keyboard.press('Enter')
	await expect(page).toHaveURL(/\/wissensstadt$/)
	await expect(page.getByRole('menu')).toHaveCount(0)
})

for (const width of [320, 390, 768]) {
	test(`fits and works at ${width}px`, async ({ page }) => {
		await page.setViewportSize({ width, height: 700 })
		await page.goto('/atelier-fuer-innovationen')

		await button(page).click()
		await expect(entry(page, ATELIER)).toBeInViewport({ ratio: 1 })
		const overflow = await page.evaluate(
			() => document.documentElement.scrollWidth - document.documentElement.clientWidth,
		)
		expect(overflow).toBe(0)
		await expect(page.getByRole('button', { name: 'Menü öffnen' })).toBeInViewport({ ratio: 1 })

		await entry(page, WISSENSSTADT).click()
		await expect(page).toHaveURL(/\/wissensstadt$/)
	})
}

test('closes before the open mobile Menu does, one Escape each', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 700 })
	await page.goto('/atelier-fuer-innovationen')
	await page.getByRole('button', { name: 'Menü öffnen' }).click()
	const close = page.getByRole('button', { name: 'Menü schließen' })

	await button(page).focus()
	await page.keyboard.press('Enter')
	await expect(entry(page, WISSENSSTADT)).toBeFocused()
	await page.keyboard.press('Escape')
	await expect(page.getByRole('menu')).toHaveCount(0)
	await expect(button(page)).toBeFocused()
	await expect(close).toBeVisible()

	await page.keyboard.press('Escape')
	await expect(page.getByRole('button', { name: 'Menü öffnen' })).toBeFocused()
})

test('lists the Werke in their order and the Werkgeschichte in the Atelier Menu', async ({
	page,
}) => {
	await page.goto('/atelier-fuer-innovationen/haus-am-hang/prolog')
	const links = page.getByRole('navigation', { name: 'Hauptnavigation' }).getByRole('link')

	await expect(links).toHaveText(['Das Haus am Hang', 'Der Zaun', 'Die Bank', 'Werkgeschichte'])
	await expect(links.first()).toHaveAttribute('aria-current', 'page')
})

test('leads to the Landingpage with its last entry', async ({ page }) => {
	await page.goto('/atelier-fuer-innovationen/haus-am-hang')
	await button(page).click()
	await expect(page.getByRole('menuitem')).toHaveText([WISSENSSTADT, ATELIER, OVERVIEW])

	await entry(page, OVERVIEW).click()
	await expect(page).toHaveURL('/')
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Musterpolis')
})

for (const address of [
	'/',
	'/impressum',
	'/datenschutz',
	'/sitemap',
	'/wissensstadt/gibt-es-nicht',
]) {
	test(`marks no Strang at ${address} and lists both in the Menu`, async ({ page }) => {
		await page.goto(address)
		const header = page.locator('[data-slot="header"]')

		await expect(header.locator('[data-slot="wortmarke"]')).toHaveText('Musterpolis')
		await expect(header.locator('[data-slot="wortmarke"]')).toHaveAttribute('href', '/')
		await expect(
			header.getByRole('navigation', { name: 'Hauptnavigation' }).getByRole('link'),
		).toHaveText([WISSENSSTADT, ATELIER])

		await button(page).click()
		await expect(page.getByRole('menuitem')).toHaveText([WISSENSSTADT, ATELIER, OVERVIEW])
		await expect(header.locator('[aria-current]')).toHaveCount(0)
		await expect(page.getByRole('menu').locator('[aria-current]')).toHaveCount(0)
	})
}

test('lines the menu up with the button: its start on desktop, its end below', async ({ page }) => {
	for (const [width, edge] of [
		[1440, 'left'],
		[768, 'right'],
	] as const) {
		await page.setViewportSize({ width, height: 700 })
		await page.goto('/atelier-fuer-innovationen')
		await button(page).click()
		const edgeOf = (element: Element, side: 'left' | 'right') =>
			element.getBoundingClientRect()[side]
		const buttonEdge = await button(page).evaluate(edgeOf, edge)
		// The menu keeps 5px to the window, so a short tagline moves it by a few pixels.
		await expect
			.poll(async () =>
				Math.abs((await page.getByRole('menu').evaluate(edgeOf, edge)) - buttonEdge),
			)
			.toBeLessThanOrEqual(6)
	}
})

test('has its own colours in the dark, Petrolschleier while open', async ({ page }) => {
	const backgrounds: string[] = []
	for (const colorScheme of ['light', 'dark'] as const) {
		await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' })
		await page.goto('/atelier-fuer-innovationen')
		await button(page).click()
		const [open, edge, menu] = await Promise.all(
			[
				button(page),
				page.locator('[data-slot="header"] > .bg-secondary'),
				page.getByRole('menu'),
			].map((locator) => locator.evaluate((element) => getComputedStyle(element).backgroundColor)),
		)
		expect(open).toBe(edge)
		backgrounds.push(open, menu)
	}
	expect(new Set(backgrounds).size).toBe(4)
})

test('opens without an animation under reduced motion', async ({ page }) => {
	const animationName = () =>
		page.getByRole('menu').evaluate((element) => getComputedStyle(element).animationName)
	await page.goto('/wissensstadt')
	await button(page).click()
	expect(await animationName()).not.toBe('none')

	await page.emulateMedia({ reducedMotion: 'reduce' })
	await page.goto('/wissensstadt')
	await button(page).click()
	expect(await animationName()).toBe('none')
})
