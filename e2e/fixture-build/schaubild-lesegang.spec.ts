import { expect, type Page, test } from 'playwright/test'

import { runAxe } from '../run-axe'

// The Lesekarte and the Lesegang on the stage of a Schaubild (issue #368).
const SCHAUBILD = '/atelier-fuer-innovationen/die-bank/schaubilder/abbildung-1-die-bank-im-park'

// The glide is in schaubild-blickpunkt.spec.ts; here the view is where it leads at once.
test.use({ contextOptions: { reducedMotion: 'reduce' } })

const stage = (page: Page) => page.locator('[data-slot="buehne"]')
const card = (page: Page) => page.locator('[data-slot="lesekarte"]')
const strip = (page: Page) => page.locator('[data-slot="blickpunkt-leiste"]')
const button = (page: Page, name: string | RegExp) =>
	card(page).getByRole('button', { name, exact: true })
const stop = (page: Page, nummer: number) =>
	strip(page).getByRole('button', { name: new RegExp(`^Blickpunkt ${nummer}\\b`) })
const current = (page: Page) =>
	card(page)
		.locator('[data-slot="lesegang-einleitung"], [data-slot="blickpunkt"]')
		.and(page.locator('[aria-current="step"]'))
const drawing = (page: Page) => stage(page).locator('[data-slot="zeichnung"][role="img"]')

async function open(page: Page, hash = '') {
	await page.goto(`${SCHAUBILD}${hash}`)
	await expect(stage(page)).toHaveAttribute('tabindex', '0')
}

async function expectAt(page: Page, nummer: number, title: string) {
	await expect(current(page).getByRole('heading')).toHaveText(title)
	await expect(page).toHaveURL(`${SCHAUBILD}#blickpunkt-${nummer}`)
	await expect(stop(page, nummer)).toHaveAttribute('aria-current', 'step')
}

// Where a node stands against the stage and the card.
function boxes(page: Page, node: string) {
	return page.evaluate(
		(selectors) =>
			selectors.map((selector) => {
				const box = document.querySelector(selector)?.getBoundingClientRect()
				if (!box) throw new Error(`no ${selector}`)
				return box.toJSON() as DOMRect
			}),
		[
			`[data-slot="buehne"] [role="img"] [data-node="${node}"]`,
			'[data-slot="buehne"]',
			'[data-slot="lesekarte"]',
		],
	)
}

// Whether a node lies whole on the stage, beside the card or above it.
async function isFree(page: Page, node: string) {
	const [shape, area, karte] = await boxes(page, node)
	const isOnStage =
		shape.left >= area.left - 1 &&
		shape.right <= area.right + 1 &&
		shape.top >= area.top - 1 &&
		shape.bottom <= area.bottom + 1
	return isOnStage && (shape.left >= karte.right || shape.bottom <= karte.top)
}

test('opens with the introduction and steps through by button', async ({ page }) => {
	await open(page)
	await expect(current(page).getByRole('heading')).toHaveText('So lesen Sie dieses Bild')
	await expect(current(page)).toContainText('Folgen Sie zuerst der gelben Bahn.')
	await button(page, 'Lesegang beginnen').click()
	await expectAt(page, 1, 'Der Weg vor der Bank')
	await button(page, 'Nächster Blickpunkt').click()
	await expectAt(page, 2, 'Der Brunnen')
	await button(page, 'Nächster Blickpunkt').click()
	await expectAt(page, 3, 'Das Beet')
	await expect(button(page, 'Nächster Blickpunkt')).toBeDisabled()
	await button(page, 'Vorheriger Blickpunkt').click()
	await expectAt(page, 2, 'Der Brunnen')
	await strip(page).getByRole('button', { name: 'Einleitung' }).click()
	await expect(current(page).getByRole('heading')).toHaveText('So lesen Sie dieses Bild')
	await expect(page).toHaveURL(SCHAUBILD)
})

