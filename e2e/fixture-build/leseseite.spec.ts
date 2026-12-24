import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'

import type { Page } from 'playwright/test'
import { expect, test } from 'playwright/test'

// The left column of the Leseseite (issue #318). It runs on the fixture
// Werke, whose invented text stays the same.
const WERK = '/atelier-fuer-innovationen/haus-am-hang'
const DACH = `${WERK}/das-dach`
const HEFT = '/atelier-fuer-innovationen/kleines-heft'

const axeSource = readFileSync(
	createRequire(import.meta.url).resolve('axe-core/axe.min.js'),
	'utf8',
)

test.use({ viewport: { width: 1440, height: 900 } })

function tree(page: Page, werk = 'Das Haus am Hang') {
	return page.getByRole('navigation', { name: `Inhalt von ${werk}` })
}

function currentUeberschrift(page: Page) {
	return page.locator('[data-slot="inhalts-leiste"] [aria-current="location"]')
}

async function scrollToHeading(page: Page, id: string) {
	await page.evaluate((headingId) => {
		const heading = document.getElementById(headingId)
		if (heading) window.scrollBy(0, heading.getBoundingClientRect().top - 60)
	}, id)
}

test('marks the current chapter while scrolling and opens its H3 only', async ({ page }) => {
	await page.goto(DACH)
	const nav = tree(page)

	await expect(nav.getByRole('link', { name: 'Das Dach' })).toHaveAttribute('aria-current', 'page')
	await expect(currentUeberschrift(page)).toHaveText('Der First')
	await expect(nav.getByRole('link', { name: 'Die roten Ziegel' })).toHaveCount(0)

	await scrollToHeading(page, 'die-ziegel')
	await expect(currentUeberschrift(page)).toHaveText('Die Ziegel')
	await scrollToHeading(page, 'die-roten-ziegel')
	await expect(currentUeberschrift(page)).toHaveText('Die roten Ziegel')

	await scrollToHeading(page, 'die-rinne')
	await expect(currentUeberschrift(page)).toHaveText('Die Rinne')
	await expect(nav.getByRole('link', { name: 'Die roten Ziegel' })).toHaveCount(0)
})

test('marks the chapter of the address, also at the end of the page', async ({ page }) => {
	await page.goto(`${DACH}#der-schornstein`)
	await expect(currentUeberschrift(page)).toHaveText('Der Schornstein')

	for (const title of ['Der Blick ins Tal', 'Das Fenster zum Hang']) {
		await tree(page).getByRole('link', { name: title }).click()
		await expect(currentUeberschrift(page)).toHaveText(title)
	}
	await expect(page).toHaveURL(`${DACH}#das-fenster-zum-hang`)
})

test('marks every short chapter at the end of the page in turn', async ({ page }) => {
	await page.goto(`${DACH}#die-rinne`)
	await expect(currentUeberschrift(page)).toHaveText('Die Rinne')
	const marked = new Set<string>()
	for (let step = 0; step < 60; step += 1) {
		marked.add((await currentUeberschrift(page).textContent()) ?? '')
		await page.evaluate(
			() =>
				new Promise((resolve) => {
					window.scrollBy(0, 40)
					requestAnimationFrame(() => requestAnimationFrame(resolve))
				}),
		)
	}
	expect([...marked]).toEqual([
		'Die Rinne',
		'Der Schornstein',
		'Das Fenster zum Hang',
		'Der Blick ins Tal',
	])
})

test('marks the last chapter once the reader comes back to the end of the page', async ({
	page,
}) => {
	// So high that the last two chapters can't scroll up to the top edge.
	await page.setViewportSize({ width: 1440, height: 1200 })
	await page.goto(`${DACH}#das-fenster-zum-hang`)
	await expect(currentUeberschrift(page)).toHaveText('Das Fenster zum Hang')

	await page.evaluate(() => window.scrollBy(0, -1000))
	await expect(currentUeberschrift(page)).not.toHaveText('Das Fenster zum Hang')
	await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
	await expect(currentUeberschrift(page)).toHaveText('Der Blick ins Tal')

	// The same address again is a new jump, and a change of the window doesn't end it.
	await tree(page).getByRole('link', { name: 'Das Fenster zum Hang' }).click()
	await expect(currentUeberschrift(page)).toHaveText('Das Fenster zum Hang')
	await page.setViewportSize({ width: 1440, height: 1220 })
	await page.evaluate(
		() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
	)
	await expect(currentUeberschrift(page)).toHaveText('Das Fenster zum Hang')
})

test('goes back to the Teil after a chapter and another Teil', async ({ page }) => {
	await page.goto(DACH)
	await tree(page).getByRole('link', { name: 'Die Rinne' }).click()
	await expect(page).toHaveURL(`${DACH}#die-rinne`)
	await tree(page).getByRole('link', { name: 'Das Fundament' }).click()
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Das Fundament')

	await page.goBack()

	await expect(page).toHaveURL(`${DACH}#die-rinne`)
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Das Dach')
})

