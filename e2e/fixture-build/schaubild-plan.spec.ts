import { expect, type Page, test } from 'playwright/test'

import { runAxe } from '../run-axe'

// The plan of the whole sheet on the stage of a Schaubild (issue #363).
const SCHAUBILD = '/atelier-fuer-innovationen/haus-am-hang/schaubilder/abbildung-1-der-gro-e-plan'

const stage = (page: Page) => page.locator('[data-slot="buehne"]')
const plan = (page: Page) => page.locator('[data-slot="blatt-plan"]')
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })

async function open(page: Page) {
	await page.goto(SCHAUBILD)
	await expect(stage(page)).toHaveAttribute('tabindex', '0')
}

async function zoomIn(page: Page) {
	await button(page, 'Vergrößern').click()
	await button(page, 'Vergrößern').click()
	await expect(plan(page)).toBeVisible()
}

// How far the mark is from the part of the sheet in view, as the largest difference of
// an edge, in shares of the sheet. The part in view is read off the stage itself.
function markError(page: Page) {
	return page.evaluate(() => {
		function boxOf(selector: string) {
			const box = document.querySelector(selector)?.getBoundingClientRect()
			if (!box) throw new Error(`no ${selector}`)
			return box
		}
		// The edges of a box as shares of the sheet, cut off at its edge.
		function shares(box: DOMRect, sheet: DOMRect) {
			return [
				(box.left - sheet.left) / sheet.width,
				(box.right - sheet.left) / sheet.width,
				(box.top - sheet.top) / sheet.height,
				(box.bottom - sheet.top) / sheet.height,
			].map((share) => Math.min(1, Math.max(0, share)))
		}
		const inView = shares(
			boxOf('[data-slot="buehne"]'),
			boxOf('[data-slot="buehne"] [data-slot="zeichnung"] svg > rect'),
		)
		const marked = shares(
			boxOf('[data-slot="blatt-plan-ausschnitt"]'),
			boxOf('[data-slot="blatt-plan"] [data-slot="zeichnung"] svg > rect'),
		)
		return Math.max(...marked.map((share, index) => Math.abs(share - inView[index])))
	})
}

function markBox(page: Page) {
	return page
		.locator('[data-slot="blatt-plan-ausschnitt"]')
		.evaluate((mark) => mark.getBoundingClientRect().toJSON() as DOMRect)
}

test('shows the whole sheet, and its mark follows zoom and pan', async ({ page }) => {
	await page.setViewportSize({ width: 1440, height: 900 })
	await open(page)
	await zoomIn(page)
	const drawing = plan(page).locator('[data-slot="zeichnung"]')
	await expect(drawing).toHaveAttribute('viewBox', /^0 0 /)
	await expect(drawing.locator('[data-node="haus"]')).toBeVisible()
	const viewBox = await drawing.getAttribute('viewBox')
	await expect.poll(() => markError(page)).toBeLessThan(0.01)
	const zoomed = await markBox(page)

	await stage(page).focus()
	for (let step = 0; step < 3; step++) await page.keyboard.press('ArrowRight')
	await expect.poll(async () => (await markBox(page)).x).toBeGreaterThan(zoomed.x + 1)
	expect(await markError(page)).toBeLessThan(0.01)

	await page.mouse.move(700, 500)
	await page.mouse.down()
	await page.mouse.move(700, 400, { steps: 4 })
	await page.mouse.up()
	await expect.poll(async () => (await markBox(page)).y).toBeGreaterThan(zoomed.y + 1)
	expect(await markError(page)).toBeLessThan(0.01)

	await button(page, 'Vergrößern').click()
	await expect.poll(async () => (await markBox(page)).width).toBeLessThan(zoomed.width - 1)
	expect(await markError(page)).toBeLessThan(0.01)
	await expect(drawing).toHaveAttribute('viewBox', viewBox ?? '')
})

test('steps back when the sheet is fitted', async ({ page }) => {
	await open(page)
	await expect(plan(page)).toHaveCount(1)
	await expect(plan(page)).toBeHidden()
	await zoomIn(page)
	await button(page, 'Einpassen').click()
	await expect(plan(page)).toBeHidden()
})

test('keeps a mark that can be seen at the deepest zoom, inside the plan', async ({ page }) => {
	await open(page)
	await stage(page).focus()
	for (let step = 0; step < 12; step++) await page.keyboard.press('+')
	await expect(button(page, 'Vergrößern')).toBeDisabled()
	for (let step = 0; step < 60; step++) {
		await page.keyboard.press('ArrowRight')
		await page.keyboard.press('ArrowDown')
	}
	const [mark, frame] = await page.evaluate(() =>
		['[data-slot="blatt-plan-ausschnitt"]', '[data-slot="blatt-plan"] > div'].map((selector) =>
			document.querySelector(selector)?.getBoundingClientRect().toJSON(),
		),
	)
	expect(Math.min(mark.width, mark.height)).toBeGreaterThanOrEqual(10)
	expect(mark.right).toBeLessThanOrEqual(frame.right)
	expect(mark.bottom).toBeLessThanOrEqual(frame.bottom)
})

