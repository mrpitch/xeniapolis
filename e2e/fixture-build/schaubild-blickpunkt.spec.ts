import { expect, type Page, test } from 'playwright/test'

import { runAxe } from '../run-axe'

// What a Blickpunkt does to the picture (issue #369): the frame with the number of the card, what
// steps back, the mark of the next one, the glide and the fold.
const SCHAUBILD = '/atelier-fuer-innovationen/die-bank/schaubilder/abbildung-1-die-bank-im-park'

const stage = (page: Page) => page.locator('[data-slot="buehne"]')
const card = (page: Page) => page.locator('[data-slot="lesekarte"]')
const drawing = (page: Page) => stage(page).locator('[data-slot="zeichnung"][role="img"]')
const node = (page: Page, id: string) => drawing(page).locator(`[data-node="${id}"]`)
const marks = (page: Page) => page.locator('[data-slot="blickpunkt-marken"]')
const frame = (page: Page) => marks(page).locator('[data-slot="blickpunkt-rahmen"]')
const next = (page: Page) => marks(page).getByRole('button')
const fold = (page: Page) => card(page).getByRole('button', { name: 'Text der Lesekarte' })

async function open(page: Page, hash = '') {
	await page.goto(`${SCHAUBILD}${hash}`)
	await expect(stage(page)).toHaveAttribute('tabindex', '0')
}

// The boxes of the first element of each selector, read at one moment.
function boxes(page: Page, ...selectors: string[]) {
	return page.evaluate(
		(all) =>
			all.map((selector) => {
				const box = document.querySelector(selector)?.getBoundingClientRect()
				if (!box) throw new Error(`no ${selector}`)
				return box.toJSON() as DOMRect
			}),
		selectors,
	)
}

// Whether the frame lies whole on the stage, clear of the card.
async function isFrameFree(page: Page) {
	const [box, area, karte] = await boxes(
		page,
		'[data-slot="blickpunkt-rahmen"]',
		'[data-slot="buehne"]',
		'[data-slot="lesekarte"]',
	)
	return (
		box.left >= area.left &&
		box.right <= area.right &&
		box.top >= area.top &&
		box.bottom <= area.bottom &&
		(box.left >= karte.right || box.bottom <= karte.top)
	)
}

// Presses the right arrow key and collects every view the drawing has from then on.
function viewsAfterStep(page: Page) {
	return page.evaluate(async () => {
		const svg = document.querySelector('[data-slot="buehne"] [role="img"]')
		if (!svg) throw new Error('no drawing')
		const views = new Set([svg.getAttribute('viewBox')])
		const observer = new MutationObserver(() => views.add(svg.getAttribute('viewBox')))
		observer.observe(svg, { attributeFilter: ['viewBox'] })
		window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }))
		await new Promise((resolve) => setTimeout(resolve, 1000))
		observer.disconnect()
		return views.size
	})
}

test('the frame and the card carry the same number at every Blickpunkt', async ({ page }) => {
	await open(page)
	await expect(marks(page)).toHaveCount(0)
	for (const nummer of ['1', '2', '3']) {
		await page.keyboard.press('ArrowRight')
		await expect(card(page).locator('[data-slot="blickpunkt-nummer"]')).toHaveText(nummer)
		await expect(marks(page).locator('> [data-slot="blickpunkt-nummer"]').first()).toHaveText(
			nummer,
		)
		await expect(frame(page)).toBeVisible()
	}
})

test('the frame surrounds the framed part', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' })
	await open(page, '#blickpunkt-3')
	const [box, beet] = await boxes(
		page,
		'[data-slot="blickpunkt-rahmen"]',
		'[data-slot="buehne"] [role="img"] [data-node="beet"] path',
	)
	expect(box.left).toBeLessThan(beet.left)
	expect(box.top).toBeLessThan(beet.top)
	expect(box.right).toBeGreaterThan(beet.right)
	expect(box.bottom).toBeGreaterThan(beet.bottom)
	expect(box.width - beet.width).toBeLessThan(20)
})

test('what the Blickpunkt does not speak of steps back, and loses its words in a close-up', async ({
	page,
}) => {
	await open(page, '#blickpunkt-1')
	await expect(node(page, 'weg')).toHaveCSS('opacity', '1')
	await expect(node(page, 'bank')).toHaveCSS('opacity', '0.15')
	await expect(node(page, 'bank')).toContainText('Die Bank')
	// Not drawn yet, but in the drawing.
	await expect(node(page, 'beet')).toBeHidden()
	await expect(node(page, 'beet')).toHaveCount(1)

	await page.keyboard.press('ArrowRight')
	await expect(node(page, 'brunnen')).toHaveCSS('opacity', '1')
	await expect(node(page, 'brunnen')).toContainText('Brunnen')
	await expect(node(page, 'beet')).toHaveCSS('opacity', '0.15')
	await expect(node(page, 'bank').locator('path')).toHaveCount(1)
	await expect(node(page, 'bank')).not.toContainText('Die Bank')
})

