import type { Page } from 'playwright/test'
import { expect, test } from 'playwright/test'

import { runAxe } from '../run-axe'

// The search field in the tree of the Leseseite (issue #325), in the column from 1024px and in
// the sheet "Inhalt" below. It finds only pages of the Werk the reader is in.
const WERK = '/atelier-fuer-innovationen/haus-am-hang'
const DACH = `${WERK}/das-dach`

const PLACES = [
	{ place: 'column', viewport: { width: 1440, height: 900 }, fieldHeight: 32 },
	{ place: 'sheet', viewport: { width: 390, height: 844 }, fieldHeight: 44 },
] as const

type Place = (typeof PLACES)[number]['place']

async function openTree(page: Page, place: Place, url = DACH) {
	await page.goto(url)
	if (place === 'column') return page.locator('[data-slot="inhalts-leiste"]')
	await page.getByRole('button', { name: 'Inhalt', exact: true }).click()
	return page.getByRole('dialog', { name: 'Inhalt' })
}

for (const { place, viewport, fieldHeight } of PLACES) {
	test.describe(`in the ${place}`, () => {
		test.use({ viewport })

		test('finds only pages of the current Werk', async ({ page }) => {
			// The whole index has the word in more than one Werk.
			await page.goto(DACH)
			await page.getByRole('button', { name: 'Suche öffnen' }).click()
			const siteSearch = page.getByRole('dialog', { name: 'Suche' })
			await siteSearch.getByRole('combobox').fill('Wind')
			for (const werk of ['Das Haus am Hang', 'Das kleine Heft']) {
				await expect(siteSearch.getByRole('option').filter({ hasText: werk })).not.toHaveCount(0)
			}

			const tree = await openTree(page, place)
			await tree.getByRole('searchbox').fill('Wind')
			const hits = tree.getByRole('region', { name: 'Suchergebnisse' }).getByRole('link')
			await expect(hits.first()).toContainText('Das Dach')
			for (const url of await hits.evaluateAll((links) =>
				links.map((link) => link.getAttribute('href')),
			)) {
				expect(url).toMatch(new RegExp(`^${WERK}(/|$)`))
			}
			await expect(tree.getByRole('status')).toHaveText('1 Treffer für „Wind“')

			const otherTree = await openTree(
				page,
				place,
				'/atelier-fuer-innovationen/kleines-heft/das-heft',
			)
			await otherTree.getByRole('searchbox').fill('Vogel')
			await expect(otherTree.getByRole('status')).toHaveText('Keine Treffer für „Vogel“')
		})

		test('knows the old spelling', async ({ page }) => {
			const tree = await openTree(page, place)
			await tree.getByRole('searchbox').fill('Theil')
			await expect(tree.getByRole('region', { name: 'Suchergebnisse' })).toContainText('Teil II')
		})

		test('takes the place of the tree, and gives it back', async ({ page }) => {
			const tree = await openTree(page, place)
			const chapters = tree.getByRole('navigation', { name: 'Inhalt von Das Haus am Hang' })
			const field = tree.getByRole('searchbox')
			await expect(chapters).toBeVisible()

			await field.fill('V')
			await expect(tree.getByRole('status')).toHaveText('Mindestens 2 Buchstaben eingeben')
			await expect(chapters).toBeVisible()
			await field.fill('Vogel')
			await expect(tree.getByRole('link', { name: /Der First/ })).toBeVisible()
			await expect(chapters).toBeHidden()

			await tree.getByRole('button', { name: 'Suche leeren' }).click()
			await expect(field).toHaveValue('')
			await expect(field).toBeFocused()
			await expect(chapters).toBeVisible()
			await expect(tree.getByRole('status')).toBeEmpty()
		})

		test('works with the keyboard alone', async ({ page }) => {
			const tree = await openTree(page, place)
			const field = tree.getByRole('searchbox')
			await tree.getByRole('combobox', { name: 'Werk wechseln' }).focus()
			await page.keyboard.press('Tab')
			await expect(field).toBeFocused()

			// Escape first empties the field; the sheet stays open.
			await page.keyboard.type('Vogel')
			await expect(tree.getByRole('link', { name: /Der First/ })).toBeVisible()
			await page.keyboard.press('Escape')
			await expect(field).toHaveValue('')
			await expect(field).toBeFocused()

			await page.keyboard.type('Vogel')
			const hit = tree.getByRole('link', { name: /Der First/ })
			await expect(hit).toBeVisible()
			await page.keyboard.press('Tab')
			await expect(tree.getByRole('button', { name: 'Suche leeren' })).toBeFocused()
			await page.keyboard.press('Tab')
			await expect(tree.getByRole('link', { name: 'Zur Werkseite' })).toBeFocused()
			await page.keyboard.press('Tab')
			await expect(hit).toBeFocused()
			await page.keyboard.press('Escape')
			await expect(field).toHaveValue('')
			await expect(field).toBeFocused()

			await page.keyboard.type('Vogel')
			await hit.focus()
			await page.keyboard.press('Enter')
			await expect(page).toHaveURL(`${DACH}#der-first`)
			await expect(page.getByRole('heading', { name: 'Der First' })).toBeInViewport()
			if (place === 'sheet') await expect(tree).toBeHidden()
		})

		test('empties the field with Escape from the link to the Werk', async ({ page }) => {
			const tree = await openTree(page, place)
			const field = tree.getByRole('searchbox')
			await field.fill('Vogel')
			await expect(tree.getByRole('link', { name: /Der First/ })).toBeVisible()
			await tree.getByRole('link', { name: 'Zur Werkseite' }).press('Escape')
			await expect(field).toHaveValue('')
			await expect(field).toBeFocused()
		})

		test('opens a hit in another Teil, and Back returns to the place', async ({ page }) => {
			const tree = await openTree(page, place, DACH)
			await page.evaluate(() => window.scrollTo(0, 700))
			await tree.getByRole('searchbox').fill('schief')
			await tree.getByRole('link', { name: /Der erste Stein/ }).click()

			await expect(page).toHaveURL(`${WERK}/das-fundament#der-erste-stein`)
			await expect(page.getByRole('heading', { level: 1 })).toHaveText('Das Fundament')
			await page.goBack()
			await expect(page.getByRole('heading', { level: 1 })).toHaveText('Das Dach')
			await expect.poll(() => page.evaluate(() => Math.round(window.scrollY))).toBe(700)
		})

		test('shows more hits and moves the focus to the first new one', async ({ page }) => {
			const tree = await openTree(page, place)
			await tree.getByRole('searchbox').fill('Haus')
			const hits = tree.locator('[data-slot="werk-treffer-eintrag"]')
			await expect(hits).toHaveCount(5)
			await tree.getByRole('button', { name: 'Mehr anzeigen' }).press('Enter')
			await expect(hits).toHaveCount(6)
			await expect(hits.nth(5).getByRole('link').first()).toBeFocused()
		})

		test('leaves the focus with a reader who moves on while more hits load', async ({ page }) => {
			const tree = await openTree(page, place)
			const field = tree.getByRole('searchbox')
			await field.fill('Haus')
			const hits = tree.locator('[data-slot="werk-treffer-eintrag"]')
			await expect(hits).toHaveCount(5)

			let release = () => {}
			const released = new Promise<void>((resolve) => {
				release = resolve
			})
			await page.route('**/pagefind/fragment/**', async (route) => {
				await released
				await route.continue()
			})
			await tree.getByRole('button', { name: 'Mehr anzeigen' }).press('Enter')
			await field.focus()
			await expect(hits).toHaveCount(5)
			release()
			await expect(hits).toHaveCount(6)
			await expect(field).toBeFocused()
		})

		test('loads a page of hits once on a double click', async ({ page }) => {
			const tree = await openTree(page, place)
			await tree.getByRole('searchbox').fill('Haus')
			await tree
				.getByRole('button', { name: 'Mehr anzeigen' })
				.evaluate((button: HTMLButtonElement) => {
					button.click()
					button.click()
				})
			const hits = tree.locator('[data-slot="werk-treffer-eintrag"]')
			await expect(hits).not.toHaveCount(5)
			await page.waitForTimeout(300)
			await expect(hits).toHaveCount(6)
		})

		test('starts a new query at the top of its hits', async ({ page }) => {
			const tree = await openTree(page, place)
			await tree.getByRole('searchbox').fill('Hau')
			const list = tree.getByRole('region', { name: 'Suchergebnisse' })
			await expect(list.getByRole('link').first()).toBeVisible()
			await list.evaluate((element) => element.scrollTo(0, 200))
			expect(await list.evaluate((element) => element.scrollTop)).toBe(200)

			await tree.getByRole('searchbox').fill('Haus')
			await expect(tree.getByRole('status')).toHaveText('6 Treffer für „Haus“')
			expect(await list.evaluate((element) => element.scrollTop)).toBe(0)
		})

		test('has the measures of the Leseseite', async ({ page }) => {
			// While the sheet slides in, a box can measure a fraction of a pixel less.
			await page.emulateMedia({ reducedMotion: 'reduce' })
			const tree = await openTree(page, place)
			const boxes = await tree.evaluate((element) =>
				['[data-slot="werk-auswahl"]', '[data-slot="werk-suchfeld-eingabe"]', 'a'].map(
					(selector) => {
						const box = element.querySelector(selector)?.getBoundingClientRect()
						return box && { left: box.left, top: box.top, width: box.width, height: box.height }
					},
				),
			)
			const [auswahl, feld, werkseite] = boxes
			expect(feld).toEqual({ ...auswahl, top: (auswahl?.top ?? 0) + fieldHeight + 8 })
			expect(feld?.height).toBe(fieldHeight)
			expect(werkseite?.top).toBe((feld?.top ?? 0) + fieldHeight + 8)
			await expect(tree.getByPlaceholder('Suchen')).toBeVisible()
			const details = await tree
				.locator('[data-slot="werk-suchfeld-eingabe"]')
				.evaluate((element) => {
					const input = element.querySelector('input')
					return {
						padding: getComputedStyle(element).paddingLeft,
						icon: element.querySelector('svg')?.getBoundingClientRect().width,
						placeholder: input && getComputedStyle(input, '::placeholder').fontSize,
					}
				})
			expect(details).toEqual({ padding: '10px', icon: 16, placeholder: '14px' })

			await tree.getByRole('searchbox').fill('Haus')
			await expect(tree.getByRole('button', { name: 'Mehr anzeigen' })).toBeVisible()
			const targets = await tree
				.locator('[data-slot="werk-suchfeld"] button, [data-slot="werk-treffer"] :is(a, button)')
				.evaluateAll((items) =>
					items.map((item) => Math.round(item.getBoundingClientRect().height)),
				)
			expect(Math.min(...targets)).toBeGreaterThanOrEqual(place === 'sheet' ? 44 : 24)
			expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(viewport.width)
		})
	})
}

for (const { place, viewport } of PLACES) {
	for (const colorScheme of ['light', 'dark'] as const) {
		test(`is readable and stands still with reduced motion, ${place}, ${colorScheme} mode`, async ({
			page,
		}) => {
			await page.setViewportSize(viewport)
			await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' })
			const tree = await openTree(page, place)
			await expect(page.locator('html')).toHaveClass(new RegExp(colorScheme))
			await tree.getByRole('searchbox').fill('Haus')
			await expect(tree.getByRole('button', { name: 'Mehr anzeigen' })).toBeVisible()

			const scope = place === 'column' ? '[data-slot="inhalts-leiste"]' : '[role="dialog"]'
			expect(await runAxe(page, scope)).toEqual([])
			const moving = await tree
				.locator('[data-slot="werk-suchfeld"] *, [data-slot="werk-treffer"] *')
				.evaluateAll(
					(parts) =>
						parts
							.map((part) => getComputedStyle(part))
							.filter(
								({ transitionProperty, transitionDuration, animationName }) =>
									animationName !== 'none' ||
									(transitionProperty !== 'none' && transitionDuration !== '0s'),
							).length,
				)
			expect(moving).toBe(0)
		})
	}
}
