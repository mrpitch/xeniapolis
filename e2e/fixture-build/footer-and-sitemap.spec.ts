import type { Page } from 'playwright/test'
import { expect, test } from 'playwright/test'

// Only the fixture build has both Stränge: the real content has no published Werk yet.
const WISSENSSTADT = 'Stadt aus Testtexten'
const ATELIER = 'Atelier aus Testtexten'

const columns = (page: Page) => page.locator('[data-slot="footer-column"]')

function boxesOf(page: Page) {
	return columns(page).evaluateAll((elements) =>
		elements.map((element) => {
			const { left, top, width } = element.getBoundingClientRect()
			return { left, top, width, center: left + width / 2 }
		}),
	)
}

function overflowOf(page: Page) {
	return page.evaluate(
		() => document.documentElement.scrollWidth - document.documentElement.clientWidth,
	)
}

// The Station page has no site Header, but the same footer.
for (const address of [
	'/wissensstadt',
	'/atelier-fuer-innovationen/haus-am-hang/prolog',
	'/wissensstadt/rundgaenge/erste-annaeherung/1',
	'/impressum',
	'/gibt-es-nicht',
]) {
	test(`has a column per Strang and one for the legal pages at ${address}`, async ({ page }) => {
		await page.goto(address)

		await expect(columns(page).locator('> p')).toHaveText([WISSENSSTADT, ATELIER, 'Rechtliches'])
		await expect(columns(page).nth(1).getByRole('link')).toHaveText([
			'Das Haus am Hang',
			'Der Zaun',
			'Die Bank',
			'Werkgeschichte',
		])
		await expect(columns(page).nth(2).getByRole('link')).toHaveText([
			'Impressum',
			'Datenschutz',
			'Sitemap',
		])
	})
}

for (const width of [1024, 1440]) {
	test(`puts logo and columns in one row of equal parts at ${width}px`, async ({ page }) => {
		await page.setViewportSize({ width, height: 900 })
		await page.goto('/impressum')
		const [first, second, third] = await boxesOf(page)

		expect(second.top).toBe(first.top)
		expect(third.top).toBe(first.top)
		expect(second.width).toBeCloseTo(first.width, 0)
		expect(third.width).toBeCloseTo(first.width, 0)
		const logo = await page.locator('[data-slot="footer"] [data-slot="wortmarke"]').boundingBox()
		expect(first.left - (logo?.x ?? 0)).toBeCloseTo(first.width + 24, 0)
		expect(await overflowOf(page)).toBe(0)
	})
}

for (const width of [320, 390, 768]) {
	test(`stacks everything, centred, at ${width}px`, async ({ page }) => {
		await page.setViewportSize({ width, height: 900 })
		await page.goto('/impressum')
		const boxes = await boxesOf(page)

		for (const { center } of boxes) expect(center).toBeCloseTo(width / 2, 0)
		expect(boxes[1].top).toBeGreaterThan(boxes[0].top)
		expect(boxes[2].top).toBeGreaterThan(boxes[1].top)
		expect(await overflowOf(page)).toBe(0)
	})
}

test('the Sitemap lists every page once, under its Strang', async ({ page, request }) => {
	await page.goto('/sitemap')
	const groups = await page.locator('[data-slot="sitemap-column"]').evaluateAll((elements) =>
		elements.map((element) => ({
			title: element.querySelector('h2')?.textContent,
			paths: [...element.querySelectorAll('a')].map((link) => link.pathname),
		})),
	)
	const xml = await (await request.get('/sitemap.xml')).text()
	const published = [...xml.matchAll(/<loc>([^<]*)<\/loc>/g)].map(
		([, url]) => new URL(url).pathname,
	)
	const isIn = (strang: string) => (path: string) => path.split('/')[1] === strang

	expect(groups.map(({ title }) => title)).toEqual([WISSENSSTADT, ATELIER, 'Service'])
	expect(groups[0].paths.toSorted()).toEqual(published.filter(isIn('wissensstadt')).toSorted())
	expect(groups[1].paths.toSorted()).toEqual(
		published.filter(isIn('atelier-fuer-innovationen')).toSorted(),
	)
	expect(groups[2].paths.toSorted()).toEqual(['/', '/datenschutz', '/impressum', '/sitemap'])
	expect(groups.flatMap(({ paths }) => paths)).toHaveLength(published.length)
})

test('footer and Sitemap have their own colours in the dark', async ({ page }) => {
	const colours: string[][] = []
	for (const colorScheme of ['light', 'dark'] as const) {
		await page.emulateMedia({ colorScheme })
		await page.goto('/sitemap')
		colours.push(
			await page.evaluate(() => {
				const styleOf = (selector: string) => {
					const element = document.querySelector(selector)
					if (!element) throw new Error(`no ${selector}`)
					return getComputedStyle(element)
				}
				return [
					styleOf('[data-slot="footer"]').backgroundColor,
					styleOf('[data-slot="footer-column"] > p').color,
					styleOf('[data-slot="footer-column"] a').color,
					styleOf('[data-slot="sitemap-column"] h2').color,
					styleOf('[data-slot="sitemap-column"] a').color,
				]
			}),
		)
	}
	colours[0].forEach((light, index) => expect(colours[1][index]).not.toBe(light))
})

test('nothing in footer or Sitemap moves with reduced motion', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' })
	await page.goto('/sitemap')
	const moving = await page
		.locator('[data-slot="footer"] *, [data-slot="sitemap-list"] *')
		.evaluateAll(
			(elements) =>
				elements
					.map((element) => getComputedStyle(element))
					.filter(
						({ transitionDuration, animationName }) =>
							animationName !== 'none' || !/^0s(, 0s)*$/.test(transitionDuration),
					).length,
		)
	expect(moving).toBe(0)
})
