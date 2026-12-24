import { expect, type Page, test } from 'playwright/test'

// The text components in the body of a Teil, where only a browser can tell how wide
// something is or which part of it shows.
const ADDRESS = '/atelier-fuer-innovationen/haus-am-hang/werkzeug'

const matrix = (page: Page, titel: string) =>
	page.locator('[data-slot="matrix"]').filter({ hasText: titel })

for (const width of [390, 768, 1440]) {
	test(`never scrolls the page sideways at ${width}px`, async ({ page }) => {
		await page.setViewportSize({ width, height: 844 })
		await page.goto(ADDRESS)
		await page.locator('[data-slot="uebersicht"] summary').click()
		await expect(page.locator('[data-slot="matrix-verschieben"]').first()).toBeVisible()

		// The body clips what is too wide, so nothing may stick out either, apart from the
		// content of a Matrix, which its frame holds.
		const sticksOut = await page.evaluate(() =>
			[...document.querySelectorAll('[data-slot="rich-text"], [data-slot="rich-text"] *')]
				.filter((element) => !element.closest('[data-slot="matrix-rahmen"] > *'))
				.filter((element) => element.getBoundingClientRect().right > innerWidth)
				.map((element) => element.outerHTML.slice(0, 80)),
		)
		expect(sticksOut).toEqual([])
		expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)

		// Text wider than its own box doesn't show in the box's bounds.
		const overflowing = await page
			.locator('[data-slot="rich-text"] p:visible')
			.evaluateAll((elements) => elements.filter((p) => p.scrollWidth > p.clientWidth + 1).length)
		expect(overflowing).toBe(0)
	})
}

test('scrolls a wide Matrix in its own frame and says so', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 })
	await page.goto(ADDRESS)

	const wide = matrix(page, 'Tabelle 2')
	const area = wide.getByRole('region', { name: 'Tabelle 2 Breite Tabelle' })
	const position = () => area.evaluate((element) => element.scrollLeft)
	await expect(wide.getByText('Tabelle seitlich verschieben')).toBeVisible()

	await area.focus()
	await page.keyboard.press('ArrowRight')
	await expect.poll(position).toBeGreaterThan(0)

	const slider = wide.locator('input[type="range"]')
	const box = await slider.boundingBox()
	if (!box) throw new Error('the slider has no box')
	await page.mouse.click(box.x + box.width - 2, box.y + box.height / 2)
	await expect
		.poll(() => area.evaluate((e) => Math.round(e.scrollWidth - e.clientWidth - e.scrollLeft)))
		.toBeLessThanOrEqual(1)
	expect(await page.evaluate(() => scrollX)).toBe(0)

	await expect(matrix(page, 'Tabelle 1').getByText('Tabelle seitlich verschieben')).toHaveCount(0)
})

test('keeps text at 608px and lets matrices and large pictures reach 896px', async ({ page }) => {
	await page.setViewportSize({ width: 1440, height: 900 })
	await page.goto(ADDRESS)

	const text = page.locator('[data-slot="rich-text"]')
	const widthOf = async (selector: string) =>
		(await text.locator(selector).first().boundingBox())?.width
	expect(await widthOf('> p')).toBe(608)
	expect(await widthOf('> [data-slot="kasten"]')).toBe(608)
	expect(await widthOf('> [data-slot="matrix"]')).toBe(896)
	expect(await widthOf('> [data-slot="bildraster"]')).toBe(896)
	expect(await widthOf('> [data-slot="abbildung"][data-breite="weit"]')).toBe(896)
	expect(await widthOf('> [data-slot="abbildung"]:not([data-breite])')).toBe(608)

	// A small picture keeps its size.
	const small = text.getByRole('img', { name: 'Testbild des Stifts' })
	await small.scrollIntoViewIfNeeded()
	await expect.poll(async () => (await small.boundingBox())?.width).toBe(200)
})

