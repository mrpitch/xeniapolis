import type { Page } from 'playwright/test'
import { expect, test } from 'playwright/test'

import { runAxe } from '../run-axe'

// The sticky bar of the Leseseite and its sheet, below 1024px (issue #319).
const WERK = '/atelier-fuer-innovationen/haus-am-hang'
const DACH = `${WERK}/das-dach`
const BAR_HEIGHT = 69

test.use({ viewport: { width: 390, height: 844 } })

function bar(page: Page) {
	return page.getByRole('navigation', { name: 'Im Text blättern' })
}

function arrow(page: Page, direction: 'Vorige' | 'Nächste') {
	return bar(page).getByRole('link', { name: `${direction} Überschrift` })
}

// Until the script has reached it, an arrow is a plain link: the browser follows it and
// drops the focus itself. React marks an element once it has taken it over.
async function waitForScript(page: Page, direction: 'Vorige' | 'Nächste') {
	await expect
		.poll(() =>
			arrow(page, direction).evaluate((link) =>
				Object.keys(link).some((key) => key.startsWith('__reactProps')),
			),
		)
		.toBe(true)
}

function currentTitle(page: Page) {
	return bar(page).getByRole('paragraph')
}

function sheet(page: Page) {
	return page.getByRole('dialog', { name: 'Inhalt' })
}

async function openSheet(page: Page) {
	await bar(page).getByRole('button', { name: 'Inhalt' }).click()
	await expect(sheet(page)).toBeVisible()
}

function topOf(page: Page, id: string) {
	return page.evaluate(
		(headingId) => document.getElementById(headingId)?.getBoundingClientRect().top ?? Number.NaN,
		id,
	)
}

// The heading stands in full below the bar, and close to it.
async function expectLanded(page: Page, id: string) {
	await expect
		.poll(async () => {
			const gap = (await topOf(page, id)) - BAR_HEIGHT
			return gap >= 0 && gap < 40
		})
		.toBe(true)
}

function scrollY(page: Page) {
	return page.evaluate(() => Math.round(window.scrollY))
}

test('sticks to the top edge and names the H2 the reader is at', async ({ page }) => {
	await page.goto(DACH)
	await expect(currentTitle(page)).toHaveText('Der First')

	await page.evaluate(() => {
		const heading = document.getElementById('die-roten-ziegel')
		if (heading) window.scrollBy(0, heading.getBoundingClientRect().top - 100)
	})

	await expect(currentTitle(page)).toHaveText('Die Ziegel')
	expect(await bar(page).evaluate((element) => element.getBoundingClientRect().toJSON())).toEqual(
		expect.objectContaining({ top: 0, height: BAR_HEIGHT, width: 390 }),
	)
})

test('steps from H2 to H2 with the arrows', async ({ page }) => {
	await page.goto(DACH)

	await arrow(page, 'Nächste').click()
	await expect(page).toHaveURL(`${DACH}#die-ziegel`)
	await expectLanded(page, 'die-ziegel')
	await expect(currentTitle(page)).toHaveText('Die Ziegel')

	await arrow(page, 'Nächste').click()
	await expect(page).toHaveURL(`${DACH}#die-rinne`)
	await expectLanded(page, 'die-rinne')

	await arrow(page, 'Vorige').click()
	await expect(page).toHaveURL(`${DACH}#die-ziegel`)
	await expectLanded(page, 'die-ziegel')
})

test('keeps the keyboard in the bar when an arrow goes at the end of the Werk', async ({
	page,
}) => {
	await page.goto('/atelier-fuer-innovationen/kleines-heft/das-heft')
	await waitForScript(page, 'Nächste')
	await arrow(page, 'Nächste').press('Enter')
	await expect(currentTitle(page)).toHaveText('Die letzte Seite')
	await expect(arrow(page, 'Nächste')).toHaveCount(0)
	await expect(arrow(page, 'Vorige')).toBeFocused()

	await arrow(page, 'Vorige').press('Enter')
	await expect(arrow(page, 'Vorige')).toHaveCount(0)
	await expect(arrow(page, 'Nächste')).toBeFocused()
})