test('steps with the arrow keys wherever the focus is', async ({ page }) => {
	await open(page)
	await page.keyboard.press('ArrowRight')
	await expectAt(page, 1, 'Der Weg vor der Bank')
	const viewBox = await drawing(page).getAttribute('viewBox')
	await stage(page).focus()
	await page.keyboard.press('ArrowLeft')
	await page.keyboard.press('ArrowRight')
	await expectAt(page, 1, 'Der Weg vor der Bank')
	await expect(drawing(page)).toHaveAttribute('viewBox', viewBox ?? '')
	await page.getByRole('button', { name: 'Vergrößern', exact: true }).focus()
	await page.keyboard.press('ArrowRight')
	await expectAt(page, 2, 'Der Brunnen')
	await stop(page, 1).focus()
	await page.keyboard.press('ArrowRight')
	await page.keyboard.press('ArrowRight')
	await expectAt(page, 3, 'Das Beet')
})

test('the switch of the drawings keeps its own arrow keys, and Shift moves the sheet', async ({
	page,
}) => {
	await open(page, '#blickpunkt-2')
	await page.getByRole('button', { name: 'Kartei', exact: true }).focus()
	await page.keyboard.press('ArrowRight')
	await expect(page.getByRole('button', { name: 'Original', exact: true })).toBeFocused()
	await expectAt(page, 2, 'Der Brunnen')

	await stage(page).focus()
	const viewBox = (await drawing(page).getAttribute('viewBox')) ?? ''
	await page.keyboard.press('Shift+ArrowLeft')
	await expect(drawing(page)).not.toHaveAttribute('viewBox', viewBox)
	await expectAt(page, 2, 'Der Brunnen')
	// Picked again, it leads back to its part.
	await stop(page, 2).click()
	await expect(drawing(page)).toHaveAttribute('viewBox', viewBox)
})

test('the strip jumps and fills the visited ones', async ({ page }) => {
	await open(page)
	await expect(strip(page).locator('[data-visited]')).toHaveCount(0)
	await stop(page, 3).click()
	await expectAt(page, 3, 'Das Beet')
	await stop(page, 1).click()
	await expectAt(page, 1, 'Der Weg vor der Bank')
	await expect(strip(page).locator('[data-visited]')).toHaveText(['1', '3'])
	const [current, unvisited, visited] = await page.evaluate(() =>
		['1', '2', '3'].map((text) => {
			const stops = [...document.querySelectorAll('[data-slot="blickpunkt-leiste"] button')]
			const found = stops.find((item) => item.textContent === text)
			return found && getComputedStyle(found).backgroundColor
		}),
	)
	expect(new Set([current, unvisited, visited]).size).toBe(3)
})

test('shows the Lesehilfe, and the sentences of the Werk on demand', async ({ page }) => {
	await open(page, '#blickpunkt-1')
	await expect(current(page)).toContainText('Lesehilfe dieser Website')
	await expect(current(page)).toContainText('Die gelbe Bahn quert das ganze Bild.')
	await expect(current(page).locator('blockquote')).toHaveCount(0)
	const toggle = button(page, 'Sätze des Werks')
	await toggle.click()
	await expect(current(page).locator('blockquote p')).toHaveText([
		'Vor der Bank liegt ein Weg. Er führt zum Brunnen und wieder zurück.',
	])
	// The focus stays on it, and so does what the reader has opened.
	await page.keyboard.press('ArrowRight')
	await expect(toggle).toBeFocused()
	await expect(current(page).locator('blockquote')).toContainText('Oben rechts steht er')
	await toggle.click()
	await expect(current(page).locator('blockquote')).toHaveCount(0)
})

test('keeps the sentences of the Werk in a column of 608px where the card is wider', async ({
	page,
}) => {
	await page.setViewportSize({ width: 900, height: 900 })
	await open(page, '#blickpunkt-1')
	await button(page, 'Sätze des Werks').click()
	const quote = current(page).locator('blockquote')
	await expect(quote).toBeVisible()
	expect((await card(page).boundingBox())?.width).toBeGreaterThan(700)
	expect((await quote.boundingBox())?.width).toBeLessThanOrEqual(608)
})