test('draws one frame around a box in a box', async ({ page }) => {
	await page.goto(ADDRESS)

	const sides = (selector: string) =>
		page.locator(selector).evaluate((element) => {
			const style = getComputedStyle(element)
			return [
				style.borderTopWidth,
				style.borderRightWidth,
				style.borderBottomWidth,
				style.borderLeftWidth,
			]
		})
	expect(await sides('[data-slot="rich-text"] > [data-slot="kasten"]')).toEqual(
		Array(4).fill('1px'),
	)
	expect(await sides('[data-slot="kasten"] [data-slot="kasten"]')).toEqual([
		'1px',
		'0px',
		'0px',
		'0px',
	])
})

test('lines the text of an inner box up with the outer one', async ({ page }) => {
	for (const width of [390, 1440]) {
		await page.setViewportSize({ width, height: 844 })
		await page.goto(ADDRESS)
		const outer = await page.getByText('Der Hammer hängt an der Wand.').boundingBox()
		const inner = await page.getByText('Der Nagel liegt darunter.').boundingBox()
		expect(inner?.x).toBe(outer?.x)
	}
})

test('keeps the sign before a fraction on one line at 390px', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 })
	await page.goto(ADDRESS)

	const lines = await page
		.getByText('1 +')
		.first()
		.evaluate((element) => {
			const range = document.createRange()
			range.selectNodeContents(element.childNodes[0])
			return range.getClientRects().length
		})
	expect(lines).toBe(1)
})

test('breaks no word of a fraction beside a long text at 390px', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 })
	await page.goto(ADDRESS)

	const heights = await page
		.locator('[data-slot="bruch"]')
		.last()
		.locator('> span')
		.evaluateAll((parts) => parts.map((part) => part.getBoundingClientRect().height))
	// One word and "(V)" or "(P)": two lines of 27px at most, and the space above the second part.
	for (const height of heights) expect(height).toBeLessThan(70)
})

test('names the scrolling area of a Matrix without a title', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 })
	await page.goto(ADDRESS)
	await expect(page.getByRole('region', { name: 'Tabelle ohne Titel 1' })).toBeVisible()
})

test('draws a line below an inner box when the outer one goes on', async ({ page }) => {
	await page.goto(ADDRESS)
	await expect(page.getByText('Der Haken bleibt leer.')).toHaveCSS('border-top-width', '1px')
})

test('shows a gap as a note on its own line and as a mark in a sentence', async ({ page }) => {
	await page.goto(ADDRESS)
	const note = page.locator('[data-slot="rich-text"] > [data-slot="luecke"]')
	await expect(note.getByText('Hier fehlt Text in der Vorlage.')).toBeVisible()
	await expect(note.getByText('[Lücke im Manuskript]')).toBeHidden()

	const heading = page.getByRole('heading', { level: 4 })
	await expect(heading.getByText('[Lücke im Manuskript]')).toBeVisible()
	await expect(heading.getByText('Hier fehlt Text in der Vorlage.')).toBeHidden()

	await page.goto('/atelier-fuer-innovationen/haus-am-hang/das-fundament')
	const mark = page.locator('p [data-slot="luecke"]')
	await expect(mark.getByText('[Lücke im Manuskript]')).toBeVisible()
	await expect(mark.getByText('Hier fehlt Text in der Vorlage.')).toBeHidden()
})

test("unfolds the author's overview on demand", async ({ page }) => {
	await page.goto(ADDRESS)
	const overview = page.locator('[data-slot="uebersicht"]')
	await expect(overview.getByText('Vom Schlagen – Vom Treffen')).toBeHidden()

	await overview.getByText('Übersicht des Autors').click()
	await expect(overview.getByText('Vom Schlagen – Vom Treffen')).toBeVisible()
})

test('follows dark mode, and turns the arrow without a transition on request', async ({ page }) => {
	const background = () =>
		page
			.locator('[data-slot="kasten"]')
			.first()
			.evaluate((element) => getComputedStyle(element).backgroundColor)
	const transition = () =>
		page
			.locator('[data-slot="uebersicht"] summary svg')
			.evaluate((element) => getComputedStyle(element).transitionProperty)

	await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'no-preference' })
	await page.goto(ADDRESS)
	const light = await background()
	expect(await transition()).toContain('rotate')

	await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' })
	await page.reload()
	expect(await background()).not.toBe(light)
	expect(await transition()).not.toContain('rotate')
})