test('hands the focus to the H2 when its H3 go', async ({ page }) => {
	await page.goto(`${DACH}#die-roten-ziegel`)
	const nav = tree(page)
	await nav.getByRole('link', { name: 'Die roten Ziegel' }).focus()

	await scrollToHeading(page, 'der-schornstein')

	await expect(nav.getByRole('link', { name: 'Die roten Ziegel' })).toHaveCount(0)
	await expect(nav.getByRole('link', { name: 'Die Ziegel' })).toBeFocused()
})

test('stays on the page when a letter is typed on the closed selector', async ({ page }) => {
	await page.goto(`${HEFT}/das-heft`)
	const select = page.getByRole('combobox', { name: 'Werk wechseln' })
	await select.focus()
	await page.keyboard.type('Das H')

	await expect(select).toHaveText('Das kleine Heft')
	await expect(page).toHaveURL(`${HEFT}/das-heft`)
})

test('scrolls the tree to the current chapter on load', async ({ page }) => {
	await page.setViewportSize({ width: 1440, height: 420 })
	await page.goto(`${DACH}#der-schornstein`)

	await expect(currentUeberschrift(page)).toHaveText('Der Schornstein')
	await expect(currentUeberschrift(page)).toBeInViewport({ ratio: 1 })
	expect(await tree(page).evaluate(({ scrollTop }) => scrollTop)).toBeGreaterThan(0)
})

test('keeps the column inside the screen', async ({ page }) => {
	await page.goto(DACH)
	const column = page.locator('[data-slot="inhalts-leiste"]')

	for (const y of [0, 700]) {
		await page.evaluate((top) => window.scrollTo(0, top), y)
		await expect
			.poll(() => column.evaluate((element) => element.getBoundingClientRect().bottom))
			.toBeLessThanOrEqual(900)
	}
})

test('opens another Teil with its switch and stays on the page', async ({ page }) => {
	await page.goto(DACH)
	const nav = tree(page)
	const toggle = nav.getByRole('button', { name: 'Überschriften von Das Fundament' })
	const ueberschrift = nav.getByRole('link', { name: 'Der Plan' })
	await expect(ueberschrift).toHaveCount(0)

	await toggle.click()

	await expect(toggle).toHaveAttribute('aria-expanded', 'true')
	await expect(ueberschrift).toHaveCount(2)
	await expect(nav.getByRole('link', { name: 'Der erste Stein' })).toHaveCount(0)
	await expect(nav.getByRole('link', { name: 'Der First' })).toBeVisible()
	await expect(page).toHaveURL(DACH)

	await ueberschrift.last().click()
	await expect(page).toHaveURL(`${WERK}/das-fundament#der-plan-2`)
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Das Fundament')
	await expect(currentUeberschrift(page)).toHaveText('Der Plan')
	await expect(currentUeberschrift(page)).toHaveAttribute(
		'href',
		`${WERK}/das-fundament#der-plan-2`,
	)
})

test('opens a Teil by its title', async ({ page }) => {
	await page.goto(DACH)
	await tree(page).getByRole('link', { name: 'Das Fundament' }).click()

	await expect(page).toHaveURL(`${WERK}/das-fundament`)
	await expect(tree(page).getByRole('link', { name: 'Das Fundament' })).toHaveAttribute(
		'aria-current',
		'page',
	)
})

test('switches to another Werk, which shows its chapters without its one Teil', async ({
	page,
}) => {
	await page.goto(DACH)
	await page.getByRole('combobox', { name: 'Werk wechseln' }).click()
	await expect(page.getByRole('option', { name: 'Das Haus am Hang' })).toHaveAttribute(
		'aria-selected',
		'true',
	)
	await page.getByRole('option', { name: 'Das kleine Heft' }).click()

	await expect(page).toHaveURL(`${HEFT}/das-heft`)
	await expect(page.getByRole('combobox', { name: 'Werk wechseln' })).toHaveText('Das kleine Heft')
	const nav = tree(page, 'Das kleine Heft')
	await expect(nav.getByRole('link')).toHaveText([
		'Die erste Seite',
		'Der Rand',
		'Die letzte Seite',
	])
	await expect(nav.getByRole('button')).toHaveCount(0)
	await expect(
		page.locator('[data-slot="ortsleiste"]').getByRole('listitem').filter({ hasText: /\S/ }),
	).toHaveText(['Atelier', 'Das kleine Heft', 'Lesen'])

	await page.getByRole('link', { name: 'Zur Werkseite' }).click()
	await expect(page).toHaveURL(HEFT)
})

