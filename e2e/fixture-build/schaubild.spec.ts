import { expect, type Locator, type Page, test } from 'playwright/test'

import { runAxe } from '../run-axe'

// The Schaubild of the first Abbildung of a Teil (issue #359). The second has none.
const TEIL = '/atelier-fuer-innovationen/haus-am-hang/werkzeug'
const SCHAUBILD = '/atelier-fuer-innovationen/haus-am-hang/schaubilder/abbildung-1-der-gro-e-plan'

const figure = (page: Page, name: string) =>
	page.locator('[data-slot="abbildung"]').filter({ hasText: name })
const drawing = (page: Page) => page.getByRole('img', { name: 'Testbild des Plans' })
const sheet = (page: Page) => drawing(page).locator('svg > rect').first()
const stage = (page: Page) => page.locator('[data-slot="buehne"]')
const zoomstufe = (page: Page) => page.locator('[data-slot="zoomstufe"]')
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })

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

		const area = await stage(page).boundingBox()
		const paper = await sheet(page).boundingBox()
		if (!area || !paper) throw new Error('the stage or the sheet has no box')
		expect(area.width).toBeLessThanOrEqual(1440)
		expect(area.y + area.height).toBeLessThanOrEqual(height + 0.5)
		expect(paper.width / paper.height).toBeCloseTo(1280 / 720, 1)
		expect(paper.width).toBeLessThanOrEqual(area.width + 0.5)
		expect(paper.height).toBeLessThanOrEqual(area.height + 0.5)
		// Fitted: one of the two sides fills the stage.
		expect(Math.min(area.width - paper.width, area.height - paper.height)).toBeLessThan(1)
	})
}

test('draws the scene with its words and picture, in the Kartei look first', async ({ page }) => {
	const failed: string[] = []
	page.on('response', (response) => {
		if (!response.ok()) failed.push(response.url())
	})
	await page.goto(SCHAUBILD, { waitUntil: 'networkidle' })

	await expect(drawing(page).locator('[data-node="haus"] path')).toHaveClass(/fill-/)
	await expect(drawing(page).locator('[fill="#aa3322"]')).toHaveCount(0)
	await expect(drawing(page).getByText('Das Haus')).toBeVisible()
	await expect(drawing(page).locator('[data-node="stift"] image')).toBeVisible()
	expect(failed.filter((url) => url.includes('/schaubilder/'))).toEqual([])
})

// The Schaubild at 1440 × 900 once the page has run its script: before, the keys do nothing.
async function openStage(page: Page) {
	await page.setViewportSize({ width: 1440, height: 900 })
	await page.goto(SCHAUBILD)
	await expect(stage(page)).toHaveAttribute('tabindex', '0')
	await expect(zoomstufe(page)).toHaveText('Eingepasst')
}

async function boxOf(locator: Locator) {
	const box = await locator.boundingBox()
	if (!box) throw new Error('no box')
	return box
}

test('zooms with the wheel around the pointer, and moves by dragging', async ({ page }) => {
	await openStage(page)
	const house = drawing(page).locator('[data-node="haus"] path')
	const fitted = await boxOf(house)
	// A point in the house, in whole pixels, as the browser reports the pointer.
	const x = Math.round(fitted.x + fitted.width / 4)
	const y = Math.round(fitted.y + fitted.height / 4)
	await page.mouse.move(x, y)
	await page.mouse.wheel(0, -400)
	await expect(zoomstufe(page)).toHaveText(/^\d+\u00a0%$/)

	const enlarged = await boxOf(house)
	const factor = enlarged.width / fitted.width
	expect(factor).toBeCloseTo(Math.E, 1)
	expect(enlarged.x).toBeCloseTo(x - (x - fitted.x) * factor, 0)
	expect(enlarged.y).toBeCloseTo(y - (y - fitted.y) * factor, 0)

	await page.mouse.down()
	await page.mouse.move(x - 60, y - 40, { steps: 4 })
	await page.mouse.up()
	const moved = await boxOf(house)
	expect(moved.x - enlarged.x).toBeCloseTo(-60, 0)
	expect(moved.y - enlarged.y).toBeCloseTo(-40, 0)

	// A turn back leads to the whole sheet, not past it.
	await page.mouse.wheel(0, 4000)
	await expect(zoomstufe(page)).toHaveText('Eingepasst')
	expect(await boxOf(house)).toEqual(fitted)
})