test('keeps the keyboard in the bar when an arrow had the focus before the script ran', async ({
	page,
}) => {
	let release = () => {}
	const released = new Promise<void>((resolve) => {
		release = resolve
	})
	await page.route('**/*.js', async (route) => {
		await released
		await route.continue()
	})
	await page.goto('/atelier-fuer-innovationen/kleines-heft/das-heft', { waitUntil: 'commit' })
	await arrow(page, 'Nächste').focus()
	release()
	await waitForScript(page, 'Nächste')
	await page.keyboard.press('Enter')
	await expect(arrow(page, 'Nächste')).toHaveCount(0)
	await expect(arrow(page, 'Vorige')).toBeFocused()
})

test('steps across the Teile, and has no arrow at either end of the Werk', async ({ page }) => {
	await page.goto(DACH)
	await arrow(page, 'Vorige').click()
	await expect(page).toHaveURL(`${WERK}/das-fundament#der-plan-2`)
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Das Fundament')
	await expect(currentTitle(page)).toHaveText('Der Plan')

	await arrow(page, 'Nächste').click()
	await expect(page).toHaveURL(`${DACH}#der-first`)
	await expectLanded(page, 'der-first')

	// A Teil without chapters is a step of its own.
	await page.goto(`${WERK}/das-fundament`)
	await arrow(page, 'Vorige').click()
	await expect(page).toHaveURL(`${WERK}/prolog`)
	await expect(currentTitle(page)).toHaveText('Vor dem Bau')
	await expect(arrow(page, 'Vorige')).toHaveCount(0)
	await arrow(page, 'Nächste').click()
	await expect(page).toHaveURL(`${WERK}/das-fundament#der-plan`)

	// The notes are outside the order of the Werk.
	await page.goto(`${WERK}/notizen`)
	await expect(currentTitle(page)).toHaveText('Lose Notizen')
	await expect(bar(page).getByRole('link')).toHaveCount(0)
})

for (const { width, height, sheetTop } of [
	{ width: 390, height: 844, sheetTop: 84 },
	{ width: 768, height: 1024, sheetTop: 128 },
]) {
	test(`opens the tree and the selector on a sheet, ${width}px`, async ({ page }) => {
		await page.emulateMedia({ reducedMotion: 'reduce' })
		await page.setViewportSize({ width, height })
		await page.goto(`${DACH}#die-ziegel`)
		await openSheet(page)

		const dialog = sheet(page)
		const box = await dialog.boundingBox()
		expect(box?.width).toBe(width)
		expect(Math.abs((box?.y ?? 0) - sheetTop)).toBeLessThanOrEqual(1)
		await expect(dialog.getByRole('heading', { name: 'Inhalt' })).toHaveCSS('font-size', '24px')
		await expect(dialog.getByRole('combobox', { name: 'Werk wechseln' })).toHaveText(
			'Das Haus am Hang',
		)
		await expect(dialog.getByRole('link', { name: 'Zur Werkseite' })).toHaveAttribute('href', WERK)
		await expect(dialog.locator('[aria-current="location"]')).toHaveText('Die Ziegel')
		await expect(dialog.getByRole('link', { name: 'Die roten Ziegel' })).toBeVisible()

		const heights = await dialog
			.locator('a, button')
			.evaluateAll((targets) => targets.map((target) => target.getBoundingClientRect().height))
		expect(Math.min(...heights)).toBeGreaterThanOrEqual(44)

		await dialog.getByRole('button', { name: 'Schließen' }).click()
		await expect(dialog).toBeHidden()
		await expect(bar(page).getByRole('button', { name: 'Inhalt' })).toBeFocused()
		expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
	})
}