test('leaves the bottom right corner of the sheet free once it is in view', async ({ page }) => {
	await page.setViewportSize({ width: 1440, height: 900 })
	await open(page)
	await zoomIn(page)
	await expect(plan(page)).toHaveAttribute('data-corner', 'bottom')
	await stage(page).focus()
	for (let step = 0; step < 30; step++) {
		await page.keyboard.press('ArrowRight')
		await page.keyboard.press('ArrowDown')
	}
	await expect(plan(page)).toHaveAttribute('data-corner', 'top')
	const [frame, area] = await page.evaluate(() =>
		['[data-slot="blatt-plan"] > div', '[data-slot="buehne"]'].map((selector) =>
			document.querySelector(selector)?.getBoundingClientRect().toJSON(),
		),
	)
	expect(frame.bottom).toBeLessThan(area.top + area.height / 2)
	expect(frame.top).toBeGreaterThanOrEqual(area.top)

	for (let step = 0; step < 2; step++) await page.keyboard.press('ArrowUp')
	await expect(plan(page)).toHaveAttribute('data-corner', 'bottom')
})

test('the wheel over the plan zooms the sheet, and a drag moves it', async ({ page }) => {
	await open(page)
	await zoomIn(page)
	const before = await markBox(page)
	const box = await plan(page).locator('> div').boundingBox()
	if (!box) throw new Error('no plan')
	await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
	await page.mouse.wheel(0, -100)
	await expect.poll(async () => (await markBox(page)).width).toBeLessThan(before.width - 1)

	const zoomed = await markBox(page)
	await page.mouse.down()
	await page.mouse.move(box.x - 100, box.y + box.height / 2, { steps: 4 })
	await page.mouse.up()
	await expect.poll(async () => (await markBox(page)).x).toBeGreaterThan(zoomed.x + 1)
	expect(await markError(page)).toBeLessThan(0.01)
})

test('is drawn in the look the switch has picked', async ({ page }) => {
	await open(page)
	await zoomIn(page)
	const house = plan(page).locator('[data-node="haus"] path')
	await expect(house).not.toHaveAttribute('fill', '#aa3322')
	await button(page, 'Original').click()
	await expect(house).toHaveAttribute('fill', '#aa3322')
})

// In a narrow window neither is on the stage (schaubild-schmal.spec.ts).
for (const [width, height] of [
	[1024, 768],
	[1440, 900],
]) {
	test(`never covers the open legend at ${width} × ${height}`, async ({ page }) => {
		await page.setViewportSize({ width, height })
		await open(page)
		await zoomIn(page)
		const legend = page.locator('[data-slot="legende"]')
		await legend.getByRole('button', { name: /^Legende/ }).click()
		await legend.getByRole('button', { name: 'Linie oder Text', exact: true }).click()
		const [card, frame, area] = await page.evaluate(() =>
			['[data-slot="legende"] > div', '[data-slot="blatt-plan"] > div', '[data-slot="buehne"]'].map(
				(selector) => document.querySelector(selector)?.getBoundingClientRect().toJSON(),
			),
		)
		expect(frame.left).toBeGreaterThan(card.right)
		expect(frame.width).toBeGreaterThan(100)
		expect(frame.top).toBeGreaterThanOrEqual(area.top)
		expect(frame.right).toBeLessThanOrEqual(area.right)
		expect(frame.bottom).toBeLessThanOrEqual(area.bottom)
		expect(await markError(page)).toBeLessThan(0.02)
	})
}

test.describe('without JavaScript', () => {
	test.use({ javaScriptEnabled: false })

	test('there is no plan, the stage shows the whole sheet', async ({ page }) => {
		await page.goto(SCHAUBILD)
		await expect(plan(page)).toHaveCount(0)
	})
})

for (const colorScheme of ['light', 'dark'] as const) {
	for (const width of [390, 1440]) {
		test(`axe finds no violations with the plan, ${colorScheme}, ${width}px`, async ({ page }) => {
			await page.emulateMedia({ colorScheme })
			await page.setViewportSize({ width, height: 900 })
			await open(page)
			expect(await runAxe(page, 'html'), 'fitted').toEqual([])
			await zoomIn(page)
			expect(await runAxe(page, 'html'), 'zoomed in').toEqual([])
		})
	}
}