test('a sign picked in the legend brings the whole drawing back until the next step', async ({
	page,
}) => {
	await open(page, '#blickpunkt-1')
	await page.getByRole('button', { name: /^Legende/ }).click()
	await page.getByRole('button', { name: 'Marke', exact: true }).click()
	await expect(node(page, 'beet')).toBeVisible()
	await expect(node(page, 'weg')).toHaveCSS('opacity', '0.15')
	await expect(node(page, 'eins')).toHaveCSS('opacity', '1')
	await stage(page).focus()
	await page.keyboard.press('ArrowRight')
	await expect(node(page, 'brunnen')).toHaveCSS('opacity', '1')
	await expect(node(page, 'eins')).toHaveCSS('opacity', '0.15')
	await page.keyboard.press('ArrowLeft')
	await expect(node(page, 'weg')).toHaveCSS('opacity', '1')
})

test('the whole sheet beside the card can be enlarged, fitted and made smaller again', async ({
	page,
}) => {
	await page.emulateMedia({ reducedMotion: 'reduce' })
	await page.setViewportSize({ width: 1440, height: 900 })
	await open(page, '#blickpunkt-1')
	const zoomOut = page.getByRole('button', { name: 'Verkleinern', exact: true })
	const plan = page.locator('[data-slot="blatt-plan"]')
	await expect(zoomOut).toBeDisabled()
	await expect(plan).toBeHidden()
	await page.getByRole('button', { name: 'Vergrößern', exact: true }).click()
	await expect(zoomOut).toBeEnabled()
	await zoomOut.click()
	await expect(zoomOut).toBeDisabled()
	await expect(plan).toBeHidden()
	await page.getByRole('button', { name: 'Einpassen', exact: true }).click()
	await expect(page.locator('[data-slot="zoomstufe"]')).toHaveText('Eingepasst')
	// The whole sheet is no close-up.
	await expect(node(page, 'bank')).toContainText('Die Bank')
})

test('the next Blickpunkt is marked on the picture and leads there', async ({ page }) => {
	await open(page, '#blickpunkt-1')
	await expect(next(page)).toHaveText('2')
	await expect(next(page)).toHaveAccessibleName('Blickpunkt 2: Der Brunnen')
	await next(page).click()
	await expect(page).toHaveURL(/#blickpunkt-2$/)
	await expect(stage(page)).toBeFocused()
	await page.keyboard.press('ArrowRight')
	await expect(page).toHaveURL(/#blickpunkt-3$/)
	await expect(next(page)).toHaveCount(0)
})

test('the next number waits clear of the plan once the reader moves the sheet in a narrow window', async ({
	page,
}) => {
	await page.emulateMedia({ reducedMotion: 'reduce' })
	await page.setViewportSize({ width: 390, height: 844 })
	await open(page, '#blickpunkt-1')
	await stage(page).focus()
	for (let step = 0; step < 7; step++) await page.keyboard.press('+')
	// To the top left corner of the sheet: the mark is now to the right, level with the plan.
	for (let step = 0; step < 30; step++) {
		await page.keyboard.press('Shift+ArrowLeft')
		await page.keyboard.press('Shift+ArrowUp')
	}
	await expect(drawing(page)).toHaveAttribute('viewBox', /^0 /)
	await expect(page.locator('[data-slot="blatt-plan"]')).toBeVisible()
	const [number, plan, area] = await boxes(
		page,
		'[data-slot="blickpunkt-naechster"]',
		'[data-slot="blatt-plan"] > div',
		'[data-slot="buehne"]',
	)
	expect(area.right - number.right).toBeLessThan(10)
	expect(number.bottom <= plan.top || number.top >= plan.bottom).toBe(true)
	await next(page).click()
	await expect(page).toHaveURL(/#blickpunkt-2$/)
})

test('an opened legend does not cover the number of the next Blickpunkt', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' })
	await page.setViewportSize({ width: 1440, height: 900 })
	await open(page, '#blickpunkt-2')
	const NEXT = '[data-slot="blickpunkt-marken"] button'
	const LEGENDE = '[data-slot="legende"] > div'
	const distance = async () => {
		const [number, legende] = await boxes(page, NEXT, LEGENDE)
		return Math.max(number.top - legende.bottom, legende.top - number.bottom)
	}
	// The number waits at the left edge, and follows its mark up until it is just below the legend.
	await stage(page).focus()
	await expect(async () => {
		await page.keyboard.press('Shift+ArrowDown')
		expect(await distance()).toBeLessThan(100)
	}).toPass({ intervals: [50] })
	expect(await distance()).toBeGreaterThanOrEqual(0)

	await page.getByRole('button', { name: /^Legende/ }).click()
	await expect.poll(distance).toBeGreaterThanOrEqual(0)
})

test('the view glides to the next Blickpunkt', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'no-preference' })
	await open(page, '#blickpunkt-1')
	expect(await viewsAfterStep(page)).toBeGreaterThan(5)
	expect(await isFrameFree(page)).toBe(true)
})