test('the address opens its Blickpunkt, and an unknown one the introduction', async ({ page }) => {
	await open(page, '#blickpunkt-2')
	await expectAt(page, 2, 'Der Brunnen')
	await page.reload()
	await expectAt(page, 2, 'Der Brunnen')
	await page.goto('about:blank')
	await open(page, '#blickpunkt-9')
	await expect(current(page).getByRole('heading')).toHaveText('So lesen Sie dieses Bild')
})

for (const [width, height] of [
	[390, 844],
	[1024, 768],
	[1440, 900],
]) {
	test(`frames the part of a Blickpunkt beside the card at ${width} × ${height}`, async ({
		page,
	}) => {
		await page.setViewportSize({ width, height })
		await open(page)
		await stop(page, 2).click()
		await expect(drawing(page)).not.toHaveAttribute('viewBox', /^0 0 /)
		await expect.poll(() => isFree(page, 'brunnen')).toBe(true)
		expect(await isFree(page, 'wasser')).toBe(true)
		const [shape, area, karte] = await boxes(page, 'brunnen')
		expect(shape.width).toBeGreaterThan((120 / 1280) * area.width)
		expect(karte.width).toBeLessThanOrEqual(608)

		// At the left edge of the sheet, where the card lies.
		await stop(page, 3).click()
		await expect.poll(() => isFree(page, 'beet')).toBe(true)

		await stop(page, 1).click()
		// The whole sheet, smaller than it would be without the card.
		await expect.poll(() => isFree(page, 'weg')).toBe(true)
		expect(await isFree(page, 'beet')).toBe(true)
	})

	test(`the open legend and the plan stay clear of the card at ${width} × ${height}`, async ({
		page,
	}) => {
		await page.setViewportSize({ width, height })
		await open(page, '#blickpunkt-3')
		await button(page, 'Sätze des Werks').click()
		await page.getByRole('button', { name: /^Legende/ }).click()
		// On a narrow stage the plan comes once the reader moves the sheet.
		if (width < 1024) await expect(page.locator('[data-slot="blatt-plan"]')).toBeHidden()
		await page.getByRole('button', { name: 'Vergrößern', exact: true }).click()
		await expect(page.locator('[data-slot="blatt-plan"]')).toBeVisible()
		const [legend, plan, karte] = await page.evaluate(() =>
			[
				'[data-slot="legende"] > div',
				'[data-slot="blatt-plan"] > div',
				'[data-slot="lesekarte"]',
			].map((selector) => document.querySelector(selector)?.getBoundingClientRect().toJSON()),
		)
		expect(legend.bottom).toBeLessThanOrEqual(karte.top)
		expect(plan.left >= karte.right || plan.bottom <= karte.top).toBe(true)
		expect(karte.bottom).toBeLessThanOrEqual(height)
		// Nothing of the hidden Blickpunkte makes the page longer.
		const overflow = await page.evaluate(
			() => document.documentElement.scrollHeight - window.innerHeight,
		)
		expect(overflow).toBeLessThanOrEqual(0)
	})
}

test('an address changed by hand marks what was visited and starts from the framed part', async ({
	page,
}) => {
	await open(page, '#blickpunkt-2')
	const viewBox = (await drawing(page).getAttribute('viewBox')) ?? ''
	await button(page, 'Sätze des Werks').focus()
	await page.getByRole('button', { name: 'Verkleinern', exact: true }).click()
	await expect(drawing(page)).not.toHaveAttribute('viewBox', viewBox)
	await page.evaluate(() => (window.location.hash = 'blickpunkt-3'))
	await expectAt(page, 3, 'Das Beet')
	await expect(strip(page).locator('[data-visited]')).toHaveText(['2', '3'])
	await page.evaluate(() => (window.location.hash = 'blickpunkt-2'))
	await expectAt(page, 2, 'Der Brunnen')
	await expect(drawing(page)).toHaveAttribute('viewBox', viewBox)
})

test('folds away and keeps the way through the Lesegang', async ({ page }) => {
	await open(page, '#blickpunkt-1')
	const fold = button(page, 'Text der Lesekarte')
	await fold.click()
	await expect(fold).toHaveAttribute('aria-expanded', 'false')
	await expect(card(page).getByText('Die gelbe Bahn')).toBeHidden()
	await button(page, 'Nächster Blickpunkt').click()
	await expect(page).toHaveURL(`${SCHAUBILD}#blickpunkt-2`)
})