test('takes a turn of the wheel in lines with Ctrl as a turn, not as a pinch', async ({ page }) => {
	await openStage(page)
	const fitted = await boxOf(sheet(page))
	// Firefox reports one notch of a mouse wheel so.
	await stage(page).dispatchEvent('wheel', { deltaY: -3, deltaMode: 1, ctrlKey: true })
	await expect(zoomstufe(page)).toHaveText(/^\d+\u00a0%$/)
	expect((await boxOf(sheet(page))).width / fitted.width).toBeCloseTo(1.35, 1)
})

test('takes a notch of a mouse wheel in pixels with Ctrl as a turn, not as a pinch', async ({
	page,
}) => {
	await openStage(page)
	const fitted = await boxOf(sheet(page))
	// Chromium reports one notch so.
	await stage(page).dispatchEvent('wheel', { deltaY: -120, ctrlKey: true })
	await expect(zoomstufe(page)).toHaveText(/^\d+\u00a0%$/)
	expect((await boxOf(sheet(page))).width / fitted.width).toBeCloseTo(1.35, 1)
})

test('keeps the sheet on the stage, however far it is dragged', async ({ page }) => {
	await openStage(page)
	await button(page, 'Vergrößern').click()
	await button(page, 'Vergrößern').click()
	const area = await boxOf(stage(page))
	for (const [dx, dy] of [
		[600, 300],
		[-600, -300],
	]) {
		for (let drag = 0; drag < 5; drag++) {
			await page.mouse.move(720 - dx / 2, 500 - dy / 2)
			await page.mouse.down()
			await page.mouse.move(720 + dx / 2, 500 + dy / 2, { steps: 3 })
			await page.mouse.up()
		}
		const paper = await boxOf(sheet(page))
		expect(paper.x).toBeLessThan(area.x + 1)
		expect(paper.y).toBeLessThan(area.y + 1)
		expect(paper.x + paper.width).toBeGreaterThan(area.x + area.width - 1)
		expect(paper.y + paper.height).toBeGreaterThan(area.y + area.height - 1)
	}
})

test('zooms, moves and fits by the keyboard alone', async ({ page }) => {
	await openStage(page)
	await page.getByRole('link', { name: /^Zurück zum Abschnitt/ }).focus()
	await page.keyboard.press('Tab')
	await expect(button(page, 'Verweise (2)')).toBeFocused()
	await page.keyboard.press('Tab')
	await expect(button(page, 'Kartei')).toBeFocused()
	await page.keyboard.press('Tab')
	await expect(button(page, 'Verkleinern')).toBeFocused()
	await expect(button(page, 'Verkleinern')).toBeDisabled()
	await page.keyboard.press('Tab')
	await expect(button(page, 'Vergrößern')).toBeFocused()
	await page.keyboard.press('Enter')
	await page.keyboard.press('Enter')
	await expect(zoomstufe(page)).toHaveText('200\u00a0%')

	await page.keyboard.press('Shift+Tab')
	await page.keyboard.press('Space')
	await expect(zoomstufe(page)).toHaveText('150\u00a0%')

	await page.keyboard.press('Tab')
	await page.keyboard.press('Tab')
	await expect(button(page, 'Einpassen')).toBeFocused()
	await page.keyboard.press('Enter')
	await expect(zoomstufe(page)).toHaveText('Eingepasst')
	await expect(button(page, 'Einpassen')).toBeFocused()
	await expect(button(page, 'Einpassen')).toBeDisabled()

	await page.keyboard.press('Tab')
	await expect(stage(page)).toBeFocused()
	// The ring is drawn over the sheet, so the focus can be seen.
	expect(
		await stage(page).evaluate((element) => getComputedStyle(element, '::after').boxShadow),
	).toContain('3px inset')
	await page.keyboard.press('+')
	await expect(zoomstufe(page)).toHaveText('150\u00a0%')
	const before = await boxOf(sheet(page))
	await page.keyboard.press('ArrowRight')
	await expect.poll(async () => (await boxOf(sheet(page))).x).toBeCloseTo(before.x - 80, 0)
})