test('jumps from the sheet to a chapter and back to where the reader was', async ({ page }) => {
	await page.goto(DACH)
	await page.evaluate(() => window.scrollTo(0, 700))
	await expect.poll(() => scrollY(page)).toBe(700)
	await openSheet(page)

	await sheet(page).getByRole('link', { name: 'Der Schornstein' }).click()

	await expect(sheet(page)).toBeHidden()
	await expect(page).toHaveURL(`${DACH}#der-schornstein`)
	await expectLanded(page, 'der-schornstein')
	await expect(currentTitle(page)).toHaveText('Der Schornstein')

	await page.goBack()
	await expect(page).toHaveURL(DACH)
	await expect.poll(() => scrollY(page)).toBe(700)
})

test('comes back to the same place from another Teil', async ({ page }) => {
	await page.goto(DACH)
	await page.evaluate(() => window.scrollTo(0, 700))
	await expect.poll(() => scrollY(page)).toBe(700)
	await openSheet(page)
	const dialog = sheet(page)
	await dialog.getByRole('button', { name: 'Überschriften von Das Fundament' }).click()
	await dialog.getByRole('link', { name: 'Der Plan' }).last().click()

	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Das Fundament')
	await expect(page).toHaveURL(`${WERK}/das-fundament#der-plan-2`)
	await expect(sheet(page)).toHaveCount(0)

	await page.goBack()
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Das Dach')
	await expect.poll(() => scrollY(page)).toBe(700)
	// The page scrolls again after the sheet went with its page.
	await page.mouse.wheel(0, 200)
	await expect.poll(() => scrollY(page)).toBeGreaterThan(700)
})

test('comes back after an arrow', async ({ page }) => {
	await page.goto(DACH)
	await page.evaluate(() => window.scrollTo(0, 700))
	await expect.poll(() => scrollY(page)).toBe(700)

	await arrow(page, 'Nächste').click()
	await expect.poll(() => scrollY(page)).not.toBe(700)
	await page.goBack()

	await expect.poll(() => scrollY(page)).toBe(700)
})

test('closes the sheet on the title of the open Teil', async ({ page }) => {
	await page.goto(`${DACH}#die-rinne`)
	await openSheet(page)
	await sheet(page)
		.getByRole('link', { name: /Das Dach$/ })
		.click()

	await expect(sheet(page)).toBeHidden()
	await expect.poll(() => scrollY(page)).toBe(0)
})

test('switches to another Werk from the sheet', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' })
	await page.goto(DACH)
	await openSheet(page)
	await sheet(page).getByRole('combobox', { name: 'Werk wechseln' }).click()
	const option = page.getByRole('option', { name: 'Das kleine Heft' })
	expect((await option.boundingBox())?.height).toBeGreaterThanOrEqual(44)
	await option.click()

	await expect(page).toHaveURL('/atelier-fuer-innovationen/kleines-heft/das-heft')
	await expect(sheet(page)).toHaveCount(0)
})

test('gives way to the column from 1024px on, with the current chapter in view', async ({
	page,
}) => {
	await page.setViewportSize({ width: 1023, height: 420 })
	await page.goto(`${DACH}#der-schornstein`)
	await expect(bar(page)).toBeVisible()
	await openSheet(page)

	await page.setViewportSize({ width: 1024, height: 420 })

	await expect(sheet(page)).toBeHidden()
	await expect(bar(page)).toBeHidden()
	const current = page.locator('[data-slot="inhalts-leiste"] [aria-current="location"]')
	await expect(current).toHaveText('Der Schornstein')
	await expect(current).toBeInViewport({ ratio: 1 })
})

test('moves nothing with reduced motion, and slides in without it', async ({ page }) => {
	const durations = () =>
		page
			.locator('[data-slot="sheet-content"], [data-slot="sheet-overlay"]')
			.evaluateAll((parts) => parts.map((part) => getComputedStyle(part).transitionDuration))

	await page.emulateMedia({ reducedMotion: 'reduce' })
	await page.goto(DACH)
	await openSheet(page)
	expect(await durations()).toEqual(['0s', '0s'])

	await page.emulateMedia({ reducedMotion: 'no-preference' })
	expect(await durations()).not.toContain('0s')
})

