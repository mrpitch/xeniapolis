import type { Page } from 'playwright/test'
import { expect, test } from 'playwright/test'

// The Landingpage with both Stränge. Only the fixture build has them: the real
// content has no published Werk yet.
const teasers = (page: Page) => page.locator('[data-slot="strang-teaser"]')

function boxesOf(page: Page, selector: string) {
	return page.locator(selector).evaluateAll((elements) =>
		elements.map((element) => {
			const { left, right, top, bottom, width } = element.getBoundingClientRect()
			return { left, right, top, bottom, width, center: left + width / 2 }
		}),
	)
}

function overflowOf(page: Page) {
	return page.evaluate(
		() => document.documentElement.scrollWidth - document.documentElement.clientWidth,
	)
}

test('introduces the site and leads to both Stränge', async ({ page }) => {
	await page.goto('/')

	await expect(page).toHaveTitle('Musterpolis')
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Musterpolis')
	await expect(teasers(page).getByRole('heading', { level: 2 })).toHaveText([
		'Stadt aus Testtexten',
		'Atelier aus Testtexten',
	])
	await expect(teasers(page).getByRole('img')).toHaveCount(2)

	await page.getByRole('link', { name: 'Zum Atelier aus Testtexten' }).click()
	await expect(page).toHaveURL('/atelier-fuer-innovationen')
	await page.goBack()
	await page.getByRole('link', { name: 'Zur Stadt aus Testtexten' }).click()
	await expect(page).toHaveURL('/wissensstadt')
})

// The drawings' sizes in Figma, and one width between two frames.
for (const [width, size] of [
	[768, 240],
	[900, 240],
	[1024, 300],
	[1440, 360],
]) {
	test(`stands both drawings on one ground line at ${width}px`, async ({ page }) => {
		await page.setViewportSize({ width, height: 900 })
		await page.goto('/')
		const [stadt, atelier] = await boxesOf(page, '[data-slot="strang-teaser"] > svg')
		const [weg] = await boxesOf(page, '[data-slot="panorama-weg"]')
		// The ground line of a drawing runs from 28 to 212 of its 240 units.
		const margin = (28 / 240) * size

		expect(stadt.width).toBe(size)
		expect(atelier.width).toBe(size)
		expect(atelier.top).toBe(stadt.top)
		expect(weg.top).toBe(stadt.top)
		expect(weg.bottom).toBe(stadt.bottom)
		expect(Math.abs(weg.left - (stadt.right - margin))).toBeLessThanOrEqual(1)
		expect(Math.abs(weg.right - (atelier.left + margin))).toBeLessThanOrEqual(1)
		await expect(page.locator('[data-slot="panorama-weg-stacked"]')).toBeHidden()
		expect(await overflowOf(page)).toBe(0)
	})
}

for (const width of [320, 390]) {
	test(`stacks each drawing with its own text at ${width}px`, async ({ page }) => {
		await page.setViewportSize({ width, height: 900 })
		await page.goto('/')
		const [stadt, atelier] = await boxesOf(page, '[data-slot="strang-teaser"]')
		const [weg] = await boxesOf(page, '[data-slot="panorama-weg-stacked"]')

		expect(weg.top).toBeGreaterThan(stadt.bottom)
		expect(atelier.top).toBeGreaterThan(weg.bottom)
		for (const { center } of [stadt, weg, atelier]) expect(center).toBeCloseTo(width / 2, 0)
		await expect(page.locator('[data-slot="panorama-weg"]')).toBeHidden()
		expect(await overflowOf(page)).toBe(0)
	})
}

test('has its own colours in the dark', async ({ page }) => {
	const colours: string[][] = []
	for (const colorScheme of ['light', 'dark'] as const) {
		await page.emulateMedia({ colorScheme })
		await page.goto('/')
		colours.push(
			await page.getByRole('main').evaluate((main) => {
				const styleOf = (selector: string) => {
					const element = main.querySelector(selector)
					if (!element) throw new Error(`no ${selector}`)
					return getComputedStyle(element)
				}
				const vierWerke = '[data-slot="illustration-vier-werke"]'
				return [
					styleOf('h1').color,
					styleOf('[data-slot="strang-teaser"] p').color,
					styleOf('[data-slot="strang-teaser"] a').backgroundColor,
					styleOf(`${vierWerke} .fill-secondary`).fill,
					styleOf(`${vierWerke} .fill-card`).fill,
					styleOf(`${vierWerke} .fill-primary`).fill,
					styleOf('[data-slot="panorama-weg"] .stroke-foreground').stroke,
					styleOf('[data-slot="panorama-weg"] .stroke-primary').stroke,
				]
			}),
		)
	}
	colours[0].forEach((light, index) => expect(colours[1][index]).not.toBe(light))
})

test('nothing moves with reduced motion', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' })
	await page.goto('/')
	const moving = await page
		.getByRole('main')
		.evaluate(
			(main) =>
				[...main.querySelectorAll('*')]
					.map((element) => getComputedStyle(element))
					.filter(
						({ transitionDuration, animationName }) =>
							animationName !== 'none' || !/^0s(, 0s)*$/.test(transitionDuration),
					).length,
		)
	expect(moving).toBe(0)
})