test('leaves out a label too small to read until the reader zooms in', async ({ page }) => {
	await openStage(page)
	const small = drawing(page).getByText('Das Fenster')
	await expect(small).toHaveCount(0)
	await expect(drawing(page).locator('[data-node="fenster"] path')).toBeVisible()
	await expect(drawing(page).getByText('Das Haus')).toBeVisible()

	await button(page, 'Vergrößern').click()
	await expect(zoomstufe(page)).toHaveText('150\u00a0%')
	await expect(small).toHaveCount(0)
	await button(page, 'Vergrößern').click()
	await expect(small).toHaveText('Das Fenster')

	await button(page, 'Einpassen').click()
	await expect(small).toHaveCount(0)
})

test('fits the sheet again when the window changes', async ({ page }) => {
	await openStage(page)
	await page.setViewportSize({ width: 390, height: 844 })
	await expect.poll(async () => (await boxOf(sheet(page))).width).toBeCloseTo(390, 0)
	await expect(zoomstufe(page)).toHaveText('Eingepasst')
})

test.describe('by touch', () => {
	test.use({ hasTouch: true, viewport: { width: 390, height: 844 } })

	test('zooms with a pinch around its middle, not the page', async ({ page }) => {
		await page.goto(SCHAUBILD)
		await expect(stage(page)).toHaveAttribute('tabindex', '0')
		const before = await boxOf(sheet(page))
		const x = before.x + before.width / 2
		const y = before.y + before.height / 2

		const session = await page.context().newCDPSession(page)
		const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', distance?: number) =>
			session.send('Input.dispatchTouchEvent', {
				type,
				touchPoints: distance
					? [
							{ x: x - distance / 2, y, id: 0 },
							{ x: x + distance / 2, y, id: 1 },
						]
					: [],
			})
		await touch('touchStart', 50)
		for (const distance of [80, 120, 150]) await touch('touchMove', distance)
		await touch('touchEnd')

		await expect(zoomstufe(page)).toHaveText(/^\d+\u00a0%$/)
		const after = await boxOf(sheet(page))
		expect(after.width).toBeGreaterThan(before.width * 2)
		expect(after.x + after.width / 2).toBeCloseTo(x, 0)
		expect(await page.evaluate(() => window.visualViewport?.scale)).toBe(1)
	})
})

test.describe('without JavaScript', () => {
	test.use({ javaScriptEnabled: false })

	test('shows the whole sheet with every label, and no button that does nothing', async ({
		page,
	}) => {
		await page.goto(SCHAUBILD)
		await expect(drawing(page).getByText('Das Fenster')).toHaveCount(1)
		await expect(page.getByRole('main').getByRole('button')).toHaveCount(0)
	})
})

test('leads back to the section that holds the Abbildung', async ({ page }) => {
	await page.goto(SCHAUBILD)
	await page.getByRole('link', { name: /^Zurück zum Abschnitt/ }).click()

	await expect(page).toHaveURL(new RegExp(`${TEIL}#`))
	const target = decodeURIComponent(new URL(page.url()).hash.slice(1))
	await expect(page.locator(`[id="${target}"]`)).toBeInViewport()
})

test('the switch changes between the Kartei drawing and the original, and keeps the zoom', async ({
	page,
}) => {
	await openStage(page)
	const house = drawing(page).locator('[data-node="haus"] path')
	const ids = () =>
		drawing(page)
			.locator('[data-node]')
			.evaluateAll((nodes) => nodes.map((node) => node.getAttribute('data-node')))
	await expect(button(page, 'Kartei')).toHaveAttribute('aria-pressed', 'true')
	const before = await ids()
	await button(page, 'Vergrößern').click()

	await button(page, 'Kartei').focus()
	await page.keyboard.press('ArrowRight')
	await page.keyboard.press('Enter')
	await expect(button(page, 'Original')).toHaveAttribute('aria-pressed', 'true')
	await expect(button(page, 'Kartei')).toHaveAttribute('aria-pressed', 'false')
	await expect(house).toHaveAttribute('fill', '#aa3322')
	await expect(drawing(page).getByText('Das Haus')).toHaveCSS('color', 'rgb(255, 255, 255)')
	await expect(zoomstufe(page)).toHaveText('150\u00a0%')
	expect(await ids()).toEqual(before)

	// Pressed again, the current one stays.
	await button(page, 'Original').click()
	await expect(house).toHaveAttribute('fill', '#aa3322')

	await button(page, 'Kartei').click()
	await expect(house).not.toHaveAttribute('fill', '#aa3322')
})