for (const colorScheme of ['light', 'dark'] as const) {
	test(`draws bar and sheet on the page colour, ${colorScheme} mode`, async ({ page }) => {
		await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' })
		await page.goto(DACH)
		await expect(page.locator('html')).toHaveClass(new RegExp(colorScheme))
		await openSheet(page)

		const [ground, ...parts] = await page.evaluate(() =>
			['body', '[data-slot="klebende-leiste"]', '[data-slot="sheet-content"]'].map((selector) => {
				const element = document.querySelector(selector)
				return element && getComputedStyle(element).backgroundColor
			}),
		)
		expect(parts).toEqual([ground, ground])
		expect(await runAxe(page)).toEqual([])
	})
}

test('comes back from a jump to the chapter the address already names', async ({ page }) => {
	await page.goto(`${DACH}#die-ziegel`)
	await expectLanded(page, 'die-ziegel')
	async function readOn() {
		await page.evaluate(() => {
			const heading = document.getElementById('die-rinne')
			if (heading) window.scrollBy(0, heading.getBoundingClientRect().top)
		})
		await expect(currentTitle(page)).toHaveText('Die Rinne')
		return scrollY(page)
	}

	const beforeArrow = await readOn()
	await arrow(page, 'Vorige').click()
	await expectLanded(page, 'die-ziegel')
	await page.goBack()
	await expect.poll(() => scrollY(page)).toBe(beforeArrow)

	const beforeSheet = await readOn()
	await openSheet(page)
	await sheet(page).getByRole('link', { name: 'Die Ziegel', exact: true }).click()
	await expectLanded(page, 'die-ziegel')
	await page.goBack()
	await expect.poll(() => scrollY(page)).toBe(beforeSheet)
	await expect(page).toHaveURL(`${DACH}#die-ziegel`)
})

test('comes back from the title of the open Teil', async ({ page }) => {
	await page.goto(DACH)
	await page.evaluate(() => window.scrollTo(0, 700))
	await expect.poll(() => scrollY(page)).toBe(700)
	await openSheet(page)
	await sheet(page)
		.getByRole('link', { name: /Das Dach$/ })
		.click()
	await expect.poll(() => scrollY(page)).toBe(0)

	await page.goBack()
	await expect.poll(() => scrollY(page)).toBe(700)
})

test('comes back step by step after several jumps, also from another page', async ({ page }) => {
	await page.goto(DACH)
	await arrow(page, 'Nächste').click()
	await expectLanded(page, 'die-ziegel')
	await page.mouse.move(200, 400)
	await page.mouse.wheel(0, 2900)
	await expect.poll(() => scrollY(page)).toBeGreaterThan(4000)
	const inZiegel = await scrollY(page)
	await arrow(page, 'Nächste').click()
	await expect(page).toHaveURL(`${DACH}#der-schornstein`)
	await expectLanded(page, 'der-schornstein')
	await page.evaluate(() => window.scrollBy(0, 300))
	const inSchornstein = await scrollY(page)

	await openSheet(page)
	await sheet(page).getByRole('link', { name: 'Zur Werkseite' }).click()
	await expect(page).toHaveURL(WERK)

	await page.goBack()
	await expect(page).toHaveURL(`${DACH}#der-schornstein`)
	await expect.poll(() => scrollY(page)).toBe(inSchornstein)
	await page.goBack()
	await expect(page).toHaveURL(`${DACH}#die-ziegel`)
	await expect.poll(() => scrollY(page)).toBe(inZiegel)
	await page.goBack()
	await expect(page).toHaveURL(DACH)
	await expect.poll(() => scrollY(page)).toBe(0)
})