// What the browser paints at the top edge of some words: their background, above the letters.
async function backgroundOf(page: Page, words: string) {
	const box = await page.locator('main').evaluate((main, text) => {
		const walker = document.createTreeWalker(main, NodeFilter.SHOW_TEXT)
		while (walker.nextNode()) {
			const node = walker.currentNode
			const start = node.textContent?.indexOf(text) ?? -1
			if (start === -1) continue
			const range = document.createRange()
			range.setStart(node, start)
			range.setEnd(node, start + text.length)
			const { x, y } = range.getBoundingClientRect()
			return { x, y }
		}
		throw new Error(`no "${text}"`)
	}, words)
	const clip = { x: Math.ceil(box.x) + 1, y: Math.ceil(box.y) + 1, width: 6, height: 1 }
	return (await page.screenshot({ clip })).toString('base64')
}

for (const colorScheme of ['light', 'dark'] as const) {
	test(`leads to the sentence in the Werk, which the Teil marks, ${colorScheme}`, async ({
		page,
	}) => {
		await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' })
		await page.setViewportSize({ width: 1024, height: 400 })
		await open(page, '#blickpunkt-3')
		const link = card(page).getByRole('link', { name: 'Im Werk: „Der Platz“' })
		await expect(link).toHaveAttribute(
			'href',
			/\/der-text#der-platz:~:text=Unten%20links%20beginnt$/,
		)
		await link.click()
		await expect(page).toHaveURL(/\/der-text#der-platz$/)
		await expect(page.getByText('Unten links beginnt das Beet.')).toBeInViewport()
		await expect
			.poll(async () => {
				const marked = await backgroundOf(page, 'Unten links')
				return marked === (await backgroundOf(page, 'Dort wächst'))
			})
			.toBe(false)
		expect(await runAxe(page, 'html')).toEqual([])

		await page.goBack()
		await expectAt(page, 3, 'Das Beet')
	})
}

test('reads as headings and a list for a screen reader, with every Blickpunkt', async ({
	page,
}) => {
	await open(page)
	await expect(card(page).getByRole('heading')).toHaveText([
		'Lesegang',
		'So lesen Sie dieses Bild',
		'Der Weg vor der Bank',
		'Der Brunnen',
		'Das Beet',
	])
	const items = card(page)
		.getByRole('list', { name: 'Lesegang', exact: true })
		.getByRole('listitem')
	await expect(items).toHaveCount(3)
	await expect(items.nth(2)).toContainText('Unten links beginnt das Beet. Dort wächst nichts')
})

test.describe('without JavaScript', () => {
	test.use({ javaScriptEnabled: false })

	test('the card shows the whole Lesegang and no buttons', async ({ page }) => {
		await page.goto(SCHAUBILD)
		const texts = card(page).locator('[data-slot="blickpunkt"] h3')
		await expect(texts).toHaveCount(3)
		for (const title of await texts.all()) {
			expect((await title.boundingBox())?.height).toBeGreaterThan(10)
		}
		await expect(card(page).getByRole('button')).toHaveCount(0)
		await expect(card(page).getByRole('link', { name: 'Im Werk: „Der Platz“' })).toHaveCount(3)
	})
})

for (const colorScheme of ['light', 'dark'] as const) {
	for (const width of [390, 1440]) {
		test(`axe finds no violations with the Lesekarte, ${colorScheme}, ${width}px`, async ({
			page,
		}) => {
			await page.emulateMedia({ colorScheme })
			await page.setViewportSize({ width, height: 900 })
			await open(page)
			expect(await runAxe(page, 'html'), 'introduction').toEqual([])
			await stop(page, 3).click()
			await stop(page, 2).click()
			await button(page, 'Sätze des Werks').click()
			await expect(current(page).locator('blockquote')).toBeVisible()
			expect(await runAxe(page, 'html'), 'Blickpunkt with its sentences').toEqual([])
		})
	}
}