test('sets words smaller that would not fit their form in the Kartei drawing', async ({ page }) => {
	await openStage(page)
	for (const id of ['haus', 'dach', 'keller']) {
		const words = drawing(page).locator(`[data-node="${id}"] [data-fit]`)
		await expect(words, id).toBeVisible()
		const overflow = await words.evaluate((box) => {
			const form = box.closest('[data-node]')?.querySelector('path')?.getBoundingClientRect()
			if (!form) throw new Error('the node has no form')
			return [...box.querySelectorAll('span')]
				.filter((run) => run.textContent?.trim())
				.flatMap((run) => [...run.getClientRects()])
				.filter(
					({ left, right, top, bottom }) =>
						left < form.left - 1 ||
						right > form.right + 1 ||
						top < form.top - 1 ||
						bottom > form.bottom + 1,
				).length
		})
		expect(overflow, id).toBe(0)
	}
	const fitOf = (id: string) =>
		drawing(page)
			.locator(`[data-node="${id}"] [data-fit]`)
			.evaluate((box) => Number((box as HTMLElement).style.getPropertyValue('--fit') || 1))
	expect(await fitOf('haus')).toBe(1)
	expect(await fitOf('dach')).toBeLessThan(1)
	// Its box has room for the words, its outline doesn't.
	expect(await fitOf('hang')).toBeLessThan(1)
	const isInside = (id: string) =>
		drawing(page)
			.locator(`[data-node="${id}"]`)
			.evaluate((node) => {
				// Upright, because the browser gives no corners of a turned line.
				const transform = node.getAttribute('transform') ?? ''
				node.setAttribute('transform', transform.replace(/rotate\([^)]*\)/, ''))
				const outline = node.querySelector('path')
				const toOutline = outline?.getScreenCTM()?.inverse()
				const line = node.querySelector('span')?.getBoundingClientRect()
				if (!outline || !toOutline || !line) throw new Error('the node has no form or no words')
				const isLineInside = [line.left, line.right].every((x) =>
					[0.25, 0.75].every((part) =>
						outline.isPointInFill(
							new DOMPoint(x, line.top + line.height * part).matrixTransform(toOutline),
						),
					),
				)
				node.setAttribute('transform', transform)
				return isLineInside
			})
	expect(await isInside('hang')).toBe(true)
	// A turned arrow with its tip on the left, where the words begin, as on Abbildung 5-3.
	expect(await isInside('rueckweg')).toBe(true)
	await expect(drawing(page).locator('[data-node="rueckweg"]')).toHaveAttribute(
		'transform',
		/rotate\(330 /,
	)
	// Its blank lines go before its words get small.
	expect(await fitOf('keller')).toBeGreaterThan(0.7)
})

test('the release build has no view beside the image of the Abbildung', async ({ page }) => {
	await openStage(page)
	await expect(page.locator('[data-slot="abbildung-vergleich"]')).toHaveCount(0)
	await expect(button(page, 'Abbildung daneben zeigen')).toHaveCount(0)
})

for (const colorScheme of ['light', 'dark'] as const) {
	test(`axe finds no violations on the original drawing, ${colorScheme}`, async ({ page }) => {
		await page.emulateMedia({ colorScheme })
		await openStage(page)
		await button(page, 'Original').click()
		await expect(button(page, 'Original')).toHaveAttribute('aria-pressed', 'true')
		expect(await runAxe(page, 'html')).toEqual([])
	})

	test(`axe finds no violations on the page and its Teil, ${colorScheme}`, async ({ page }) => {
		await page.emulateMedia({ colorScheme })
		for (const path of [SCHAUBILD, TEIL]) {
			await page.goto(path)
			expect(await runAxe(page, 'html'), path).toEqual([])
		}
	})

	test(`axe finds no violations on the enlarged Schaubild, ${colorScheme}`, async ({ page }) => {
		await page.emulateMedia({ colorScheme })
		await openStage(page)
		await button(page, 'Vergrößern').click()
		await expect(zoomstufe(page)).toHaveText('150\u00a0%')
		expect(await runAxe(page, 'html')).toEqual([])
	})
}