test('works with the keyboard alone', async ({ page }) => {
	await page.goto(DACH)
	const nav = tree(page)

	const select = page.getByRole('combobox', { name: 'Werk wechseln' })
	await select.focus()
	await page.keyboard.press('Enter')
	await expect(page.getByRole('listbox')).toBeVisible()
	await page.keyboard.press('Escape')
	await expect(select).toBeFocused()

	await page.keyboard.press('Tab')
	await expect(page.getByRole('searchbox')).toBeFocused()
	await page.keyboard.press('Tab')
	await expect(page.getByRole('link', { name: 'Zur Werkseite' })).toBeFocused()
	await page.keyboard.press('Tab')
	await expect(nav.getByRole('link', { name: 'Vor dem Bau' })).toBeFocused()
	await page.keyboard.press('Tab')
	await expect(nav.getByRole('link', { name: 'Das Fundament' })).toBeFocused()
	await page.keyboard.press('Tab')
	await page.keyboard.press('Enter')
	await expect(nav.getByRole('link', { name: 'Der Plan' })).toHaveCount(2)

	await nav.getByRole('link', { name: 'Die Rinne' }).focus()
	await page.keyboard.press('Enter')
	await expect(currentUeberschrift(page)).toHaveText('Die Rinne')

	await select.focus()
	await page.keyboard.press('Enter')
	await expect(page.getByRole('option', { name: 'Das Haus am Hang' })).toBeFocused()
	await page.keyboard.press('ArrowDown')
	await expect(page.getByRole('option', { name: 'Das kleine Heft' })).toBeFocused()
	await page.keyboard.press('Enter')
	await expect(page).toHaveURL(`${HEFT}/das-heft`)
})

test('shows every title in full, from 1024px on', async ({ page }) => {
	const title = /beim ersten Sturm/
	for (const width of [1024, 1440]) {
		await page.setViewportSize({ width, height: 900 })
		await page.goto(`${DACH}#die-ziegel`)
		const link = tree(page).getByRole('link', { name: title })
		await expect(link).toBeVisible()
		const box = await link.evaluate((element) => ({
			isWrapped: element.clientHeight > 40,
			isCut:
				element.scrollWidth > element.clientWidth || element.scrollHeight > element.clientHeight,
		}))
		expect(box).toEqual({ isWrapped: true, isCut: false })
		expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
	}

	await page.setViewportSize({ width: 1023, height: 900 })
	await expect(page.locator('[data-slot="inhalts-leiste"]')).toBeHidden()
})

test('moves nothing with reduced motion', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' })
	await page.goto(DACH)

	const toggle = tree(page).getByRole('button', { name: 'Überschriften von Das Fundament' })
	expect(
		await toggle.locator('svg').evaluate((icon) => getComputedStyle(icon).transitionDuration),
	).toBe('0s')

	await page.getByRole('combobox', { name: 'Werk wechseln' }).click()
	const list = page.locator('[data-slot="select-content"]')
	await expect(list).toBeVisible()
	expect(await list.evaluate((popup) => getComputedStyle(popup).animationName)).toBe('none')
})

for (const colorScheme of ['light', 'dark'] as const) {
	test(`draws the border of the selector at 3:1 or more, ${colorScheme} mode`, async ({ page }) => {
		await page.emulateMedia({ colorScheme })
		await page.goto(DACH)
		await expect(page.locator('html')).toHaveClass(new RegExp(colorScheme))

		const contrast = await page
			.getByRole('combobox', { name: 'Werk wechseln' })
			.evaluate((trigger) => {
				// A canvas turns any CSS colour into sRGB bytes.
				function luminance(color: string) {
					const context = document.createElement('canvas').getContext('2d')
					if (!context) throw new Error('no canvas')
					context.fillStyle = color
					context.fillRect(0, 0, 1, 1)
					const [red = 0, green = 0, blue = 0] = [...context.getImageData(0, 0, 1, 1).data].map(
						(byte) => {
							const value = byte / 255
							return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
						},
					)
					return 0.2126 * red + 0.7152 * green + 0.0722 * blue
				}
				const border = luminance(getComputedStyle(trigger).borderTopColor)
				const ground = luminance(getComputedStyle(document.body).backgroundColor)
				return (Math.max(border, ground) + 0.05) / (Math.min(border, ground) + 0.05)
			})
		expect(contrast).toBeGreaterThanOrEqual(3)
	})

	test(`axe finds no violations in the column, ${colorScheme} mode`, async ({ page }) => {
		await page.emulateMedia({ colorScheme })
		await page.goto(DACH)
		await expect(page.locator('html')).toHaveClass(new RegExp(colorScheme))
		await tree(page).getByRole('button', { name: 'Überschriften von Das Fundament' }).click()
		await page.evaluate(axeSource)

		const violations = await page.evaluate(async () => {
			const { axe } = window as unknown as {
				axe: { run: (selector: string) => Promise<{ violations: { id: string }[] }> }
			}
			return (await axe.run('[data-slot="inhalts-leiste"]')).violations.map(({ id }) => id)
		})
		expect(violations).toEqual([])
	})
}