test('an address opens its Blickpunkt without a glide, clear of the plan', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'no-preference' })
	await open(page, '#blickpunkt-2')
	const [box, plan] = await boxes(
		page,
		'[data-slot="blickpunkt-rahmen"]',
		'[data-slot="blatt-plan"] > div',
	)
	expect(box.bottom <= plan.top || box.right <= plan.left).toBe(true)
	const view = await drawing(page).getAttribute('viewBox')
	// Another way to the same Blickpunkt ends at the same view.
	await page.keyboard.press('ArrowLeft')
	await page.keyboard.press('ArrowRight')
	await page.waitForTimeout(600)
	await expect(drawing(page)).toHaveAttribute('viewBox', view ?? '')
})

test('the view cuts to it when the reader prefers reduced motion', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' })
	await open(page, '#blickpunkt-1')
	// The old view and the new one, and at most one more for the new size of the card.
	expect(await viewsAfterStep(page)).toBeLessThanOrEqual(3)
	expect(await isFrameFree(page)).toBe(true)
})

test('a drag takes over in the middle of a glide', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'no-preference' })
	await open(page, '#blickpunkt-1')
	const [area] = await boxes(page, '[data-slot="buehne"]')
	const [x, y] = [area.right - 200, area.top + 150]
	await page.mouse.move(x, y)
	await page.mouse.down()
	await page.keyboard.press('ArrowRight')
	await page.mouse.move(x - 60, y, { steps: 3 })
	await page.mouse.up()
	const view = await drawing(page).getAttribute('viewBox')
	await page.waitForTimeout(600)
	await expect(drawing(page)).toHaveAttribute('viewBox', view ?? '')
})

for (const [width, height] of [
	[390, 844],
	[1024, 768],
	[1440, 900],
]) {
	test(`the card never covers the frame, folded or not, at ${width} × ${height}`, async ({
		page,
	}) => {
		await page.setViewportSize({ width, height })
		await open(page)
		for (const nummer of [1, 2, 3]) {
			await page.keyboard.press('ArrowRight')
			await expect(page).toHaveURL(new RegExp(`#blickpunkt-${nummer}$`))
			await expect.poll(() => isFrameFree(page), `Blickpunkt ${nummer}`).toBe(true)
			await fold(page).click()
			await expect.poll(() => isFrameFree(page), `Blickpunkt ${nummer}, folded`).toBe(true)
			await fold(page).click()
			await expect.poll(() => isFrameFree(page), `Blickpunkt ${nummer}, unfolded`).toBe(true)
		}
	})
}

test('the card folds to its title line and unfolds', async ({ page }) => {
	await open(page, '#blickpunkt-2')
	await expect(fold(page)).toHaveAttribute('aria-expanded', 'true')
	await fold(page).click()
	await expect(fold(page)).toHaveAttribute('aria-expanded', 'false')
	await expect(card(page).locator('[data-slot="lesekarte-titel"]')).toHaveText('Der Brunnen')
	await expect(card(page).locator('[data-slot="blickpunkt-leiste"]')).toHaveCount(0)
	await expect(card(page).getByRole('link')).toHaveCount(0)
	expect((await card(page).boundingBox())?.height).toBeLessThan(64)
	await fold(page).click()
	await expect(fold(page)).toHaveAttribute('aria-expanded', 'true')
	await expect(card(page).getByText('Oben rechts stehen zwei blaue Kreise.')).toBeVisible()
})

for (const colorScheme of ['light', 'dark'] as const) {
	for (const width of [390, 1440]) {
		test(`axe finds no violations at a Blickpunkt, ${colorScheme}, ${width}px`, async ({
			page,
		}) => {
			await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' })
			await page.setViewportSize({ width, height: 900 })
			await open(page, '#blickpunkt-1')
			await expect(next(page)).toBeVisible()
			expect(await runAxe(page, 'html'), 'with the mark of the next one').toEqual([])
			await page.keyboard.press('ArrowRight')
			await fold(page).click()
			await expect(fold(page)).toHaveAttribute('aria-expanded', 'false')
			expect(await runAxe(page, 'html'), 'in a close-up, folded').toEqual([])
		})
	}
}
